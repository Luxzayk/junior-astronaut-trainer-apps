import {
  BoxGeometry, BufferGeometry, CircleGeometry, Color, CylinderGeometry, Float32BufferAttribute,
  Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, RingGeometry, SphereGeometry, Vector3,
} from 'three';
import { COLORES } from '../ui/theme';

const blanco = COLORES.astronautaTraje, hielo = COLORES.astronautaSombraTraje;
const naranja = COLORES.refugio, tinta = 0x182742, visor = 0x113258;

// Un lote por articulación. Las piezas de cada lote comparten un solo material
// y su origen local coincide con el pivote de la futura animación.
export function crearAstronauta() {
  const grupo = new Group(), traje = new Group();
  const mate = new MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.81 });
  const formas = {
    caja: new BoxGeometry(), bola: new SphereGeometry(1, 12, 8),
    disco: new CylinderGeometry(1, 1, 1, 10),
  };
  const punto = new Vector3(), pieza = new Object3D();
  const vertices: number[] = [], colores: number[] = [];
  function parte(tipo: keyof typeof formas, color: number, x: number, y: number, z: number,
    w: number, h: number, d: number, rx = 0, rz = 0) {
    const geo = formas[tipo];
    const tono = new Color(color);
    pieza.position.set(x, y, z);
    pieza.scale.set(w, h, d);
    pieza.rotation.set(rx, 0, rz);
    pieza.updateMatrix();
    const indices = geo.getIndex()!;
    for (let i = 0; i < indices.count; i++) {
      punto.fromBufferAttribute(geo.getAttribute('position'), indices.getX(i)).applyMatrix4(pieza.matrix);
      vertices.push(punto.x, punto.y, punto.z);
      colores.push(tono.r, tono.g, tono.b);
    }
  }
  function unir(nombre: string, x: number, y: number, z: number) {
    const geo = new BufferGeometry();
    geo.setAttribute('position', new Float32BufferAttribute(vertices, 3));
    geo.setAttribute('color', new Float32BufferAttribute(colores, 3));
    geo.computeVertexNormals();
    vertices.length = colores.length = 0;
    const malla = new Mesh(geo, mate);
    malla.name = nombre;
    malla.position.set(x, y, z);
    traje.add(malla);
    return malla;
  }

  parte('bola', blanco, 0, 0, 0, 0.315, 0.355, 0.255);
  parte('disco', tinta, 0, 0.233, 0, 0.29, 0.095, 0.27);
  parte('disco', tinta, 0, -0.15, 0, 0.29, 0.09, 0.23);
  parte('caja', naranja, 0, -0.15, 0.235, 0.145, 0.095, 0.04);
  parte('caja', tinta, 0, 0.036, 0.239, 0.319, 0.182, 0.067);
  parte('caja', COLORES.aire, -0.045, 0.035, 0.28, 0.145, 0.087, 0.022);
  parte('caja', naranja, 0.085, 0.035, 0.28, 0.053, 0.084, 0.022);
  unir('torso', 0, 0.595, 0);

  parte('caja', tinta, 0, 0, 0, 0.5, 0.56, 0.25);
  parte('caja', naranja, 0, 0.03, -0.123, 0.45, 0.44, 0.09);
  for (const lado of [-1, 1]) {
    parte('disco', hielo, lado * 0.232, 0, 0, 0.071, 0.43, 0.09);
    parte('caja', tinta, 0, lado * 0.061, -0.17, 0.23, 0.048, 0.022);
  }
  unir('mochila', 0, 0.62, -0.26);

  parte('bola', blanco, 0, 0, 0, 0.45, 0.43, 0.43);
  parte('bola', naranja, 0, 0.055, 0.174, 0.425, 0.352, 0.328);
  parte('bola', tinta, 0, 0.071, 0.19, 0.414, 0.335, 0.335);
  parte('bola', visor, 0, 0.091, 0.209, 0.392, 0.309, 0.328);
  parte('bola', COLORES.astronautaReflejo, -0.132, 0.291, 0.428, 0.092, 0.026, 0.046, -0.42, 0.31);
  for (const lado of [-1, 1]) {
    parte('disco', tinta, lado * 0.41, 0, 0, 0.156, 0.095, 0.156, 0, Math.PI / 2);
    parte('disco', naranja, lado * 0.466, 0, 0, 0.114, 0.039, 0.114, 0, Math.PI / 2);
    parte('bola', 0x8bf6ff, lado * 0.125, 0.141, 0.51, 0.033, 0.069, 0.026, -0.19);
  }
  const casco = unir('casco', 0, 1.11, 0);
  casco.rotation.x = -0.27;

  const brazos: Mesh[] = [], piernas: Mesh[] = [];
  for (const lado of [-1, 1]) {
    parte('bola', hielo, 0, -0.11, 0, 0.134, 0.212, 0.137);
    parte('bola', blanco, 0, -0.02, 0, 0.15, 0.145, 0.151);
    parte('disco', naranja, 0, -0.205, 0, 0.127, 0.071, 0.134);
    parte('bola', tinta, 0, -0.31, 0.024, 0.119, 0.126, 0.132);
    const brazo = unir('brazo' + lado, lado * 0.327, 0.682, 0);
    brazo.rotation.z = lado * 0.23;
    brazo.rotation.x = -0.22;
    brazos.push(brazo);

    parte('disco', blanco, 0, -0.16, 0, 0.127, 0.27, 0.13);
    parte('disco', naranja, 0, -0.193, 0, 0.132, 0.067, 0.139);
    parte('caja', tinta, 0, -0.307, 0.041, 0.236, 0.173, 0.306);
    parte('caja', hielo, 0, -0.297, 0.148, 0.235, 0.117, 0.13);
    piernas.push(unir('pierna' + lado, lado * 0.142, 0.397, lado * 0.028));
  }
  Object.values(formas).forEach(geo => geo.dispose());
  const sombra = new Mesh(new CircleGeometry(0.47, 20),
    new MeshBasicMaterial({ color: COLORES.sombra, transparent: true, opacity: 0.54, depthWrite: false }));
  const aro = new Mesh(new RingGeometry(0.5, 0.545, 32), new MeshBasicMaterial({ color: COLORES.ok }));
  aro.rotation.x = sombra.rotation.x = -Math.PI / 2;
  aro.position.y = 0.029;
  sombra.position.set(0.05, 0.024, 0.045);
  traje.rotation.y = 0.35;
  grupo.add(sombra, aro, traje);
  return { grupo, traje, casco, brazos, piernas };
}
