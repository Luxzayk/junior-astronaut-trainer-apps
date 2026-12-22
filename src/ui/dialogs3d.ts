import { t } from '../core/i18n';
import { MAX_JORNADAS } from '../core/game/balance';
import type { EventoAbrirEleccion, EventoAbrirEventoClima, GameState, GameStateManager } from '../core/game/state';
import { obtenerOpcionesPorTipoEleccion, contarMisionesJornada } from '../core/game/missions';
import { obtenerOpcionesApagon, obtenerOpcionesEventoClima } from '../core/game/events';
import {
  localEventosProvider, obtenerEtiquetaSelloEvento, obtenerTextoFuenteCurado, obtenerTextoNinosCurado,
} from '../core/data/eventosLoader';
import { icono } from './map3d';
import { recursos } from './hud3d';

type Accion = () => void;
export function boton(nombre: string, accion: Accion, clase = '') {
  const b = document.createElement('button');
  b.className = clase;
  b.textContent = nombre;
  b.onclick = accion;
  return b;
}

export function dialogos(root: HTMLElement, motor: GameStateManager) {
  const caja = document.createElement('dialog');
  caja.className = 'ventana';
  caja.setAttribute('aria-labelledby', 'titulo-modal');
  root.append(caja);
  let volver: Accion | undefined;
  caja.oncancel = e => {
    e.preventDefault();
    volver?.();
  };
  function mostrar(titulo: string, subtitulo: string, dibujo: Parameters<typeof icono>[0], cerrar?: Accion) {
    volver = cerrar;
    caja.replaceChildren();
    caja.classList.remove('ancha');
    const h = document.createElement('h2');
    h.id = 'titulo-modal';
    h.tabIndex = -1;
    h.textContent = titulo;
    const sello = document.createElement('span');
    sello.className = 'sello';
    sello.innerHTML = icono(dibujo);
    caja.append(sello, h);
    if (subtitulo) parrafo(subtitulo);
    if (!caja.open) caja.showModal();
    h.focus({ preventScroll: true });
    caja.scrollTop = 0;
  }
  function parrafo(texto: string, clase = '') {
    const p = document.createElement('p');
    p.textContent = texto;
    p.className = clase;
    caja.append(p);
  }
  function opciones<T extends string>(lista: readonly {
    id: T; titulo: string; descripcion: string; efectos: Partial<Record<typeof recursos[number], number>>;
  }[], elegir: (id: T) => void) {
    caja.classList.add('ancha');
    const grupo = document.createElement('div');
    grupo.className = 'opciones';
    for (const op of lista) {
      const b = boton('', () => elegir(op.id));
      b.innerHTML = '<b>' + op.titulo + '</b><span>' + op.descripcion + '</span>';
      for (const r of recursos) {
        const delta = op.efectos[r];
        if (!delta) continue;
        const ficha = document.createElement('small');
        ficha.className = delta > 0 ? 'gana' : 'pierde';
        ficha.textContent = t('eleccionEnergia.chipRecurso', {
          signo: delta > 0 ? '+' : '−', valor: Math.abs(delta), nombre: t(`recursos.${r}`),
        });
        b.append(ficha);
      }
      if (op.id === 'refugiarte' || op.id === 'invernadero') {
        const perdida = document.createElement('small');
        perdida.className = 'pierde';
        perdida.textContent = t(op.id === 'refugiarte' ? 'eventoClima.chipMisionesPerdidas' : 'apagon.chipInvernaderoPerdida');
        b.append(perdida);
      }
      grupo.append(b);
    }
    caja.append(grupo);
  }
  function eleccion(ev: EventoAbrirEleccion) {
    const tipo = ev.tipoEleccion;
    mostrar(t(tipo === 'invernadero' ? 'eleccionEnergia.tituloInvernadero'
      : tipo === 'escudo_potencia' ? 'eleccionEnergia.tituloEscudo' : 'eleccionEnergia.titulo'),
      t('eleccionEnergia.subtitulo'), ev.estacionId);
    opciones(obtenerOpcionesPorTipoEleccion(tipo), id => motor.aplicarEleccion(tipo, id, ev.misionId));
  }
  function evento(ev: EventoAbrirEventoClima) {
    const s = motor.getSnapshot();
    const dato = localEventosProvider.obtenerPorId(ev.eventoId)
      ?? localEventosProvider.obtenerPorSemanaYJornada(s.semanaId, s.jornada);
    mostrar(t('eventoClima.titulo'), t(dato.tipo === 'SEP' ? 'eventoClima.subtituloSEP' : 'eventoClima.subtituloFLR',
      { tipo: dato.tipo }), 'sol');
    parrafo(obtenerTextoNinosCurado(dato));
    parrafo(obtenerEtiquetaSelloEvento(dato), 'archivo');
    if (!dato.esEjemplo) parrafo(obtenerTextoFuenteCurado(dato), 'fuente');
    opciones(obtenerOpcionesEventoClima(ev.opciones, s), id => motor.resolverEventoClima(id, ev.opciones));
  }
  function apagon() {
    mostrar(t('apagon.titulo'), t('apagon.mensaje'), 'energia');
    opciones(obtenerOpcionesApagon(), id => motor.resolverApagon(id));
  }
  function cierre(s: Readonly<GameState>, menu: Accion) {
    const c = s.ultimoCierre;
    const evacuacion = s.estado === 'evacuacion';
    const demo = s.modo === 'demo';
    const ultima = s.jornada === MAX_JORNADAS;
    const cuenta = contarMisionesJornada(s.jornada, s.misionesHechas);
    const titulo = demo ? t('overlays.finDemoTitulo') : evacuacion ? t('overlays.evacuacionTitulo')
      : t(c?.tipo === 'completa' ? 'overlays.jornadaCompleta' : 'overlays.jornadaIncompleta', { jornada: s.jornada });
    mostrar(titulo, evacuacion ? t('overlays.evacuacionMotivo') :
      t('overlays.misionesResumen', { hechas: cuenta.completadas, total: cuenta.total }),
      evacuacion ? 'alerta' : c?.tipo === 'completa' ? 'ok' : 'luna');
    if (!evacuacion && c) {
      parrafo(c.mensajeEfecto);
      if (c.aguaBajaAplicada) parrafo(t('overlays.efectoAguaBaja'));
      if (c.aguaBajaProxima) parrafo(t('overlays.efectoAguaBajaProxima'));
    }
    const redondear = (r: Pick<GameState, 'aire' | 'energia' | 'escudo'>) => ({
      aire: Math.round(r.aire), energia: Math.round(r.energia), escudo: Math.round(r.escudo),
    });
    parrafo(t('overlays.gastoResumen', redondear(s.gastoJornada)), 'fuente');
    parrafo(t('overlays.restanteResumen', redondear(s)), 'archivo');
    if (demo) {
      caja.append(boton(t('overlays.jugarSemanaCompleta'), () => motor.iniciarSemana(), 'principal'),
        boton(t('overlays.repetirDemo'), () => motor.iniciarDemo()));
    } else if (evacuacion) {
      caja.append(boton(t('overlays.reintentar'), () => motor.reset(), 'principal'));
    } else if (ultima) {
      parrafo(t('overlays.finSemanaTitulo'));
      caja.append(boton(t('overlays.jugarDeNuevo'), () => motor.reset(), 'principal'));
    } else {
      caja.append(boton(t('overlays.siguienteJornada'), () => motor.siguienteJornada(), 'principal'));
    }
    caja.append(boton(t('overlays.volverMenu'), menu));
  }

  function lobby(cerrar: Accion, sintonizar: Accion) {
    const s = motor.getSnapshot();
    mostrar(t('lobby.titulo'), t('lobby.bitacora'), 'lobby', cerrar);
    const entradas = s.bitacora.filter(e => e.jornada === s.jornada);
    if (!entradas.length) parrafo(t('lobby.bitacoraVacia'), 'fuente');
    for (const e of entradas) parrafo(t('lobby.bitacoraLinea', { tipo: e.tipo, id: e.id, ...e.deltas }), 'fuente');
    if (!s.antenaSintonizada) {
      const enlace = boton(t('lobby.sintonizar'), () => {
        enlace.textContent = t('lobby.sintonizarPaso1');
        enlace.onclick = () => {
          enlace.textContent = t('lobby.sintonizarPaso2');
          enlace.onclick = sintonizar;
        };
      }, 'principal');
      caja.append(enlace);
    } else parrafo(t('lobby.sintonizarHecho'), 'archivo');
    caja.append(boton(t('comun.cerrar'), cerrar));
  }
  return { caja, mostrar, parrafo, eleccion, evento, apagon, cierre, lobby };
}
