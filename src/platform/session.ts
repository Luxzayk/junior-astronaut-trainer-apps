// Instancias del cliente Phaser. Las simulaciones crean su propio motor sin persistencia.
import { LocalProvider } from '../core/data/eventosLoader';
import { GameStateManager } from '../core/game/state';
import { TutorialManager } from '../core/game/tutorial';
import { getAjustes, updateAjustes } from './settings';

const eventosCliente = new LocalProvider(undefined, mensaje => console.warn(mensaje));
export const gameState = new GameStateManager(eventosCliente, {
  ultimaSemana: () => getAjustes().ultimaSemana,
  alElegirSemana: ultimaSemana => updateAjustes({ ultimaSemana }),
});

export function crearTutorialCliente(): TutorialManager {
  return new TutorialManager(() => updateAjustes({ tutorialVisto: true }), getAjustes);
}

export const tutorialManager = crearTutorialCliente();
