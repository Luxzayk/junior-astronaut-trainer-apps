import {
  BoxGeometry, BufferGeometry, CircleGeometry, Color, CylinderGeometry, DodecahedronGeometry,
  Float32BufferAttribute, Group, InstancedMesh, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  Object3D, PlaneGeometry, SphereGeometry, Vector3,
} from 'three';
import { crearFlujo } from '../core/random';
import { MAP_COLS, MAP_ROWS } from '../core/world/grid';
import { CRATERES_DECORATIVOS, isWalkable, obtenerSalaEnTile, SALAS } from '../core/world/map';
import { estaciones } from '../platform/navigation';
import { ACENTO_SALA, COLORES } from '../ui/theme';
import { mundo } from './camera';
import { instalarModulos } from './modules';
import { marcarCubierta } from './markings';

// Las piezas estáticas comparten una geometría y una llamada de dibujo por familia.
function piezas(base: Group) {
  // Oclusión de contacto en la cara interior de las paredes. El alfa se
  // interpola desde el zócalo hasta el suelo, en un único lote sin texturas.
  const borde = new PlaneGeometry().rotateX(-Math.PI / 2);
  borde.setAttribute('color', new Float32BufferAttribute([
    1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0.65, 1, 1, 1, 0.65,
  ], 4));
  const formas = {
    borde,
    bloque: new BoxGeometry(), luz: new BoxGeometry(), roca: new DodecahedronGeometry(1, 0),
    disco: new CylinderGeometry(1, 1, 1, 12), anillo: new CylinderGeometry(1, 1, 1, 24),
    foco: new CylinderGeometry(1, 1, 1, 12),
    bisel: new CylinderGeometry(0.73, 1, 1, 12),
    tubo: new CylinderGeometry(1, 1, 1, 7),
    tapa: new SphereGeometry(1, 12, 4, 0, 2 * Math.PI, 0, Math.PI / 2),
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
      const material = tipo === 'borde'
        ? new MeshBasicMaterial({ transparent: true, depthWrite: false, vertexColors: true })
        : tipo === 'sombra'
        ? new MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: 0.46 })
        : tipo === 'luz' || tipo === 'foco' ? new MeshBasicMaterial() : mate;
      const malla = new InstancedMesh(formas[tipo], material, lista.length);
      lista.forEach(({ pieza, color }, i) => {
        pieza.updateMatrix();
        malla.setMatrixAt(i, pieza.matrix);
        malla.setColorAt(i, new Color(color));
      });
      malla.name = tipo;
      if (tipo === 'luz' || tipo === 'foco') {
        malla.userData.canales = lista.map(({ pieza }) => pieza.name);
      }
      base.add(malla);
    }
  }
  return { poner, terminar };
}

export type Poner = ReturnType<typeof piezas>['poner'];

function terreno(base: Group, poner: Poner, semilla: number) {
  const azar = crearFlujo(semilla, 'suelo');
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
      redondear(Math.sin(angulo)) * (6.65 + azar() * 0.72 + (i > n / 2 ? 0.5 : 0))];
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
      const tono = lateral ? (paso === 8 ? 0x353d63 : 0x222648) : 0x606788;
      cara(borde[i], nuevo[j], nuevo[i], tono);
      if (paso > 1) cara(borde[i], borde[j], nuevo[j], tono);
    }
    borde = nuevo;
  }

  const impactos = CRATERES_DECORATIVOS.map(c => {
    const { x, z } = mundo(c);
    return { x, z, r: c.radio / 44 };
  });
  // Los secundarios comparten la semilla del relieve, nunca la de la simulación.
  for (let i = 0; i < 45; i++) {
    const x = azar() * 21 - 10.5, z = azar() * 12 - 6, r = 0.12 + azar() * 0.23;
    if ((Math.abs(x) / 10.6) ** 3 + (Math.abs(z) / 6) ** 3 > 1) continue;
    if (isWalkable(Math.floor(x + MAP_COLS / 2), Math.floor(z + MAP_ROWS / 2))) continue;
    if (impactos.every(p => Math.hypot(p.x - x, p.z - z) > (p.r + r) * 1.45)) impactos.push({ x, z, r });
  }
  for (const p of impactos) {
    const r = p.r;
    const borde = Array.from({ length: 12 }, (_, i) => {
      const a = i * Math.PI / 6;
      const d = (0.9 + azar() * 0.2) * r;
      const vert = (s: number, h: number) => punto(p.x + Math.cos(a) * d * s, p.z + Math.sin(a) * d * s, h);
      return [vert(1.34, -0.61), vert(1, -0.42 + (0.08 + azar() * 0.09) * r), vert(0.7, -0.46)];
    });
    borde.forEach(([a, b, c], i) => {
      const [d, e, f] = borde[(i + 1) % borde.length];
      cara(a, b, d, 0x858aab); cara(b, e, d, 0x858aab);
      cara(b, c, e, 0x464966); cara(c, f, e, 0x464966);
      cara(c, punto(p.x, p.z, -0.47), f, 0x323858);
    });
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(vertices, 3));
  geo.setAttribute('color', new Float32BufferAttribute(colores, 3));
  geo.computeVertexNormals();
  base.add(new Mesh(geo, new MeshStandardMaterial({ flatShading: true, vertexColors: true })));

  for (let i = 0; i < 490; i++) {
    const x = azar() * 22.6 - 11.3, z = azar() * 13 - 6.5;
    if ((Math.abs(x) / 11.3) ** 3 + (Math.abs(z) / 6.5) ** 3 > 1) continue;
    const ocupado = [-0.45, 0.45].some(dx => [-0.45, 0.45].some(dz =>
      isWalkable(Math.floor(x + dx + MAP_COLS / 2), Math.floor(z + dz + MAP_ROWS / 2))));
    const bajoVehiculo = Math.abs(x + 5.36) < 1.28 && Math.abs(z - 2.89) < 1.04;
    if (ocupado || bajoVehiculo || impactos.some(c => Math.hypot(x - c.x, z - c.z) < c.r * 1.23)) continue;
    const r = 0.045 + azar() ** 4 * 0.32;
    const roca = poner('roca', azar() > 0.4 ? 0x7b8499 : 0x424b66, x, -0.48, z, r, r * 0.9, r * 0.85, azar() * 6);
    roca.rotation.z = azar();
    poner('sombra', COLORES.sombra, x + 0.4 * r, -0.47, z + 0.3 * r, r * 1.32, 1, r);
  }
}

export function construirBase(semilla = 2026) {
  const base = new Group();
  const { poner, terminar } = piezas(base);
  terreno(base, poner, semilla);
  const oscuro = 0x27314c, acero = 0x62708c, claro = 0xced8e7;
  for (let fila = 0; fila < MAP_ROWS; fila++) {
    for (let col = 0; col < MAP_COLS; col++) {
      if (!isWalkable(col, fila)) continue;
      const x = col + 0.5 - MAP_COLS / 2, z = fila + 0.5 - MAP_ROWS / 2;
      const sala = obtenerSalaEnTile(col, fila);
      const acento = sala ? ACENTO_SALA[sala.id] : COLORES.aire;
      poner('bloque', oscuro, x, -0.38, z, 1, 0.7, 1);
      poner('bloque', sala ? 0x798ea9 : 0x526381, x, -0.055, z, 0.98, 0.11, 0.98);
      // Juntas enrasadas en la cubierta y marcas de paso en las entradas.
      if (sala) {
        for (const signo of [-1, 1]) {
          poner('bloque', acero, x + signo * 0.41, 0.002, z + signo * 0.41, 0.05, 0.008, 0.05);
        }
      } else {
        const giro = fila === 5 || fila === 6 ? 0 : Math.PI / 2;
        for (const i of [-1, 0, 1]) {
          poner('bloque', oscuro, x + Math.cos(giro) * i * 0.21, 0.002, z + Math.sin(giro) * i * 0.21,
            0.055, 0.006, 0.62, giro);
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
        const ancho = sala ? 0.48 : 0.3;
        poner('borde', COLORES.sombra, bx - dx * ancho / 2, 0.007, bz - dz * ancho / 2,
          1, 1, ancho, Math.atan2(dx, dz));
        poner('bloque', acero, bx, h / 2 - 0.28, bz, 0.996, h + 0.52, 0.22, angulo);
        poner('bloque', claro, bx, h - 0.07, bz, 0.966, 0.17, 0.29, angulo);
        poner('bloque', oscuro, bx, h + 0.016, bz, 0.85, 0.012, 0.16, angulo);
        poner('luz', acento, bx, h + 0.026, bz, 0.77, 0.012, 0.086, angulo).name = sala?.id ?? 'pasillo';
        poner('bloque', claro, bx + dx * 0.13, -0.16, bz + dz * 0.13, 0.17, 0.54, 0.08, angulo);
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
      poner('luz', acento, x, 0.55, z, 0.26, 0.04, 0.26).name = sala.id;
    }
  }

  for (const estacion of estaciones) {
    const { x, z } = mundo(estacion.centro);
    const acento = ACENTO_SALA[estacion.id];
    poner('sombra', oscuro, x + 0.06, 0.005, z + 0.06, 0.53, 1, 0.53);
    poner('disco', oscuro, x, 0.06, z, 0.47, 0.115, 0.47);
    poner('disco', acento, x, 0.128, z, 0.39, 0.038, 0.39);
    poner('disco', oscuro, x, 0.152, z, 0.3, 0.02, 0.3);
    poner('foco', acento, x, 0.165, z, 0.16, 0.02, 0.16).name = estacion.id;
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      poner('luz', acento, x + 0.55 * Math.sin(a), 0.012, z + 0.55 * Math.cos(a), 0.26, 0.01, 0.05, a).name = estacion.id;
    }
  }
  instalarModulos(base, poner);
  marcarCubierta(base);
  terminar();
  return base;
}
