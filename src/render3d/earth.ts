import {
  Color, Float32BufferAttribute, IcosahedronGeometry, Mesh, MeshBasicMaterial, Vector3,
} from 'three';

// Planeta decorativo en el fondo de la cámara. Continentes estilizados,
// bandas de nubes y terminador se calculan por cara, sin mapas de imagen.
export function crearPlaneta() {
  const geo = new IcosahedronGeometry(1, 8);
  const posiciones = geo.getAttribute('position');
  const colores: number[] = [];
  const luz = new Vector3(-0.76, 0.57, 0.29).normalize();
  const centro = new Vector3(), v = new Vector3();
  for (let i = 0; i < posiciones.count; i += 3) {
    centro.set(0, 0, 0);
    for (let j = 0; j < 3; j++) centro.add(v.fromBufferAttribute(posiciones, i + j));
    const { x, y, z } = centro.normalize();
    const latitud = y + x * 0.28;
    const tierra = Math.sin(x * 6 + y * 3) + Math.cos(y * 9 - z * 6) + 0.55 * Math.sin(z * 17 - x * 11);
    const nubes = Math.sin(19 * latitud + Math.cos(x * 5)) + 0.6 * Math.cos(z * 17 - y * 11);
    const color = new Color(Math.abs(latitud) > 0.92 || nubes > 1.16 ? 0xc5f4ff
      : tierra > 0.56 ? 0x4bc7bc : tierra > 0.28 ? 0x32a4db : 0x2861ca);
    color.multiplyScalar(Math.max(0.065, centro.dot(luz) + 0.19));
    color.lerp(new Color(0x8ee8ff), Math.max(0, 0.47 - z) * 1.25);
    for (let j = 0; j < 3; j++) colores.push(color.r, color.g, color.b);
  }
  geo.setAttribute('color', new Float32BufferAttribute(colores, 3));
  const esfera = new Mesh(geo, new MeshBasicMaterial({ vertexColors: true }));
  esfera.name = 'planeta';
  return esfera;
}
