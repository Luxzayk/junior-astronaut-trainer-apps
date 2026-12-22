import type { crearAstronauta } from './player';

type Astronauta = ReturnType<typeof crearAstronauta>;

// La zancada usa la distancia que realmente recorrió el jugador, tras colisiones.
// No se mueve el grupo raíz: sigue siendo la referencia de las rutas y del aro.
export function crearMovimiento(a: Astronauta) {
  let fase = 0, impulso = 0, reposo = 0, paso = 0;
  const torso = a.traje.getObjectByName('torso')!;
  const mochila = a.traje.getObjectByName('mochila')!;

  function aplicar(dt: number, distancia: number, reducido: boolean) {
    if (reducido) {
      fase = impulso = reposo = paso = 0;
    } else {
      reposo += dt;
      impulso = Math.max(0, Math.min(1, impulso + (distancia > 0 ? 10 : -7) * dt));
      fase += distancia * Math.PI / 0.68;
    }
    const balanceo = impulso * Math.sin(fase);
    const salto = impulso * Math.sin(fase) ** 2;
    const respiracion = (1 - impulso) * Math.sin(reposo * 2.3);
    a.traje.position.y = salto * 0.057;
    a.traje.rotation.z = -balanceo * 0.055;
    torso.position.y = 0.595 + respiracion * 0.018;
    mochila.position.y = 0.62 + respiracion * 0.014;
    a.casco.position.y = 1.11 + respiracion * 0.024;
    a.casco.rotation.x = -0.27 + impulso * 0.075 + respiracion * 0.027;
    a.casco.rotation.y = (1 - impulso) * 0.105 * Math.sin(reposo * 1.13);
    for (let i = 0; i < 2; i++) {
      const lado = i ? 1 : -1;
      const pierna = a.piernas[i];
      pierna.rotation.x = lado * balanceo * 0.7;
      pierna.position.y = 0.397 + impulso * Math.max(0, lado * Math.cos(fase)) * 0.093;
      a.brazos[i].rotation.x = -0.22 - lado * balanceo * 0.64;
      a.brazos[i].rotation.z = lado * (0.23 + respiracion * 0.035 + salto * 0.05);
    }
    const anterior = paso;
    paso = Math.floor(fase / Math.PI);
    return !reducido && paso !== anterior ? (paso % 2 ? 1 : -1) : 0;
  }

  return { aplicar, reiniciar: () => aplicar(0, 0, true) };
}
