import { t } from '../../core/i18n';
import { obtenerCostoIntento } from '../../core/game/missions';
import type { EventoAbrirMinijuego, GameStateManager } from '../../core/game/state';
import { proteccion, calcularConsumoEnergia } from '../../core/minigames/escudo';
import { Intento } from '../../platform/attempt';
import { icono } from '../map3d';
import { brujula, cable, direccion, grados, rueda } from './pieces';
import './board.css';

const datos = {
  nodos: { clave: 'minijuegoNodos', icono: 'energia' },
  valvulas: { clave: 'minijuegoValvulas', icono: 'tanque' },
  escudo: { clave: 'minijuegoEscudo', icono: 'escudos' },
} as const;

function montar(caja: HTMLDialogElement, intento: Intento) {
  const j = intento.juego;
  const { clave, icono: tipo } = datos[j.id];
  const costo = obtenerCostoIntento(j.id).energia ?? 0;
  caja.className = 'tablero ' + j.id;
  caja.innerHTML = `
    <header>
      <span class="emblema">${icono(tipo)}</span>
      <div><h2 id="titulo-mini">${t(`${clave}.titulo`)}</h2>
        <span class="costo">${t('minijuegoNodos.costoIntento', { valor: costo })}</span></div>
      <time role="timer"></time>
    </header>
    <p id="regla-mini">${t(`${clave}.instruccion`)}</p>
    <div class="instrumentos">
      <div class="objetivo"></div>
      <div class="piezas"></div>
      <div class="indicador"></div>
    </div>
    ${j.id === 'escudo' ? `<small>${t('minijuegoEscudo.avisoSimulacion')}</small>` : ''}
    <footer>
      <button class="salir">${icono('cruz')}${t('minijuegoNodos.salir')}</button>
      <span role="status"></span>
      <button class="principal" hidden>${t('minijuegoNodos.continuar')}${icono('ir')}</button>
    </footer>`;
  const piezas = caja.querySelector<HTMLElement>('.piezas')!;
  const objetivo = caja.querySelector<HTMLElement>('.objetivo')!;
  const indicador = caja.querySelector<HTMLElement>('.indicador')!;
  const reloj = caja.querySelector('time')!;
  const mensaje = caja.querySelector<HTMLElement>('[role=status]')!;
  const seguir = caja.querySelector<HTMLButtonElement>('.principal')!;
  const salir = caja.querySelector<HTMLButtonElement>('.salir')!;
  seguir.onclick = () => intento.continuar();
  salir.onclick = () => intento.salir();
  caja.oncancel = e => { e.preventDefault(); intento.salir(); };
  caja.onpointerdown = () => intento.actividad();

  let total: number;
  if (j.id === 'nodos') {
    total = j.nivel.cols * j.nivel.filas;
    piezas.style.gridTemplateColumns = `repeat(${j.nivel.cols},1fr)`;
    objetivo.innerHTML = icono('energia') + t('minijuegoNodos.fuente') + icono('ir');
    indicador.innerHTML = icono('ir') + t('minijuegoNodos.salida') + icono('energia');
  } else if (j.id === 'valvulas') {
    total = j.nivel.valvulas.length;
    objetivo.innerHTML = `<span>${t('tablero.orden')}</span>` +
      Array.from({ length: total }, (_, i) => `<b>${i + 1}</b>`).join(icono('ir'));
  } else {
    total = j.nivel.paneles.length;
    objetivo.innerHTML = icono('sol') +
      t('minijuegoEscudo.tormentaDesde', { dir: direccion(j.nivel.objetivo) }) +
      `<span style="transform:rotate(${grados[j.nivel.objetivo] - 90}deg)">${icono('ir')}</span>`;
  }
  const primero = j.id === 'nodos' ? j.nivel.filaEntrada * j.nivel.cols : 0;
  const botones = Array.from({ length: total }, (_, i) => {
    const b = document.createElement('button');
    b.autofocus = i === primero;
    b.onclick = () => {
      intento.pulsar(i);
      pintar();
    };
    piezas.append(b);
    return b;
  });

  caja.onkeydown = e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
    intento.actividad();
    if (e.repeat && ['Enter', 'Space', 'Escape'].includes(e.code)) e.preventDefault();
    const i = botones.indexOf(e.target as HTMLButtonElement);
    if (i < 0 || !['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)) return;
    e.preventDefault();
    if (e.repeat) return;
    const paso = e.code === 'ArrowUp' || e.code === 'ArrowLeft' ? -1 : 1;
    if (j.id === 'nodos' && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) {
      const n = j.nivel.cols;
      botones[i - i % n + (i % n + n + paso) % n].focus();
    } else {
      botones[(total + i + paso * (j.id === 'nodos' ? j.nivel.cols : 1)) % total].focus();
    }
  };

  function pieza(i: number, dato: { html: string; etiqueta: string; activa: boolean; error?: boolean }) {
    const b = botones[i];
    b.innerHTML = dato.html;
    b.setAttribute('aria-label', dato.etiqueta);
    b.classList.toggle('activa', dato.activa);
    b.classList.toggle('error', !!dato.error);
    b.classList.toggle('pista', intento.pista === i);
    if (j.id === 'valvulas') b.setAttribute('aria-disabled', String(dato.activa));
  }

  let medidor = -1;
  function actualizarFuga() {
    if (j.id !== 'valvulas') return;
    const valor = Math.round(j.nivel.medidor);
    if (medidor === valor) return;
    medidor = valor;
    indicador.classList.toggle('peligro', valor >= 75);
    indicador.innerHTML = `<span>${t('minijuegoValvulas.medidorFuga', { valor })}</span>
      <i aria-hidden="true"><i style="width:${valor}%"></i></i>`;
  }

  function pintar() {
    let aviso = '';
    if (j.id === 'nodos') {
      const nivel = j.nivel;
      nivel.celdas.flat().forEach((c, i) => pieza(i, cable(c,
        c.col === 0 && c.fila === nivel.filaEntrada, c.col === nivel.cols - 1 && c.fila === nivel.filaSalida)));
      if (nivel.completado) {
        aviso = t('minijuegoNodos.completado');
        indicador.classList.add('activa');
        piezas.inert = true;
        seguir.hidden = false;
        if (caja.open) seguir.focus();
      }
    } else if (j.id === 'valvulas') {
      j.nivel.valvulas.forEach((v, i) => pieza(i, rueda(v, j.nivel.ultimoErrorId === v.id)));
      objetivo.querySelectorAll('b').forEach((b, i) => b.classList.toggle('activa', i + 1 < j.nivel.siguienteId));
      if (j.nivel.ultimoErrorId !== null) aviso = t('tablero.error');
      actualizarFuga();
    } else {
      const nivel = j.nivel;
      nivel.paneles.forEach(p => pieza(p.id, brujula(p.id, p.direccion, p.direccion === nivel.objetivo)));
      indicador.innerHTML = `<span>${icono('escudos')}${t('minijuegoEscudo.proteccionEstimada', { porcentaje: proteccion(nivel) })}</span>
        <span>${icono('energia')}${t('minijuegoEscudo.consumoEnergia', { valor: calcularConsumoEnergia(nivel) })}</span>`;
    }

    if (intento.pista >= 0) aviso = t('tablero.pista') + ' · ' + botones[intento.pista].getAttribute('aria-label');
    if (intento.pendiente === 'exito') aviso = t(`${clave}.completado`);
    if (intento.pendiente === 'fallo') aviso = t(intento.restante <= 0 ? 'tablero.tiempo' : 'minijuegoValvulas.fallo');
    mensaje.classList.toggle('peligro', intento.pendiente === 'fallo' || aviso === t('tablero.error'));
    mensaje.textContent = aviso || t('tablero.controles');
    mensaje.classList.toggle('ayuda', !aviso);
  }

  let segundo = -1;
  function actualizar(dt: number) {
    const { pista, pendiente } = intento;
    intento.actualizar(dt);
    if (pista !== intento.pista || pendiente !== intento.pendiente) pintar();
    actualizarFuga();
    const valor = Math.max(0, Math.ceil(intento.restante));
    if (segundo !== valor) {
      segundo = valor;
      reloj.textContent = t('minijuegoNodos.tiempoSeg', { segundos: valor });
      reloj.style.setProperty('--giro', 360 * valor / intento.limite + 'deg');
      reloj.classList.toggle('peligro', valor <= intento.limite / 4);
    }
  }
  pintar();
  actualizar(0);
  caja.showModal();
  if (!seguir.hidden) seguir.focus();
  caja.scrollTop = 0;
  return actualizar;
}

export function crearMinijuegos(root: HTMLElement, motor: GameStateManager) {
  let actual: { caja: HTMLDialogElement; actualizar: (dt: number) => void } | undefined;
  function cerrar() {
    actual?.caja.close();
    actual?.caja.remove();
    actual = undefined;
  }
  function abrir(ev: EventoAbrirMinijuego) {
    cerrar();
    const caja = document.createElement('dialog');
    caja.setAttribute('aria-labelledby', 'titulo-mini');
    caja.setAttribute('aria-describedby', 'regla-mini');
    root.append(caja);
    const intento = new Intento(ev.minigameId, ev.params, resultado => {
      if (actual?.caja !== caja) return;
      cerrar();
      motor.finalizarMinijuego(resultado, ev.estacionId, ev.misionId);
    });
    actual = { caja, actualizar: montar(caja, intento) };
  }
  return { abrir, cerrar, abierto: () => !!actual, actualizar: (dt: number) => actual?.actualizar(dt) };
}
