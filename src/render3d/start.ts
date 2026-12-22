import '@fontsource/nunito/700.css';
import '@fontsource/nunito/800.css';
import {
  BufferGeometry, CircleGeometry, DirectionalLight, HemisphereLight, InstancedMesh, Material,
  Matrix4, Mesh, MeshBasicMaterial, OrthographicCamera, RingGeometry, Scene, Vector3, WebGLRenderer,
} from 'three';
import { t } from '../core/i18n';
import { MAP_COLS, MAP_ROWS, TILE } from '../core/world/grid';
import { COLORES } from '../ui/theme';
import { crearPanel, enlaceJuego, estrellas } from '../ui/map3d';
import { crearBucle } from '../platform/frame';
import { isPerfEnabled } from '../platform/flags';
import { entradaMapa } from '../platform/input3d';
import { estaciones, Navegacion } from '../platform/navigation';
import { crearPartida } from '../ui/game3d';
import { getAjustes, suscribirAjustes } from '../platform/settings';
import { construirBase } from './base';
import { colocarCamara, mundo, tocarSuelo, vista } from './camera';
import { crearAstronauta } from './player';
import { crearPlaneta } from './earth';
import { crearEfectos } from './effects';
import { crearAtmosfera } from '../ui/atmosphere';

function liberar(escena: Scene) {
  const materiales = new Set<Material>(), geometrias = new Set<BufferGeometry>();
  escena.traverse(obj => {
    if (!(obj instanceof Mesh)) return;
    if (obj instanceof InstancedMesh) obj.dispose();
    geometrias.add(obj.geometry);
    for (const mat of [obj.material].flat()) materiales.add(mat);
  });
  geometrias.forEach(geo => geo.dispose());
  materiales.forEach(mat => mat.dispose());
  escena.clear();
}

function iniciar(root: HTMLElement) {
  let reducido = getAjustes().movimientoReducido;
  const canvas = document.createElement('canvas');
  root.classList.add('mapa3d');
  const contexto = canvas.getContext('webgl2', { alpha: true, antialias: true });
  if (!contexto) {
    root.innerHTML = '<div class="fallo"><p>' + t('mapa3d.incompatible') +
      '</p><a href="' + enlaceJuego() + '">' + t('mapa3d.volver') + '</a></div>';
    return;
  }
  const render = new WebGLRenderer({ canvas, context: contexto, antialias: true, alpha: true });
  const vida = new AbortController();
  const { signal } = vida;
  const escena = new Scene();
  const camara = new OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  const planeta = crearPlaneta();
  camara.add(planeta);
  escena.add(camara);
  const sol = new DirectionalLight(0xfff0dc, 3.15);
  sol.position.set(-9, 11, 5);
  const astronauta = crearAstronauta();
  const nav = new Navegacion();
  const explorar = new URLSearchParams(location.search).get('explore') === '1';
  root.classList.toggle('con-partida', !explorar);
  let partida: ReturnType<typeof crearPartida> | undefined;
  const verde = new MeshBasicMaterial({ color: COLORES.ok });
  const puntos = new InstancedMesh(new CircleGeometry(0.074, 10).rotateX(-Math.PI / 2), verde, MAP_COLS * MAP_ROWS);
  puntos.frustumCulled = false;
  const meta = new Mesh(new RingGeometry(0.25, 0.32, 24), verde);
  meta.rotation.x = -Math.PI / 2;
  const cielo = new HemisphereLight(0xd5e3ff, 0x879cff, 1.28);
  const base = construirBase();
  const efectos = crearEfectos(base, astronauta, sol, cielo);
  const baja = suscribirAjustes(a => { reducido = a.movimientoReducido; });
  escena.add(sol, cielo, base, astronauta.grupo, puntos, meta);

  estrellas(root);
  canvas.tabIndex = 0;
  canvas.setAttribute('aria-label', t('mapa3d.mapa'));
  root.append(canvas);
  const atmosfera = crearAtmosfera(root);
  const mostrarPerf = isPerfEnabled();
  function traducir() {
    panel.contenedor.remove();
    panel = crearPanel(root, nav, cambiarZoom, traducir);
    canvas.setAttribute('aria-label', t('mapa3d.mapa'));
    panel.aviso.hidden = !perdido;
    if (explorar) panel.contenedor.querySelector<HTMLButtonElement>('.idioma')!.focus();
    encuadrar();
  }
  function cambiarZoom(paso: number) {
    nivel = paso ? Math.max(-1, Math.min(4, nivel + paso)) : 0;
    encuadrar();
  }
  let panel = crearPanel(root, nav, cambiarZoom, traducir);
  let ancho = 0, alto = 0, nivel = 0, perdido = false, vertical = false;
  const centro = new Vector3();
  const anclas = estaciones.map(e => mundo(e.centro, 0.18));
  const proyectado = new Vector3();
  let sucio = true;
  function encuadrar() {
    const escala = 1.32 ** nivel;
    const config = vista(ancho, alto);
    vertical = config.vertical;
    centro.copy(config.centro);
    if (nivel > 0) centro.lerp(mundo(nav.posicion), 1 - 1 / (escala * escala));
    colocarCamara(camara, ancho, alto, escala, centro);
    const radio = Math.min(ancho, alto) * 0.066 * config.unidad / escala;
    planeta.scale.setScalar(radio);
    planeta.position.set(camara.right * 0.76, camara.top * (vertical ? 0.79 : 0.72), -69);
    planeta.visible = nivel === 0 && !explorar && (vertical || ancho > alto * 1.12);
    panel.botones[0].disabled = nivel <= -1;
    panel.botones[2].disabled = nivel >= 4;
    const linea = Math.max(18, escala / config.unidad * 1.04);
    panel.marcas.forEach((btn, i) => {
      proyectado.copy(anclas[i]).project(camara);
      const x = (1 + proyectado.x) * ancho / 2;
      const y = (1 - proyectado.y) * alto / 2 - linea;
      const minimo = ancho <= 650 || alto <= 420 ? 18 : 80;
      btn.hidden = x < minimo || x > ancho - minimo || y < 35 || y > alto - 8;
      btn.style.left = x + 'px';
      btn.style.top = y + 'px';
      btn.style.setProperty('--linea', linea + 'px');
    });
    sucio = true;
  }

  function redimensionar() {
    const inicio = root.classList.contains('inicio');
    const compacto = root.clientWidth < 760 || root.clientHeight < 560;
    const margen = explorar || inicio ? 0 : compacto ? 52 : 76;
    const lateral = inicio && root.clientWidth >= 760 ? Math.floor(root.clientWidth * 0.34) : 0;
    const y = margen;
    root.style.setProperty('--mapa-y', y + 'px');
    canvas.style.top = y + 'px';
    canvas.style.left = lateral + 'px';
    ancho = Math.max(1, root.clientWidth - lateral);
    alto = Math.max(1, inicio && root.clientWidth < 760 && root.clientHeight > root.clientWidth
      ? Math.floor(root.clientHeight * 0.39) : root.clientHeight - margen - (explorar || inicio ? 0 : 34));
    render.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    render.setSize(ancho, alto);
    encuadrar();
  }
  const entrada = entradaMapa(canvas, signal, (u, v) => {
    const destino = tocarSuelo(camara, u, v);
    if (destino) nav.ir(destino);
  }, () => { if (!partida) nav.ruta = []; }, () => !partida || partida.puedeMover());

  let inicio = performance.now(), cuadros = 0;
  const matriz = new Matrix4();
  let ultimaRuta = nav.ruta, longitud = -1;
  function dibujar(dt: number) {
    const activo = !partida || partida.puedeMover();
    if (!activo) entrada.limpiar();
    const [x, y] = entrada.leer();
    // En formato vertical el eje X de la cuadrícula apunta hacia abajo.
    const { dx, dy } = !activo ? { dx: 0, dy: 0 } :
      vertical ? nav.avanzar(dt, y, -x) : nav.avanzar(dt, x, y);
    const estado = partida?.actualizar(dt);
    const bloquear = !!partida && !partida.puedeMover();
    if (panel.contenedor.inert !== bloquear) panel.contenedor.inert = bloquear;
    if (canvas.inert !== bloquear) canvas.inert = bloquear;
    if (dx || dy) {
      astronauta.traje.rotation.y = Math.atan2(dx, dy);
      if (nivel > 0) encuadrar();
      sucio = true;
    }
    if (ultimaRuta !== nav.ruta || longitud !== nav.ruta.length) {
      ultimaRuta = nav.ruta;
      longitud = nav.ruta.length;
      puntos.count = longitud;
      meta.visible = longitud > 0;
      nav.ruta.forEach((p, i) => {
        const destino = mundo(p, 0.19);
        puntos.setMatrixAt(i, matriz.makeTranslation(destino.x, destino.y, destino.z));
        if (i === longitud - 1) meta.position.copy(destino);
      });
      puntos.instanceMatrix.needsUpdate = true;
      sucio = true;
    }
    const cercana = nav.cercana;
    const distancia = cercana ? Math.hypot(nav.posicion.x - cercana.centro.x,
      nav.posicion.y - cercana.centro.y) : Infinity;
    const altura = Math.max(0, Math.min(0.18, (40 - distancia) / 80));
    astronauta.grupo.position.copy(mundo(nav.posicion, altura));
    const fx = efectos.actualizar(dt, Math.hypot(dx, dy) / TILE, estado, cercana?.id, reducido,
      bloquear && (!!estado || !!root.querySelector('dialog[open]')));
    if (!sucio && !mostrarPerf && !fx.dibujar) return;
    atmosfera(fx);
    panel.actualizar();
    // Desplazamiento solo durante el dibujo. El rayo de entrada conserva
    // siempre el encuadre estable, incluso con el escudo crítico.
    const desplazamiento = fx.sacudida * (camara.right - camara.left) * 0.0028;
    if (desplazamiento) camara.translateX(desplazamiento);
    render.render(escena, camara);
    if (desplazamiento) {
      camara.translateX(-desplazamiento);
      camara.updateMatrixWorld();
    }
    sucio = false;
    if (mostrarPerf) {
      const tiempo = (performance.now() - inicio) / 1000;
      cuadros++;
      if (tiempo >= 0.5) {
        const info = render.info.render;
        panel.perf.hidden = false;
        panel.perf.textContent = Math.round(cuadros / tiempo) + ' FPS · ' + info.calls + ' DC · ' + info.triangles + ' △ · ' + fx.cantidad + ' FX';
        inicio = performance.now();
        cuadros = 0;
      }
    }
  }
  const bucle = crearBucle(dibujar);
  function reanudar() {
    if (!document.hidden && !perdido) {
      inicio = performance.now();
      cuadros = 0;
      redimensionar();
      bucle.iniciar();
    }
  }
  function suspender() {
    entrada.limpiar();
    bucle.detener();
  }
  document.addEventListener('visibilitychange', () => document.hidden ? suspender() : reanudar(), { signal });
  canvas.addEventListener('webglcontextlost', e => {
    e.preventDefault();
    perdido = true;
    panel.aviso.hidden = false;
    suspender();
  }, { signal });
  canvas.addEventListener('webglcontextrestored', () => {
    perdido = false;
    panel.aviso.hidden = true;
    reanudar();
  }, { signal });
  if (!explorar) {
    partida = crearPartida(root, nav, signal, () => {
      entrada.limpiar();
      nav.posicion = new Navegacion().posicion;
      nav.ruta = [];
      efectos.reiniciar();
      astronauta.traje.rotation.y = 0.35;
      nivel = 0;
      redimensionar();
    }, traducir);
  }
  const observador = new ResizeObserver(redimensionar);
  observador.observe(root);
  function destruir() {
    suspender();
    observador.disconnect();
    baja();
    vida.abort();
    liberar(escena);
    render.dispose();
    root.replaceChildren();
    root.classList.remove('mapa3d', 'inicio', 'con-partida', 'cercano', 'tareas-abiertas');
  }
  window.addEventListener('pagehide', e => e.persisted ? suspender() : destruir(), { signal });
  window.addEventListener('pageshow', reanudar, { signal });
  import.meta.hot?.dispose(destruir);
  reanudar();
}

iniciar(document.getElementById('app')!);
