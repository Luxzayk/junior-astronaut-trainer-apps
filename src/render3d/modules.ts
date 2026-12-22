import {
  Group, Mesh, MeshBasicMaterial, SphereGeometry, Vector3,
} from 'three';
import { ACENTO_SALA, COLORES } from '../ui/theme';
import type { Poner } from './base';

const blanco = COLORES.astronautaTraje, hielo = COLORES.astronautaSombraTraje;
const tinta = COLORES.panelHud, metal = 0x495c7e, acero = 0x8196b6;
const { energia, tanque, escudos, refugio, invernadero } = ACENTO_SALA;
const medio = Math.PI / 2;
type Punto = [number, number, number];

// Los radios y las posiciones están expresados en casillas. Los equipos
// se apoyan en el exterior de las paredes y no crean obstáculos de juego.
export function instalarModulos(base: Group, poner: Poner) {
  function caja(color: number, x: number, y: number, z: number, w: number, h: number, d: number, giro = 0) {
    return poner('bloque', color, x, y, z, w, h, d, giro);
  }
  function cilindro(color: number, x: number, y: number, z: number, r: number, alto: number) {
    return poner('disco', color, x, y, z, r, alto, r);
  }
  function barra(color: number, a: Punto, b: Punto, radio: number) {
    const u = new Vector3(...a), v = new Vector3(...b);
    const c = u.clone().lerp(v, 0.5);
    const pieza = poner('tubo', color, c.x, c.y, c.z, radio, u.distanceTo(v), radio);
    pieza.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), v.sub(u).normalize());
  }
  function sombra(x: number, z: number, w: number, d: number) {
    poner('sombra', COLORES.sombra, x + w * 0.16, -0.463, z - d * 0.1, w * 1.2, 1, d * 1.15);
  }
  function deposito(x: number, z: number, r: number, alto: number, acento: number) {
    sombra(x, z, r, r);
    cilindro(tinta, x, -0.22, z, r * 1.08, 0.63);
    cilindro(blanco, x, alto / 2, z, r, alto);
    cilindro(acento, x, alto * 0.57, z, r * 1.01, alto * 0.4);
    for (const y of [0.08, alto * 0.81, alto]) cilindro(metal, x, y, z, r * 1.04, 0.08);
    poner('tapa', hielo, x, alto, z, r, r * 0.52, r);
    cilindro(tinta, x, alto + r * 0.52, z, r * 0.36, 0.13);
    poner('foco', acento, x, alto + r * 0.6, z, r * 0.24, 0.09, r * 0.24);
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * 0.4;
      caja(hielo, x + r * Math.sin(a), alto / 2, z + r * Math.cos(a), r * 0.13, alto, 0.055, a);
    }
  }

  function cupula(x: number, y: number, z: number, rx: number, ry: number, rz: number, escudo: boolean) {
    const tono = escudo ? escudos : invernadero;
    const geo = new SphereGeometry(1, escudo ? 12 : 16, escudo ? 3 : 5, 0, 2 * Math.PI, 0, medio);
    const cristal = new Mesh(geo, new MeshBasicMaterial({
      color: tono, transparent: true, opacity: escudo ? 0.13 : 0.21, depthWrite: false,
    }));
    cristal.position.set(x, y, z);
    cristal.scale.set(rx, ry, rz);
    base.add(cristal);
    // Reflejos de la bóveda y arcos de soporte. Solo se dibuja la cara exterior.
    const malla = new Mesh(geo, new MeshBasicMaterial({
      color: escudo ? 0xd9c5ff : 0xaceeff, wireframe: true,
      transparent: true, depthWrite: false, opacity: escudo ? 0.31 : 0.14,
    }));
    malla.position.copy(cristal.position);
    malla.scale.copy(cristal.scale);
    if (escudo) {
      cristal.name = 'campo';
      malla.name = 'reticula';
    }
    base.add(malla);
    const punto = (a: number, b: number): Punto => [
      x + rx * Math.sin(a) * Math.cos(b), y + ry * Math.sin(b), z + rz * Math.cos(a) * Math.cos(b),
    ];
    if (escudo) return;
    for (let i = 0; i < 8; i++) {
      const a = Math.PI * i / 4;
      for (let k = 0; k < 5; k++) barra(hielo, punto(a, k * medio / 5), punto(a, (k + 1) * medio / 5), 0.023);
    }
    cilindro(blanco, x, y + ry, z, 0.21, 0.09);
  }

  function solar(x: number, z: number, ancho: number) {
    const a = 0.44, h = 0.53, alto = ancho * 0.56;
    sombra(x, z, ancho * 0.65, alto * 0.72);
    cilindro(metal, x, -0.05, z, 0.105, 1.05);
    cilindro(tinta, x, -0.31, z, 0.35, 0.35);
    caja(hielo, x, h, z, ancho, 0.1, alto).rotation.x = a;
    for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) {
      const desplazamiento = (j - 1.5) * alto / 4;
      const y = h - desplazamiento * Math.sin(a) + 0.065;
      const pos = z + desplazamiento * Math.cos(a) + 0.026;
      caja((i + j) % 3 ? 0x25478e : 0x3261b4, x + (i - 2.5) * ancho / 6, y, pos,
        ancho / 6 - 0.024, 0.04, alto / 4 - 0.022).rotation.x = a;
    }
  }

  // Energía: dos inductores con aletas, colector y tres alas fotovoltaicas.
  for (const x of [-8.55, -6.32, -4.09]) solar(x, -4.23, 2.06);
  barra(metal, [-8.55, -0.24, -4.23], [-4.09, -0.24, -4.23], 0.075);
  barra(energia, [-6.1, -0.18, -4.23], [-6.1, -0.18, -1], 0.095);
  for (const x of [-7.22, -5.63]) {
    const z = -1.84;
    sombra(x, z, 0.86, 0.86);
    cilindro(tinta, x, 0, z, 0.73, 1.05);
    cilindro(energia, x, 0.85, z, 0.56, 1.13);
    for (let j = 0; j < 4; j++) {
      const y = 0.42 + j * 0.26;
      cilindro(metal, x, y, z, 0.67, 0.13);
      poner('foco', energia, x, y + 0.12, z, 0.58, 0.09, 0.58).name = 'bobina' + j;
    }
    poner('bisel', blanco, x, 1.44, z, 0.71, 0.25, 0.71);
    cilindro(tinta, x, 1.6, z, 0.42, 0.1);
    poner('foco', energia, x, 1.66, z, 0.285, 0.06, 0.285);
    for (const lado of [-1, 1]) caja(hielo, x + lado * 0.61, 0.87, z, 0.13, 1.1, 0.25);
  }

  // Deflector: dos emisores exteriores y campo translúcido sobre el suelo jugable.
  cupula(0, 0.22, -3.5, 2.14, 1.85, 1.68, true);
  for (const x of [-2.36, 2.36]) {
    const z = -3.86;
    sombra(x, z, 0.61, 0.61);
    cilindro(tinta, x, -0.02, z, 0.53, 1.04);
    poner('bisel', hielo, x, 0.62, z, 0.5, 0.36, 0.5);
    cilindro(escudos, x, 1.06, z, 0.27, 0.58);
    poner('foco', escudos, x, 1.28, z, 0.39, 0.17, 0.39).name = 'escudos';
    cilindro(tinta, x, 1.43, z, 0.43, 0.14);
    poner('tapa', escudos, x, 1.51, z, 0.32, 0.3, 0.32);
  }
  for (let i = 0; i < 3; i++) {
    caja(tinta, -1.23 + i * 1.22, 0.59, -5.05, 1.12, 0.45, 0.38);
    poner('luz', escudos, -1.23 + i * 1.22, 0.7, -4.85, 0.91, 0.08, 0.03);
  }

  // Agua: depósito principal con vasos auxiliares y colector de retorno.
  deposito(6.72, -5.84, 0.8, 1.58, tanque);
  for (const x of [5.37, 8.07]) {
    deposito(x, -5.52, 0.44, 1.12, tanque);
    barra(acero, [x, 0.89, -5.52], [6.72, 0.89, -5.84], 0.12);
  }
  for (let i = 0; i < 2; i++) {
    const x = 9.29 + i * 0.36;
    barra(i ? acero : tanque, [x, 0.36, -4.73], [x, 0.36, -2.42], 0.135);
    for (const z of [-4.71, -3.5, -2.44]) {
      barra(tinta, [x, 0.36, z - 0.06], [x, 0.36, z + 0.06], 0.175);
      caja(metal, x, -0.08, z, 0.23, 0.88, 0.18);
    }
  }

  // Hidroponía: bóveda alargada sobre la jardinera, hojas y cilindros de oxígeno.
  const gx = 4.4, gz = -1.5;
  poner('anillo', tinta, gx, 0.04, gz, 1.48, 1.14, 0.5);
  poner('anillo', invernadero, gx, 0.64, gz, 1.46, 0.12, 0.49);
  poner('anillo', metal, gx, 0.73, gz, 1.34, 0.1, 0.47);
  for (let i = 0; i < 5; i++) {
    const x = gx + (i - 2) * 0.48, h = 1.01 + 0.19 * (i % 2);
    cilindro(0x318d72, x, (h + 0.76) / 2, gz, 0.035, h - 0.76);
    for (let j = 0; j < 5; j++) {
      const a = (j + i) * 2.4;
      const hoja = poner('roca', [0x45d783, 0x94f550, 0x23b66f][j % 3],
        x + Math.sin(a) * 0.13, h + (j - 2) * 0.085, gz + Math.cos(a) * 0.13, 0.125, 0.27, 0.105, a);
      hoja.rotation.order = 'YXZ';
      hoja.rotation.x = 1.15 - j * 0.15;
    }
  }
  cupula(gx, 0.78, gz, 1.45, 1.21, 0.49, false);
  for (const z of [-0.47, 0.42, 1.31]) deposito(9.53, z, 0.4, 1.07, invernadero);

  // Comunicaciones: mástil, reflector y receptor sobre un trípode.
  const centro = new Vector3(-3.22, 1.4, -1.43);
  const eje = new Vector3(-0.4, 0.74, 0.54).normalize();
  const lateral = new Vector3(1, 0, 0).cross(eje).normalize();
  const vertical = new Vector3().crossVectors(eje, lateral);
  sombra(centro.x, centro.z, 0.86, 0.8);
  cilindro(tinta, centro.x, -0.08, centro.z, 0.73, 0.95);
  poner('bisel', blanco, centro.x, 0.49, centro.z, 0.65, 0.28, 0.65);
  cilindro(metal, centro.x, 0.88, centro.z, 0.21, 0.66);
  const plato = poner('tapa', blanco, centro.x, centro.y, centro.z, 1.03, 0.32, 1.03);
  plato.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), eje.clone().negate());
  const cara = cilindro(hielo, centro.x, centro.y, centro.z, 0.99, 0.035);
  cara.quaternion.copy(plato.quaternion);
  const receptor = centro.clone().addScaledVector(eje, 0.79);
  for (let i = 0; i < 3; i++) {
    const a = Math.PI * 2 * i / 3;
    const b = centro.clone().addScaledVector(lateral, Math.cos(a) * 0.86).addScaledVector(vertical, Math.sin(a) * 0.86);
    barra(metal, b.toArray(), receptor.toArray(), 0.035);
  }
  poner('roca', refugio, receptor.x, receptor.y, receptor.z, 0.14, 0.14, 0.14);
  for (const x of [-1.55, 1.55]) {
    caja(hielo, x, 0.54, -1.14, 0.82, 0.99, 0.44);
    caja(tinta, x, 0.75, -0.9, 0.75, 0.41, 0.12);
    poner('luz', COLORES.aire, x, 0.77, -0.83, 0.56, 0.2, 0.026).name = 'lobby';
    caja(metal, x, 0.52, -0.83, 0.76, 0.11, 0.28);
    for (let i = 0; i < 3; i++) poner('luz', i ? blanco : COLORES.ok, x - 0.2 + i * 0.19, 0.59, -0.78, 0.1, 0.035, 0.075);
  }

  // Refugio: cámara blindada con escotilla circular, costillas y franjas de precaución.
  const bx = 2.83, bz = 3.97;
  sombra(bx, bz, 1.16, 1.3);
  caja(tinta, bx, -0.1, bz, 1.72, 0.86, 2.24);
  caja(refugio, bx, 0.59, bz, 1.63, 0.68, 2.05);
  cilindro(refugio, bx, 0.91, bz, 0.82, 2.05).rotation.x = medio;
  for (const z of [bz - 1, bz - 0.34, bz + 0.34, bz + 1]) {
    cilindro(hielo, bx, 0.91, z, 0.87, 0.115).rotation.x = medio;
    caja(hielo, bx, 0.53, z, 1.74, 0.73, 0.11);
  }
  cilindro(tinta, bx, 0.92, bz + 1.07, 0.72, 0.12).rotation.x = medio;
  cilindro(metal, bx, 0.92, bz + 1.15, 0.58, 0.12).rotation.x = medio;
  cilindro(refugio, bx, 0.92, bz + 1.24, 0.23, 0.11).rotation.x = medio;
  for (let i = 0; i < 3; i++) caja(blanco, bx, 0.92, bz + 1.31, 0.84, 0.065, 0.06).rotation.z = i * Math.PI / 3;
  caja(tinta, 1.26, 0.61, 2.9, 1.43, 0.52, 0.37);
  for (let i = 0; i < 5; i++) caja(refugio, 0.77 + i * 0.245, 0.6, 3.1, 0.13, 0.46, 0.035).rotation.z = -0.36;
  for (const x of [-2.53, -3.4]) deposito(x, 4.3, 0.39, 0.74, refugio);

  // Vehículo de mantenimiento estacionado al pie de la plataforma de energía.
  const rx = -5.36, rz = 2.89;
  sombra(rx, rz, 1.26, 0.71);
  caja(tinta, rx, -0.09, rz, 1.92, 0.29, 0.95);
  caja(hielo, rx, 0.13, rz, 1.99, 0.28, 0.97);
  caja(blanco, rx - 0.31, 0.48, rz, 0.92, 0.56, 0.92);
  caja(tinta, rx - 0.31, 0.52, rz, 0.96, 0.29, 0.95);
  caja(0x377596, rx - 0.3, 0.54, rz + 0.48, 0.72, 0.18, 0.02);
  caja(refugio, rx + 0.55, 0.41, rz, 0.62, 0.32, 0.79);
  for (const lado of [-1, 1]) {
    for (const i of [-1, 0, 1]) {
      const x = rx + i * 0.73;
      cilindro(tinta, x, -0.14, rz + lado * 0.59, 0.336, 0.28).rotation.x = medio;
      cilindro(acero, x, -0.14, rz + lado * 0.74, 0.2, 0.05).rotation.x = medio;
      cilindro(energia, x, -0.14, rz + lado * 0.77, 0.09, 0.05).rotation.x = medio;
    }
    caja(metal, rx + 0.55 + lado * 0.18, 0.58, rz, 0.055, 0.03, 0.8);
    poner('luz', energia, rx - 1, 0.14, rz + lado * 0.31, 0.04, 0.11, 0.16);
  }
  cilindro(metal, rx + 0.05, 0.98, rz, 0.023, 0.51);
  poner('foco', refugio, rx + 0.05, 1.23, rz, 0.064, 0.1, 0.064);
}
