import { VELOCIDAD_JUGADOR } from '../game/balance';
import { isWalkable, pxATile, tileACentroPx, type PuntoPx } from './map';
import { encontrarCamino, encontrarTileCaminableMasCercano } from './pathfinding';

export function rutaHacia(origen: PuntoPx, destino: PuntoPx): PuntoPx[] {
  const tile = pxATile(destino.x, destino.y);
  const fin = isWalkable(tile.col, tile.fila)
    ? tile
    : encontrarTileCaminableMasCercano(destino.x, destino.y);
  if (!fin) return [];

  const puntos = encontrarCamino(pxATile(origen.x, origen.y), fin)
    .map(p => tileACentroPx(p.col, p.fila));
  if (puntos.length > 1 && Math.hypot(origen.x - puntos[0].x, origen.y - puntos[0].y) < 8) {
    puntos.shift();
  }
  return puntos;
}

export function entradaManual(vx: number, vy: number, dtSeg: number) {
  const magnitud = Math.hypot(vx, vy);
  if (magnitud === 0) return null;
  return {
    dx: (vx / magnitud) * VELOCIDAD_JUGADOR * dtSeg,
    dy: (vy / magnitud) * VELOCIDAD_JUGADOR * dtSeg,
    cancelarRuta: true,
  };
}

// Se vuelve a leer la posición tras cada colisión antes de calcular el siguiente tramo.
export function pasoHacia(posicion: PuntoPx, destino: PuntoPx, disponible: number) {
  const dx = destino.x - posicion.x;
  const dy = destino.y - posicion.y;
  const distancia = Math.hypot(dx, dy);
  if (distancia <= disponible || distancia < 1) {
    return { dx, dy, restante: disponible - distancia, alcanzado: true };
  }
  return {
    dx: (dx / distancia) * disponible,
    dy: (dy / distancia) * disponible,
    restante: 0,
    alcanzado: false,
  };
}
