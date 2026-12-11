# Revision de usabilidad y diseno — Second Witness

Probado en Chrome (2026-12-08) contra el sitio publicado https://gmassello.github.io/second-witness/
(build `stamp` del deploy del dia, mes 2026-12 parcial), con `localStorage` limpio, en tema oscuro y
claro, a 1209x623 (ventana real) y a 320, 390, 560 y 1440 px de ancho (iframe, `innerWidth` leido).
Cada hallazgo lleva la medicion que lo sostiene. Las buenas practicas citadas salen de fuentes
primarias.

La base esta sana: contraste, reflow, CLS, tamano de letra y semantica de navegacion pasan. Los dos
hallazgos que importan tienen **una sola causa en una linea** (`site/app.js:280`): el render le saca
el foco a quien esta usando la pagina.

## Lo que ya esta bien

| Verificado | Medicion |
|---|---|
| Contraste, inicio y estacion, dos temas | 31 estilos de texto en el inicio y 16 en ES001G, 0 debajo de 4.5:1 (3:1 en texto grande), oscuro y claro |
| Reflow | `scrollWidth` 308/378/548/1428 contra 320/390/560/1440: sin scroll horizontal en ningun ancho, ni en el inicio ni en `#/station/ES001G` |
| Header | `position: static`: no tapa el foco (2.4.11 no aplica); 210 px a 320 (30% del alto), 118 px a 1440 |
| Tamano de letra | `<p>` pasa de 16px a 24px al subir el `font-size` raiz: responde a la preferencia del navegador |
| CLS en carga limpia | `cls: 0`, sin shifts > 0.005 en 14 s; LCP a 64 ms (`P.lede`, texto del HTML) |
| Estado de carga | `<p class="loading" role="status">` en `main` mientras carga: el progreso se anuncia |
| Pestanas de la estacion | son `<a>` con `aria-current="page"`, sin `role=tab`: no prometen un contrato de flechas que no cumplen |
| Skip link, `lang`, landmarks | skip link presente; `lang` cambia a `en` al apretar EN; `header`, `nav`, `main`, `form role=search` |
| Toggles | grupos con `aria-label` (Idioma, Tema, Detalle) y `aria-pressed`; los de tema (solo icono) tienen `aria-label` |
| "Seguir" | cambia a "Siguiendo ✓" con `aria-pressed=true` y el foco se queda en el boton |
| Abrir una camara | `#camera` + Abrir navega a `#/station/ES001G` y lleva el foco a `main`, con scroll arriba |

## P0 — Lo que rompe el flujo principal

### 1. Mientras carga, el foco salta del campo del codigo a `main` y lo que se tipea se pierde

```
foco en #camera a 1095 ms (carga limpia, pestana visible)
focusin: [[1095,"INPUT#camera"], [8677,"MAIN#main"]]
selector listo a 9609 ms; activeElement despues de cargar: MAIN#main
```

La pagina invita a escribir el codigo ("O escribi un codigo", campo arriba de todo) desde el primer
segundo, pero el WASM tarda ~9 s en tener los datos. Un operador que escribe `ES001G` en ese lapso
ve como a mitad de la palabra el cursor desaparece: el resto del tipeo no va a ningun lado y el
Enter no abre nada. Es el camino que el propio texto de la pagina recomienda.

**Fix:** en `site/app.js` `render()`, mover el foco solo cuando la ruta cambio y no es el primer
render: guardar `const first = lastHash === null;` antes de actualizarlo y cambiar la linea 280 por
`if (moved && !first) main.focus({ preventScroll: true });`. El mismo cambio cierra el hallazgo 2.

BBC GEL (routing en SPA): mover el foco en cada cambio de ruta, **no en la carga inicial**.
<https://bbc.github.io/gel/foundations/routing>

## P1 — Accesibilidad verificada en el navegador

### 2. Cambiar idioma o registro manda el foco a `main`

```
pagina cargada (uptime 26862 ms), foco en el boton, click, muestras a 0/100/400/1000 ms:
Tecnico  PERDIDO MAIN x4
Llano    PERDIDO MAIN x4
EN       PERDIDO MAIN x4
ES       PERDIDO MAIN x4
Claro    ok x4
Oscuro   ok x4
```

Los toggles de idioma y registro llaman a `render()` (`site/app.js:379-380`), que siempre hace
`main.focus()`. Quien usa teclado aprieta "Tecnico", el anillo de foco desaparece del header y el
siguiente Tab cae dentro del contenido; un lector de pantalla anuncia el `main` entero en vez de
"Tecnico, presionado". El de tema no pasa por `render()` y por eso no lo sufre: es la prueba de que
la causa es esa linea. WCAG 2.4.3 Focus Order.

**Fix:** el mismo del hallazgo 1 (`moved` es `false` en un toggle, asi que deja de enfocar).

<https://www.w3.org/WAI/WCAG22/Understanding/focus-order.html>

### 3. El titulo de la pestana no cambia con la vista

```
antes de Abrir: "Second Witness"
#/station/ES001G a 0/100/400/1000/2500 ms: "Second Witness"
document.title se escribe una sola vez: site/app.js:55  document.title = tr('title')
```

Con cinco estaciones abiertas en pestanas, todas dicen "Second Witness"; el historial del navegador
y el lector de pantalla tampoco distinguen ES001G de HU000B. WCAG 2.4.2 Page Titled, aplicado a cada
vista de una SPA.

**Fix:** en `render()` de `site/app.js`, despues de pintar: `document.title = <h1 visible> + ' · ' + tr('title')`.

<https://bbc.github.io/gel/foundations/routing>

## P2 — Lo que cuesta comprension

### 4. El link vivo de ES001G muestra otras cifras que el video, el README y la ficha

```
README / video / submission: "ES001G: 2 partners, 1 confirms it alone"  (octubre 2026)
#/station/ES001G hoy:        "ES001G funciona con 3 parejas, y 2 confirman solas"  (Mes: 2026-12 parcial)
model.route(): no hay parametro de mes; la vista siempre abre el mes mas nuevo
```

Un jurado que ve el video y despues abre el link de la tabla "One store, four ways to ask" encuentra
3 y 2 donde le prometieron 2 y 1. No es un error de datos (son meses distintos), pero sin el mes al
lado parece uno, justo en el caso que defiende "todo numero es real".

**Fix:** en `README.md`, `README.es.md` y `docs/submission.md`, nombrar el mes junto a la cifra
("in October 2026") y decir que el link abre el mes en curso; o, si se quiere el link exacto, un
parametro de mes en `model.route()` (mas caro).

### 5. Los mensajes de carga muestran nombres internos

```
#loading (role=status), link directo a #/station/ES001G, registro Llano, ES:
4301 ms  "Cargando la red…"
4723 ms  "Cargando stats…"
9879 ms  "Cargando pairs 202612…"
12746 ms respuesta (h1 "Estacion ES001G")
```

Son entre 9 y 13 s (con cache) en los que la unica senal de vida es "stats" y "pairs 202612", nombres
de archivos, en el registro para dummies. Ademas, a 320 px el inicio pone el selector primero y la
explicacion de que es la pagina (`h1`) a 939 px: 1,34 pantallas abajo durante esa espera.

**Fix:** en `site/text.js`, `loading_step` con nombres legibles por paso (por ejemplo "las camaras
del mes", "quien confirma a quien") en lugar de interpolar `{step}`; el orden del inicio es una
decision de producto (quien vuelve quiere su camara primero) y no se toca.

NN/g, indicadores de espera: de 2 a 10 s, indicador acotado al modulo; mas de 10 s, progreso.
<https://www.nngroup.com/articles/skeleton-screens/>

## P3 — Distribucion y meta

### 6. El link compartido llega pelado

```
og: 0, twitter: 0, icon: 0, theme-color: 0, description: true
```

La pagina se anuncio en la lista de GMN y se comparte en Devpost, LinkedIn y Discord: el link llega
sin imagen ni titulo armado, y la pestana sin icono.

**Fix:** en `site/index.html`, `og:title`, `og:description`, `og:image` (una captura ya en
`docs/screenshots/`, copiada a `site/`) y un `rel=icon`.

### 7. Google Fonts bloquea el render

```
site/index.html:16  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap">
```

Una hoja de un tercero en el `<head>`; el LCP medido es bueno (64 ms) porque hay cache, pero en una
red lenta es lo primero que demora. Bajo impacto hoy.

**Fix:** autohospedar los `.woff2` usados en `site/` y declararlos en `style.css`.

## Lo que revise y decidi no reportar

- **Objetivos de 20-21 px de alto en el header** ("Toda la red", "Que cambio", el titulo). Debajo de
  24 px, pero separados ~80 px entre centros: pasan por la excepcion de espaciado de 2.5.8 (AA es
  24x24, no 44x44).
- **Links de preguntas y codigos de 19-20 px de alto.** Estan dentro de parrafos y listas: excepcion
  de texto en linea.
- **Checkbox de 13x13** ("Solo camaras que dependen de una sola pareja"). Su `label` mide 364x21 y
  activa el checkbox; ergonomia tactil justa, no incumplimiento.
- **6 atributos `title`** en los toggles. Duplican el texto visible o el `aria-label` (EN = English,
  Llano = Llano); no llevan informacion que se pierda sin hover.
- **Foco a `main` al abrir una camara.** Es el comportamiento correcto en un cambio de ruta; el
  problema es solo cuando no hay cambio de ruta (hallazgos 1 y 2).
- **Tiempo de carga en si** (9,6 s hasta el selector, 12,7 s en un link directo, con cache). Es el
  costo de correr Relate en WebAssembly sobre el store del mes y es la tesis del producto; lo que se
  reporta es como se comunica la espera (hallazgo 5), no la espera.
- **CLS y LCP.** 0 y 64 ms en carga limpia: nada que optimizar.
- **3.2.6 y 3.3.7.** No aplican: no hay ayuda repetida ni proceso de varios pasos.

## Orden sugerido, por retorno sobre esfuerzo

| | Cambio | Toca | Por que |
|---|---|---|---|
| 1 | Enfocar `main` solo si la ruta cambio y no es el primer render | `site/app.js:280` | Una linea, cierra los hallazgos 1 y 2 |
| 2 | Nombrar el mes junto a "2 partners, 1 confirms it alone" | `README.md`, `README.es.md`, `docs/submission.md` | Lo ve el jurado que abre el link despues del video |
| 3 | `document.title` por vista | `site/app.js` `render()` | Dos lineas |
| 4 | `og:` y favicon | `site/index.html` | El link ya circula por la lista y redes |
| 5 | Mensajes de carga legibles | `site/text.js` | 9-13 s de espera con nombres de archivo |
| 6 | Fuentes autohospedadas | `site/index.html`, `site/style.css` | Solo pesa en redes lentas |

## Revision 2026-12-08 (fixes)

Medido de nuevo en el sitio publicado, build `4ce8bbe-48211484052`, con `localStorage` limpio y la
pestana al frente.

| # | Hallazgo | Estado | Medicion |
|---|---|---|---|
| 1 | El foco salta del campo del codigo mientras carga | **cerrado** | foco en `#camera` a 1041 ms; `focusin` solo `INPUT#camera`; al terminar la carga (14,4 s) `activeElement` sigue en `INPUT#camera` |
| 2 | Idioma y registro mandan el foco a `main` | **cerrado** | Tecnico, Llano, EN, ES, Claro, Oscuro: `ok` en las 4 muestras (0/100/400/1000 ms) |
| 3 | El titulo no cambia con la vista | **cerrado** | `#/station/ES001G` → "Estación ES001G · Second Witness"; `#/country/ES` → "País Spain (ES) · Second Witness"; inicio → "Second Witness" |
| 4 | ES001G con otras cifras que el video | **cerrado** | README, README.es, `docs/submission.md` y Devpost dicen "in October 2026"; `verdict.cypher` en el fixture: ES001G `partners` 2, `solo_partners` 1 |
| 5 | Mensajes de carga con nombres internos | **cerrado** | "Cargando la red…" → "Cargando el mes de cada cámara…" → "Cargando quién confirma a quién en 2026-12…" |
| 6 | Link compartido pelado | **cerrado** | `og:` 7, `rel=icon` 1, `theme-color`, `og.png` 1200x630 |
| 7 | Google Fonts bloquea el render | **cerrado** | pedidos de fuentes: solo `second-witness/fonts/inter-latin.woff2` y `jetbrains-mono-latin.woff2` (79 KB); `document.fonts.check('16px Inter')` true |

Nuevo: en espanol el `h1` del pais decia "País Spain (ES)", con el nombre en ingles del dato.
**Cerrado**: `site/views/country.js` usa `countryName()` (`Intl.DisplayNames` en el idioma elegido,
el mismo del selector y del breadcrumb); los 49 codigos de pais del store tienen nombre en espanol.

## Revision 2026-12-10 (lo nuevo: "Planear una cámara nueva" y su link en el menú)

Probado en Chrome contra la página local sin commitear (`python3 -m http.server 8765 --directory site`,
datos de octubre y diciembre de 2026), con `localStorage` limpio y la pestaña al frente
(`visibilityState: visible`), en tema claro y oscuro, a 1352 px y, con iframe, a 390 y 320 px.
Los hallazgos que salieron de interactuar se volvieron a medir sobre una carga limpia.

La vista nueva está sana en lo básico: tiene un `h1`, título propio, campos con etiqueta,
contraste sobrado y el error de posición se anuncia. Lo que falta es lo que pasa **después** de apretar.

### Lo que ya está bien

| Verificado | Medición |
|---|---|
| Un solo `h1` y título de pestaña por vista | `H1: Planear una cámara nueva`; título "Planear una cámara nueva · Second Witness" |
| Cada campo tiene etiqueta | `plan-lat` → "Latitud (°, norte +)", `plan-lon`, `plan-az`, `plan-alt`: las cuatro con `labels[0]` |
| Tamaño de los objetivos | campos 208–226 × 42 px, "Mostrar" 82 × 35 px: sobre el AA de 24 × 24 |
| Contraste, tema oscuro | nota 5,86; texto chico 5,86; etiqueta "estimación" 10,67; links 10,46 |
| Contraste, tema claro | nota 6,62; texto chico 6,62; etiqueta 6,38; links 5,84; borde del campo `rgb(138,143,152)` sobre blanco (≥ 3:1) |
| Anillo de foco en los campos | `outline: solid 2px` |
| Posición inválida | `lat=95` → `role="alert"` "Poné una latitud entre −90 y 90…", el foco sigue en "Mostrar" |
| "Usar 315°" | el foco va al campo del acimut, el link conserva `?m=` y la lista aparece |
| Distancia botón–resultado en angosto | 390 px: 285 px (0,41 pantallas); 320 px: 348 px (0,50): el primer resultado queda en la misma pantalla que "Mostrar" |
| Sin scroll horizontal | `scrollWidth` 375 a 390 px y 305 a 320 px |
| El link del menú conserva el mes | desde `#/station/US003K?m=202612`: `#/plan?m=202612` |

### P1 — El resultado no se anuncia

#### 1. Al apretar "Mostrar" con una posición válida, la lista aparece sin que nada lo diga

```
valid: { focus: "plan-show", rows: 5, live: 0 }
```

El foco se queda en "Mostrar" (bien) pero la página no tiene ninguna región `aria-live` ni
`role="status"`: quien usa un lector de pantalla aprieta y no escucha nada, ni "5 cámaras" ni "ninguna
cámara". WCAG 4.1.3.

**Fix:** un `<p role="status">` arriba de la tarjeta de resultados con "5 cámaras compartirían cielo"
o "Sugerencias de dirección: 5" (`site/views/plan.js`, una clave nueva en `site/text.js`).

### P2 — Lo que confunde

#### 2. "Mostrar" con los campos vacíos no hace nada

```
emptySubmit: { hash: "#/plan", alert: false, cards: 1 }
```

Sin latitud ni longitud, el botón no cambia el link, no muestra error ni mueve nada. Quien prueba el
botón antes de llenar el formulario cree que está roto.

**Fix:** en `site/views/plan.js`, si faltan latitud o longitud, mostrar el mismo `plan_invalid` con
`role="alert"` en vez de no hacer nada; y `aria-invalid="true"` en el campo vacío (hoy `null`).

#### 3. El link nuevo hace que el menú de arriba ocupe dos filas en el teléfono

```
390 px: con el link 2 filas, header 236 px; sin él 1 fila, 211 px
320 px: con el link 2 filas, header 274 px; sin él 1 fila, 249 px
inglés, 390 y 320: "Plan a new camera" baja a la segunda fila (top 109 contra 84)
```

25 px más de cabecera en **todas** las páginas, en los dos idiomas, y eso sin "Mis cámaras" a la
vista (con una cámara seguida son cuatro links).

**Fix:** una etiqueta corta para el menú, por ejemplo "Nueva cámara" / "New camera", con una clave
propia (`nav_plan`) en `site/text.js` e `site/index.html`; el título de la vista queda largo.

#### 4. Cambiar el tema borra el título de la pestaña (en todas las vistas)

```
#/plan:            "Planear una cámara nueva · Second Witness" → tema oscuro → "Second Witness"
#/station/ES001G:  "Estación ES001G · Second Witness"         → tema claro  → "Second Witness"
cambiar idioma:    "Station ES001G · Second Witness" (bien: vuelve a renderizar)
```

No es de lo nuevo, pero apareció midiendo: `paintChrome()` pone `document.title = tr('title')` y el
botón de tema solo llama a `paintChrome()`, sin `render()`. Reabre el hallazgo 3 de la primera
revisión para el tema.

**Fix:** en `site/app.js`, que `paintChrome()` no toque el título fuera del inicio, o que el botón de
tema vuelva a poner el título de la vista (el `h1` de `main`).

### Lo que revisé y decidí no reportar

- **Las etiquetas de los campos con signos (°, norte +).** Se leen como instrucción, no como ruido;
  el pedido de explicar "acimut" en llano es de copy, y queda como propuesta aparte.
- **"6782" sin separador de miles en español.** Es la regla de `Intl.NumberFormat('es')` para números
  de cuatro cifras; desde 10.000 pone el punto.
- **Tiempo de cálculo.** 24 direcciones en ~110 ms en el test; no se nota frente a la carga del mes.
- **El formulario no usa `required`.** El acimut y la elevación son opcionales a propósito; la
  validación de posición va por el `role="alert"` (hallazgo 2 pide extenderla al vacío).

### Orden sugerido, por retorno sobre esfuerzo

| | Cambio | Toca | Por qué |
|---|---|---|---|
| 1 | Etiqueta corta del menú ("Nueva cámara") | `site/index.html`, `site/text.js` | Dos líneas, saca 25 px de cabecera en todas las páginas |
| 2 | "Mostrar" vacío muestra el error y marca el campo | `site/views/plan.js` | Tres líneas, el botón deja de parecer roto |
| 3 | `role="status"` con la cantidad de resultados | `site/views/plan.js`, `site/text.js` | Lector de pantalla |
| 4 | El tema no borra el título | `site/app.js` `paintChrome()` | Una condición; afecta todas las vistas |

#### Fixes 2026-12-10

Medido de nuevo en la página local con `localStorage` limpio y la pestaña al frente.

| # | Hallazgo | Estado | Medición |
|---|---|---|---|
| 1 | El resultado no se anuncia | **cerrado** | `role="status"`: "5 cámaras compartirían cielo con ella" (con acimut) y "5 direcciones sugeridas" (sin acimut); el foco sigue en "Mostrar" |
| 2 | "Mostrar" vacío no hace nada | **cerrado** | el link no cambia; `#plan-error` (`role="alert"`) dice "Poné una latitud entre −90 y 90…"; `aria-invalid="true"` en latitud y longitud; foco en latitud; al corregir, `aria-invalid` se va |
| 3 | El menú en dos filas en el teléfono | **cerrado a 390, sigue en inglés a 320** | etiqueta "Nueva cámara" / "New camera" y `column-gap` de 8 px bajo 420 px: 390 px una fila en ES y EN (cabecera 211 px); 320 px una fila en ES (249 px) y dos en EN (274 px): "Whole network" 100 + "What changed" 96 + "New camera" 83 + 16 de separación = 295 px en 273 |
| 4 | El tema borra el título | **cerrado** | `#/plan` y `#/station/ES001G`: el título queda igual después de cambiar el tema |
