import { crearAjustesPorDefecto as predeterminados, normalizarAjustes, type Ajustes } from '../core/settings';
import { establecerIdioma } from '../core/i18n';
import { borrarAjustes, guardarAjustes, leerAjustes } from './storage';

export type { Ajustes, Idioma } from '../core/settings';
export { CLAVE_STORAGE_AJUSTES } from './storage';

type ListenerAjustes = (ajustes: Ajustes) => void;

const listenersAjustes = new Set<ListenerAjustes>();

function detectarMovimientoReducidoSistema(): boolean {
  try {
    if (
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function'
    ) {
      return Boolean(
        window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      );
    }
  } catch {
    return false;
  }
  return false;
}

export function crearAjustesPorDefecto(): Ajustes {
  return predeterminados(detectarMovimientoReducidoSistema());
}

function emitirCambio(ajustes: Ajustes): void {
  establecerIdioma(ajustes.idioma);
  const copia = { ...ajustes };
  for (const listener of listenersAjustes) {
    listener(copia);
  }
}

export function getAjustes(): Ajustes {
  const actuales = leerAjustes(crearAjustesPorDefecto());
  establecerIdioma(actuales.idioma);
  return actuales;
}

export function updateAjustes(parcial: Partial<Ajustes>): Ajustes {
  const actuales = getAjustes();
  const nuevos = normalizarAjustes({ ...actuales, ...parcial }, actuales);
  guardarAjustes(nuevos);
  emitirCambio(nuevos);
  return { ...nuevos };
}

export function resetAjustes(): Ajustes {
  const defecto = crearAjustesPorDefecto();
  borrarAjustes();
  emitirCambio(defecto);
  return { ...defecto };
}

export function suscribirAjustes(listener: ListenerAjustes): () => void {
  listenersAjustes.add(listener);
  return () => {
    listenersAjustes.delete(listener);
  };
}
