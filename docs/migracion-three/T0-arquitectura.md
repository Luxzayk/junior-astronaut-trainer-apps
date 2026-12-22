# T0 · Arquitectura y rutas

[LEÍDO] El cliente sigue arrancando con Phaser en `src/main.ts:8,43-89`. Se ha separado el motor que calcula el estado de la partida. Los ajustes, los datos, el dibujo y las vistas siguen comunicándose mediante los contratos que se describen a continuación.

## Dependencias permitidas

```text
main / escenas / arte / efectos / vistas Phaser
      |                |
      v                |
 platform              |
      |                |
      +-----> core <---+
                |
           ES2022 y JSON local
```

| Capa | Contrato y responsabilidad | Evidencia [LEÍDO] |
|---|---|---|
| Motor | Cada simulación crea su propia instancia. Recibe segundos y un proveedor. La segunda opción permite leer la semana, notificar su elección e inyectar azar. | `src/core/game/state.ts:263-284,466-475,618`, `src/core/game/simulation.ts:229-241` |
| Eventos | Se conservan los conjuntos de suscriptores, el orden de entrega, la baja devuelta por on, off y la emisión privada. No se incorporó una biblioteca. | `src/core/game/state.ts:275-305,436-460` |
| Sesión | El cliente crea sus instancias de estado y tutorial. El proveedor del motor cliente deriva avisos a la consola. El analizador sin receptor permanece silencioso y sigue devolviendo ejemplos cuando faltan datos. | `src/platform/session.ts:1-17`, `src/core/data/eventosLoader.ts:239-305` |
| Preferencias | El núcleo normaliza datos y recibe la preferencia de movimiento. La plataforma consulta matchMedia, conserva la clave entrenador_lunar_ajustes_v1, valida JSON y mantiene una copia en memoria si el almacenamiento falla. | `src/core/settings.ts:21-72`, `src/platform/settings.ts:12-66`, `src/platform/storage.ts:3-70` |
| Tutorial | El cliente inyecta la lectura de preferencias y el marcado de tutorialVisto. El motor aislado admite argumentos en memoria. | `src/core/game/tutorial.ts:88-92,118-124,330-340`, `src/platform/session.ts:13-17` |
| Idioma | Las tablas y la interpolación se quedan en memoria. El parámetro de idioma explícito prevalece. Los getters del cliente comparten el idioma activo y la plataforma lo sincroniza al leer o emitir preferencias. | `src/core/i18n/index.ts:3-14,1047-1077`, `src/platform/settings.ts:32-59` |
| Mapa | Cuadrícula lógica de 20 × 10 con unidades de 64 y origen vertical 80. Se conservan el mapa ASCII, la conversión inversa, la búsqueda en anchura y la colisión por ejes. | `src/core/world/grid.ts:1-5`, `src/core/world/map.ts:50-63,204-225,285-328`, `src/core/world/pathfinding.ts:1-96` |
| Movimiento | Proyección al suelo caminable, umbral de 8, dirección normalizada y consumo por tramo. La última estación gana un empate de distancia. Phaser aún lee teclas, guarda la ruta y aplica cada paso. | `src/core/world/movement.ts:5-44`, `src/core/world/interaction.ts:4-20`, `src/scenes/BaseScene.ts:1418,1446,1473,1567` |
| Presentación | Las salas y elecciones usan identificadores semánticos. La paleta se resuelve en UI. El mapa conserva algunos valores de composición 2D para compatibilidad, como los cráteres y el desplazamiento de etiqueta. | `src/core/world/map.ts:26-35,193-203`, `src/core/game/jornadas.ts:74,86,384`, `src/ui/theme.ts:71-78` |
| Minijuegos | Identificadores, resultados, parámetros y reglas siguen en el núcleo. MinigameView, el contenedor de Phaser, las fábricas, el teclado y el dibujo quedan en el cliente. | `src/core/minigames/types.ts:1-9`, `src/minigames/view.ts:1-13`, `tests/phaser-registry.test.ts:1-13` |
| Luni y efectos | El ánimo, las frases, los umbrales y los límites se calculan sin dibujar. Las vistas siguen a cargo de la representación. | `src/core/game/mascota.ts:17-54`, `src/core/game/efectos.ts:40-116`, `src/art/mascota.ts:1-15`, `src/fx/efectos.ts:1-20` |
| Plataforma | El acceso al audio del navegador, los gestos de activación y las banderas demo/debug/perf quedan fuera del núcleo. | `src/platform/audio/audio.ts:54-61,91-101`, `src/platform/flags.ts:1-29`, `src/config.ts:1-6` |

## Aleatoriedad y tiempo

[LEÍDO] `src/core/random.ts:1-25` conserva el generador de 32 bits. La semilla cero es válida para las estrellas y se normaliza a uno para minijuegos. `crearFlujo` permite separar secuencias por canal. Es una opción disponible para futuras integraciones. La partida normal mantiene la aleatoriedad existente cuando no recibe semilla o generador, según `src/core/game/balance.ts:19`, `src/core/game/semanas.ts:100`, `src/core/minigames/nodos.ts:240` y `src/core/random.ts:12`.

[LEÍDO] `simularSemana` usa entradas explícitas y un generador constante para la construcción previa al inicio, en `src/core/game/simulation.ts:229-241`. El reloj de la lógica avanza por incrementos de segundos. El bucle real, la cámara y el renderizado continúan en Phaser. Para comparar partidas independientes hay que fijar las entradas y el idioma cuando se comparen textos.

## Inventario de movimientos

[EJECUTADO] Se verificaron los siguientes 28 destinos. Las rutas de origen pertenecen a da031f6. Las extracciones adicionales figuran debajo de la tabla.

| Origen | Destino principal |
|---|---|
| `src/game/balance.ts` | `src/core/game/balance.ts` |
| `src/game/bitacora.ts` | `src/core/game/bitacora.ts` |
| `src/game/clock.ts` | `src/core/game/clock.ts` |
| `src/game/closing.ts` | `src/core/game/closing.ts` |
| `src/game/events.ts` | `src/core/game/events.ts` |
| `src/game/informe.ts` | `src/core/game/informe.ts` |
| `src/game/jornadas.ts` | `src/core/game/jornadas.ts` |
| `src/game/missions.ts` | `src/core/game/missions.ts` |
| `src/game/semanas.ts` | `src/core/game/semanas.ts` |
| `src/game/simulation.ts` | `src/core/game/simulation.ts` |
| `src/game/state.ts` | `src/core/game/state.ts` |
| `src/game/tutorial.ts` | `src/core/game/tutorial.ts` |
| `src/game/map.ts` | `src/core/world/map.ts` |
| `src/game/pathfinding.ts` | `src/core/world/pathfinding.ts` |
| `src/game/glosario.ts` | `src/core/data/glosario.ts` |
| `src/game/settings.ts` | `src/platform/settings.ts` |
| `src/data/creditos.ts` | `src/core/data/creditos.ts` |
| `src/data/eventosLoader.ts` | `src/core/data/eventosLoader.ts` |
| `src/data/fuentes.ts` | `src/core/data/fuentes.ts` |
| `src/data/eventos.json` | `src/core/data/eventos.json` |
| `src/data/osdr.json` | `src/core/data/osdr.json` |
| `src/minigames/types.ts` | `src/core/minigames/types.ts` |
| `src/minigames/nodos.ts` | `src/core/minigames/nodos.ts` |
| `src/minigames/valvulas.ts` | `src/core/minigames/valvulas.ts` |
| `src/minigames/escudo.ts` | `src/core/minigames/escudo.ts` |
| `src/audio/audio.ts` | `src/platform/audio/audio.ts` |
| `src/audio/sonidos.ts` | `src/platform/audio/sonidos.ts` |
| `src/i18n.ts` | `src/core/i18n/index.ts` |

| Origen del comportamiento [LEÍDO] | Archivos adicionales |
|---|---|
| config | `src/core/world/grid.ts`, `src/platform/flags.ts` |
| settings, state y tutorial | `src/core/settings.ts`, `src/platform/storage.ts`, `src/platform/session.ts` |
| BaseScene | `src/core/world/movement.ts`, `src/core/world/interaction.ts` |
| art/mascota y fx/efectos | `src/core/game/mascota.ts`, `src/core/game/efectos.ts` |
| texturas y generadores de minijuegos | `src/core/random.ts` |
| minigames/types | `src/minigames/view.ts` |

## Barreras de mantenimiento

- [LEÍDO] `tsconfig.core.json:1-10` comprueba los tipos con ES2022, sin tipos globales de Node ni bibliotecas DOM, sin emitir archivos. Ejecutar `npm run check:core` además de `npm run lint`.
- [LEÍDO] `tests/core-isolation.test.ts:1-104` analiza el árbol sintáctico de los módulos, resuelve destinos reales, rechaza dependencias externas, rutas fuera del núcleo, imports dinámicos indeterminados, tipos ajenos y accesos prohibidos. El grafo de ejecución excluye enlaces solo de tipos. Los casos de control incluyen ejemplos prohibidos y cadenas válidas.
- [LEÍDO] El analizador usa `rolldown/utils`, transitivo de Vite en `package-lock.json:3975`. Revisar la disponibilidad de esa exportación si se cambia de gestor o versión de Vite. Es una comprobación estática, con una lista conservadora de identificadores reservados, que se complementa con TypeScript y las pruebas de ejecución.
- [LEÍDO] `tests/no-red.test.ts:29-94` cubre llamadas de red y restringe las URL documentales a módulos concretos. La auditoría del paquete compilado se ejecuta con `npm run check` después de generar dist.
- [LEÍDO] La documentación anterior conserva rutas antiguas en `README.md:54,133` y en el comentario de `scripts/fetch-donki.mjs:5`. El directorio de archivo manual sigue siendo `src/data/donki/` según ese script, línea 25. Estos archivos quedan fuera de la edición de T0.
