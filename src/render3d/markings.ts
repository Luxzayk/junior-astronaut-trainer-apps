import { BufferGeometry, Color, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, ShapeUtils, Vector2 } from 'three';
import type { SalaId } from '../core/world/map';
import { ACENTO_SALA, COLORES } from '../ui/theme';

type Punto = [number, number];

// Serigrafía plana de la cubierta. Una única malla de color por vértice, sin
// texturas ni transparencias. Las líneas quedan debajo de la ruta y el traje.
export function marcarCubierta(base: Group) {
  const xyz: number[] = [], rgb: number[] = [];
  function insignia(sala: SalaId, x: number, z: number, r: number, forma: Punto[]) {
    const acento = ACENTO_SALA[sala];
    function pintar(puntos: Punto[], color: number, altura: number) {
      const tono = new Color(color);
      const contorno = puntos.map(([u, v]) => new Vector2(u, v));
      for (const indices of ShapeUtils.triangulateShape(contorno, [])) {
        for (const i of indices.reverse()) {
          xyz.push(x + r * puntos[i][0], altura, z + r * puntos[i][1]);
          rgb.push(tono.r, tono.g, tono.b);
        }
      }
    }
    const polar = (i: number, factor: number): Punto =>
      [Math.cos(i * Math.PI / 12) * factor, Math.sin(i * Math.PI / 12) * factor];
    pintar(Array.from({ length: 24 }, (_, i) => polar(i, 0.85)), 0x394c6d, 0.009);
    for (let i = 0; i < 24; i++) {
      if (i % 6 === 0) continue;
      pintar([polar(i, 1), polar(i, 0.93), polar(i + 1, 0.93), polar(i + 1, 1)], acento, 0.011);
    }
    pintar(forma, acento, 0.014);
    if (sala === 'invernadero') pintar([[-0.53, 0.6], [0.26, -0.26], [-0.4, 0.62]], 0x394c6d, 0.018);
    if (sala === 'escudos') pintar([[-0.05, -0.34], [0.05, -0.34], [0.05, 0.34], [-0.05, 0.34]], 0x394c6d, 0.018);
    if (sala === 'tanque') pintar([[-0.29, 0], [-0.21, 0.25], [-0.01, 0.41], [-0.25, 0.36], [-0.36, 0.17]], COLORES.focoMenu, 0.018);
  }
  insignia('energia', -6.31, 0.61, 0.91, [
    [0.23,-0.72],[-0.48,0.1],[-0.08,0.1],[-0.24,0.72],[0.48,-0.14],[0.09,-0.14],
  ]);
  insignia('tanque', 6.78, -3.31, 0.88, [
    [0,-0.68],[0.37,-0.12],[0.48,0.16],[0.39,0.42],[0.17,0.57],[-0.17,0.57],[-0.39,0.42],[-0.48,0.16],[-0.37,-0.12],
  ]);
  insignia('escudos', 0.56, -3.32, 0.84, [
    [0,-0.63],[0.51,-0.41],[0.48,0.15],[0.32,0.43],[0,0.67],[-0.32,0.43],[-0.48,0.15],[-0.51,-0.41],
  ]);
  insignia('invernadero', 6.26, 0.62, 0.9, [
    [0.51,-0.56],[0.46,0.08],[0.33,0.37],[0,0.52],[-0.35,0.46],[-0.47,0.19],[-0.39,-0.17],[-0.04,-0.41],
  ]);
  insignia('refugio', 0.89, 4.09, 0.66, [
    [-0.2,-0.6],[0.2,-0.6],[0.2,-0.2],[0.6,-0.2],[0.6,0.2],[0.2,0.2],[0.2,0.6],[-0.2,0.6],[-0.2,0.2],[-0.6,0.2],[-0.6,-0.2],[-0.2,-0.2],
  ]);
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(xyz, 3));
  geo.setAttribute('color', new Float32BufferAttribute(rgb, 3));
  base.add(new Mesh(geo, new MeshBasicMaterial({ vertexColors: true })));
}
