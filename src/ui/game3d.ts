import { t, obtenerIdioma } from '../core/i18n';
import { obtenerEventoDeJornada } from '../core/game/missions';
import { obtenerSemanaPorId } from '../core/game/semanas';
import { DEBUG_VELOCIDADES, DEMO_EVENTO_SEGUNDO } from '../core/game/balance';
import { gameState as motor } from '../platform/session';
import { audioEngine } from '../platform/audio/audio';
import { getAjustes, updateAjustes, type Ajustes } from '../platform/settings';
import { isDemoEnabled, isDebugEnabled } from '../platform/flags';
import { misionActiva, usarEstacion } from '../platform/stations';
import type { Navegacion } from '../platform/navigation';
import { boton, dialogos } from './dialogs3d';
import { crearHUD } from './hud3d';
import { icono, enlaceJuego } from './map3d';
import './game3d.css';

export function crearPartida(root: HTMLElement, nav: Navegacion, signal: AbortSignal,
  reiniciarMapa: () => void, traducir: () => void) {
  const dom = document.createElement('div');
  dom.className = 'partida';
  const portada = document.createElement('section');
  portada.className = 'portada';
  const mini = document.createElement('div');
  mini.className = 'minis';
  mini.tabIndex = -1;
  dom.append(portada, mini);
  root.append(dom);
  const dlg = dialogos(dom, motor);
  const { caja, mostrar } = dlg;
  let enMenu = true, cargando = false, indiceVelocidad = 0;
  let puente: Awaited<ReturnType<typeof import('../platform/miniBridge').prepararMinijuegos>> | undefined;
  const debug = isDebugEnabled();
  const acciones = { pausa, usar, sonido, ajustes: () => { pausa(); ajustes(); } };
  let hud = crearHUD(dom, nav, getAjustes().sonido, acciones);
  audioEngine.inicializar();
  const desconectar = audioEngine.conectarEventosJuego(motor);

  function puedeMover() {
    return !enMenu && !cargando && !caja.open && !mini.classList.contains('abierto');
  }
  function salirModal() {
    if (caja.open) caja.close();
    if (!enMenu && motor.getSnapshot().estado === 'pausa') motor.setPausa(false);
  }
  function iniciar(demo = false) {
    enMenu = false;
    indiceVelocidad = 0;
    root.classList.remove('inicio');
    portada.hidden = true;
    hud.hud.hidden = false;
    if (demo) motor.iniciarDemo();
    else motor.iniciarSemana();
  }
  function menu() {
    enMenu = true;
    root.classList.add('inicio');
    portada.hidden = false;
    hud.hud.hidden = true;
    caja.close();
    const semana = obtenerSemanaPorId(getAjustes().ultimaSemana);
    portada.innerHTML = `
      <div class="marca-juego">${icono('luna')}${t('partida.version')}</div>
      <h1>${t('partida.titulo')} <em>${t('partida.junior')}</em></h1>
      <p>${t('menu.subtitulo')}</p>
      <div class="destino">${icono('posicion')}${semana.nombre[obtenerIdioma()]}</div>`;
    const jugar = boton('', () => iniciar(), 'principal');
    jugar.innerHTML = icono('play') + t('menu.jugarSemana') + icono('ir');
    portada.append(jugar, boton(t('partida.demo'), () => iniciar(true)));
    const pie = document.createElement('div');
    pie.className = 'pie-menu';
    const opciones = boton('', ajustes);
    opciones.innerHTML = icono('ajustes') + t('menu.ajustes');
    const clasico = document.createElement('a');
    clasico.href = enlaceJuego();
    clasico.innerHTML = t('partida.clasico') + icono('abrir');
    pie.append(opciones, clasico);
    portada.append(pie);
    reiniciarMapa();
  }
  function pausa() {
    if (!puedeMover()) return;
    motor.setPausa(true);
    mostrar(t('overlays.pausaTitulo'), t('partida.teclas'), 'pausa', salirModal);
    caja.append(boton(t('overlays.continuar'), salirModal, 'principal'),
      boton(t('overlays.reiniciarJornada'), () => motor.reiniciarJornadaActual()),
      boton(t('menu.ajustes'), ajustes), boton(t('overlays.volverMenu'), menu));
  }
  function sonido() {
    const { sonido } = updateAjustes({ sonido: !getAjustes().sonido });
    if (sonido) audioEngine.reproducir('clic');
    return sonido;
  }
  function ajustes() {
    const actual = getAjustes();
    const cerrar = () => {
      if (enMenu) menu();
      else salirModal();
    };
    mostrar(t('ajustes.titulo'), t('ajustes.subtitulo'), 'ajustes', cerrar);
    const idioma = boton('', () => {
      const { sonido } = updateAjustes({ idioma: actual.idioma === 'es' ? 'en' : 'es' });
      traducir();
      hud.destruir();
      hud = crearHUD(dom, nav, sonido, acciones);
      hud.hud.hidden = enMenu;
      if (enMenu) menu();
      ajustes();
      caja.querySelector('button')?.focus();
    });
    idioma.textContent = t('ajustes.idiomaEtiqueta') + ' · ' + t(actual.idioma === 'es' ? 'ajustes.idiomaEs' : 'ajustes.idiomaEn');
    caja.append(idioma);
    function interruptor(clave: keyof Pick<Ajustes, 'textoGrande' | 'movimientoReducido' | 'sonido'>, nombre: string) {
      const btn = boton(nombre, () => {
        const valor = clave === 'sonido' ? sonido() : updateAjustes({ [clave]: !getAjustes()[clave] })[clave];
        btn.setAttribute('aria-checked', String(valor));
        aplicarPreferencias();
        hud.iconoAudio(getAjustes().sonido);
      });
      btn.setAttribute('role', 'switch');
      btn.setAttribute('aria-checked', String(actual[clave]));
      caja.append(btn);
    }
    interruptor('textoGrande', t('ajustes.textoGrandeEtiqueta'));
    interruptor('movimientoReducido', t('ajustes.movimientoReducidoEtiqueta'));
    interruptor('sonido', t('sonido.etiqueta'));
    const fila = document.createElement('label');
    const volumen = document.createElement('input');
    const etiqueta = document.createElement('span');
    volumen.type = 'range';
    volumen.min = '0';
    volumen.max = '100';
    volumen.value = String(Math.round(actual.volumen * 100));
    etiqueta.textContent = t('sonido.volumen', { valor: volumen.value });
    volumen.oninput = () => {
      updateAjustes({ volumen: Number(volumen.value) / 100 });
      etiqueta.textContent = t('sonido.volumen', { valor: volumen.value });
    };
    fila.append(etiqueta, volumen);
    caja.append(fila, boton(t('comun.volver'), cerrar, 'principal'));
  }
  function aplicarPreferencias() {
    const s = getAjustes();
    dom.classList.toggle('grande', s.textoGrande);
    dom.classList.toggle('reducido', s.movimientoReducido);
    root.querySelector('.lunar')?.classList.toggle('grande', s.textoGrande);
  }
  function lobby() {
    dlg.lobby(salirModal, () => {
      motor.sintonizarAntena();
      salirModal();
      const s = motor.getSnapshot();
      const ev = obtenerEventoDeJornada(s.jornada);
      const objetivo = s.modo === 'demo' ? DEMO_EVENTO_SEGUNDO : ev?.segundo;
      const aviso = objetivo && !s.eventoDisparadoEnJornada
        ? t('lobby.avisoEvento', { segundos: Math.max(0, Math.ceil(objetivo - s.segundos)) })
        : t('lobby.avisoSinEvento');
      hud.notificar(t('lobby.sintonizarOk', { aviso }));
    });
  }
  async function usar() {
    const id = nav.cercana?.id;
    if (!puedeMover() || !id) return;
    nav.ruta = [];
    if (misionActiva(motor, id) && !puente) {
      cargando = true;
      mostrar(t('partida.espera'), '', 'reloj');
      try {
        const { prepararMinijuegos } = await import('../platform/miniBridge');
        if (signal.aborted) return;
        puente = await prepararMinijuegos(mini, signal);
        caja.close();
      } catch {
        if (signal.aborted) return;
        caja.close();
        hud.notificar(t('partida.error'));
        return;
      } finally {
        cargando = false;
      }
    }
    if (signal.aborted) return;
    const mensaje = usarEstacion(motor, id, lobby);
    if (mensaje) hud.notificar(mensaje);
  }
  const bajas = [
    motor.on('jornada:nueva', () => {
      hud.notificar('');
      reiniciarMapa();
    }),
    motor.on('estado:cambio', ({ estado }) => {
      const jugandoMini = estado === 'minijuego';
      if (jugandoMini !== mini.classList.contains('abierto')) {
        mini.classList.toggle('abierto', jugandoMini);
        hud.hud.inert = jugandoMini;
        if (jugandoMini) {
          puente?.resume();
          puente?.scale.refresh();
          mini.focus();
        } else puente?.pause();
      }
      if (estado !== 'pausa') caja.close();
      if (estado === 'apagon') dlg.apagon();
      if (estado === 'finJornada' || estado === 'evacuacion') dlg.cierre(motor.getSnapshot(), menu);
    }),
    motor.on('evento:abrir', dlg.evento),
    motor.on('eleccion:abrir', dlg.eleccion),
    motor.on('apagon:resuelto', e => hud.notificar(t('apagon.bannerResumen', { detalle: e.resumen }))),
    motor.on('fuga:fin', e => hud.notificar(t(e.reparada ? 'fuga.reparada' : 'fuga.perdida'))),
    motor.on('mision:completada', e => {
      if (!e.misionId.endsWith('_fuga_tanque')) hud.notificar(t('partida.hecho'));
    }),
  ];
  window.addEventListener('keydown', e => {
    if (e.repeat || enMenu || cargando || e.ctrlKey || e.metaKey || e.isComposing) return;
    if (caja.open) {
      if (e.code === 'KeyP' && motor.getSnapshot().estado === 'pausa') salirModal();
      return;
    }
    if (!puedeMover()) return;
    if (e.code === 'Escape' && nav.ruta.length) {
      nav.ruta = [];
      return;
    }
    if (e.code === 'KeyP' || e.code === 'Escape') {
      e.preventDefault();
      pausa();
    } else if (e.code === 'KeyE') void usar();
    if (!debug) return;
    if (e.altKey && /^Digit[1-5]$/.test(e.code)) {
      e.preventDefault();
      motor.irAJornadaDebug(Number(e.code.at(-1)));
    } else if (e.code === 'KeyV') motor.forzarEventoJornadaDebug();
    else if (e.code === 'KeyC') motor.forzarFinJornadaDebug(!e.shiftKey);
    else if (e.code === 'KeyK') motor.forzarFinJornada();
    else if (e.code === 'KeyL') motor.forzarEvacuacion();
    else if (e.code === 'KeyT') indiceVelocidad = (indiceVelocidad + 1) % DEBUG_VELOCIDADES.length;
  }, { signal });

  signal.addEventListener('abort', () => {
    bajas.forEach(baja => baja());
    desconectar();
    hud.destruir();
    dom.remove();
  }, { once: true });
  aplicarPreferencias();
  if (isDemoEnabled()) iniciar(true);
  else if (new URLSearchParams(location.search).get('play') === '1') iniciar();
  else menu();

  return {
    puedeMover,
    suspender() { puente?.pause(); },
    reanudar() { if (mini.classList.contains('abierto')) puente?.resume(); },
    actualizar(dt: number) {
      if (enMenu || cargando) return;
      motor.tick(dt * DEBUG_VELOCIDADES[indiceVelocidad]);
      hud.actualizar(motor.getSnapshot(), motor.obtenerDuracionJornadaActual());
    },
  };
}
