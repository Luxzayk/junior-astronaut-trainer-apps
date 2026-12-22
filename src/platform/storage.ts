import { normalizarAjustes, type Ajustes } from '../core/settings';

export const CLAVE_STORAGE_AJUSTES = 'entrenador_lunar_ajustes_v1';

let ajustesEnMemoria: Ajustes | null = null;
let dirtySoloMemoria = false;

function obtenerStorageSeguro(): Storage | null {
  try {
    if (typeof window !== 'undefined' && 'localStorage' in window) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

function leerDeStorage(defecto: Ajustes): Ajustes {
  try {
    const storage = obtenerStorageSeguro();
    if (!storage) {
      return ajustesEnMemoria ? { ...ajustesEnMemoria } : defecto;
    }
    const raw = storage.getItem(CLAVE_STORAGE_AJUSTES);
    if (!raw) {
      return dirtySoloMemoria && ajustesEnMemoria
        ? { ...ajustesEnMemoria }
        : defecto;
    }
    const parsed: unknown = JSON.parse(raw);
    return normalizarAjustes(parsed, defecto);
  } catch {
    return dirtySoloMemoria && ajustesEnMemoria
      ? { ...ajustesEnMemoria }
      : defecto;
  }
}

function escribirEnStorage(ajustes: Ajustes): boolean {
  try {
    const storage = obtenerStorageSeguro();
    if (!storage) {
      return false;
    }
    storage.setItem(CLAVE_STORAGE_AJUSTES, JSON.stringify(ajustes));
    return true;
  } catch {
    // Modo privado o cuota llena: mantenemos funcionamiento en memoria sin fallar
    return false;
  }
}

export function leerAjustes(defecto: Ajustes): Ajustes {
  if (!dirtySoloMemoria || !ajustesEnMemoria) {
    ajustesEnMemoria = leerDeStorage(defecto);
  }
  return { ...ajustesEnMemoria };
}

export function guardarAjustes(ajustes: Ajustes): void {
  ajustesEnMemoria = { ...ajustes };
  dirtySoloMemoria = !escribirEnStorage(ajustes);
}

export function borrarAjustes(): void {
  ajustesEnMemoria = null;
  dirtySoloMemoria = false;
  try {
    const storage = obtenerStorageSeguro();
    if (storage) {
      storage.removeItem(CLAVE_STORAGE_AJUSTES);
    }
  } catch {
    // Ignoramos errores de almacenamiento en entornos restringidos
  }
}
