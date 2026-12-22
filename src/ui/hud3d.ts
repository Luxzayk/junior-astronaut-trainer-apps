import { t } from '../core/i18n';
import { MAX_JORNADAS, UMBRAL_BAJO, UMBRAL_CRITICO, DEMO_EVENTO_SEGUNDO } from '../core/game/balance';
import { formatearTiempoMMSS, obtenerTiempoRestante } from '../core/game/clock';
import {
  contarMisionesJornada, obtenerEstadoMision, obtenerEventoDeJornada,
  obtenerMisionesDeJornada, obtenerTextosMision,
} from '../core/game/missions';
import { obtenerNombreSala, type SalaId } from '../core/world/map';
import type { GameState } from '../core/game/state';
import { estaciones, type Navegacion } from '../platform/navigation';
import { icono } from './map3d';
import { ACENTO_SALA } from './theme';

export const recursos = ['aire', 'energia', 'escudo'] as const;

export function crearHUD(root: HTMLElement, nav: Navegacion, sonido: boolean,
  acciones: { pausa: () => void; usar: () => void; sonido: () => boolean; ajustes: () => void }) {
  const hud = document.createElement('section');
  hud.className = 'cabina';
  hud.innerHTML = `
    <div class="barra">
      <div class="turno">${icono('luna')}<div><b></b><div class="dias"></div></div></div>
      <div class="reservas">${recursos.map(r => `
        <div class="recurso ${r}">${icono(r === 'escudo' ? 'escudos' : r)}
          <div><div class="cifras"><span>${t(`recursos.${r}`)}</span><b></b></div>
            <div class="pista" role="meter" aria-label="${t(`recursos.${r}`)}" aria-valuemin="0" aria-valuemax="100"><i></i></div>
          </div>
        </div>`).join('')}</div>
      <div class="reloj">${icono('reloj')}<div><small>${t('partida.tiempo')}</small><time></time></div></div>
      <div class="mandos"><button class="sonido"></button>
        <button class="preferencias" aria-label="${t('menu.ajustes')}">${icono('ajustes')}</button>
        <button class="pausar" aria-label="${t('hud.pausa')}">${icono('pausa')}</button>
      </div>
    </div>
    <div class="alertas"><button class="fuga" hidden></button><span class="condicion" hidden></span></div>
    <section class="misiones"><button class="lista">${icono('lista')}${t('misiones.panelTitulo')}<b></b></button>
      <div class="tareas"></div></section>
    <button class="usar" hidden></button>
    <div class="nota" role="status" hidden></div>`;
  root.append(hud);
  const mapa = root.parentElement!;
  const q = <T extends HTMLElement = HTMLElement>(selector: string) => hud.querySelector<T>(selector)!;
  const audio = q('button.sonido');
  function iconoAudio(activo: boolean) {
    audio.innerHTML = icono(activo ? 'sonido' : 'mudo');
    audio.setAttribute('aria-label', t('sonido.etiqueta'));
    audio.setAttribute('aria-pressed', String(activo));
  }
  iconoAudio(sonido);
  audio.onclick = () => iconoAudio(acciones.sonido());
  q('.pausar').onclick = acciones.pausa;
  q('.preferencias').onclick = acciones.ajustes;
  const usar = q('.usar'), fuga = q('.fuga'), condicion = q('.condicion');
  usar.onclick = acciones.usar;
  const lista = q('.misiones > .lista'), tareas = q('.tareas');
  const compacto = () => window.innerWidth < 760 || window.innerHeight < 560;
  function expandir(valor: boolean) {
    lista.setAttribute('aria-expanded', String(valor));
    tareas.hidden = !valor;
    mapa.classList.toggle('tareas-abiertas', valor);
  }
  let eraCompacto = compacto();
  expandir(!eraCompacto);
  const cambio = new ResizeObserver(() => {
    if (eraCompacto === compacto()) return;
    eraCompacto = compacto();
    expandir(!eraCompacto);
  });
  cambio.observe(mapa);
  lista.onclick = () => expandir(!!tareas.hidden);
  function ir(id: SalaId) {
    const estacion = estaciones.find(e => e.id === id)!;
    nav.ir(estacion.centro);
    if (compacto()) expandir(false);
  }
  fuga.onclick = () => ir('tanque');
  const barras = recursos.map(id => ({
    id, caja: q('.' + id), cifra: q('.' + id + ' b'), medidor: q('.' + id + ' .pista'), relleno: q('.' + id + ' i'),
  }));
  let clave = '', anterior = '', tiempo = '', alerta = '';
  const reloj = q('time');
  function actualizar(s: Readonly<GameState>, duracion: number) {
    for (const { id, caja, cifra, medidor, relleno } of barras) {
      const valor = Math.round(s[id]);
      const aviso = s[id] <= UMBRAL_CRITICO ? 'critico' : s[id] <= UMBRAL_BAJO ? 'bajo' : '';
      if (caja.dataset.nivel === aviso && medidor.getAttribute('aria-valuenow') === String(valor)) continue;
      caja.dataset.nivel = aviso;
      cifra.textContent = (aviso ? '! ' : '') + valor + '%';
      caja.title = aviso ? t(`estadosBarra.${aviso}`) : '';
      medidor.setAttribute('aria-valuenow', String(valor));
      medidor.setAttribute('aria-valuetext', valor + '% ' + caja.title);
      relleno.style.width = valor + '%';
    }
    const restante = obtenerTiempoRestante(s.segundos, duracion);
    const marca = formatearTiempoMMSS(restante);
    if (tiempo !== marca) {
      tiempo = marca;
      reloj.textContent = marca;
      reloj.classList.toggle('final', restante <= 15);
    }
    const urgente = s.misionUrgente;
    const aviso = urgente ? t('fuga.banner', { segundos: Math.ceil(urgente.tiempoRestante) }) : '';
    if (aviso !== alerta) {
      alerta = aviso;
      fuga.hidden = !aviso;
      fuga.textContent = aviso;
    }
    const cerca = s.estado === 'jugando' ? nav.cercana?.id : undefined;
    const accion = cerca && !nav.ruta.length ? t('partida.usar', { nombre: obtenerNombreSala(cerca) }) : '';
    if (anterior !== accion) {
      anterior = accion;
      usar.hidden = !accion;
      usar.innerHTML = '<kbd>E</kbd>' + accion + icono('ir');
      mapa.classList.toggle('cercano', Boolean(accion));
    }
    const firma = [s.modo, s.jornada, s.misionesHechas, s.misionesPerdidas, urgente?.mision.id,
      s.moduloDanado, s.aguaBaja, s.eventoDisparadoEnJornada].join('|');
    if (firma === clave) return;
    clave = firma;
    q('.turno b').textContent = t(s.modo === 'demo' ? 'hud.demoJornadaDe' : 'hud.jornadaDe',
      { actual: s.jornada, total: MAX_JORNADAS });
    q('.dias').innerHTML = Array.from({ length: MAX_JORNADAS }, (_, i) =>
      '<i class="' + (i < s.jornada ? 'lleno' : '') + '"></i>').join('');
    const ev = obtenerEventoDeJornada(s.jornada);
    const pendientes = [s.aguaBaja && t('hud.aguaBaja'), s.moduloDanado &&
      t('misiones.moduloDanadoAviso', { nombreSala: obtenerNombreSala(s.moduloDanado) })];
    if (ev && !s.eventoDisparadoEnJornada) {
      const segundo = s.modo === 'demo' ? DEMO_EVENTO_SEGUNDO : ev.segundo;
      pendientes.push(t('hud.eventoMarca') + ' · ' + formatearTiempoMMSS(duracion - segundo));
    }
    condicion.textContent = pendientes.filter(Boolean).join('  •  ');
    condicion.hidden = !condicion.textContent;
    const conteo = contarMisionesJornada(s.jornada, s.misionesHechas);
    q('.lista b').textContent = conteo.completadas + '/' + conteo.total;
    tareas.replaceChildren();
    const misiones = [...obtenerMisionesDeJornada(s.jornada)];
    if (urgente) misiones.unshift(urgente.mision);
    const activas = new Set<SalaId>();
    for (const m of misiones) {
      const estado = obtenerEstadoMision(m.id, s.misionesHechas, s.misionesPerdidas);
      const textos = obtenerTextosMision(m);
      const btn = document.createElement('button');
      btn.className = 'tarea estado-' + estado;
      btn.disabled = estado !== 'pendiente';
      const color = '#' + ACENTO_SALA[m.estacionId].toString(16).padStart(6, '0');
      btn.style.setProperty('--tinta', m.urgente ? '#ff817a' : color);
      const detalle = estado === 'pendiente' ? textos.descripcionCorta
        : t(estado === 'lista' ? 'misiones.estadoCompleta' : 'misiones.estadoPerdida');
      btn.innerHTML = icono(estado === 'lista' ? 'ok' : estado === 'perdida' ? 'cruz' : m.estacionId) +
        '<span><b>' + textos.titulo + '</b><small>' + detalle + '</small></span>' +
        (btn.disabled ? '' : icono('ir'));
      btn.onclick = () => ir(m.estacionId);
      tareas.append(btn);
      if (!btn.disabled) activas.add(m.estacionId);
    }
    mapa.querySelectorAll('.marca').forEach((btn, i) => {
      btn.classList.toggle('objetivo', activas.has(estaciones[i].id));
      btn.classList.toggle('urgente', !!urgente && estaciones[i].id === 'tanque');
      btn.classList.toggle('averia', estaciones[i].id === s.moduloDanado);
    });
  }
  let temporizador: number | undefined;
  function notificar(texto: string) {
    const nota = q('.nota');
    window.clearTimeout(temporizador);
    nota.textContent = texto;
    nota.hidden = !texto;
    if (texto) temporizador = window.setTimeout(() => { nota.hidden = true; }, 3300);
  }
  return { hud, actualizar, notificar, iconoAudio, destruir() { cambio.disconnect(); mapa.classList.remove('cercano', 'tareas-abiertas'); window.clearTimeout(temporizador); hud.remove(); } };
}
