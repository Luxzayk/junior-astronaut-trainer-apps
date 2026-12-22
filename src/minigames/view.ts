import type Phaser from 'phaser';
import type { MinigameParams, MinigameResult } from '../core/minigames/types';

export interface MinigameView {
  start(
    host: Phaser.GameObjects.Container,
    params: MinigameParams,
    onResult: (r: MinigameResult) => void,
  ): void;
  update(dtSeg: number): void;
  destroy(): void;
  mostrarPista?(): void;
}
