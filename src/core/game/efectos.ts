import {
  DURACION_TEMBLOR_MAX_MS,
  FX_MAX_PARTICULAS,
  PERIODO_PARPADEO_ENERGIA_MS,
  PERIODO_PULSO_LENTO_MS,
  UMBRAL_BAJO,
  UMBRAL_CRITICO,
} from './balance';

export type NivelEfecto = 'normal' | 'bajo' | 'critico';

export interface RecursosParaEfectos {
  aire: number;
  energia: number;
  escudo: number;
}

export interface EstadoEfectosActivos {
  nivelAire: NivelEfecto;
  nivelEnergia: NivelEfecto;
  nivelEscudo: NivelEfecto;
  veloAire: boolean;
  pulsoAire: boolean;
  atenuacionEnergia: boolean;
  oscurecimientoEnergia: boolean;
  parpadeoEnergia: boolean;
  rayasEscudo: boolean;
  estaticaEscudo: boolean;
  temblorEscudo: boolean;
  bordeEstaticoAire: boolean;
  bordeEstaticoEnergia: boolean;
  bordeEstaticoEscudo: boolean;
  indicadorAlerta: boolean;
  maxParticulas: number;
  periodoPulsoAireMs: number;
  periodoParpadeoEnergiaMs: number;
  duracionTemblorMs: number;
}

export function limitarParticulas(solicitadas: number): number {
  if (!Number.isFinite(solicitadas) || solicitadas <= 0) {
    return 0;
  }
  return Math.min(FX_MAX_PARTICULAS, Math.floor(solicitadas));
}

function evaluarNivelInclusivo(valor: number): NivelEfecto {
  if (valor <= UMBRAL_CRITICO) {
    return 'critico';
  }
  if (valor <= UMBRAL_BAJO) {
    return 'bajo';
  }
  return 'normal';
}

export function evaluarEfectosActivos(
  recursos: RecursosParaEfectos,
  enEventoClima: boolean,
  movimientoReducido: boolean,
): EstadoEfectosActivos {
  const nivelAire = evaluarNivelInclusivo(recursos.aire);
  const nivelEnergia = evaluarNivelInclusivo(recursos.energia);
  const nivelEscudo = evaluarNivelInclusivo(recursos.escudo);

  const veloAire = nivelAire !== 'normal';
  const pulsoAire = nivelAire === 'critico' && !movimientoReducido;

  const atenuacionEnergia = nivelEnergia !== 'normal';
  const oscurecimientoEnergia = nivelEnergia === 'critico';
  const parpadeoEnergia = atenuacionEnergia && !movimientoReducido;

  const escudoBajoEnEvento = nivelEscudo !== 'normal' && enEventoClima;
  const escudoCriticoEnEvento = nivelEscudo === 'critico' && enEventoClima;

  const rayasEscudo = escudoBajoEnEvento && !movimientoReducido;
  const estaticaEscudo = escudoCriticoEnEvento;
  const temblorEscudo = escudoCriticoEnEvento && !movimientoReducido;

  const bordeEstaticoAire = movimientoReducido && veloAire;
  const bordeEstaticoEnergia = movimientoReducido && atenuacionEnergia;
  const bordeEstaticoEscudo = movimientoReducido && escudoBajoEnEvento;
  const indicadorAlerta =
    bordeEstaticoAire || bordeEstaticoEnergia || bordeEstaticoEscudo;

  return {
    nivelAire,
    nivelEnergia,
    nivelEscudo,
    veloAire,
    pulsoAire,
    atenuacionEnergia,
    oscurecimientoEnergia,
    parpadeoEnergia,
    rayasEscudo,
    estaticaEscudo,
    temblorEscudo,
    bordeEstaticoAire,
    bordeEstaticoEnergia,
    bordeEstaticoEscudo,
    indicadorAlerta,
    maxParticulas: rayasEscudo ? limitarParticulas(22) : 0,
    periodoPulsoAireMs: Math.max(1200, PERIODO_PULSO_LENTO_MS),
    periodoParpadeoEnergiaMs: Math.max(1000, PERIODO_PARPADEO_ENERGIA_MS),
    duracionTemblorMs: Math.min(250, DURACION_TEMBLOR_MAX_MS),
  };
}

const MAX_CHISPAS_INCOMPLETA = 24; // <= FX_MAX_PARTICULAS (60)

export function calcularParticulasChispas(movimientoReducido: boolean): number {
  if (movimientoReducido) {
    return 0;
  }
  return Math.min(FX_MAX_PARTICULAS, limitarParticulas(MAX_CHISPAS_INCOMPLETA));
}
