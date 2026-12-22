import { VELOCIDAD_JUGADOR } from '../core/game/balance';
import {
  ESTACIONES, POSICION_INICIAL_TILE, resolverMovimientoConColision,
  tileACentroPx, type PuntoPx,
} from '../core/world/map';
import { entradaManual, pasoHacia, rutaHacia } from '../core/world/movement';
import { estacionMasCercana } from '../core/world/interaction';

export const estaciones = ESTACIONES.map(e => ({
  id: e.id,
  centro: tileACentroPx(e.tile.col, e.tile.fila),
}));

export class Navegacion {
  posicion = tileACentroPx(POSICION_INICIAL_TILE.col, POSICION_INICIAL_TILE.fila);
  ruta: PuntoPx[] = [];

  get cercana() {
    return estacionMasCercana(this.posicion, estaciones);
  }

  ir(destino: PuntoPx) {
    this.ruta = rutaHacia(this.posicion, destino);
  }

  avanzar(dt: number, x: number, y: number) {
    const origen = this.posicion;
    const manual = entradaManual(x, y, dt);
    if (manual) {
      this.ruta = [];
      this.mover(manual.dx, manual.dy);
    } else {
      let restante = VELOCIDAD_JUGADOR * dt;
      while (restante > 0 && this.ruta.length) {
        const paso = pasoHacia(this.posicion, this.ruta[0], restante);
        this.mover(paso.dx, paso.dy);
        if (paso.alcanzado) this.ruta.shift();
        restante = paso.restante;
      }
    }
    return { dx: this.posicion.x - origen.x, dy: this.posicion.y - origen.y };
  }

  private mover(dx: number, dy: number) {
    this.posicion = resolverMovimientoConColision(this.posicion.x, this.posicion.y, dx, dy);
  }
}
