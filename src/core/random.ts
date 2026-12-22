export type Aleatorio = () => number;

// La semilla cero es válida para estrellas. Los tres minijuegos usan uno en su lugar.
export function secuencia(semilla: number): Aleatorio {
  let estado = semilla >>> 0;
  return () => {
    estado = (Math.imul(estado, 1664525) + 1013904223) >>> 0;
    return estado / 0x100000000;
  };
}

export function crearRng(semilla?: number, respaldo: Aleatorio = Math.random): Aleatorio {
  return typeof semilla === 'number' && Number.isFinite(semilla)
    ? secuencia((Math.floor(semilla) >>> 0) || 1)
    : respaldo;
}

// Cada canal empieza en su propia secuencia, sin consumir números de otros canales.
export function crearFlujo(semilla: number, canal: string): Aleatorio {
  let estado = semilla >>> 0;
  for (const caracter of canal) {
    estado = Math.imul(estado ^ caracter.charCodeAt(0), 16777619) >>> 0;
  }
  return secuencia(estado);
}
