import { DESCANSO_REFUGIO_ESCUDO, DESCANSO_REFUGIO_SEG } from '../core/game/balance';
import { obtenerMisionActivaParaEstacion, obtenerMisionesDeJornada } from '../core/game/missions';
import type { GameStateManager } from '../core/game/state';
import { t } from '../core/i18n';
import { obtenerNombreEstacion, type SalaId } from '../core/world/map';

export function misionActiva(motor: GameStateManager, sala: SalaId) {
  const s = motor.getSnapshot();
  return obtenerMisionActivaParaEstacion(s.jornada, sala, s.misionesHechas, s.misionesPerdidas, s.misionUrgente?.mision);
}

// El consumidor comprueba la distancia y prepara la vista antes de cobrar el intento.
export function usarEstacion(motor: GameStateManager, sala: SalaId, abrirLobby: () => void): string {
  const s = motor.getSnapshot();
  if (s.estado !== 'jugando' || s.pausado) return '';
  const mision = misionActiva(motor, sala);
  if (mision) {
    motor.iniciarMinijuego(sala, mision.id, mision.minijuego, {
      pasos: mision.pasos, tiempoLimite: mision.tiempoLimite,
    });
    return '';
  }
  if (sala === 'lobby') {
    abrirLobby();
    return '';
  }
  if (sala === 'refugio') {
    if (motor.sellarRefugio()) return t('interaccion.refugioSellado');
    if (motor.descansarEnRefugio()) return t('interaccion.refugioDescanso', {
      escudo: DESCANSO_REFUGIO_ESCUDO, segundos: DESCANSO_REFUGIO_SEG,
    });
    if (s.refugioSellado) return t('interaccion.refugioDescansoUsado');
    return t(s.jornada === 3 || s.jornada === 5 ? 'interaccion.refugioYaSellado' : 'interaccion.refugioNoClima');
  }
  const nombreEstacion = obtenerNombreEstacion(sala);
  if (sala === 'tanque' && s.jornada === 2 && motor.inspeccionarTanque()) {
    return t('interaccion.tanqueInspeccionado');
  }
  if (obtenerMisionesDeJornada(s.jornada).some(m => m.estacionId === sala)) {
    return t('interaccion.misionYaLista', { nombreEstacion });
  }
  if (sala === 'tanque') return t(s.tanqueInspeccionado ? 'interaccion.tanqueYaInspeccionado' : 'interaccion.tanqueSinAccion');
  return t('interaccion.sinMisionHoy', { nombreEstacion });
}
