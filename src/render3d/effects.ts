import {
  Color, DirectionalLight, Group, HemisphereLight, InstancedMesh, Mesh, MeshBasicMaterial,
  RingGeometry, SphereGeometry,
} from 'three';
import { evaluarEfectosActivos } from '../core/game/efectos';
import type { GameState } from '../core/game/state';
import type { SalaId } from '../core/world/map';
import { estaciones } from '../platform/navigation';
import { ACENTO_SALA, COLORES } from '../ui/theme';
import { mundo } from './camera';
import { crearMovimiento } from './motion';
import { crearParticulas } from './particles';
import type { crearAstronauta } from './player';

const nominal = { aire: 100, energia: 100, escudo: 100 };
const blanco = new Color(0xfff0dc), solar = new Color(0xffbf73), tormenta = new Color(0xff8b75);
const emergencia = new Color(0xff5548), peligro = new Color(COLORES.peligro), ok = new Color(COLORES.ok);
const tau = Math.PI * 2;

function lucesDe(base: Group, nombre: string) {
  const lote = base.getObjectByName(nombre) as InstancedMesh;
  const canales: string[] = lote.userData.canales;
  const originales = canales.map((_, i) => {
    const color = new Color();
    lote.getColorAt(i, color);
    return color;
  });
  const tono = new Color();
  return (t: number, energia: number, apagon: number, s: Readonly<GameState> | undefined,
    cercana: SalaId | undefined, reducido: boolean) => {
    for (let i = 0; i < canales.length; i++) {
      const canal = canales[i];
      const bobina = canal.startsWith('bobina');
      const sala = bobina ? 'energia' : canal;
      const averia = sala === s?.moduloDanado || (sala === 'tanque' && s?.misionUrgente);
      const listo = (sala === 'refugio' && s?.refugioSellado) || (sala === 'lobby' && s?.antenaSintonizada);
      tono.copy(originales[i]);
      if (averia) tono.copy(peligro).multiplyScalar(reducido ? 1 : 0.72 + 0.28 * Math.cos(t * 4));
      else if (listo) tono.copy(ok);
      else if (bobina && !reducido) {
        const fase = t * 4 - Number(canal.at(-1)) * Math.PI / 2;
        tono.multiplyScalar(0.23 + 0.77 * (0.5 + 0.5 * Math.cos(fase)) ** 2);
      } else if (sala === cercana && !reducido) tono.lerp(ok, 0.42 + 0.38 * Math.sin(t * 3.8));
      tono.multiplyScalar(energia);
      if (apagon > 0) {
        if (bobina || !canal) tono.multiplyScalar(1 - 0.96 * apagon);
        else tono.lerp(emergencia, apagon).multiplyScalar(reducido ? 1 : 1 - apagon * (0.23 + 0.18 * Math.sin(t * 3)));
      }
      lote.setColorAt(i, tono);
    }
    lote.instanceColor!.needsUpdate = true;
  };
}

export function crearEfectos(base: Group, astronauta: ReturnType<typeof crearAstronauta>,
  sol: DirectionalLight, cielo: HemisphereLight) {
  const mover = crearMovimiento(astronauta);
  const particulas = crearParticulas();
  const luces = [lucesDe(base, 'luz'), lucesDe(base, 'foco')];
  const campo = base.getObjectByName('campo') as Mesh<SphereGeometry, MeshBasicMaterial>;
  const reticula = base.getObjectByName('reticula') as Mesh<SphereGeometry, MeshBasicMaterial>;
  const centros = new Map(estaciones.map(e => [e.id, mundo(e.centro, 0.24)]));
  const pulso = new Mesh(new RingGeometry(0.975, 1, 32).rotateX(-Math.PI / 2),
    new MeshBasicMaterial({ color: 0xe3d6ff, transparent: true, depthWrite: false }));
  const baliza = new Mesh(new RingGeometry(0.92, 1, 24).rotateX(-Math.PI / 2),
    new MeshBasicMaterial({ transparent: true, depthWrite: false }));
  base.add(particulas.malla, pulso, baliza);
  let t = 0, clima = 0, intensidad = 0, apagon = 0, temblor = 0;
  let firma = '', ultimoReducido = false;
  function reiniciar() {
    mover.reiniciar();
    particulas.limpiar();
    t = clima = intensidad = apagon = temblor = 0;
    firma = '';
  }

  function actualizar(dt: number, distancia: number, s: Readonly<GameState> | undefined,
    cercana: SalaId | undefined, reducido: boolean, bloqueado = false) {
    const alerta = s?.estado === 'evento';
    const sinLuz = s?.estado === 'apagon';
    const congelado = bloqueado && !alerta && !sinLuz;
    const animar = !reducido && !congelado;
    const fx = evaluarEfectosActivos(s ?? nominal, !!s?.eventoClimaDisparado || alerta, reducido);
    const fuga = !!s?.misionUrgente;
    const energia = fx.oscurecimientoEnergia ? 0.42 : fx.atenuacionEnergia ? 0.69 : 1;
    const tipo = alerta ? (s?.eventoActivo === 'TORMENTA_GRANDE' ? 2 : 1) : 0;
    const clave = [energia, tipo, sinLuz, fx.nivelAire, fx.nivelEscudo, fx.estaticaEscudo, fuga, cercana,
      s?.moduloDanado, s?.refugioSellado, s?.antenaSintonizada, reducido, congelado].join('/');
    const cambio = firma !== clave;
    firma = clave;
    if (reducido && !ultimoReducido) {
      mover.reiniciar();
      particulas.limpiar();
      temblor = 0;
    }
    ultimoReducido = reducido;
    if (animar) t += dt;
    // Los cuadros de decisión detienen el reloj del motor. La alerta continúa
    // visible y al resolverla solo se disipa su luz residual.
    if (tipo || reducido) clima = tipo;
    if (reducido) {
      intensidad = tipo ? 1 : 0;
      apagon = sinLuz ? 1 : 0;
    } else if (animar) {
      intensidad = Math.min(1, Math.max(0, intensidad + (alerta ? 2.8 : -0.27) * dt));
      if (!intensidad) clima = 0;
      apagon = Math.min(1, Math.max(0, apagon + (sinLuz ? 3.8 : -0.63) * dt));
    }
    const potencia = energia + (fx.parpadeoEnergia ? 0.056 * Math.sin(t * 1000 * tau / fx.periodoParpadeoEnergiaMs) : 0);
    if (animar || cambio) {
      sol.intensity = 3.15 * potencia * (1 - apagon * 0.92) * (1 + 0.29 * intensidad);
      sol.color.copy(blanco).lerp(clima === 2 ? tormenta : solar, intensidad).lerp(emergencia, apagon);
      cielo.intensity = 1.28 * (0.42 + potencia * 0.58) * (1 - apagon * 0.67);
      for (const actualizarLuces of luces) actualizarLuces(t, potencia, apagon, s, cercana, reducido);
      const onda = reducido ? 0 : Math.sin(2.9 * t);
      const fuerte = fx.nivelEscudo === 'normal';
      campo.material.opacity = (fuerte ? 0.16 : 0.08) + onda * 0.055 + intensidad * 0.17;
      reticula.material.opacity = (fuerte ? 0.39 : 0.21) + onda * 0.12;
      reticula.material.color.setHex(fuerte ? 0xdbc4ff : COLORES.peligro);
      pulso.visible = !reducido && apagon < 0.6;
      const fase = (t * 0.45) % 1;
      const ancho = Math.sqrt(1 - fase * fase);
      pulso.position.copy(campo.position);
      pulso.position.y += campo.scale.y * fase;
      pulso.scale.set(campo.scale.x * ancho, 1, campo.scale.z * ancho);
      pulso.material.opacity = Math.sin(fase * Math.PI) * (fuerte ? 0.66 : 0.32);
      const destino = fuga ? 'tanque' : s?.moduloDanado ?? cercana;
      baliza.visible = !!destino;
      if (destino) {
        baliza.position.copy(centros.get(destino)!);
        baliza.position.y = 0.035;
        const pulsoLocal = reducido ? 0.5 : (1 + Math.sin(t * 4)) / 2;
        baliza.scale.setScalar(0.64 + pulsoLocal * 0.21);
        baliza.material.color.setHex(fuga || s?.moduloDanado ? COLORES.peligro : ACENTO_SALA[destino]);
        baliza.material.opacity = 1 - 0.6 * pulsoLocal;
      }
    }
    if (animar) {
      const pie = mover.aplicar(dt, distancia, false);
      if (pie) particulas.pisada(astronauta.grupo.position, astronauta.traje.rotation.y, pie);
      particulas.actualizar(dt, fuga, s?.moduloDanado ? centros.get(s.moduloDanado) : undefined,
        intensidad > 0.38 ? clima : 0, fx.maxParticulas);
    }
    if (animar && fx.temblorEscudo) temblor = (temblor + dt) % 2.8;
    else if (!fx.temblorEscudo) temblor = 0;
    const sacudida = animar && fx.temblorEscudo
      ? Math.max(0, 1 - temblor * 1000 / fx.duracionTemblorMs) * Math.sin(temblor * 83) : 0;
    const velo = fx.pulsoAire ? 0.77 + Math.sin(tau * t * 1000 / fx.periodoPulsoAireMs) * 0.2 : fx.veloAire ? 0.55 : 0;
    return { dibujar: animar || cambio, fx, sacudida, velo, intensidad, clima, apagon, fuga, cantidad: particulas.malla.count };
  }
  return { actualizar, reiniciar };
}
