import { existsSync, readFileSync, realpathSync, readdirSync } from 'node:fs';
import { dirname, relative, resolve, sep } from 'node:path';
import { parseSync } from 'rolldown/utils';
import { describe, expect, it } from 'vitest';

const raiz = realpathSync('src/core');
const prohibidos = new Set([
  'Phaser', 'THREE', 'window', 'document', 'self', 'navigator', 'location', 'globalThis',
  'localStorage', 'sessionStorage', 'indexedDB', 'Storage', 'AudioContext', 'Audio',
  'HTMLCanvasElement', 'HTMLElement', 'KeyboardEvent', 'PointerEvent', 'WebGLRenderingContext',
  'requestAnimationFrame', 'cancelAnimationFrame', 'setTimeout', 'setInterval', 'performance',
  'fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'require', 'process', 'eval', 'Function',
]);

function resolver(archivo: string, ruta: string): string | undefined {
  if (!/^(\.{1,2}|@)\//.test(ruta)) return;
  const base = ruta.startsWith('@/') ? resolve(ruta.slice(2)) : resolve(dirname(archivo), ruta);
  for (const sufijo of ['', '.ts', '.tsx', '/index.ts', '/index.tsx']) {
    const candidato = base + sufijo;
    if (!/\.(?:[cm]?[jt]sx?|json)$/.test(candidato) || !existsSync(candidato)) continue;
    const destino = realpathSync(candidato);
    if (destino.startsWith(raiz + sep)) return destino;
  }
}

// Se inspeccionan también los tipos y reexportaciones. Solo los enlaces de ejecución
// forman parte del grafo de ciclos. Las cadenas de i18n y los comentarios son datos.
function analizar(archivo: string, fuente: string) {
  const errores: string[] = [];
  const enlaces = new Set<string>();
  const ast = parseSync(archivo, fuente);
  for (const error of ast.errors) errores.push(error.message);

  function visitar(valor: unknown): void {
    if (!valor || typeof valor !== 'object') return;
    const nodo = valor as Record<string, unknown>;
    const tipo = String(nodo.type);
    const error = (mensaje: string) => errores.push(
      relative(raiz, archivo) + ':' + fuente.slice(0, Number(nodo.start)).split('\n').length + ' ' + mensaje,
    );
    if (tipo === 'Identifier' && prohibidos.has(String(nodo.name))) error(String(nodo.name));
    if (tipo === 'CallExpression' && (nodo.callee as {name?: string}).name === 'Date') error('reloj del sistema');
    if (tipo === 'MetaProperty') error('metapropiedad');
    if (tipo === 'NewExpression' && (nodo.callee as {name?: string}).name === 'Date'
        && !(nodo.arguments as unknown[]).length) error('reloj del sistema');
    if (tipo === 'MemberExpression' && (nodo.object as {name?: string}).name === 'Date') {
      const p = nodo.property as { name?: string; value?: string };
      if ((p.name ?? p.value) === 'now') error('Date.now');
    }
    const origen = tipo === 'TSExternalModuleReference' ? nodo.expression : nodo.source;
    if (origen && ['ImportDeclaration', 'ExportNamedDeclaration', 'ExportAllDeclaration',
      'ImportExpression', 'TSImportType', 'TSExternalModuleReference'].includes(tipo)) {
      const ruta = (origen as {value?: unknown}).value;
      const destino = typeof ruta === 'string' && resolver(archivo, ruta);
      if (!destino) error('dependencia fuera del núcleo o indeterminada ' + String(ruta));
      else if (tipo !== 'TSImportType' && nodo.importKind !== 'type' && nodo.exportKind !== 'type') {
        const items = nodo.specifiers as {importKind?: string; exportKind?: string}[] | undefined;
        if (!items?.length || !items.every(i => (i.importKind ?? i.exportKind) === 'type')) enlaces.add(destino);
      }
    }
    for (const hijo of Object.values(nodo)) visitar(hijo);
  }
  visitar(ast.program);
  return { errores, enlaces };
}

describe('Aislamiento de src/core', () => {
  it('solo usa el propio núcleo y ECMAScript, sin ciclos de ejecución', () => {
    const archivos = readdirSync(raiz, { recursive: true, encoding: 'utf8' })
      .filter(f => /\.[cm]?[jt]sx?$/.test(f)).map(f => realpathSync(resolve(raiz, f)));
    expect(archivos.length).toBeGreaterThan(0);
    const grafo = new Map<string, Set<string>>();
    for (const archivo of archivos) {
      expect(archivo.startsWith(raiz + sep)).toBe(true);
      const { errores, enlaces } = analizar(archivo, readFileSync(archivo, 'utf8'));
      expect(errores).toEqual([]);
      grafo.set(archivo, enlaces);
    }
    const vistos = new Set<string>();
    function recorrer(archivo: string, camino: string[]): void {
      if (vistos.has(archivo)) return;
      expect(camino).not.toContain(archivo);
      for (const proximo of grafo.get(archivo) ?? []) recorrer(proximo, [...camino, archivo]);
      vistos.add(archivo);
    }
    for (const archivo of archivos) recorrer(archivo, []);
  });

  const prueba = resolve(raiz, 'ejemplo.ts');
  it.each([
    "import type { Scene } from 'phaser'", "export * from 'three/addons'",
    "type Vista = import('phaser').Game", "import('three')", 'import(ruta)',
    "import '../platform/settings'", "export { x } from '@/src/ui/theme'",
    "import fs from 'node:fs'", "require('phaser')", "globalThis['window']",
    'document.body', 'localStorage.clear()', 'new AudioContext()', 'requestAnimationFrame(fn)',
    'fetch(url)', 'performance.now()', 'Date.now()', "Date['now']()", 'new Date()', 'Date()',
  ])('rechaza %s', fuente => {
    expect(analizar(prueba, fuente).errores.length).toBeGreaterThan(0);
  });
  it('admite fechas explícitas, tipos locales, comentarios y texto traducible', () => {
    const fuente = "import type { Idioma } from './settings'; // window\nnew Date(0); const s = 'Phaser fetch';";
    expect(analizar(prueba, fuente).errores).toEqual([]);
  });
});
