import { t } from '../core/i18n';
import { crearFlujo } from '../core/random';
import { obtenerNombreSala, obtenerSalaEnTile, pxATile, type SalaId } from '../core/world/map';
import { estaciones, type Navegacion } from '../platform/navigation';
import { getAjustes, updateAjustes } from '../platform/settings';
import { ACENTO_SALA } from './theme';
import './map3d.css';

const trazos = {
  aire: 'M3 8h10a3 3 0 1 0-3-3 M2 12h17a3 3 0 1 0-3-3 M4 16h9a3 3 0 1 1-3 3',
  pausa: 'M8 5v14M16 5v14',
  play: 'M6 3l14 9-14 9Z',
  ajustes: 'M3 6h3M10 6h11M3 12h12M19 12h2M3 18h6M13 18h8M6 4h4v4H6ZM15 10h4v4h-4ZM9 16h4v4H9Z',
  sonido: 'M3 9h4l5-5v16l-5-5H3ZM16 8q4 4 0 8M19 5q7 7 0 14',
  mudo: 'M3 9h4l5-5v16l-5-5H3ZM16 9l6 6M16 15l6-6',
  reloj: 'M21 12a9 9 0 1 0-18 0 9 9 0 1 0 18 0ZM12 7v5l3 2',
  lista: 'M3 6l2 2 3-4M12 6h9M3 13l2 2 3-4M12 13h9M4 20h3M12 20h9',
  ok: 'M4 12l5 5L20 6', cruz: 'M5 5l14 14M5 19 19 5',
  ir: 'M5 12h14M13 6l6 6-6 6',
  alerta: 'M12 3 2 21h20ZM12 10v4M12 17v.1',
  sol: 'M17 12a5 5 0 1 0-10 0 5 5 0 1 0 10 0ZM12 1v3M12 20v3M1 12h3M20 12h3M4 4l2 2M18 18l2 2M4 20l2-2M18 6l2-2',
  luna: 'M20 16A9 9 0 0 1 8 4a9 9 0 1 0 12 12ZM17 2v7M13.5 5.5h7',

  escudos: 'M12 2 4 5v6q0 7 8 11 8-4 8-11V5Z M12 7v9',
  tanque: 'M12 2C10 6 5 10 5 14a7 7 0 0 0 14 0C19 10 14 6 12 2Z M8 14q0 3 3 4',
  energia: 'M14 2 4 14h7l-1 8 10-13h-7Z',
  lobby: 'M4 10v10h16V10L12 3Z M9 20v-7h6v7',
  invernadero: 'M5 18C1 7 10 6 20 3c0 12-4 19-15 15ZM3 21 14 10',
  refugio: 'M3 20v-6a9 9 0 0 1 18 0v6H3ZM9 20v-6a3 3 0 0 1 6 0v6',
  idioma: 'M2 12h20M22 12a10 10 0 1 0-20 0 10 10 0 1 0 20 0ZM12 2c-6 5-6 15 0 20 6-5 6-15 0-20Z',
  abrir: 'M5 19 19 5M6 5h13v13',
  mas: 'M5 12h14M12 5v14', menos: 'M5 12h14',
  centrar: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5M14 12a2 2 0 1 0-4 0 2 2 0 1 0 4 0Z',
  posicion: 'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 0-6 0 3 3 0 1 0 6 0Z',
  puntero: 'm3 3 7 18 2.6-8.4L21 10Z',
  toque: 'M8 13V6a2 2 0 0 1 4 0v4l7 2q2 1 1 5l-2 5h-8l-6-7q-1-4 4-2ZM4 7a6 6 0 1 1 12 0',
};
export function icono(id: keyof typeof trazos) {
  return '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' + trazos[id] + '"/></svg>';
}

export function enlaceJuego() {
  const url = new URL(location.href);
  url.searchParams.delete('render');
  url.searchParams.delete('play');
  url.searchParams.delete('explore');
  return url.href;
}

export function crearPanel(root: HTMLElement, nav: Navegacion, zoom: (paso: number) => void, traducir: () => void) {
  const ajustes = getAjustes();
  document.documentElement.lang = ajustes.idioma;
  const panel = document.createElement('div');
  panel.className = 'lunar' + (ajustes.textoGrande ? ' grande' : '');
  panel.innerHTML = `
    <header>
      <svg class="orbita" aria-hidden="true" viewBox="0 0 56 56">
        <circle cx="28" cy="28" r="19" fill="#93f7d6" stroke="none"/>
        <path d="M11 35q14-19 37-17M12 40q18-17 34-17M18 45q14-13 27-14" stroke="#112137" stroke-width="3.5"/>
        <ellipse cx="28" cy="28" rx="29" ry="7.5" transform="rotate(-30 28 28)"/>
        <path d="M43 1v9M38.5 5.5h9"/>
      </svg>
      <div><small>${t('mapa3d.explorar')}</small><h1>${t('mapa3d.base')}</h1></div>
    </header>
    <nav>
      <button class="idioma" aria-label="${t('mapa3d.idioma')}">${icono('idioma')}${ajustes.idioma.toUpperCase()}</button>
      <a class="juego" href="${enlaceJuego()}">${t('mapa3d.volver')}${icono('abrir')}</a>
    </nav>
    <div class="ubicacion">${icono('posicion')}<div><strong role="status"></strong><code></code></div></div>
    <div class="guia">
      <span class="teclas"><span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></span>${t('mapa3d.mover')}</span>
      <span class="raton">${icono('puntero')}${t('mapa3d.click')}</span>
      <span class="dedo">${icono('toque')}${t('mapa3d.tocar')}</span>
    </div>
    <div class="zoom">
      <button aria-label="${t('mapa3d.alejar')}">${icono('menos')}</button>
      <button aria-label="${t('mapa3d.centrar')}">${icono('centrar')}</button>
      <button aria-label="${t('mapa3d.acercar')}">${icono('mas')}</button>
    </div>
    <output hidden></output>
    <aside role="alert" hidden>${t('mapa3d.perdida')}</aside>`;
  root.append(panel);
  const nombre = panel.querySelector('strong')!;
  const coordenadas = panel.querySelector('code')!;
  const botones = panel.querySelectorAll<HTMLButtonElement>('.zoom button');
  botones.forEach((btn, i) => {
    btn.title = btn.getAttribute('aria-label')!;
    btn.onclick = () => zoom(i - 1);
  });
  panel.querySelector<HTMLButtonElement>('.idioma')!.onclick = () => {
    updateAjustes({ idioma: ajustes.idioma === 'es' ? 'en' : 'es' });
    traducir();
  };

  const marcas = estaciones.map(e => {
    const btn = document.createElement('button');
    btn.className = 'marca';
    btn.style.setProperty('--acento', '#' + ACENTO_SALA[e.id].toString(16).padStart(6, '0'));
    btn.innerHTML = icono(e.id) + '<span>' + obtenerNombreSala(e.id) + '</span>';
    btn.setAttribute('aria-label', t('mapa3d.ruta', { sala: obtenerNombreSala(e.id) }));
    btn.onclick = () => nav.ir(e.centro);
    btn.title = obtenerNombreSala(e.id);
    panel.append(btn);
    return btn;
  });
  let anterior = '';
  function actualizar() {
    const { col, fila } = pxATile(nav.posicion.x, nav.posicion.y);
    const objetivo = nav.ruta.at(-1);
    const destino = estaciones.find(e => e.centro.x === objetivo?.x && e.centro.y === objetivo.y)?.id;
    const cerca = nav.cercana?.id;
    const clave = [col, fila, cerca, destino].join('/');
    if (anterior === clave) return;
    anterior = clave;
    const sala = obtenerSalaEnTile(col, fila);
    const titulo = sala?.nombre ?? t('mapa3d.pasillo');
    const texto = destino ? t('mapa3d.destino') + ' · ' + obtenerNombreSala(destino) : titulo;
    if (nombre.textContent !== texto) nombre.textContent = texto;
    coordenadas.textContent = 'X ' + String(col).padStart(2, '0') + '   Y ' + String(fila).padStart(2, '0');
    marcas.forEach((btn, i) => {
      const id: SalaId = estaciones[i].id;
      btn.classList.toggle('activa', cerca === id || destino === id);
      btn.setAttribute('aria-current', cerca === id ? 'location' : 'false');
    });
  }
  return { contenedor: panel, actualizar, marcas, botones, aviso: panel.querySelector('aside')!, perf: panel.querySelector('output')! };
}

export function estrellas(root: HTMLElement) {
  const azar = crearFlujo(2026, 'cielo');
  for (let capa = 1; capa <= 2; capa++) {
    const puntos = document.createElement('div');
    puntos.className = 'estrellas';
    puntos.style.width = puntos.style.height = capa + 'px';
    puntos.style.boxShadow = Array.from({ length: 310 / capa }, () =>
      (azar() * 100).toFixed(2) + 'vw ' + (azar() * 100).toFixed(2) + 'vh rgba(204,225,255,' + (0.15 + azar() * 0.64).toFixed(2) + ')'
    ).join(',');
    root.append(puntos);
  }
}
