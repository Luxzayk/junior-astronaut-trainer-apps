# T0 · Verificación de paridad

## Cómo reproducir la comparación

[EJECUTADO] Con las dependencias de la [línea base](T0-linea-base.md) y desde la raíz del proyecto, se validaron los scripts que siguen. El control de paquete depende de tener un build reciente.

```powershell
npm.cmd run build
npm.cmd run test
npm.cmd run lint
npm.cmd run check
npm.cmd run check:core
```

[LEÍDO] Para aislar una diferencia se puede ejecutar `npm.cmd run test -- tests/simulation-parity.test.ts`. El archivo `tests/fixtures/parity/da031f6.json:1-16` guarda la procedencia y las entradas. El comparador de `tests/simulation-parity.test.ts:5-36` recorre cada jornada, claves y tipos incluidos, y exige igualdad salvo una tolerancia absoluta de 10⁻⁸ para mínimos y finales de los tres recursos. Ante una diferencia, revisar la ruta que indica la prueba, conservar el original y corregir la causa. Un cambio intencional de balance requeriría una referencia separada y revisada.

## Matriz de simulación

[EJECUTADO] Se compararon dos ejecuciones posteriores por caso y una comparación adicional con `assert.deepStrictEqual` frente a la referencia. Los 21 casos coincidieron exactamente, sin usar la tolerancia. Se incluyen los cierres, tiempos, misiones, mínimos, recursos finales, agua baja y daños que devuelve la simulación.

[LEÍDO] Cada política se ejecuta con la semana por defecto y con seis variantes explícitas. La opción por defecto usa el archivo local. Las variantes fijan niveles de J3 y J5 en el proveedor de simulación. El inicio fija los tres recursos al valor indicado. Ver `src/core/game/simulation.ts:182-241,451-514` y `src/core/game/balance.ts:12-16`. Estos casos son deterministas por entradas, sin una semilla de semana. Los minijuegos se resuelven mediante la política del simulador. La prueba de tablero con semilla es independiente.

[EJECUTADO] En la tabla se muestran aire, energía y escudo en ese orden, con tres decimales solo para lectura. Los valores de referencia y los del núcleo coinciden en cada fila. La evacuación indica jornada y segundo dentro de esa jornada.

| J3 / J5 | Inicial | Política | Resultado | Mínimos A / E / Esc | Finales A / E / Esc |
|---|---:|---|---|---|---|
| archivo | 75 | perfecto | completa | 20.275 / 14.870 / 12.630 | 20.275 / 34.720 / 12.630 |
| archivo | 75 | mediocre | J5 · 112 s | 0.000 / 0.000 / 0.000 | 0.000 / 0.000 / 0.000 |
| archivo | 75 | pasivo | J3 · 26 s | 0.000 / 49.747 / 52.635 | 0.000 / 61.380 / 52.635 |
| media / media | 75 | perfecto | completa | 20.275 / 14.870 / 22.630 | 20.275 / 34.720 / 22.630 |
| media / media | 75 | mediocre | J5 · 112 s | 0.000 / 0.000 / 0.000 | 0.000 / 0.000 / 0.000 |
| media / media | 75 | pasivo | J3 · 26 s | 0.000 / 49.747 / 52.635 | 0.000 / 61.380 / 52.635 |
| media / fuerte | 75 | perfecto | completa | 20.275 / 14.870 / 12.630 | 20.275 / 34.720 / 12.630 |
| media / fuerte | 75 | mediocre | J5 · 112 s | 0.000 / 0.000 / 0.000 | 0.000 / 0.000 / 0.000 |
| media / fuerte | 75 | pasivo | J3 · 26 s | 0.000 / 49.747 / 52.635 | 0.000 / 61.380 / 52.635 |
| fuerte / media | 75 | perfecto | completa | 20.275 / 9.870 / 24.630 | 20.275 / 29.720 / 24.630 |
| fuerte / media | 75 | mediocre | J5 · 112 s | 0.000 / 0.000 / 0.000 | 0.000 / 0.000 / 0.000 |
| fuerte / media | 75 | pasivo | J3 · 26 s | 0.000 / 49.747 / 52.635 | 0.000 / 61.380 / 52.635 |
| fuerte / fuerte | 75 | perfecto | completa | 20.275 / 9.870 / 14.630 | 20.275 / 29.720 / 14.630 |
| fuerte / fuerte | 75 | mediocre | J5 · 112 s | 0.000 / 0.000 / 0.000 | 0.000 / 0.000 / 0.000 |
| fuerte / fuerte | 75 | pasivo | J3 · 26 s | 0.000 / 49.747 / 52.635 | 0.000 / 61.380 / 52.635 |
| media / fuerte | 70 | perfecto | completa | 18.280 / 9.870 / 7.630 | 18.280 / 29.720 / 7.630 |
| media / fuerte | 70 | mediocre | J5 · 108 s | 0.000 / 0.000 / 0.000 | 0.000 / 0.000 / 0.000 |
| media / fuerte | 70 | pasivo | J2 · 117 s | 0.000 / 44.875 / 50.649 | 0.000 / 44.875 / 50.649 |
| media / fuerte | 80 | perfecto | completa | 20.275 / 19.870 / 17.630 | 20.275 / 39.720 / 17.630 |
| media / fuerte | 80 | mediocre | J5 · 112 s | 0.000 / 0.000 / 0.000 | 0.000 / 0.000 / 0.000 |
| media / fuerte | 80 | pasivo | J3 · 35 s | 0.000 / 54.747 / 56.690 | 0.000 / 65.300 / 56.690 |

## Comprobaciones complementarias

| Área | Resultado [EJECUTADO] | Prueba o punto de comprobación [LEÍDO] |
|---|---|---|
| Aislamiento | Compilación sin DOM ni tipos globales de Node. 30 módulos TS, dos JSON, cero ciclos de ejecución detectados. 20 casos negativos rechazados y un control válido. | `tests/core-isolation.test.ts:67-104`, `tsconfig.core.json:1-10` |
| Estado | Orden, bajas, instancias separadas, preferencias y tutorial inyectados. El simulador no toca localStorage ni consume Math.random. | `tests/state-events.test.ts:1-64` |
| Aleatoriedad | 600 valores frente a la fórmula original, semillas límite, tres tableros repetibles y flujos independientes. | `tests/random.test.ts:1-41` |
| Mundo | 90 de 90 centros con conversión de ida y vuelta y ruta desde el origen. Longitudes con origen incluido de 11, 10, 8, 15, 3 y 5 para Energía, Invernadero, Escudos, Tanque, Lobby y Refugio. | `tests/movement.test.ts:1-42`, `src/core/world/map.ts:138-191` |
| Interacción | Se mantienen el radio inclusivo de 90, el desempate, la diagonal, la cancelación manual, la proyección de pared y el deslizamiento por ejes. | `tests/interaction.test.ts:1-13`, `tests/movement.test.ts:20-42` |
| Registro | Tres identificadores declarados en el dominio y tres fábricas. La prueba del registro simula Phaser y se ejecuta por separado de las jornadas. | `tests/phaser-registry.test.ts:1-13`, `src/core/minigames/types.ts:1-9` |
| Idioma y contraste | 414 claves ES y 414 EN con los mismos parámetros. 31 pares de contraste evaluados sin incumplimiento, antes y después. | `tests/i18n.test.ts:13-38`, `src/ui/contrast.ts:1` |
| Archivo local | Seis registros de las tres semanas con esEjemplo falso y los mismos dos JSON. No se consultaron fuentes en línea para volver a validarlos. | `src/core/data/eventosLoader.ts:239-305`, [huellas SHA-256](T0-linea-base.md) |

## Recorridos del cliente

[EJECUTADO] Se sirvió dist en 127.0.0.1 con Vite preview y se utilizó Edge sin interfaz, con perfiles de prueba temporales. El servidor se cerró al terminar. En la referencia se revisaron el menú, semanas, tutorial, HUD, demo, pausa, navegación y apertura de Nodos. En el build final se observó lo siguiente mediante entradas de teclado, puntero y tacto emulado y capturas del lienzo.

| Recorrido | Alcance comprobado [EJECUTADO] |
|---|---|
| Inicio | Menú ES y EN, recarga, tres tarjetas de semana, selección de las semanas 1 y 3, persistencia de la semana 3, presentación y salto del tutorial. |
| Partida | HUD, Luni, reloj, movimiento con A, ruta con puntero, uso con E, pausa y reanudación, modo demo y visor de depuración con rendimiento. |
| Minijuegos | Apertura de Nodos, Escudo y Válvulas. Salida de Escudo. Éxito en Válvulas con teclado, vista de elección y misión del invernadero marcada como completada. |
| Eventos | Con depuración se forzaron fuga en J2, fulguración en J3, apagón en J4 y tormenta en J5. Se observó el cambio de recursos y de misiones tras decisiones. |
| Cierre | Cierre de J5 e informe con historial mediante atajo de depuración. Evacuación forzada en demo. |
| Información | Glosario, Fuentes, créditos y ajustes. Se verificó que idioma, sonido desactivado, texto grande y preferencia de movimiento sobrevivieran a una recarga. |
| Tacto | En una ventana emulada de 800 × 450, un toque llevó al astronauta a Energía y otro abrió Nodos con Usar. |
| Red | Cero solicitudes HTTP(S) externas de la página y cero excepciones o mensajes console.error observados en estos recorridos. La instalación de dependencias es independiente del tráfico del juego. |

[EJECUTADO] Se observó solapamiento de porcentajes con decimales en la evacuación forzada de la demo. [LEÍDO] La vista pasa los valores sin redondear en `src/scenes/OverlayScene.ts:1035-1069`. La comparación con HEAD mostró que en esta escena solo cambiaron importaciones. Se conserva el comportamiento y se registra para revisión.

[NO VERIFICABLE] Estas pruebas no certifican el sonido percibido, un dispositivo físico, lectores de pantalla, equivalencia píxel a píxel ni una partida completa sin atajos en cada semana. Se probaron las reglas por simulación y las pantallas por recorridos dirigidos. Para cerrar la validación manual conviene repetir en teléfono el tutorial completo, las tres soluciones, las decisiones de evento y el informe, comprobar el audio tras el primer gesto y revisar el cierre de demo con decimales.

## Aceptación

| Grupo | Estado | Evidencia |
|---|---|---|
| A · Seguridad | [EJECUTADO] Conforme | Rama y referencias estables, sin cambios en el índice, dependencias declaradas, bloqueos o despliegue. |
| B · Motor | [EJECUTADO] Conforme | Comprobación estática, compilación aislada y simulación en Node. |
| C · Adaptadores | [EJECUTADO] Conforme | Sesión, ajustes, audio, tutorial, contrato de vista y preferencias en pruebas y cliente. |
| D · Paridad | [EJECUTADO] Conforme para la matriz | 21 resultados idénticos, mapa, datos, textos y contraste conservados. |
| E · Cliente y paquete | [EJECUTADO] Conforme en Edge automatizado | 189 pruebas, cinco scripts con código 0 y 438 165 bytes gzip. Validación física y auditiva pendiente. |
| F · Entrega | [EJECUTADO] Alcance T0 | Tres documentos, referencia congelada, cambios locales sin preparar, sin nueva dependencia 3D ni implementación de T1. |
