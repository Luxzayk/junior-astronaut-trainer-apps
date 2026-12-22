export const MINIGAME_IDS = ['nodos', 'valvulas', 'escudo'] as const;
export type MinigameId = (typeof MINIGAME_IDS)[number];
export type MinigameResult = 'exito' | 'fallo' | 'salida';

export interface MinigameParams {
  pasos: number;
  tiempoLimite: number;
  semilla?: number;
}
