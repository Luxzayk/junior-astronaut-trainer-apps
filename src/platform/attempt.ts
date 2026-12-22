import { MINIJUEGO_TIEMPO_LIMITE, MINIJUEGO_TIEMPO_PISTA_SEG, NODOS_COLS, NODOS_FILAS } from '../core/game/balance';
import * as nodos from '../core/minigames/nodos';
import * as valvulas from '../core/minigames/valvulas';
import * as escudo from '../core/minigames/escudo';
import type { MinigameId, MinigameParams, MinigameResult } from '../core/minigames/types';
import { crearRng } from '../core/random';

type Juego =
  | { id: 'nodos'; nivel: nodos.TableroNodos }
  | { id: 'valvulas'; nivel: valvulas.EstadoValvulas }
  | { id: 'escudo'; nivel: escudo.NivelEscudo };

// Reproduce el ciclo de MinigameScene con el dt del mapa. El motor conserva
// la responsabilidad de cobrar, aplicar recompensas y avanzar la jornada.
export class Intento {
  readonly juego: Juego;
  readonly limite: number;
  restante: number;
  pista = -1;
  private inactivo = 0;
  private pistaUsada = false;
  private demora = 0;
  private terminado = false;
  pendiente: 'exito' | 'fallo' | null = null;

  constructor(id: MinigameId, params: MinigameParams | undefined,
    private readonly resolver: (resultado: MinigameResult) => void) {
    this.restante = this.limite = Math.max(1, params?.tiempoLimite ?? MINIJUEGO_TIEMPO_LIMITE[id]);
    const { pasos, semilla } = params ?? {};
    switch (id) {
      case 'nodos':
        this.juego = { id, nivel: nodos.generarPuzzleNodos(NODOS_COLS, NODOS_FILAS, crearRng(semilla)) };
        break;
      case 'valvulas':
        this.juego = { id, nivel: valvulas.generarNivel(pasos, semilla, this.limite) };
        break;
      case 'escudo':
        this.juego = { id, nivel: escudo.generarNivel(pasos, semilla, this.limite) };
    }
  }

  actividad() { this.inactivo = 0; }

  private sugerir() {
    this.pistaUsada = true;
    const j = this.juego;
    if (j.id === 'nodos') {
      if (!j.nivel.completado) this.pista = j.nivel.celdas.flat().findIndex(c => !c.energizado);
    } else if (j.id === 'valvulas') {
      this.pista = j.nivel.valvulas.findIndex(v => v.id === j.nivel.siguienteId);
    } else {
      this.pista = j.nivel.paneles.findIndex(p => p.direccion !== j.nivel.objetivo);
    }
  }

  pulsar(indice: number) {
    if (this.terminado || this.pendiente) return;
    this.actividad();
    const j = this.juego;
    if (j.id === 'nodos') {
      if (j.nivel.completado) return;
      this.pista = -1;
      j.nivel = nodos.rotarCeldaNodos(j.nivel, indice % j.nivel.cols, Math.floor(indice / j.nivel.cols));
    } else if (j.id === 'valvulas') {
      const v = j.nivel.valvulas[indice];
      if (!v || v.cerrada) return;
      j.nivel = valvulas.pulsarValvula(j.nivel, v.id);
      if (j.nivel.ultimoAciertoId === v.id) this.pista = -1;
      this.evaluar(valvulas.resultado(j.nivel));
    } else {
      const antes = escudo.alineados(j.nivel);
      j.nivel = escudo.rotarPanel(j.nivel, indice);
      if (escudo.alineados(j.nivel) > antes) this.pista = -1;
      this.evaluar(escudo.resultado(j.nivel));
    }
  }

  private evaluar(resultado: 'jugando' | 'exito' | 'fallo') {
    if (resultado === 'jugando') return;
    this.pista = -1;
    this.pendiente = resultado;
    this.demora = 0.45;
  }

  actualizar(dt: number) {
    if (this.terminado || dt <= 0) return;
    this.restante -= dt;
    this.inactivo += dt;
    const j = this.juego;
    if (this.pendiente) {
      this.demora -= dt;
      if (this.demora <= 0) this.terminar(this.pendiente);
    } else {
      if (!this.pistaUsada && this.inactivo >= MINIJUEGO_TIEMPO_PISTA_SEG) this.sugerir();
      if (j.id === 'valvulas') {
        j.nivel = valvulas.tick(j.nivel, dt);
        this.evaluar(valvulas.resultado(j.nivel));
      } else if (j.id === 'escudo') {
        j.nivel = escudo.tick(j.nivel, dt);
        this.evaluar(escudo.resultado(j.nivel));
      }
    }
    // Margen del reloj exterior original, también al esperar «Elegir destino».
    if (this.restante <= -0.5) this.terminar('fallo');
  }

  continuar() {
    if (this.juego.id === 'nodos' && this.juego.nivel.completado) this.terminar('exito');
  }

  salir() { this.terminar('salida'); }

  private terminar(resultado: MinigameResult) {
    if (this.terminado) return;
    this.terminado = true;
    this.resolver(resultado);
  }
}
