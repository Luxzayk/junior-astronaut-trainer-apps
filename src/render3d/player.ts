import {
  BoxGeometry, CapsuleGeometry, CircleGeometry, Group, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, RingGeometry, SphereGeometry,
} from 'three';
import { COLORES } from '../ui/theme';

export function crearAstronauta() {
  const grupo = new Group(), traje = new Group();
  const blanco = new MeshStandardMaterial({ color: COLORES.astronautaTraje, flatShading: true });
  const oscuro = new MeshStandardMaterial({ color: COLORES.astronautaVisor, flatShading: true });
  const naranja = new MeshStandardMaterial({ color: COLORES.refugio, flatShading: true });
  const brillo = new MeshBasicMaterial({ color: COLORES.astronautaReflejo });
  const casco = new SphereGeometry(1, 14, 10);
  const caja = new BoxGeometry();
  const capsula = new CapsuleGeometry(0.255, 0.22, 3, 10);
  function parte(geo: typeof caja | typeof casco | typeof capsula, material: typeof blanco | typeof brillo,
    x: number, y: number, z: number, w = 1, h = 1, d = 1) {
    const m = new Mesh(geo, material);
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    traje.add(m);
    return m;
  }
  parte(capsula, blanco, 0, 0.49, 0);
  parte(caja, naranja, 0, 0.55, -0.23, 0.59, 0.53, 0.26);
  parte(casco, blanco, 0, 0.93, 0, 0.405, 0.39, 0.395);
  parte(casco, oscuro, 0, 0.99, 0.19, 0.355, 0.29, 0.28).rotation.x = -0.24;
  parte(casco, brillo, -0.13, 1.185, 0.36, 0.09, 0.029, 0.035).rotation.z = 0.3;
  for (const signo of [-1, 1]) {
    parte(caja, oscuro, signo * 0.15, 0.095, 0.045, 0.22, 0.19, 0.31);
    parte(casco, blanco, signo * 0.293, 0.44, 0.025, 0.125, 0.215, 0.13);
    parte(caja, naranja, signo * 0.39, 0.94, 0, 0.068, 0.22, 0.2);
  }
  const sombra = new Mesh(new CircleGeometry(0.44, 24),
    new MeshBasicMaterial({ color: COLORES.sombra, transparent: true, opacity: 0.53 }));
  const aro = new Mesh(new RingGeometry(0.47, 0.51, 36), new MeshBasicMaterial({ color: COLORES.ok }));
  aro.rotation.x = sombra.rotation.x = -Math.PI / 2;
  aro.position.y = 0.016;
  sombra.position.set(0.05, 0.01, 0.045);
  traje.rotation.y = 0.35;
  grupo.add(sombra, aro, traje);
  return { grupo, traje };
}
