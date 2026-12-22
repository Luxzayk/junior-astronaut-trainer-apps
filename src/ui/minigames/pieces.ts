import { t } from '../../core/i18n';
import { obtenerConexionesCelda, type CeldaNodos, type Direccion } from '../../core/minigames/nodos';
import type { ValvulaItem } from '../../core/minigames/valvulas';
import { icono } from '../map3d';

export const grados = { N: 0, E: 90, S: 180, O: 270 };
export const direccion = (dir: Direccion) => t(`minijuegoEscudo.direcciones.${dir}`);

function dibujo(contenido: string) {
  return `<svg aria-hidden="true" viewBox="0 0 100 100">${contenido}</svg>`;
}

const extremos = { N: '50 0', E: '100 50', S: '50 100', O: '0 50' };

export function cable(celda: CeldaNodos, entrada: boolean, salida: boolean) {
  const dirs = obtenerConexionesCelda(celda.tipo, celda.rotacion);
  const trazado = dirs.map(d => 'M50 50L' + extremos[d]).join('');
  const etiqueta = [
    t('tablero.celda', { fila: celda.fila + 1, col: celda.col + 1, direcciones: dirs.map(direccion).join(', ') }),
    t(celda.energizado ? 'tablero.corriente' : 'tablero.sinCorriente'),
    entrada ? t('minijuegoNodos.fuente') : '', salida ? t('minijuegoNodos.salida') : '',
  ].filter(Boolean).join('. ');
  const html = dibujo(`
    <path d="M10 10h1m78 0h1M10 90h1m78 0h1" stroke="#526481" stroke-width="4"/>
    <g stroke-linecap="butt">
      <path d="${trazado}" stroke="#081326" stroke-width="24"/>
      <path d="${trazado}" stroke-width="14"/>
      <path d="${trazado}" stroke="#f9ffff" stroke-opacity=".37" stroke-width="3"/>
    </g>
    <circle cx="50" cy="50" r="18" fill="#0c192c" stroke-width="5"/>
    ${celda.energizado
      ? '<path fill="currentColor" d="M54 38 42 52h7l-2 10 12-15h-7Z"/>'
      : '<circle cx="50" cy="50" r="7" stroke-width="4"/>'}`);
  return { html, etiqueta, activa: celda.energizado };
}

const formas = {
  circulo: '<circle cx="50" cy="50" r="32"/>',
  cuadrado: '<rect x="22" y="22" width="56" height="56" rx="6"/>',
  triangulo: '<path d="M50 13 86 76H14Z"/>',
  rombo: '<path d="M50 12 88 50 50 88 12 50Z"/>',
  hexagono: '<path d="M32 19H68L86 50 68 81H32L14 50Z"/>',
};

export function rueda(v: ValvulaItem, error: boolean) {
  const etiqueta = t('tablero.valvula', { id: v.id }) +
    (v.cerrada ? ', ' + t('minijuegoValvulas.estadoCerrada') : error ? ', ' + t('tablero.error') : '');
  const html = dibujo(`
    <circle cx="50" cy="50" r="46" fill="#0a1529" stroke-width="5"/>
    <circle cx="50" cy="50" r="40" stroke-dasharray="2 11" stroke-width="4"/>
    <g fill="currentColor" stroke-width="4">${formas[v.forma]}</g>
    <text x="50" y="${v.forma === 'triangulo' ? 66 : 62}" text-anchor="middle" stroke="none"
      font-size="34" fill="#091c32" font-weight="800">${v.id}</text>`) +
    (v.cerrada ? icono('ok') : error ? icono('cruz') : '');
  return { html, etiqueta, activa: v.cerrada, error };
}

export function brujula(id: number, dir: Direccion, activa: boolean) {
  const etiqueta = t('tablero.panel', { id: id + 1, dir: direccion(dir) }) +
    (activa ? ', ' + t('minijuegoEscudo.panelOk') : '');
  const html = dibujo(`
    <circle cx="50" cy="50" r="45" stroke-width="2" fill="#0a1529"/>
    <path d="M50 5v7M50 88v7M5 50h7M88 50h7" stroke-width="4"/>
    <g transform="rotate(${grados[dir]} 50 50)">
      <path d="M50 17 73 66 50 56 27 66Z" fill="currentColor"/>
      <path d="M50 17V56L27 66Z" fill="#071936" fill-opacity=".29" stroke="none"/>
      <path d="M40 73 50 68 60 73" stroke-width="4"/>
    </g>`) + `<b>${t(`minijuegoEscudo.direccionesCortas.${dir}`)}</b>` + (activa ? icono('ok') : '');
  return { html, etiqueta, activa };
}
