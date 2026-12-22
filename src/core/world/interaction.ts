import { RADIO_INTERACCION } from '../game/balance';
import type { PuntoPx } from './map';

export function estacionMasCercana<T extends { centro: PuntoPx }>(
  jugador: PuntoPx,
  estaciones: readonly T[],
): T | null {
  let candidata: T | null = null;
  let radio = RADIO_INTERACCION;
  for (const estacion of estaciones) {
    const dx = jugador.x - estacion.centro.x;
    const dy = jugador.y - estacion.centro.y;
    const distancia = Math.sqrt(dx * dx + dy * dy);
    // El cliente original da prioridad a la última estación en caso de empate.
    if (distancia <= radio) {
      candidata = estacion;
      radio = distancia;
    }
  }
  return candidata;
}
