import { afterEach, describe, expect, it, vi } from 'vitest';
import { OrthographicCamera } from 'three';
import { MAPA_ASCII, tileACentroPx, pxATile, isWalkable } from '../src/core/world/map';
import { crearBucle, deltaSeg } from '../src/platform/frame';
import { estaciones, Navegacion } from '../src/platform/navigation';
import { colocarCamara, mundo, tocarSuelo, vista } from '../src/render3d/camera';

describe('Plataforma de navegación 3D', () => {
  afterEach(() => vi.unstubAllGlobals());
  it('acota los saltos de tiempo y descarta el tiempo suspendido', () => {
    expect(deltaSeg(0, 16)).toBe(0.016);
    expect(deltaSeg(10, 5)).toBe(0);
    expect(deltaSeg(50, 5000)).toBe(0.05);
    let siguiente: FrameRequestCallback;
    const cancelar = vi.fn();
    const raf = vi.fn((fn: FrameRequestCallback) => { siguiente = fn; return 1; });
    vi.stubGlobal('requestAnimationFrame', raf);
    vi.stubGlobal('cancelAnimationFrame', cancelar);
    const tiempos: number[] = [];
    const bucle = crearBucle(dt => tiempos.push(dt));
    bucle.iniciar();
    bucle.iniciar();
    expect(raf).toHaveBeenCalledTimes(1);
    siguiente!(40);
    siguiente!(70);
    bucle.detener();
    expect(cancelar).toHaveBeenCalledOnce();
    bucle.iniciar();
    siguiente!(60000);
    bucle.detener();
    expect(tiempos).toEqual([0, 0.03, 0]);
  });

  it.each([[1280, 720], [390, 844], [844, 390], [800, 650]])(
    'proyecta las 90 casillas y recupera el centro con un rayo en %i × %i', (w, h) => {
      const camara = new OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
      colocarCamara(camara, w, h, 1, vista(w, h).centro);
      let total = 0;
      MAPA_ASCII.forEach((fila, y) => [...fila].forEach((c, x) => {
        if (c !== '.') return;
        const original = tileACentroPx(x, y);
        const p = mundo(original).project(camara);
        expect(Math.max(Math.abs(p.x), Math.abs(p.y))).toBeLessThan(1);
        const tocado = tocarSuelo(camara, (p.x + 1) / 2, (1 - p.y) / 2)!;
        expect(tocado.x).toBeCloseTo(original.x, 7);
        expect(tocado.y).toBeCloseTo(original.y, 7);
        total++;
      }));
      expect(total).toBe(90);
    },
  );

  it('recorre todas las estaciones sin atravesar paredes, a distintas cadencias', () => {
    for (const hz of [20, 60, 120]) {
      const nav = new Navegacion();
      for (const estacion of estaciones) {
        nav.ir(estacion.centro);
        for (let frame = 0; frame < 12 * hz && nav.ruta.length; frame++) {
          nav.avanzar(1 / hz, 0, 0);
          const { col, fila } = pxATile(nav.posicion.x, nav.posicion.y);
          expect(isWalkable(col, fila)).toBe(true);
        }
        expect(nav.ruta).toHaveLength(0);
        expect(nav.posicion).toStrictEqual(estacion.centro);
        expect(nav.cercana?.id).toBe(estacion.id);
      }
    }
  });

  it('el control manual cancela la ruta, respeta la velocidad y se detiene ante un muro', () => {
    const nav = new Navegacion();
    nav.ir(estaciones[0].centro);
    expect(nav.ruta.length).toBeGreaterThan(0);
    const paso = nav.avanzar(0.05, 1, 1);
    expect(nav.ruta).toHaveLength(0);
    expect(Math.hypot(paso.dx, paso.dy)).toBeCloseTo(11);
    for (let i = 0; i < 100; i++) nav.avanzar(0.05, 1, 0);
    expect(nav.posicion.x).toBe(19 * 64 - 18);
  });
});
