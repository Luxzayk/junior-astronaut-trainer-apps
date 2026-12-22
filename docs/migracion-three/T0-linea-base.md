# T0 · Línea base antes de la extracción

## Punto de comparación

[EJECUTADO] El árbol de trabajo inicial estaba limpio. Rama local `three-lowpoly`. HEAD, `main` y `pre-three` coincidían en `da031f67b897f2580f09a261ad96a6d0aa3fbe00`, con fecha Git 2026-11-15. El único remoto listado fue `origin`. Las referencias remotas locales mostraban `origin/main` y `origin/HEAD`. No se consultó la cuenta de despliegue ni se cambiaron referencias.

[NO VERIFICABLE] La entrega al concurso y la rama de producción efectiva no se deducen de estas referencias. La etiqueta pre-three identifica el punto de separación local.

## Herramientas y dependencias

[EJECUTADO] Windows con PowerShell, Node 24.19.0, npm 11.17.0. Se ejecutó `npm ci --ignore-scripts --no-audit --no-fund --fetch-retries=1` con el bloqueo existente. Se instalaron 198 paquetes locales. El estado de Git siguió limpio tras la instalación y la línea base. No se ejecutó el script clean.

| Paquete | Declaración [LEÍDO] | Resolución local [EJECUTADO] |
|---|---|---|
| Phaser | `package.json:25` ^4.2.1 | 4.2.1 |
| TypeScript | `package.json:40` ^7.0.2 | 7.0.2 |
| Vite | `package.json:28` ^8.3.0 | 8.3.8 |
| Vitest | `package.json:29` ^5.1.0 | 5.1.0 |
| esbuild | `package.json:37` ^0.28.2 | 0.28.2 |

[EJECUTADO] Las secciones de dependencias y desarrollo coincidían con la entrada raíz de package-lock.json. [LEÍDO] Bun declara esbuild ^0.25.0 y resuelve 0.25.12 en `bun.lock:28,350`. Se utilizó npm para mantener el entorno de referencia. No se sincronizaron los dos archivos de bloqueo.

## Comandos y medidas

[EJECUTADO] Tiempos de pared de una ejecución por comando con npm.cmd, en segundos. Todos los comandos ejecutados en la tabla devolvieron código 0. Los tiempos incluyen el arranque del proceso y no son una prueba de rendimiento del juego.

| Comando | Original | Final |
|---|---:|---:|
| npm run build | 3,610 | 3,676 |
| npm run test | 5,725 | 6,634 |
| npm run lint | 1,880 | 2,043 |
| npm run check | 1,333 | 1,447 |
| npm run check:core | No existía | 1,353 |

| Indicador [EJECUTADO] | Original | Final | Cambio |
|---|---:|---:|---:|
| Módulos transformados por Vite | 71 | 81 | +10 |
| Archivos de prueba | 25 | 32 | +7 |
| Pruebas aprobadas | 130/130 | 189/189 | +59 |
| Archivos en dist | 43 | 43 | 0 |
| dist, bytes | 2 227 742 | 2 228 028 | +286 |
| JS, bytes | 1 689 729 | 1 690 015 | +286 |
| JS gzip nivel 9, bytes | 438 070 | 438 165 | +95 |

[EJECUTADO] El control de paquete aplica un límite de 1 258 291 bytes gzip y comprobó la política de URL. Vite mostró en ambos builds la advertencia de fragmentos mayores de 500 kB tras minificación. Su estimación gzip usa otra compresión. Para comparar se usó siempre scripts/check-bundle.mjs. Se generó y conservó dist, ignorado por Git.

## Evidencia conservada

[EJECUTADO] El conjunto de referencia se generó con el código original, antes de mover los módulos. Dos ejecuciones por caso coincidieron. La prueba de paridad se ejecutó entonces con las pruebas existentes y pasaron 152 en 26 archivos. Se mantuvo congelada la referencia. SHA-256 de las copias de trabajo al inicio y al final de la extracción, con los mismos bytes en ambos puntos.

| Archivo | SHA-256 |
|---|---|
| tests/fixtures/parity/da031f6.json | `0142FDAA8BFF9FA1066AB4289ECDDC041ACB3D123C81A6B92C1FDF87C462FEDD` |
| eventos.json | `A1F4ACE1B2D36A0BFC5E900BED9586F1A3199DC0B2109F53B3703778AF411507` |
| osdr.json | `A5D5199D6B8C1CA867E6CCB265B5A042D66B170C9C6A8315F4DCC405BEBB07F1` |
| package-lock.json | `9EC92E8E588C148CEBB7EB1FD377187FBB6A3F27A24F18539A76F1BF16EA095C` |
| bun.lock | `DF68CEE54817344FF6CA4ED5403C276ABEC99B8FDE9B7545C0D1393C266F8625` |

## Diferencias a confirmar

- [LEÍDO] `README.md:8,95`, `src/core/data/creditos.ts:41` y `src/core/data/fuentes.ts:72-77` mencionan Phaser 3. La versión que se ejecutó es 4.2.1.
- [LEÍDO] El menú anuncia cuatro minutos de demo y hay referencias a jornadas de tres minutos en `src/core/i18n/index.ts:54,416` y `src/core/data/glosario.ts:88-89`. Los dos temporizadores valen 120 segundos en `src/core/game/balance.ts:3,194`. El tiempo real puede incluir pausas.
- [LEÍDO] `README.md:54,133` conserva la ruta previa de eventos. La ruta vigente se recoge en [Arquitectura](T0-arquitectura.md). Los textos históricos y el balance se mantuvieron.
