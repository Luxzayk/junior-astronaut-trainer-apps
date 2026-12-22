import { describe, expect, it, vi } from 'vitest';
import { GameStateManager } from '../src/core/game/state';
import { TutorialManager } from '../src/core/game/tutorial';
import { simularSemana } from '../src/core/game/simulation';
import { crearAjustesPorDefecto, normalizarAjustes } from '../src/core/settings';

describe('Estado sin cliente', () => {
  it('ordena los eventos, evita duplicados y permite off y baja idempotente', () => {
    const motor = new GameStateManager();
    const lista: string[] = [];
    const registrar = ({ pausado }: { pausado: boolean }) => lista.push(String(pausado));
    const baja = motor.on('pausa', registrar);
    motor.on('pausa', registrar);
    motor.on('estado:cambio', e => lista.push(e.estado));
    motor.setPausa(true);
    baja();
    baja();
    motor.setPausa(false);
    motor.on('pausa', registrar);
    motor.off('pausa', registrar);
    motor.reset();
    expect(lista).toEqual(['true', 'pausa', 'jugando', 'jugando']);
  });
  it('aísla las instancias y delega solo la selección explícita de semana', () => {
    const elegir = vi.fn();
    const a = new GameStateManager(undefined, { ultimaSemana: () => 'semana-2', alElegirSemana: elegir });
    const b = new GameStateManager();
    const aviso = vi.fn();
    b.on('jornada:nueva', aviso);
    expect(a.getSnapshot().semanaId).toBe('semana-2');
    a.iniciarSemana('semana-3');
    expect(elegir).toHaveBeenCalledExactlyOnceWith('semana-3');
    expect(aviso).not.toHaveBeenCalled();
    expect(b.getSnapshot().semanaId).toBe('semana-1');
    b.iniciarSemana('semana-2');
    b.reset();
    expect(b.getSnapshot().semanaId).toBe('semana-2');
  });
  it('el tutorial puro delega la persistencia y libera al desconectarse', () => {
    const visto = vi.fn();
    const motor = new GameStateManager();
    const tutorial = new TutorialManager(visto);
    const desconectar = tutorial.conectarMotor(motor);
    expect(tutorial.estaActivo()).toBe(true);
    tutorial.saltar();
    expect(visto).toHaveBeenCalledTimes(1);
    desconectar();
    motor.reset();
    expect(tutorial.estaActivo()).toBe(false);
  });
  it('normaliza ajustes sin mutar los valores predeterminados', () => {
    const base = Object.freeze(crearAjustesPorDefecto(true));
    expect(normalizarAjustes({ idioma: 'fr', volumen: 1.3, ultimaSemana: ' ' }, base))
      .toEqual({ ...base, idioma: 'es', volumen: 1, ultimaSemana: null, movimientoReducido: true });
    expect(normalizarAjustes({ volumen: 0.356 }).volumen).toBe(0.36);
  });
  it('simular no consulta el navegador, no persiste y no consume azar ambiental', () => {
    const acceso = vi.fn();
    const navegador = Object.defineProperty({}, 'localStorage', { get: acceso });
    vi.stubGlobal('window', navegador);
    const azar = vi.spyOn(Math, 'random');
    try {
      for (const politica of ['perfecto', 'mediocre', 'pasivo'] as const) simularSemana(politica);
      expect(acceso).not.toHaveBeenCalled();
      expect(azar).not.toHaveBeenCalled();
    } finally {
      azar.mockRestore();
      vi.unstubAllGlobals();
    }
  });
});
