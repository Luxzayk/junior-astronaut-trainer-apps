import type { crearEfectos } from '../render3d/effects';
import './atmosphere.css';

type Fotograma = ReturnType<ReturnType<typeof crearEfectos>['actualizar']>;

export function crearAtmosfera(root: HTMLElement) {
  const capa = document.createElement('div');
  capa.className = 'atmosfera';
  capa.setAttribute('aria-hidden', 'true');
  capa.innerHTML = '<i class="escarcha"></i><i class="radiacion"></i><i class="emergencia"></i>';
  root.append(capa);
  let anterior = '';
  return ({ velo, intensidad, clima, apagon, fx }: Fotograma) => {
    const firma = [velo.toFixed(2), intensidad.toFixed(2), clima, apagon.toFixed(2),
      fx.estaticaEscudo, fx.indicadorAlerta].join('/');
    if (firma === anterior) return;
    anterior = firma;
    capa.style.setProperty('--aire-fx', String(velo));
    capa.style.setProperty('--sol-fx', String(intensidad));
    capa.style.setProperty('--corte-fx', String(apagon));
    capa.classList.toggle('fuerte', clima === 2);
    capa.classList.toggle('estatica', fx.estaticaEscudo);
    capa.classList.toggle('alerta-fija', fx.indicadorAlerta);
    capa.classList.toggle('clima', intensidad > 0);
    capa.classList.toggle('corte', apagon > 0);
  };
}
