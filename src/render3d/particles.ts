import { Color, InstancedMesh, MeshBasicMaterial, Object3D, OctahedronGeometry, Vector3 } from 'three';
import { FX_MAX_PARTICULAS } from '../core/game/balance';
import { crearFlujo } from '../core/random';
import { COLORES } from '../ui/theme';

type Tipo = 'polvo' | 'agua' | 'chispa' | 'rayo' | 'solar';

// Un solo lote para los chorros, las estelas solares y los impactos.
// La semilla visual nunca consume el generador de misiones.
export function crearParticulas() {
  const malla = new InstancedMesh(new OctahedronGeometry(1),
    new MeshBasicMaterial({ transparent: true, opacity: 0.86, depthWrite: false }), FX_MAX_PARTICULAS);
  malla.name = 'particulas';
  malla.frustumCulled = false;
  malla.count = 0;
  const particulas = Array.from({ length: FX_MAX_PARTICULAS }, () => ({
    tipo: 'polvo' as Tipo, pos: new Vector3(), vel: new Vector3(), color: new Color(),
    edad: 0, vida: 0, radio: 0, gravedad: 0,
  }));
  const forma = new Object3D();
  const boquilla = new Vector3(9.53, 0.52, -3.51);
  let azar = crearFlujo(2026, 'particulas');
  let agua = 0, chispas = 0, viento = 0, rayas = 0;

  function emitir(tipo: Tipo, origen: Vector3, color: number, radio: number, vida: number,
    vx: number, vy: number, vz: number, gravedad = 0) {
    const p = particulas.find(p => p.edad >= p.vida);
    if (!p) return;
    p.pos.copy(origen);
    p.vel.set(vx, vy, vz);
    p.edad = 0;
    p.vida = vida;
    p.tipo = tipo;
    p.color.setHex(color);
    p.radio = radio;
    p.gravedad = gravedad;
  }

  function pisada(origen: Vector3, giro: number, lado: number) {
    const sen = Math.sin(giro), cos = Math.cos(giro);
    const pie = new Vector3(origen.x + cos * lado * 0.14, origen.y + 0.09, origen.z - sen * lado * 0.14);
    for (let i = 0; i < 4; i++) {
      emitir('polvo', pie, i % 2 ? 0xe2e9fc : 0xb3c3db, 0.048 + azar() * 0.062, 0.32 + azar() * 0.15,
        -sen * 1.2 + azar() - 0.5, 0.6 + azar() * 0.45, -cos * 1.2 + azar() - 0.5, 4.5);
    }
  }

  const lejano = new Vector3();
  function actualizar(dt: number, fuga: boolean, averia: Vector3 | undefined, clima: number, maxRayas: number) {
    agua = fuga ? agua + dt * 30 : 0;
    while (agua >= 1) {
      agua--;
      emitir('agua', boquilla, azar() > 0.5 ? COLORES.tanque : 0xd8ffff, 0.08 + azar() * 0.042,
        0.89, 1.2 + azar() * 1.3, 3.6 + azar() * 1.4, azar() * 1.9 - 0.95, 11);
    }
    chispas = averia ? chispas + dt : 0;
    if (averia && chispas > 1.35) {
      chispas -= 1.35;
      for (let i = 0; i < 10; i++) emitir('chispa', averia, i % 2 ? COLORES.aviso : COLORES.energia,
        0.065, 0.45 + azar() * 0.2, azar() * 3 - 1.5, 1.8 + azar() * 1.3, azar() * 3 - 1.5, 8);
    }
    viento = clima > 0 ? viento + dt * (8 + clima * 10) : 0;
    while (viento >= 1) {
      viento--;
      lejano.set(-13 - azar() * 4, 2 + azar() * 4, azar() * 19 - 12);
      emitir('solar', lejano, clima > 1 ? 0xff9671 : 0xffed98, 0.048, 1.8, 18, -1.3, 4.5);
    }
    if (!maxRayas) rayas = 0;
    else rayas += dt * maxRayas / 1.25;
    while (rayas >= 1) {
      rayas--;
      lejano.set(-14, 1.3 + azar() * 2.5, azar() * 16 - 9);
      emitir('rayo', lejano, 0xd1aeff, 0.038, 1.23, 23, -0.6, 2);
    }
    let n = 0;
    for (const p of particulas) {
      if (p.edad >= p.vida) continue;
      p.edad += dt;
      if (p.edad >= p.vida) continue;
      p.pos.addScaledVector(p.vel, dt);
      p.pos.y -= p.gravedad * dt * dt / 2;
      p.vel.y -= p.gravedad * dt;
      const fraccion = p.edad / p.vida;
      const linea = p.tipo === 'rayo' || p.tipo === 'solar';
      const r = p.radio * (linea ? Math.sin(fraccion * Math.PI) : 1 - fraccion ** 2);
      forma.position.copy(p.pos);
      forma.scale.set(linea ? 19 * r : r, p.tipo === 'agua' ? 1.65 * r : r, r);
      forma.rotation.set(0, linea ? -Math.atan2(p.vel.z, p.vel.x) : 0,
        linea ? -0.07 : -Math.atan2(p.vel.x, p.vel.y), 'YXZ');
      forma.updateMatrix();
      malla.setMatrixAt(n, forma.matrix);
      malla.setColorAt(n++, p.color);
    }
    malla.count = n;
    if (n) {
      malla.instanceMatrix.needsUpdate = true;
      malla.instanceColor!.needsUpdate = true;
    }
  }
  function limpiar() {
    for (const p of particulas) p.vida = 0;
    malla.count = agua = chispas = viento = rayas = 0;
    azar = crearFlujo(2026, 'particulas');
  }
  return { malla, pisada, actualizar, limpiar };
}
