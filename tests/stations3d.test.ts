import { describe, expect, it, vi } from 'vitest';
import { GameStateManager, type EventoAbrirMinijuego } from '../src/core/game/state';
import { obtenerOpcionesPorTipoEleccion } from '../src/core/game/missions';
import { JORNADAS } from '../src/core/game/jornadas';
import { usarEstacion } from '../src/platform/stations';

function partida(jornada: number) {
  const motor = new GameStateManager(undefined, { aleatorio: () => 0.5 });
  motor.iniciarSemana('semana-1', { aire: 75, energia: 75, escudo: 75 });
  if (jornada > 1) motor.irAJornadaDebug(jornada);
  return motor;
}

describe('Paridad entre las estaciones del mapa 3D y las llamadas del cliente 2D', () => {
  for (const { jornada, misiones } of JORNADAS) {
    for (const m of misiones) {
      it(m.id + ' conserva el intento, los parámetros, la elección y el cierre', () => {
        const motor = partida(jornada);
        const base = partida(jornada);
        const abrir = vi.fn<(ev: EventoAbrirMinijuego) => void>();
        motor.on('minijuego:abrir', abrir);
        usarEstacion(motor, m.estacionId, vi.fn());
        const params = { pasos: m.pasos, tiempoLimite: m.tiempoLimite };
        base.iniciarMinijuego(m.estacionId, m.id, m.minijuego, params);
        expect(abrir).toHaveBeenCalledExactlyOnceWith({
          estacionId: m.estacionId, misionId: m.id, minigameId: m.minijuego, params,
        });
        usarEstacion(motor, m.estacionId, vi.fn());
        expect(motor.getSnapshot()).toStrictEqual(base.getSnapshot());
        for (const juego of [motor, base]) {
          juego.tick(3);
          juego.finalizarMinijuego('exito', m.estacionId, m.id);
          if (m.eleccion) {
            expect(juego.getSnapshot().estado).toBe('eleccion');
            const antes = juego.getSnapshot();
            juego.tick(5);
            expect(juego.getSnapshot()).toStrictEqual(antes);
            juego.aplicarEleccion(m.eleccion, obtenerOpcionesPorTipoEleccion(m.eleccion)[0].id, m.id);
          }
          expect(juego.getSnapshot().misionesHechas).toContain(m.id);
          juego.forzarFinJornada();
        }
        expect(motor.getSnapshot()).toStrictEqual(base.getSnapshot());
      });
    }
  }
  it('la inspección amplía la ventana y la fuga tiene prioridad sobre otras acciones del tanque', () => {
    const motor = partida(2);
    const referencia = partida(2);
    usarEstacion(motor, 'tanque', vi.fn());
    referencia.inspeccionarTanque();
    motor.forzarEventoJornadaDebug();
    referencia.forzarEventoJornadaDebug();
    const m = referencia.getSnapshot().misionUrgente!.mision;
    usarEstacion(motor, 'tanque', vi.fn());
    referencia.iniciarMinijuego('tanque', m.id, m.minijuego, { pasos: m.pasos, tiempoLimite: m.tiempoLimite });
    expect(motor.getSnapshot()).toStrictEqual(referencia.getSnapshot());
    motor.finalizarMinijuego('exito', 'tanque', m.id);
    expect(motor.getSnapshot()).toMatchObject({ estado: 'jugando', misionUrgente: null, aguaBajaPendiente: false });
  });
  it('no inicia acciones desde la pausa ni repite la carga de un intento', () => {
    const motor = partida(1);
    const abrir = vi.fn();
    motor.setPausa(true);
    const antes = motor.getSnapshot();
    usarEstacion(motor, 'lobby', abrir);
    usarEstacion(motor, 'energia', abrir);
    motor.tick(50);
    expect(abrir).not.toHaveBeenCalled();
    expect(motor.getSnapshot()).toStrictEqual(antes);
    motor.setPausa(false);
    usarEstacion(motor, 'lobby', abrir);
    expect(abrir).toHaveBeenCalledOnce();
    usarEstacion(motor, 'energia', abrir);
    motor.finalizarMinijuego('salida', 'energia', 'j1_energia');
    expect(motor.getSnapshot().misionesHechas).toEqual([]);
    motor.reiniciarJornadaActual();
    expect(motor.getSnapshot()).toStrictEqual(partida(1).getSnapshot());
  });
  it.each([3, 5])('J%d aplica sellado y descanso una sola vez y conserva el coste de refugiarse', jornada => {
    const motor = partida(jornada);
    const base = partida(jornada);
    usarEstacion(motor, 'refugio', vi.fn());
    usarEstacion(motor, 'refugio', vi.fn());
    usarEstacion(motor, 'refugio', vi.fn());
    base.sellarRefugio();
    base.descansarEnRefugio();
    expect(motor.getSnapshot()).toStrictEqual(base.getSnapshot());
    for (const juego of [base, motor]) {
      juego.sintonizarAntena();
      juego.on('evento:abrir', ev => juego.resolverEventoClima('refugiarte', ev.opciones));
      juego.forzarEventoJornadaDebug();
    }
    expect(motor.getSnapshot().misionesPerdidas.length).toBeGreaterThan(0);
    expect(motor.getSnapshot()).toStrictEqual(base.getSnapshot());
  });
});
