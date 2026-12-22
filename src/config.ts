// Adaptador del cliente Phaser para las dimensiones y las opciones de arranque.
export { TILE, MAP_COLS, MAP_ROWS, MAP_OFFSET_Y, MAP_OFFSET_Y as HUD_H } from './core/world/grid';
export { isDebugEnabled, isDemoEnabled, isPerfEnabled } from './platform/flags';

export const GAME_WIDTH = 1280;
export const GAME_HEIGHT = 720;

export const SCENE_KEYS = {
  boot: 'BootScene',
  menu: 'MenuScene',
  semanas: 'SemanaScene',
  fuentes: 'FuentesScene',
  glosario: 'GlosarioScene',
  ajustes: 'AjustesScene',
  base: 'BaseScene',
  hud: 'HUDScene',
  minigame: 'MinigameScene',
  choice: 'ChoiceScene',
  event: 'EventScene',
  apagon: 'ApagonScene',
  overlay: 'OverlayScene',
  tutorial: 'TutorialScene',
  creditos: 'CreditosScene',
  informe: 'InformeScene',
} as const;
