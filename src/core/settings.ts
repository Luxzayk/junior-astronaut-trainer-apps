export type Idioma = 'es' | 'en';

export interface Ajustes {
  idioma: Idioma;
  textoGrande: boolean; // escala UI x1.25 donde sea posible
  movimientoReducido: boolean; // por defecto = prefers-reduced-motion del navegador
  tutorialVisto: boolean;
  ultimaSemana: string | null;
  sonido: boolean;
  volumen: number; // 0..1
}

function normalizarVolumen(valor: unknown, respaldo: number): number {
  if (typeof valor !== 'number' || !Number.isFinite(valor)) {
    return respaldo;
  }
  const acotado = Math.max(0, Math.min(1, valor));
  return Math.round(acotado * 100) / 100;
}

export function crearAjustesPorDefecto(movimientoReducido = false): Ajustes {
  return {
    idioma: 'es',
    textoGrande: false,
    movimientoReducido,
    tutorialVisto: false,
    ultimaSemana: null,
    sonido: true,
    volumen: 0.5,
  };
}

export function normalizarAjustes(
  raw: unknown,
  base: Ajustes = crearAjustesPorDefecto(),
): Ajustes {
  if (typeof raw !== 'object' || raw === null) {
    return { ...base };
  }
  const obj = raw as Record<string, unknown>;

  const idioma: Idioma = obj.idioma === 'en' ? 'en' : obj.idioma === 'es' ? 'es' : base.idioma;
  const textoGrande =
    typeof obj.textoGrande === 'boolean' ? obj.textoGrande : base.textoGrande;
  const movimientoReducido =
    typeof obj.movimientoReducido === 'boolean'
      ? obj.movimientoReducido
      : base.movimientoReducido;
  const tutorialVisto =
    typeof obj.tutorialVisto === 'boolean'
      ? obj.tutorialVisto
      : base.tutorialVisto;
  const ultimaSemana =
    obj.ultimaSemana === null
      ? null
      : typeof obj.ultimaSemana === 'string' && obj.ultimaSemana.trim().length > 0
        ? obj.ultimaSemana
        : base.ultimaSemana;
  const sonido =
    typeof obj.sonido === 'boolean' ? obj.sonido : base.sonido;
  const volumen = normalizarVolumen(obj.volumen, base.volumen);

  return {
    idioma,
    textoGrande,
    movimientoReducido,
    tutorialVisto,
    ultimaSemana,
    sonido,
    volumen,
  };
}
