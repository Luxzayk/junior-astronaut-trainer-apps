import { OrthographicCamera, Plane, Raycaster, Vector2, Vector3 } from 'three';
import { MAP_COLS, MAP_OFFSET_Y, MAP_ROWS, TILE } from '../core/world/grid';
import type { PuntoPx } from '../core/world/map';

export function mundo(p: PuntoPx, altura = 0) {
  return new Vector3(p.x / TILE - MAP_COLS / 2, altura, (p.y - MAP_OFFSET_Y) / TILE - MAP_ROWS / 2);
}

export function logica(p: Vector3): PuntoPx {
  return { x: (p.x + MAP_COLS / 2) * TILE, y: (p.z + MAP_ROWS / 2) * TILE + MAP_OFFSET_Y };
}

const suelo = new Plane(new Vector3(0, 1, 0), 0);
export function tocarSuelo(camara: OrthographicCamera, u: number, v: number) {
  const rayo = new Raycaster();
  rayo.setFromCamera(new Vector2(u * 2 - 1, 1 - v * 2), camara);
  const interseccion = rayo.ray.intersectPlane(suelo, new Vector3());
  return interseccion && logica(interseccion);
}

export function vista(ancho: number, alto: number) {
  const vertical = alto > ancho * 1.25;
  return {
    vertical,
    azimut: (vertical ? 72 : 20) * Math.PI / 180,
    elevacion: (vertical ? 53 : 46) * Math.PI / 180,
    centro: vertical ? new Vector3(0.3, 0, -0.18) : new Vector3(0.24, 0, -0.42),
    unidad: vertical ? Math.max(18.6 / ancho, 22 / alto) : Math.max(25.6 / ancho, 14.4 / alto),
  };
}

export function colocarCamara(camara: OrthographicCamera, ancho: number, alto: number,
  zoom: number, centro: Vector3) {
  const { azimut, elevacion, unidad } = vista(ancho, alto);
  const area = unidad / zoom;
  const w = ancho * area / 2, h = alto * area / 2;
  camara.left = -w;
  camara.right = w;
  camara.top = h;
  camara.bottom = -h;
  camara.position.setFromSphericalCoords(40, Math.PI / 2 - elevacion, azimut).add(centro);
  camara.lookAt(centro);
  camara.updateProjectionMatrix();
  camara.updateMatrixWorld();
}
