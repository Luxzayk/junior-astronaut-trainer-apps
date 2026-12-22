// Adaptador temporal para T2. Esta escena escucha el mismo motor que el HUD.
// Phaser solo carga al entrar en el primer minijuego y nunca dirige el reloj de la jornada.
import Phaser from 'phaser';
import { MinigameScene } from '../scenes/MinigameScene';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';

export function prepararMinijuegos(parent: HTMLElement, signal: AbortSignal) {
  return new Promise<Phaser.Game>((resolve, reject) => {
    let limitar: number | undefined;
    class EscenaPuente extends MinigameScene {
      override create() {
        super.create();
        window.clearTimeout(limitar);
        resolve(this.game);
      }
    }
    limitar = window.setTimeout(() => {
      juego.destroy(true);
      reject(new Error('MinigameScene'));
    }, 12000);
    const juego = new Phaser.Game({
      type: Phaser.CANVAS, transparent: true, parent,
      width: GAME_WIDTH, height: GAME_HEIGHT,
      scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
      scene: [EscenaPuente], banner: false,
    });
    signal.addEventListener('abort', () => {
      window.clearTimeout(limitar);
      juego.destroy(true);
      reject(signal.reason);
    }, { once: true });
  });
}
