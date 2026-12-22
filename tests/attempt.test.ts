import { describe, expect, it, vi } from 'vitest';
import { Intento } from '../src/platform/attempt';
import { MINIGAME_IDS } from '../src/core/minigames/types';
import { crearRng } from '../src/core/random';
import * as nodos from '../src/core/minigames/nodos';
import * as valvulas from '../src/core/minigames/valvulas';
import * as escudo from '../src/core/minigames/escudo';
import { MINIJUEGO_TIEMPO_PISTA_SEG, NODOS_COLS, NODOS_FILAS } from '../src/core/game/balance';

const params = { pasos: 5, semilla: 11, tiempoLimite: 35 };

describe('Ciclo de los minijuegos HTML', () => {
  for (const id of MINIGAME_IDS) {
    it(id + ' respeta el plazo y resuelve una sola vez', () => {
      const fin = vi.fn();
      const a = new Intento(id, { ...params, tiempoLimite: 1 }, fin);
      for (let i = 0; i < 28; i++) a.actualizar(0.05);
      expect(fin).not.toHaveBeenCalled();
      for (let i = 0; i < 4; i++) a.actualizar(0.05);
      a.salir();
      expect(fin).toHaveBeenCalledExactlyOnceWith('fallo');
    });

    it(id + ' reinicia la inactividad, sugiere una pieza y permite salir sin otra notificación', () => {
      const fin = vi.fn();
      const a = new Intento(id, params, fin);
      a.actualizar(3);
      a.actividad();
      a.actualizar(MINIJUEGO_TIEMPO_PISTA_SEG - 1);
      expect(a.pista).toBe(-1);
      a.actualizar(1);
      expect(a.pista).toBeGreaterThanOrEqual(0);
      const j = a.juego;
      if (j.id === 'nodos') expect(j.nivel.celdas.flat()[a.pista].energizado).toBe(false);
      if (j.id === 'escudo') expect(j.nivel.paneles[a.pista].direccion).not.toBe(j.nivel.objetivo);
      if (j.id === 'valvulas') expect(j.nivel.valvulas[a.pista].id).toBe(1);
      a.salir();
      a.actualizar(90);
      a.salir();
      expect(fin).toHaveBeenCalledExactlyOnceWith('salida');
    });
  }

  it('Nodos espera la elección aun después de conectar el circuito', () => {
    const fin = vi.fn();
    const a = new Intento('nodos', params, fin);
    const original = nodos.generarPuzzleNodos(NODOS_COLS, NODOS_FILAS, crearRng(params.semilla));
    expect(a.juego.nivel).toStrictEqual(original);
    a.continuar();
    a.pulsar(6);
    const conectado = nodos.rotarCeldaNodos(original, 2, 1);
    expect(conectado.completado).toBe(true);
    a.pulsar(6);
    expect(a.juego.nivel).toStrictEqual(conectado);
    expect(fin).not.toHaveBeenCalled();
    a.continuar();
    a.continuar();
    expect(fin).toHaveBeenCalledExactlyOnceWith('exito');
  });

  it('Nodos conserva el margen exterior de medio segundo incluso al esperar la elección', () => {
    const fin = vi.fn();
    const a = new Intento('nodos', params, fin);
    a.pulsar(6);
    a.actualizar(35.49);
    expect(fin).not.toHaveBeenCalled();
    a.actualizar(0.02);
    a.continuar();
    expect(fin).toHaveBeenCalledExactlyOnceWith('fallo');
  });

  it('Válvulas aplica los errores por posición visual y cierra únicamente en orden', () => {
    const fin = vi.fn();
    const a = new Intento('valvulas', params, fin);
    let original = valvulas.generarNivel(5, 11, 35);
    for (const id of [3, 1, 1, 2, 3, 4, 5]) {
      a.actualizar(0.05);
      a.pulsar(original.valvulas.findIndex(v => v.id === id));
      original = valvulas.pulsarValvula(valvulas.tick(original, 0.05), id);
      expect(a.juego.nivel).toStrictEqual(original);
    }
    a.actualizar(0.44);
    expect(fin).not.toHaveBeenCalled();
    a.actualizar(0.02);
    expect(fin).toHaveBeenCalledExactlyOnceWith('exito');
  });

  it('Válvulas puede fallar por presión antes de agotar el reloj', () => {
    const fin = vi.fn();
    const a = new Intento('valvulas', params, fin);
    if (a.juego.id !== 'valvulas') throw Error();
    const indice = a.juego.nivel.valvulas.findIndex(v => v.id === 2);
    for (let i = 0; i < 4; i++) a.pulsar(indice);
    expect(a.juego.nivel.medidor).toBe(100);
    a.actualizar(0.46);
    expect(fin).toHaveBeenCalledExactlyOnceWith('fallo');
  });

  it.each([3, 4, 5])('Escudo conserva objetivo, giros y consumo con %i pasos solicitados', pasos => {
    const fin = vi.fn();
    const a = new Intento('escudo', { ...params, pasos }, fin);
    let original = escudo.generarNivel(pasos, 11, 35);
    expect(a.juego.nivel).toStrictEqual(original);
    for (const { id } of original.paneles) {
      while (original.paneles[id].direccion !== original.objetivo) {
        a.actualizar(0.05);
        a.pulsar(id);
        original = escudo.rotarPanel(escudo.tick(original, 0.05), id);
        expect(a.juego.nivel).toStrictEqual(original);
      }
    }
    expect(escudo.proteccion(original)).toBe(100);
    if (a.juego.id !== 'escudo') throw Error();
    expect(escudo.calcularConsumoEnergia(a.juego.nivel)).toBe(escudo.calcularConsumoEnergia(original));
    a.actualizar(0.44);
    expect(fin).not.toHaveBeenCalled();
    a.actualizar(0.02);
    expect(fin).toHaveBeenCalledExactlyOnceWith('exito');
  });
});
