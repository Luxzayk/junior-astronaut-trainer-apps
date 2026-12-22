import { expect, it } from 'vitest';
import { estacionMasCercana } from '../src/core/world/interaction';

it('incluye el radio exacto de 90 px, excluye el exterior y devuelve la última en empate', () => {
  const jugador = { x: 100, y: 100 };
  const estacion = (x: number) => ({ centro: { x, y: 100 } });
  const a = estacion(10);
  const b = estacion(190);
  const c = estacion(112);
  expect(estacionMasCercana(jugador, [])).toBeNull();
  expect(estacionMasCercana(jugador, [estacion(190.001)])).toBeNull();
  expect(estacionMasCercana(jugador, [a, b])).toBe(b);
  expect(estacionMasCercana(jugador, [c, a, b])).toBe(c);
});
