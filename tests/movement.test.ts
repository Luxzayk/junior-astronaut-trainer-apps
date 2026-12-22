import { describe, expect, it } from 'vitest';
import { entradaManual, pasoHacia, rutaHacia } from '../src/core/world/movement';
import {
  ESTACIONES, MAPA_ASCII, POSICION_INICIAL_TILE, pxATile, resolverMovimientoConColision, tileACentroPx,
} from '../src/core/world/map';
import { encontrarCamino } from '../src/core/world/pathfinding';

describe('Movimiento en coordenadas del mapa original', () => {
  const inicio = tileACentroPx(10, 6);
  it('conserva los 90 centros accesibles y las distancias a las seis estaciones', () => {
    let total = 0;
    MAPA_ASCII.forEach((fila, y) => [...fila].forEach((valor, x) => {
      if (valor !== '.') return;
      const destino = tileACentroPx(x, y);
      expect(pxATile(destino.x, destino.y)).toEqual({ col: x, fila: y });
      expect(rutaHacia(inicio, destino).at(-1)).toEqual(destino);
      total++;
    }));
    expect(total).toBe(90);
    expect(ESTACIONES.map(e => encontrarCamino(POSICION_INICIAL_TILE, e.tile).length))
      .toEqual([11, 10, 8, 15, 3, 5]);
  });
  it('normaliza la diagonal y cancela la ruta solo con entrada manual', () => {
    expect(entradaManual(0, 0, 1)).toBeNull();
    expect(entradaManual(1, 0, 0.5)).toEqual({ dx: 110, dy: 0, cancelarRuta: true });
    const paso = entradaManual(-1, 1, 0.5)!;
    expect(Math.hypot(paso.dx, paso.dy)).toBeCloseTo(110);
    expect(paso.dx).toBe(-paso.dy);
  });
  it('proyecta sobre suelo, conserva el umbral de 8 px y resuelve la esquina por ejes', () => {
    const vecino = tileACentroPx(9, 6);
    expect(rutaHacia(inicio, vecino)).toEqual([vecino]);
    expect(rutaHacia({ ...inicio, x: inicio.x + 8 }, vecino)).toEqual([inicio, vecino]);
    expect(rutaHacia(inicio, tileACentroPx(0, 4)).at(-1)).toEqual(tileACentroPx(1, 4));
    expect(resolverMovimientoConColision(96, 368, -20, -20)).toEqual({x: 82, y: 354});
  });
  it('mantiene el presupuesto al cruzar puntos y se detiene sin sobrepasarlos', () => {
    const origen = {x: 0, y: 0};
    expect(pasoHacia(origen, {x: 3, y: 4}, 7)).toEqual({dx: 3, dy: 4, restante: 2, alcanzado: true});
    expect(pasoHacia(origen, {x: 0, y: 5}, 2)).toEqual({dx: 0, dy: 2, restante: 0, alcanzado: false});
    expect(pasoHacia(origen, origen, 3)).toEqual({dx: 0, dy: 0, restante: 3, alcanzado: true});
  });
});
