import { describe, expect, it } from 'vitest';
import { InstancedMesh, Mesh, OrthographicCamera, Raycaster, Vector3 } from 'three';
import { construirBase } from '../src/render3d/base';
import { crearAstronauta } from '../src/render3d/player';
import { colocarCamara, mundo, vista } from '../src/render3d/camera';
import { isWalkable, tileACentroPx } from '../src/core/world/map';
import { MAP_COLS, MAP_ROWS } from '../src/core/world/grid';

describe('Arte procedural de la base', () => {
  const base = construirBase();
  base.updateMatrixWorld(true);

  it('repite el relieve y las rocas por semilla sin desplazar la infraestructura', () => {
    function datos(grupo: typeof base) {
      const terreno = grupo.children[0] as Mesh;
      const instancias = (nombre: string) => (grupo.getObjectByName(nombre) as InstancedMesh).instanceMatrix.array;
      return {
        suelo: terreno.geometry.getAttribute('position').array,
        rocas: instancias('roca'), bloques: instancias('bloque'), luces: instancias('luz'),
      };
    }
    const original = datos(base);
    expect(datos(construirBase(2026))).toStrictEqual(original);
    const otra = datos(construirBase(2027));
    expect(otra.suelo).not.toEqual(original.suelo);
    expect(otra.rocas).not.toEqual(original.rocas);
    expect(otra.bloques).toStrictEqual(original.bloques);
    expect(otra.luces).toStrictEqual(original.luces);
  });

  it.each([[1600, 830], [390, 758], [844, 304]])(
    'deja libres el centro y la línea de visión de las 90 casillas en %i × %i', (w, h) => {
      const camara = new OrthographicCamera();
      colocarCamara(camara, w, h, 1, vista(w, h).centro);
      const haciaCamara = camara.getWorldDirection(new Vector3()).negate();
      const arriba = new Vector3(0, 1, 0);
      const rayo = new Raycaster();
      const opacas = base.children.filter(o => o instanceof Mesh && !o.material.transparent);
      let total = 0;
      for (let f = 0; f < MAP_ROWS; f++) for (let c = 0; c < MAP_COLS; c++) {
        if (!isWalkable(c, f)) continue;
        total++;
        const centro = tileACentroPx(c, f);
        rayo.set(mundo(centro, 0.2), arriba);
        expect(rayo.intersectObjects(opacas).length, 'paso ' + c + ',' + f).toBe(0);
        rayo.set(mundo(centro, 0.88), haciaCamara);
        expect(rayo.intersectObjects(opacas).length, 'vista ' + c + ',' + f).toBe(0);
      }
      expect(total).toBe(90);
    },
  );

  it('mantiene articulaciones independientes y un número acotado de lotes', () => {
    const a = crearAstronauta();
    expect(new Set([a.casco, ...a.brazos, ...a.piernas]).size).toBe(5);
    const mallas: Mesh[] = [];
    for (const raiz of [base, a.grupo]) raiz.traverse(o => { if (o instanceof Mesh) mallas.push(o); });
    expect(mallas.length).toBeLessThanOrEqual(32);
    for (const { geometry } of mallas) {
      geometry.computeBoundingSphere();
      expect(Number.isFinite(geometry.boundingSphere?.radius)).toBe(true);
    }
  });
});
