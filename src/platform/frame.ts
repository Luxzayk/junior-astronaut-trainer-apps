// Misma cota de 50 ms que BaseScene, incluso con el navegador en segundo plano.
export function deltaSeg(anterior: number | undefined, ahora: number): number {
  if (anterior === undefined) return 0;
  return Math.max(0, Math.min((ahora - anterior) / 1000, 0.05));
}

export function crearBucle(actualizar: (dt: number) => void) {
  let anterior: number | undefined;
  let pendiente: number | undefined;
  function frame(ahora: number) {
    pendiente = undefined;
    const dt = deltaSeg(anterior, ahora);
    anterior = ahora;
    actualizar(dt);
    if (anterior !== undefined) iniciar();
  }
  function iniciar() {
    if (pendiente === undefined) pendiente = requestAnimationFrame(frame);
  }
  function detener() {
    if (pendiente !== undefined) cancelAnimationFrame(pendiente);
    anterior = pendiente = undefined;
  }
  return { iniciar, detener };
}
