import { describe, expect, it } from 'vitest';
import { simularSemana, type OpcionesSimulacionSemana, type PoliticaSimulacion } from '../src/core/game/simulation';
import baseline from './fixtures/parity/da031f6.json';

function comparar(actual: unknown, esperado: unknown, ruta = 'resultado'): void {
  if (typeof esperado === 'number' && /\.(minimos|finales)(Semana)?\.(aire|energia|escudo)$/.test(ruta)) {
    expect(typeof actual, ruta).toBe('number');
    expect(Math.abs(Number(actual) - esperado), ruta).toBeLessThanOrEqual(1e-8);
  } else if (esperado !== null && typeof esperado === 'object') {
    expect(actual, ruta).not.toBeNull();
    expect(typeof actual, ruta).toBe('object');
    expect(Array.isArray(actual), ruta).toBe(Array.isArray(esperado));
    const registro = actual as Record<string, unknown>;
    expect(Object.keys(registro).sort(), ruta).toEqual(Object.keys(esperado).sort());
    for (const [clave, valor] of Object.entries(esperado)) {
      comparar(registro[clave], valor, ruta + '.' + clave);
    }
  } else {
    expect(actual, ruta).toBe(esperado);
  }
}

describe('Paridad con el cliente original ' + baseline.commit.slice(0, 7), () => {
  it('mantiene la matriz completa de políticas y escenarios', () => {
    expect(baseline.commit).toBe('da031f67b897f2580f09a261ad96a6d0aa3fbe00');
    expect(baseline.cases).toHaveLength(21);
    expect(new Set(baseline.cases.map(c => JSON.stringify([c.politica, c.opciones]))).size).toBe(21);
  });

  for (const { politica, opciones, esperado } of baseline.cases) {
    it(politica + ' ' + JSON.stringify(opciones), () => {
      const resultado = simularSemana(politica as PoliticaSimulacion, opciones as OpcionesSimulacionSemana);
      comparar(resultado, esperado);
    });
  }
});
