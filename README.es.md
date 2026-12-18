# Second Witness

[English](README.md) · Español

**[Abrir Second Witness →](https://gmassello.github.io/second-witness/)** · **[Video de demo (2 min, en inglés) →](https://youtu.be/BVPfpp1St1o)**

Qué cámaras de meteoros de la [Global Meteor Network](https://globalmeteornetwork.org/) (GMN) trabajan solas, y en cuáles se apoya la red.

Un meteoro solo tiene órbita cuando lo ven al menos dos cámaras desde lugares distintos. Una cámara cuyos meteoros no ve ninguna otra sigue grabando, pero esos meteoros nunca se vuelven órbitas. Second Witness muestra, para cada cámara de GMN, quién confirma sus meteoros, quién depende de ella y qué puede hacer su dueño.

**Para quién:** primero para dueños de cámaras de GMN, y para coordinadores nacionales. Sin cuenta y sin instalar nada: la página corre en tu navegador, no envía nada a ningún lado y se actualiza dos veces por día desde los archivos públicos de GMN.

**En producción y en uso.** La página está publicada desde el 2026-12-06, cuando se anunció en la lista de correo de GMN; esa misma semana respondieron operadores, uno en Brasil preguntó cómo funciona una etiqueta y la respuesta quedó en la página, y un coordinador del Reino Unido la está difundiendo. En octubre de 2026 subieron datos 1.431 cámaras de GMN en 46 países.

**Datos reales, nada simulado.** Cada número de la página, de este README y del video sale de los archivos públicos de trayectorias de GMN ([globalmeteornetwork.org/data](https://globalmeteornetwork.org/data/)). Cada pareja trae códigos de trayectoria de GMN y un link que abre esos meteoros en el mapa de meteoros de GMN, así que cualquier cifra se puede comprobar en la fuente. El fixture de octubre de 2026 en `store/` es un mes real congelado para los tests, y los operadores citados escribieron en la lista de correo pública de GMN.

## Preguntas que responde

GMN tiene unas 1.400 cámaras de voluntarios. Cada una sube sus detecciones todas las noches, y una órbita se calcula solo cuando dos o más cámaras vieron el mismo meteoro. Nadie ve la red como red: cuando una cámara se apaga, al operador cuyas órbitas dependían de ella no le avisan, y una cámara que detecta meteoros todas las noches pero no comparte ninguno se ve sana en su propia página de estado.

Cada link abre un ejemplo real en la página publicada:

| Pregunta | Ejemplo |
|---|---|
| ¿Mi cámara tiene pareja? | [ES001G](https://gmassello.github.io/second-witness/#/station/ES001G) |
| ¿Por qué mi cámara no empareja? | [ES000C](https://gmassello.github.io/second-witness/#/station/ES000C) |
| ¿La giro, y hacia dónde? | [AU0047](https://gmassello.github.io/second-witness/#/turn/AU0047) |
| ¿Con quién hablo? | [ES001G](https://gmassello.github.io/second-witness/#/talk/ES001G) |
| ¿Dónde están mis parejas? | [ES001G](https://gmassello.github.io/second-witness/#/map/ES001G) |
| ¿Qué pierde la red si mi cámara se apaga? | [HU000B](https://gmassello.github.io/second-witness/#/station/HU000B) |
| ¿Cómo le fue en los últimos 12 meses? | [ES001G](https://gmassello.github.io/second-witness/#/history/station/ES001G) |
| ¿Qué cambió desde el mes pasado? (coordinadores) | [Cambios](https://gmassello.github.io/second-witness/#/changes) |
| ¿Qué tan frágil es mi país? (coordinadores) | [España](https://gmassello.github.io/second-witness/#/country/ES) |
| ¿Serviría una cámara nueva acá? | [Indiana](https://gmassello.github.io/second-witness/#/plan?lat=40.4&lon=-86.9) |

La página de un país lista todas sus cámaras, una fila por cámara con su estado, órbitas, parejas y cuántas confirman solas ([Croacia](https://gmassello.github.io/second-witness/#/country/HR)); "Pocas parejas primero" pone arriba las cámaras que funcionan con menos parejas, para ver dónde el país está flojo. En "Quién podría girar", una cámara con dos o más parejas que la confirman solas ve que no necesita girar, y una cámara que ya fue pareja en un mes anterior lo dice, con ese mes y sus meteoros compartidos. Para una cámara que solo puede girar un poco, cada candidata muestra también el cielo compartido con el giro limitado a 45° y a 90°, y la mejor cámara dentro de cada límite.

**Planear una cámara nueva**: ponés una posición y, si querés, un acimut y una elevación; la página lista las cámaras instaladas a 5–600 km cuyo campo a 100 km compartiría cielo con la nueva, de mayor a menor, con los km² y sus órbitas del mes, cada una marcada como estimación. El campo nuevo se toma de la cámara más cercana con elevación parecida, girado y movido, y la página la nombra. Sin acimut sugiere hasta cinco direcciones cada 15°. Lo pidieron en la lista de GMN ([#16589](https://globalmeteornetwork.groups.io/g/main/message/16589)); la posición queda solo en el link.

Una pareja **confirma sola** cuando algunos meteoros de tu cámara los vieron solo ellas dos: si esa pareja se apaga, esas órbitas se pierden. Con 2 parejas y 1 que confirma sola, tus órbitas dependen de esa.

En la historia de 12 meses, **perdió una pareja** marca el mes en que una cámara que compartía meteoros con esta el mes anterior no confirmó ningún meteoro con ninguna cámara, y la nombra con los meteoros que compartían ([BR001W](https://gmassello.github.io/second-witness/#/history/station/BR001W) en octubre de 2026). Una pareja que solo dejó de emparejarse con esta cámara pero sigue confirmando con otras no cuenta; una cámara que se queda sin ninguna pareja se marca **sin pareja**.

## Lo que dijeron miembros de GMN

La página se anunció en la lista de correo de GMN el 2026-12-06 ([#16574](https://globalmeteornetwork.groups.io/g/main/message/16574)). Dos operadores de cámaras respondieron ese mismo día: "an excellent tool" ([#16575](https://globalmeteornetwork.groups.io/g/main/message/16575)) y "looks cool as well" ([#16576](https://globalmeteornetwork.groups.io/g/main/message/16576)). Un coordinador del Reino Unido ([#16578](https://globalmeteornetwork.groups.io/g/main/message/16578)) marcó el alcance: a la mayoría de las cámaras del Reino Unido no les hace falta, porque las suyas emparejan con hasta 47 otras, pero se la va a sugerir a operadores de zonas con poca cobertura, donde algunas ubicaciones del extremo norte y del oeste podrían ganar si reorientan la cámara. Ese es el público: la cámara en el borde de la red, no la región densa.

## Cómo usarla

1. En la [página de inicio](https://gmassello.github.io/second-witness/), elegí tu país y tu cámara en **Tu cámara**, o escribí su código (`ES001G`). La lista se ordena por nombre o por órbitas y se filtra por estado, cambio del mes o si depende de una sola pareja.
2. La página de tu cámara dice en una frase cómo está y el próximo paso: hablar con la pareja de la que depende, revisar la calibración, o un giro estimado hacia una cámara que podría confirmar sus meteoros.
3. Con **Seguir** queda en la página de inicio, solo en este navegador. El link de la lista (`#/mine/<códigos>`) lleva tus cámaras a otro dispositivo.
4. Arriba se cambia el idioma (inglés, español), el tema (claro, oscuro) y el detalle (llano, técnico). Cada vista tiene su propio link para compartir. Debajo de la cabecera, un camino (Toda la red › España › ES001G › Mapa) lleva hacia atrás, y las páginas de una estación comparten una fila de pestañas: resumen, quién podría girar, mapa, con quién hablar, historia de 12 meses y cadena.
5. Para ubicar una cámara nueva, **Nueva cámara**, arriba, pide una posición y, si querés, una orientación, y lista las cámaras instaladas que compartirían su cielo; sin orientación sugiere direcciones.

## Cómo usa Relate

| Pieza de Relate | Qué hace Second Witness con ella |
|---|---|
| Store `.rl` de un solo archivo | Un mes versionado en el repo (`store/gmn-202610.rl`) y doce meses como asset de un release |
| `relate --load <url>` | Consultar el store directo desde GitHub o Pages, sin clonar |
| Build WebAssembly de Relate | La página corre el mismo Cypher en el navegador (`site/vendor/relate-wasm`) |
| Paquete Python `relate-db` | El servidor MCP (diez tools de solo lectura para un agente) y cualquier script: `relate.connect(ruta, read_only=True).execute(consulta, parámetros)` |
| Cypher | `allShortestPaths` para la cadena de testigos, `CALL { … UNION ALL … }` para ordenar con quién hablar, `OPTIONAL MATCH` y parámetros en dieciocho consultas compartidas |
| `point.distance` | "Plan a new camera" busca las cámaras a 5–600 km de la posición con la distancia espacial de Relate (`queries/near.cypher`) |
| Índice de texto completo | El buscador: `db.index.fulltext.queryNodes` sobre códigos de estación y nombres de país, que perdona un país mal escrito ("brazl" encuentra Brasil) |
| `vector.similarity.cosine` | "Cámaras que ven el cielo como esta": coseno de una firma de 20 números por cámara y mes (lluvias y velocidades, menos el promedio de la red) |

Las mismas consultas de `queries/*.cypher` corren en la CLI, en la página y en el MCP, y los tests comprueban que devuelvan las mismas filas. El modelo del grafo, qué se precalcula y qué no puede saber el grafo están en [How it uses Relate](README.md#how-it-uses-relate) (en inglés).

**Un store, cuatro formas de preguntar.** Solo la página está en producción: los operadores de GMN la usan en https://gmassello.github.io/second-witness/, donde Relate corre como WebAssembly. El servidor MCP, la CLI y el cliente Python son corridas reales sobre el mismo store con las mismas consultas, no servicios desplegados. El video de demo cuenta cuatro preguntas reales de la lista de GMN, una por superficie:

| Superficie | Estado | Quién preguntó | Pregunta | Qué devolvió |
|---|---|---|---|---|
| Servidor MCP (`relate-db`), usado por un agente | Corrida real, grabada | Un operador de Brasil | ¿Cómo funciona la marca "perdió una pareja"? | `station_history` de BR001W: en octubre de 2026 perdió a BR000R, con los 10 meteoros que compartían en septiembre ([corrida grabada](docs/agent-run.md#second-run-br001w)) |
| Relate WebAssembly, en la página | En producción, la usan los operadores | Un operador de España | ¿Vale la pena girar mi cámara al norte? | [ES001G](https://gmassello.github.io/second-witness/#/station/ES001G): en octubre de 2026, 2 parejas y 1 la confirma sola, así que con quién hablar y quién podría girar; el link abre el último mes con datos suficientes, y un menú elige otro |
| CLI `relate` | Corrida real | Un coordinador del Reino Unido | ¿Qué cámaras de zonas poco cubiertas podrían usarlo? | `lonely_cameras.cypher` con `country='"UK"'`: las 15 cámaras británicas que corrieron en octubre sin pareja |
| Cliente Python de Relate (`relate-db`), desde un script | Corrida real | El operador de UK000B, una de esas cámaras ([#16551](https://globalmeteornetwork.groups.io/g/main/message/16551)) | "Sigue descalibrada": ¿conviene girarla? | `verdict.cypher`, el próximo paso de la página, sobre el store de doce meses: 8 parejas en marzo de 2026 y ninguna desde entonces, así que revisar la calibración antes de girarla hacia UK007J |

## Probarlo

Sin clonar nada, con la CLI `relate` 1.2.0 (`curl -fsSL https://relatedb.ai/install.sh | sh`):

```bash
relate --load https://github.com/gmassello/second-witness/raw/main/store/gmn-202610.rl \
  "MATCH (s:Station {code: 'HU000B'})-[t:STATS {month: '202610'}]->() RETURN t.two_station_orbits AS orbits_lost"
```

Devuelve cuántas órbitas de octubre de 2026 perderían su segundo testigo si HU000B se apagara; la cifra está en la tabla [Numbers in this README](README.md#numbers-in-this-readme), que un test recalcula contra el store. Instalación, página local, servidor MCP, tests y reconstrucción desde GMN: [Setup and run](README.md#setup-and-run) (en inglés).

## Datos y crédito

Datos: Global Meteor Network, licencia CC BY 4.0, de https://globalmeteornetwork.org/data/. Como pide GMN, citar el sitio y Vida et al. (2020) y Vida et al. (2021), como figuran en esa página. No se guarda nada personal: GMN publica las estaciones solo por código, y Second Witness también.

Código: MIT ([LICENSE](LICENSE)).
