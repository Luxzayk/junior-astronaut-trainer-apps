import {
  BoxGeometry, BufferGeometry, CircleGeometry, Color, CylinderGeometry, DodecahedronGeometry,
  Float32BufferAttribute, Group, InstancedMesh, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  Object3D, Vector3,
} from 'three';
import { crearFlujo } from '../core/random';
import { MAP_COLS, MAP_ROWS } from '../core/world/grid';
import { CRATERES_DECORATIVOS, isWalkable, obtenerSalaEnTile, SALAS } from '../core/world/map';
import { estaciones } from '../platform/navigation';
import { ACENTO_SALA, COLORES } from '../ui/theme';
import { mundo } from './camera';

// Las piezas estáticas comparten una geometría y una llamada de dibujo por familia.
function piezas(base: Group) {
  const formas = {
    bloque: new BoxGeometry(), luz: new BoxGeometry(), roca: new DodecahedronGeometry(1, 0),
    disco: new CylinderGeometry(1, 1, 1, 12), anillo: new CylinderGeometry(1, 1, 1, 24),
    sombra: new CircleGeometry(1, 16).rotateX(-Math.PI / 2),
  };
  type Tipo = keyof typeof formas;
  const lotes = new Map<Tipo, { pieza: Object3D; color: number }[]>();
  function poner(tipo: Tipo, color: number, x: number, y: number, z: number,
    w: number, h: number, d: number, angulo = 0) {
    const pieza = new Object3D();
    pieza.position.set(x, y, z);
    pieza.scale.set(w, h, d);
    pieza.rotation.y = angulo;
    if (!lotes.has(tipo)) lotes.set(tipo, []);
    lotes.get(tipo)!.push({ pieza, color });
    return pieza;
  }
  function terminar() {
    const mate = new MeshStandardMaterial({ flatShading: true, roughness: 0.9 });
    for (const [tipo, lista] of lotes) {
      const material = tipo === 'sombra'
        ? new MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: 0.38 })
        : tipo === 'luz' ? new MeshBasicMaterial() : mate;
      const malla = new InstancedMesh(formas[tipo], material, lista.length);
      lista.forEach(({ pieza, color }, i) => {
        pieza.updateMatrix();
        malla.setMatrixAt(i, pieza.matrix);
        malla.setColorAt(i, new Color(color));
      });
      base.add(malla);
    }
  }
  return { poner, terminar };
}

type Poner = ReturnType<typeof piezas>['poner'];

function terreno(base: Group, poner: Poner) {
  const azar = crearFlujo(2026, 'suelo');
  const vertices: number[] = [], colores: number[] = [];
  const punto = (x: number, z: number, y: number) => new Vector3(x, y, z);
  function cara(a: Vector3, b: Vector3, c: Vector3, tono: number) {
    const color = new Color(tono).multiplyScalar(0.84 + azar() * 0.24);
    for (const p of [a, b, c]) {
      vertices.push(p.x, p.y, p.z);
      colores.push(color.r, color.g, color.b);
    }
  }
  // Plataforma de regolito con arista irregular y estratos laterales.
  const n = 64;
  let borde: Vector3[] = Array(n).fill(punto(0, 0, -0.51));
  const perfil = Array.from({ length: n }, (_, i) => {
    const angulo = Math.PI * 2 * i / n;
    const redondear = (v: number) => Math.sign(v) * Math.pow(Math.abs(v), 0.68);
    return [redondear(Math.cos(angulo)) * (11.65 + azar() * 0.72),
      redondear(Math.sin(angulo)) * (6.65 + azar() * 0.72)];
  });
  for (let paso = 1; paso <= 9; paso++) {
    const lateral = paso > 7;
    const escala = lateral ? (paso === 8 ? 0.98 : 0.93) : paso / 7;
    const nuevo = perfil.map(([x, z]) => {
      const ruido = paso < 7 ? 0.6 : 0.12;
      const altura = lateral ? (paso === 8 ? -1.13 : -1.85) - azar() * 0.4
        : -0.53 + (azar() - 0.5) * (paso >= 6 ? 0.4 : 0.09);
      return punto(x * escala + (azar() - 0.5) * ruido, z * escala + (azar() - 0.5) * ruido, altura);
    });
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const tono = lateral ? (paso === 8 ? 0x303852 : 0x202740) : 0x505977;
      cara(borde[i], nuevo[j], nuevo[i], tono);
      if (paso > 1) cara(borde[i], borde[j], nuevo[j], tono);
    }
    borde = nuevo;
  }

  for (const { x, y, radio } of CRATERES_DECORATIVOS) {
    const p = mundo({ x, y });
    const r = radio / 44;
    const borde = Array.from({ length: 12 }, (_, i) => {
      const a = i * Math.PI / 6;
      const d = (0.9 + azar() * 0.2) * r;
      const vert = (s: number, h: number) => punto(p.x + Math.cos(a) * d * s, p.z + Math.sin(a) * d * s, h);
      return [vert(1.27, -0.6), vert(1, -0.34 + azar() * 0.07), vert(0.74, -0.45)];
    });
    borde.forEach(([a, b, c], i) => {
      const [d, e, f] = borde[(i + 1) % borde.length];
      cara(a, b, d, 0x68708a); cara(b, e, d, 0x68708a);
      cara(b, c, e, 0x3f4767); cara(c, f, e, 0x3f4767);
      cara(c, punto(p.x, p.z, -0.47), f, 0x323952);
    });
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(vertices, 3));
  geo.setAttribute('color', new Float32BufferAttribute(colores, 3));
  geo.computeVertexNormals();
  base.add(new Mesh(geo, new MeshStandardMaterial({ flatShading: true, vertexColors: true })));

  for (let i = 0; i < 360; i++) {
    const x = azar() * 22.6 - 11.3, z = azar() * 13 - 6.5;
    if ((Math.abs(x) / 11.3) ** 3 + (Math.abs(z) / 6.5) ** 3 > 1) continue;
    const ocupado = [-0.45, 0.45].some(dx => [-0.45, 0.45].some(dz =>
      isWalkable(Math.floor(x + dx + MAP_COLS / 2), Math.floor(z + dz + MAP_ROWS / 2))));
    if (ocupado || CRATERES_DECORATIVOS.some(c => {
      const centro = mundo(c);
      return Math.hypot(x - centro.x, z - centro.z) < c.radio / 36;
    })) continue;
    const r = 0.045 + azar() ** 4 * 0.32;
    const roca = poner('roca', azar() > 0.4 ? 0x7b8499 : 0x424b66, x, -0.48, z, r, r * 0.9, r * 0.85, azar() * 6);
    roca.rotation.z = azar();
    poner('sombra', COLORES.sombra, x + 0.4 * r, -0.47, z + 0.3 * r, r * 1.32, 1, r);
  }
}

export function construirBase() {
  const base = new Group();
  const { poner, terminar } = piezas(base);
  terreno(base, poner);
  const oscuro = 0x27314c, acero = 0x62708c, claro = 0xced8e7;
  for (let fila = 0; fila < MAP_ROWS; fila++) {
    for (let col = 0; col < MAP_COLS; col++) {
      if (!isWalkable(col, fila)) continue;
      const x = col + 0.5 - MAP_COLS / 2, z = fila + 0.5 - MAP_ROWS / 2;
      const sala = obtenerSalaEnTile(col, fila);
      const acento = sala ? ACENTO_SALA[sala.id] : COLORES.aire;
      poner('bloque', oscuro, x, -0.38, z, 1, 0.7, 1);
      poner('bloque', sala ? 0x94a3be : acero, x, -0.055, z, 0.986, 0.11, 0.986);
      // Juntas enrasadas en la cubierta y marcas de paso en las entradas.
      if (sala) {
        for (const signo of [-1, 1]) {
          poner('bloque', acero, x + signo * 0.41, 0.002, z + signo * 0.41, 0.05, 0.008, 0.05);
        }
      }
      for (const [dx, dz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
        if (isWalkable(col + dx, fila + dz)) {
          if (sala && !obtenerSalaEnTile(col + dx, fila + dz)) {
            for (let r = -1; r <= 1; r++) {
              poner('luz', acento, x + dx * 0.4 + dz * r * 0.28, 0.004, z + dz * 0.4 + dx * r * 0.28,
                0.17, 0.012, 0.075, dx ? Math.PI / 2 : 0);
            }
          }
          continue;
        }
        const angulo = dx ? Math.PI / 2 : 0;
        const bx = x + dx * 0.5, bz = z + dz * 0.5;
        const h = !sala ? 0.12 : (dz > 0 || dx > 0) ? 0.23 : 0.59;
        poner('bloque', acero, bx, h / 2 - 0.28, bz, 0.996, h + 0.52, 0.22, angulo);
        poner('bloque', claro, bx, h - 0.07, bz, 0.97, 0.15, 0.25, angulo);
        poner('luz', acento, bx, h + 0.009, bz, 0.79, 0.012, 0.058, angulo);
        poner('bloque', oscuro, bx + dx * 0.115, -0.16, bz + dz * 0.115, 0.83, 0.18, 0.035, angulo);
        poner('bloque', 0x242b45, bx + 0.14, -0.46, bz - 0.08, 1, 0.036, 0.62, angulo);
      }
    }
  }

  for (const sala of SALAS) {
    const acento = ACENTO_SALA[sala.id];
    const x0 = sala.colInicio - MAP_COLS / 2, x1 = sala.colFin + 1 - MAP_COLS / 2;
    const z0 = sala.filaInicio - MAP_ROWS / 2, z1 = sala.filaFin + 1 - MAP_ROWS / 2;
    for (const x of [x0, x1]) for (const z of [z0, z1]) {
      poner('bloque', oscuro, x, 0.028, z, 0.36, 1, 0.36);
      poner('bloque', claro, x, 0.41, z, 0.39, 0.26, 0.39);
      poner('luz', acento, x, 0.55, z, 0.26, 0.04, 0.26);
    }
    // Un bloque de servicio contra la pared. La superficie transitable no cambia.
    const cx = x1 - 0.78;
    for (let i = 0; i < 2; i++) {
      const x = cx - i * 0.55;
      poner('bloque', oscuro, x, 0.29, z0 - 0.02, 0.53, 0.57, 0.48);
      poner('bloque', claro, x, 0.61, z0 - 0.02, 0.51, 0.14, 0.46);
      poner('luz', acento, x, 0.45, z0 + 0.225, 0.3, 0.07, 0.025);
      for (let j = 0; j < 3; j++) poner('bloque', acero, x, 0.69, z0 - 0.115 + 0.085 * j, 0.32, 0.016, 0.045);
    }
  }

  for (const estacion of estaciones) {
    const { x, z } = mundo(estacion.centro);
    const acento = ACENTO_SALA[estacion.id];
    poner('sombra', oscuro, x + 0.06, 0.005, z + 0.06, 0.53, 1, 0.53);
    poner('disco', oscuro, x, 0.06, z, 0.47, 0.115, 0.47);
    poner('disco', acento, x, 0.128, z, 0.39, 0.038, 0.39);
    poner('disco', oscuro, x, 0.152, z, 0.3, 0.02, 0.3);
    poner('anillo', acento, x, 0.165, z, 0.16, 0.02, 0.16);
  }
  terminar();
  return base;
}
