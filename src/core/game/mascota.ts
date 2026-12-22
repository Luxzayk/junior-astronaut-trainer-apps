import { MASCOTA_UMBRAL_CONTENTA, UMBRAL_BAJO, UMBRAL_CRITICO } from './balance';
import type { Idioma } from '../settings';
import { t } from '../i18n';

export type EstadoMascota = 'contenta' | 'neutral' | 'preocupada' | 'asustada';

export type ContextoFraseMascota =
  | 'hud'
  | 'evento'
  | 'cierreCompleta'
  | 'cierreIncompleta'
  | 'cierreEvacuacion'
  | 'informeBien'
  | 'informeNormal'
  | 'informeEvacuacion';

export function estadoMascota(aire: number, escudo: number): EstadoMascota {
  if (aire < UMBRAL_CRITICO || escudo < UMBRAL_CRITICO) {
    return 'asustada';
  }
  if (aire < UMBRAL_BAJO || escudo < UMBRAL_BAJO) {
    return 'preocupada';
  }
  if (aire >= MASCOTA_UMBRAL_CONTENTA && escudo >= MASCOTA_UMBRAL_CONTENTA) {
    return 'contenta';
  }
  return 'neutral';
}

export function obtenerFraseMascota(
  estado: EstadoMascota,
  contexto: ContextoFraseMascota = 'hud',
  idioma?: Idioma,
): string {
  switch (contexto) {
    case 'evento':
      return t('mascota.frases.evento', undefined, idioma);
    case 'cierreCompleta':
      return t('mascota.frases.cierreCompleta', undefined, idioma);
    case 'cierreIncompleta':
      return t('mascota.frases.cierreIncompleta', undefined, idioma);
    case 'cierreEvacuacion':
      return t('mascota.frases.cierreEvacuacion', undefined, idioma);
    case 'informeBien':
      return t('mascota.frases.informeBien', undefined, idioma);
    case 'informeNormal':
      return t('mascota.frases.informeNormal', undefined, idioma);
    case 'informeEvacuacion':
      return t('mascota.frases.informeEvacuacion', undefined, idioma);
    case 'hud':
    default:
      return t(`mascota.frases.${estado}`, undefined, idioma);
  }
}
