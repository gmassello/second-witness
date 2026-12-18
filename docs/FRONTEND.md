# Frontend — Second Witness

The page at https://gmassello.github.io/second-witness/ is the surface in production: a static site
with no build step that runs Relate's WebAssembly build in the browser over the data the loader
exported. How that data is produced is in [BACKEND.md](BACKEND.md); the visual tokens are in
[DESIGN.md](DESIGN.md).

## Files

| Path | Role |
|---|---|
| `site/index.html` | Shell: header with the site nav (Whole network, My cameras, What changed, New camera), search and the three toggles, the camera picker, `<main id="main" tabindex="-1">`, link preview meta, inline theme script |
| `site/app.js` | Boot, router and render cycle, header and picker, home, station and "my cameras" views, storage |
| `site/model.js` | Loads the WASM build and the data into an in-memory Relate database, runs the shared queries, routes, breadcrumbs, tabs, follow list |
| `site/text.js` | All copy: English and Spanish tables with the same keys, plain/technical variants, the verdict sentence |
| `site/views/*.js` | One module per view: country, changes, turn, talk, chain, history, last night, map |
| `site/style.css` | Self-hosted fonts, design tokens for light and dark, components, print styles |
| `site/cypher/*.cypher` | The statements that load the exported JSON into the browser database (`stats`, `pairs`, `partners`, `link`) |
| `site/queries` | Symlink to `../queries`: the page runs the same 16 files as the CLI and the MCP server |
| `site/vendor/relate-wasm` | `@relate/relate-wasm` 1.2.0 as published (Apache-2.0); `trap.js` carries a patch noted in its `NOTICE` |

## Boot

1. The inline script in `<head>` sets `data-theme` from `localStorage` or `prefers-color-scheme`
   before the stylesheet loads, so the first paint has the right theme.
2. `app.js` paints the chrome and a `role="status"` loading line, then `model.load()`:
   - fetches `data/stats.json`;
   - initialises the WASM build;
   - loads the stats, then the default month's pairs (`defaultMonth`: the current month once it has 15 days, before that the latest closed month), in chunks of 700 rows with a pause between them;
   - rebuilds `LINK`.

   Older months and countries' partners load lazily when a view needs them: the 12-month history and who could turn, which marks a candidate that was already a partner and, when the month has them, shows the overlap with the turn capped at 45° and 90° and the best camera within each cap. Each step updates the
   loading line in words ("Loading who confirms whom in 2026-12…").
3. When the data is in, the first `render()` paints the route and the picker fills. A missing
   `stats.json` shows `data_missing`; a WASM trap shows a reload card with the equivalent `relate`
   CLI command.

Every data, Cypher and query URL carries `?v=<VERSION>`; the deploy stamps `VERSION` and the asset
URLs with the commit and run ([BACKEND.md](BACKEND.md#stores-and-publication)).

## Routes

| Hash | View |
|---|---|
| `#/` (anything unknown) | home: your camera, the network's islands, cut points, cameras with no partner |
| `#/station/<code>` | a station: verdict (the calibration advice only in a closed month), what the network loses if it stops, partners with trajectory IDs, and the five cameras that see the sky like it (`similar.cypher`, cosine of the loader's `sig`) |
| `#/turn/<code>`, `#/talk/<code>`, `#/map/<code>`, `#/history/station/<code>`, `#/chain/<a>/<b>` | the station tabs |
| `#/country/<cc>`, `#/history/country/<cc>` | country report (its camera table has a "Few partners first" toggle that re-orders the rows in place) and its 12 months |
| `#/changes`, `#/last-night` | what changed this month ("stopped confirming" sits beside the camera's state, so one that still uploads reads "running, no partner · stopped confirming"), last night's pairs |
| `#/mine/<codes>` | followed cameras, from storage or a shared link |
| `#/plan?lat=&lon=&az=&alt=` | plan a new camera (R29): `site/geometry.js` ports `load/geometry.py`'s overlap to the browser and borrows the nearest field with a similar elevation as the new camera's shape; with no `az`, 24 headings ranked by total shared sky; the position lives only in the hash |

Any route takes `?m=YYYYMM` for a month with pairs. The month line is a menu of those months; picking one
rewrites the hash, `render()` loads that month's pairs if needed, and the focus stays on the menu. Links the
page builds carry `?m=` only when the month is not the default; the introduction message always does.

`render()` runs on every `hashchange` and on the language and register toggles:

- it paints breadcrumbs, the station tabs and the view;
- it titles the tab `"<h1> · Second Witness"` (home keeps the plain title);
- when the route changed, and only after the first render, it scrolls to the top and moves the focus
  to `main`;
- a toggle that does not change the route leaves the focus on the toggle.

An unknown code renders "not found" and focuses the search.

## State

All state is in `localStorage`, every key prefixed `sw-`, read and written through a wrapper that
survives a browser that refuses storage:

| Key | Holds |
|---|---|
| `sw-theme`, `sw-lang`, `sw-register` | the three toggles |
| `sw-camera` | the last camera opened from the picker or a typed code |
| `sw-camera-filters` | the picker's country, status, change, "depends on one partner" and sort |
| `sw-mine` | followed cameras |

Defaults:
- **language:** from `navigator.language`, falling back to English;
- **register:** plain;
- **theme:** from the system.

## Language and register

`text.js` holds two flat tables with the same keys (`EN` and `ES`); `t()` merges the chosen language
over English, so a missing key falls back instead of breaking. A key with a register has `_plain` and
`_tech` variants, resolved by the toggle; labels and measurements have none. `{n|unit}` picks the
singular or plural unit.

The toggle sets `document.documentElement.lang`, numbers and dates use `Intl` in the chosen locale,
and country names come from `Intl.DisplayNames` in that language. One exception: the copyable message
built by the "who to talk to" view is fixed English, with `en-US` numbers (`views/talk.js`).

## Accessibility

- Skip link to `main`; `main` takes the focus after a route change.
- Loading, copy, follow and keep messages are `role="status"`; errors and the WASM trap are
  `role="alert"`.
- The toggles are three labelled `role="group"`s of buttons with `aria-pressed`; the icon-only theme
  buttons have `aria-label`.
- Breadcrumbs and station tabs are `<nav>` with `aria-current="page"`: links, not an ARIA tab widget.
- Tables use `th scope`; the map is `role="img"` labelled by its SVG `<title>`.
- `:focus-visible` ring, `[hidden] { display: none !important; }`, and `prefers-reduced-motion`
  turns off the count-up and transitions.

The last measured review, with its numbers, is [revision-ux-second-witness.md](../revision-ux-second-witness.md).

## Styling

`style.css` declares Inter and JetBrains Mono from `site/fonts/` (`font-display: swap`). The colour,
type, spacing and radius tokens are in `:root` with a `[data-theme="dark"]` override. Both blocks
must equal the ones in [DESIGN.md](DESIGN.md), and a test enforces it. Print styles hide the chrome
so a country report prints clean.

## Tests

`node --test` (the suite also runs in CI):

| File | Pins |
|---|---|
| `tests/page.test.mjs` | every query on WASM with the exported data gives the CLI's rows; routes; the picker; copy-key parity between languages and registers; toggle markup; link preview, self-hosted fonts and loading copy; design tokens equal `DESIGN.md` |
| `tests/views.test.mjs` | country, changes, turn, chain and history views against the store |
| `tests/map.test.mjs` | the partner map and its points against the CLI |
| `tests/talk.test.mjs` | who to talk to, the copyable message, refused clipboard |
| `tests/nav.test.mjs` | breadcrumbs and tabs |
| `tests/last_night.test.mjs` | last night and the causes on a partial store |

`tests/page_setup.mjs` exports a store with `load/export.py`, loads the real WASM build in Node and
runs the CLI on a copy of the same store to compare rows.

The browser-only behaviour (focus, titles, widths) is not covered by these tests; it was measured in
Chrome in the UX review.
