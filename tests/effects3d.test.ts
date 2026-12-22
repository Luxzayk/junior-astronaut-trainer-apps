import { describe, expect, it } from 'vitest';
import { DirectionalLight, HemisphereLight, InstancedMesh, Vector3 } from 'three';
import { FX_MAX_PARTICULAS } from '../src/core/game/balance';
import { GameStateManager, type GameState } from '../src/core/game/state';
import { evaluarEfectosActivos } from '../src/core/game/efectos';
import { construirBase } from '../src/render3d/base';
import { crearAstronauta } from '../src/render3d/player';
import { crearMovimiento } from '../src/render3d/motion';
import { crearEfectos } from '../src/render3d/effects';
import { crearParticulas } from '../src/render3d/particles';

function escenario() {
  const base = construirBase();
  const jugador = crearAstronauta();
  const sol = new DirectionalLight(), cielo = new HemisphereLight();
  const motor = new GameStateManager(undefined, { aleatorio: () => 0.4 });
  motor.iniciarSemana('semana-1', { aire: 76, energia: 72, escudo: 78 });
  const efectos = crearEfectos(base, jugador, sol, cielo);
  function avanzar(cuadros: number, valores: Partial<GameState> = {}, reducido = false, distancia = 0) {
    const s = Object.freeze({ ...motor.getSnapshot(), ...valores });
    const paso = () => efectos.actualizar(1 / 60, distancia, s, undefined, reducido, s.estado !== 'jugando');
    let fx = paso();
    for (let i = 1; i < cuadros; i++) fx = paso();
    return fx;
  }
  return { motor, efectos, base, jugador, sol, cielo, avanzar };
}

describe('Animaciones procedurales y efectos 3D', () => {
  it('sincroniza las extremidades con la distancia y vuelve al reposo sin mover la raíz', () => {
    const jugador = crearAstronauta();
    const mover = crearMovimiento(jugador);
    for (let i = 0; i < 12; i++) mover.aplicar(1 / 60, 0.03, false);
    expect(jugador.piernas[0].rotation.x).toBeCloseTo(-jugador.piernas[1].rotation.x);
    expect(jugador.piernas[0].rotation.x).toBeLessThan(-0.5);
    expect(jugador.brazos[0].rotation.x).toBeGreaterThan(0);
    for (let i = 0; i < 20; i++) mover.aplicar(1 / 60, 0, false);
    expect(jugador.piernas[0].rotation.x).toBeCloseTo(0);
    expect(jugador.casco.position.y).not.toBe(1.11);
    expect(jugador.grupo.position).toEqual(new Vector3());
    mover.reiniciar();
    expect(jugador.casco.position.y).toBe(1.11);
  });

  it('emite polvo solo con pasos reales y congela la pose y las partículas en pausa', () => {
    const { avanzar, jugador, base } = escenario();
    expect(avanzar(50).cantidad).toBe(0);
    const marcha = avanzar(15, {}, false, 0.06);
    expect(marcha.cantidad).toBeGreaterThan(0);
    const giro = jugador.piernas[0].rotation.x;
    const pool = base.getObjectByName('particulas') as InstancedMesh;
    const matrices = pool.instanceMatrix.array.slice();
    expect(avanzar(75, { estado: 'pausa' }).cantidad).toBe(marcha.cantidad);
    expect(jugador.piernas[0].rotation.x).toBe(giro);
    expect(pool.instanceMatrix.array).toEqual(matrices);
    expect(avanzar(60).cantidad).toBe(0);
  });

  it('respeta los umbrales inclusivos del motor y reduce la luz al agotarse la energía', () => {
    const { sol, avanzar } = escenario();
    avanzar(1);
    const normal = sol.intensity;
    const bajo = avanzar(1, { energia: 35, aire: 35 });
    const tenue = sol.intensity;
    const critico = avanzar(1, { energia: 15, aire: 15 });
    expect(tenue).toBeLessThan(normal);
    expect(sol.intensity).toBeLessThan(tenue);
    expect(bajo.fx.nivelAire).toBe('bajo');
    expect(critico.fx.nivelEnergia).toBe('critico');
    expect(critico.fx.pulsoAire).toBe(true);
    expect(critico.velo).toBeGreaterThan(0);
  });

  it('apaga, cambia las balizas y recupera la intensidad nominal sin tocar los recursos', () => {
    const { avanzar, base, motor, sol } = escenario();
    const inicial = motor.getSnapshot();
    avanzar(1);
    const luces = base.getObjectByName('luz') as InstancedMesh;
    const colores = luces.instanceColor!.array.slice();
    expect(avanzar(70, { estado: 'apagon' }).apagon).toBe(1);
    expect(sol.intensity).toBeLessThan(0.4);
    expect(luces.instanceColor!.array).not.toEqual(colores);
    expect(avanzar(110).apagon).toBe(0);
    expect(sol.intensity).toBeCloseTo(3.15);
    expect(motor.getSnapshot()).toStrictEqual(inicial);
  });

  it.each(['FULGURACION', 'TORMENTA_GRANDE'])('%s usa el clima del motor y se disipa tras elegir', eventoActivo => {
    const { avanzar, motor } = escenario();
    const s = { ...motor.getSnapshot(), eventoActivo, estado: 'evento' as const, escudo: 10 };
    const clima = avanzar(55, s);
    expect(clima.clima).toBe(eventoActivo === 'FULGURACION' ? 1 : 2);
    expect(clima.fx).toEqual(evaluarEfectosActivos(s, true, false));
    expect(clima.cantidad).toBeGreaterThan(0);
    expect(clima.sacudida).toBe(0);
    expect(avanzar(360).intensidad).toBe(0);
    expect(avanzar(1).cantidad).toBe(0);
  });

  it('activa la fuga real, limpia al reiniciar y genera chispas en una estación dañada', () => {
    const { avanzar, efectos, motor } = escenario();
    motor.irAJornadaDebug(2);
    motor.forzarEventoJornadaDebug();
    const inicial = motor.getSnapshot();
    expect(avanzar(60).cantidad).toBeGreaterThan(15);
    expect(motor.getSnapshot()).toStrictEqual(inicial);
    motor.reiniciarJornadaActual();
    efectos.reiniciar();
    expect(avanzar(1).cantidad).toBe(0);
    motor.alternarModuloDanadoDebug('energia');
    expect(avanzar(85).cantidad).toBeGreaterThan(0);
  });

  it('el modo reducido elimina pasos, partículas, pulsos y sacudidas y mantiene las alertas', () => {
    const { avanzar, jugador } = escenario();
    const s = { estado: 'evento' as const, eventoActivo: 'TORMENTA_GRANDE', aire: 9, escudo: 5, energia: 12 };
    expect(avanzar(1, s).sacudida).not.toBe(0);
    expect(avanzar(60, s).cantidad).toBeGreaterThan(0);
    const estatico = avanzar(60, s, true, 0.05);
    expect(estatico.fx).toEqual(evaluarEfectosActivos(s, true, true));
    expect(estatico.fx.indicadorAlerta).toBe(true);
    expect(estatico.cantidad).toBe(0);
    expect(estatico.sacudida).toBe(0);
    expect(estatico.dibujar).toBe(false);
    expect(jugador.traje.position.y).toBe(0);
  });

  it('limita el lote combinado y reproduce sus trayectorias con la misma semilla visual', () => {
    const p = crearParticulas(), origen = new Vector3();
    function simular() {
      for (let i = 0; i < 200; i++) {
        if (i % 8 === 0) p.pisada(origen, 0.6, 1);
        p.actualizar(1 / 60, true, origen, 2, 22);
        expect(p.malla.count).toBeLessThanOrEqual(FX_MAX_PARTICULAS);
      }
      return p.malla.instanceMatrix.array.slice();
    }
    const primera = simular();
    p.limpiar();
    expect(simular()).toEqual(primera);
  });
});
