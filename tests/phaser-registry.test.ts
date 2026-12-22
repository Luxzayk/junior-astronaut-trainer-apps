import { expect, it, vi } from 'vitest';
import { MINIGAME_IDS } from '../src/core/minigames/types';
import { MINIGAME_REGISTRY } from '../src/minigames/registry';

vi.mock('phaser', () => ({ default: {} }));

it('ofrece exactamente una fábrica Phaser por cada identificador de dominio', () => {
  expect(Object.keys(MINIGAME_REGISTRY).sort()).toEqual([...MINIGAME_IDS].sort());
  for (const id of MINIGAME_IDS) {
    expect(typeof MINIGAME_REGISTRY[id]).toBe('function');
    expect(MINIGAME_REGISTRY[id]().start).toBeTypeOf('function');
  }
});
