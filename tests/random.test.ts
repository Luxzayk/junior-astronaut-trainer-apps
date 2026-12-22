import { expect, it } from 'vitest';
import { crearFlujo, crearRng, secuencia } from '../src/core/random';
import { GameStateManager } from '../src/core/game/state';
import { generarNivel as escudo } from '../src/core/minigames/escudo';
import { generarNivel as valvulas } from '../src/core/minigames/valvulas';
import { generarPuzzleNodos } from '../src/core/minigames/nodos';

it('respeta cero, truncamiento y respaldo del generador original', () => {
  expect(secuencia(0)()).toBe(1013904223 / 4294967296);
  expect(crearRng(0)()).toBe(1015568748 / 4294967296);
  expect(crearRng(1.9)()).toBe(crearRng(1)());
  expect(crearRng(NaN, () => 0.25)()).toBe(0.25);
});
it('repite los tres tableros con la misma semilla', () => {
  const tableros = (n: number) => [escudo(4, n), valvulas(4, n), generarPuzzleNodos(4, 3, crearRng(n))];
  expect(tableros(2026)).toStrictEqual(tableros(2026));
  expect(tableros(2026)).not.toEqual(tableros(11));
});
it('el consumo visual no altera los recursos iniciales del motor', () => {
  const partida = () => new GameStateManager(undefined, { aleatorio: crearFlujo(42, 'partida') });
  const a = partida();
  const b = partida();
  const visual = crearFlujo(42, 'visual');
  expect(visual()).not.toBe(crearFlujo(42, 'partida')());
  for (let i = 0; i < 10; i++) {
    a.reset();
    for (let j = 0; j < i; j++) visual();
    b.reset();
    expect(a.getSnapshot()).toStrictEqual(b.getSnapshot());
  }
});

it('mantiene las secuencias originales de los minijuegos con semillas límite', () => {
  for (const semilla of [0, 1, -1, 1.9, 2026, 0xffffffff]) {
    let estado = (Math.floor(semilla) >>> 0) || 1;
    const siguiente = crearRng(semilla);
    for (let i = 0; i < 100; i++) {
      estado = (estado * 1664525 + 1013904223) >>> 0;
      expect(siguiente()).toBe(estado / 0x100000000);
    }
  }
});
