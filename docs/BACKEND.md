# Backend — Second Witness

How GMN's public files become a Relate store, how that store is published, and how an agent reads it.
The page that runs the same store in the browser is in [FRONTEND.md](FRONTEND.md); why the parts are
split this way is in the [ADRs](adr/). Commands are in [AGENTS.md](../AGENTS.md#commands).

## Modules

| Path | Role |
|---|---|
| `load/gmn.py` | Downloads and parses GMN files: monthly trajectory summary, station coordinates, countries, per-day upload indexes, 100 km FOV KML, weblog status pages, observation summaries, the daily `traj_summary_yesterday.txt`. Checks the trajectory header against `load/columns.json` |
| `load/graph.py` | Graph algorithms run once per month: islands (`components`), cut points (`cut_offs`), nearest islands, upload state, and `annotate()`, which sets each station's `status`, `change`, `lost`, `solo_partners`, `upload` and the country stats |
| `load/geometry.py` | The "could pair" estimate from FOV polygons: 5–600 km apart, overlap on a 40×40 grid, top 5 per camera, only for cameras with no partner or with one partner that confirms alone |
| `load/build.py` | The loader CLI: writes months into a `.rl` store, builds the current partial month, releases closed months, plans the monthly job, checks the live site |
| `load/export.py` | Exports the page data (`site/data/*.json`) from a store, stamps asset URLs for a deploy, checks the tracked repo size |
| `queries/*.cypher` | The 16 shared queries; the only place that decides what a number means ([ADR-0001](adr/0001-shared-cypher-queries-three-adapters.md)) |
| `mcp/server.py` | MCP server with named, read-only tools over the store ([ADR-0003](adr/0003-own-mcp-server-with-named-tools.md)) |

## From GMN files to the store

1. `gmn.fetch(month)` downloads into the cache `research/raw` (git-ignored). A file that exists is not
   downloaded again; a forced refresh sends the saved ETag, and a `.404` marker stops retrying a file
   GMN does not have. Downloads go to `.part` and are renamed when complete.
2. The month is parsed. A missing trajectory file or a changed layout in a used column stops the run
   **before anything is written** (`stopped before writing: …`); a renamed unused column only warns. A data row
   with the wrong number of fields is kept by its tail when it is within five fields of the layout, starts
   with a trajectory ID and ends with N codes after the count N (its velocity uncertainty becomes unknown);
   otherwise it is skipped and counted. The run stops only when more than 5% of the rows are skipped
   (GMN's December 2026 file carries 519 broken rows, almost all from the night of December 3).
3. `graph.annotate`, the FOV fetch and `geometry.could_pair` enrich the month; `--partial` also reads
   last night's pairs and a probable cause for each camera with no partner, a late upload, or 3 or more trailing nights uploaded with 0 detections (`STATS.quiet_nights`, from GMN's index; the cause `no_detection` needs detections earlier in the month and, on each of those nights, a camera within 100 km with 10 or more detections in the index; it also reads `days_since_last_detection` from the observation summary; the verdict's action is then `detect`).
4. The loader writes into a temporary copy (`<store>.tmp.rl`) through the `relate` CLI, in batches of
   1000 rows, rebuilds `LINK` from `site/cypher/link.cypher`, and only then replaces the store. A failed
   `relate` call stops the run with the store untouched.

What the store holds:

- **Nodes:** `Month`, `Country`, `Station` (position, site, 100 km FOV polygon).
- **Per month:** `(Station)-[:STATS]->(Month)` (nights, detections, orbits, partners, island, cut_off,
  status, change, lost, upload, solo_partners, cause) and `(Country)-[:STATS]->(Month)`.
- **Pairs:** `SHARED {month, meteors, two_station, sample_ids}`, `STATS.change = stopped` means the station had partners the previous month and confirmed no meteor this month, whether or not it still uploads (its `status` says so); `COULD_PAIR` (estimate, turn,
  overlap, and `km2_45`/`km2_90`: the overlap with the turn capped at 45° and 90°, null in months built before 2026-12-09), `NEAREST_ISLAND`, `SHARED_NIGHT` (last night, partial month only), and `LINK` (the newest
  month's pairs, for the witness chain).

Islands, cut points, could-pair and upload state are precomputed by the loader and stored as
properties and relationships ([ADR-0004](adr/0004-loader-computes-islands-cut-points-and-geometry.md));
every answer is then live Cypher.

Reloading a month first deletes that month's relationships, so a rebuild replaces it instead of
adding to it.

Each `STATS` also carries `sig`, a camera's signature for similar cameras: `gmn.signatures` reads the IAU code (column 4) and Vgeo of every orbit, takes the share of sporadic meteors, of 14 major showers and of other showers, and of four Vgeo bands, and subtracts the network's mean that month; stations with fewer than 20 orbits get none. The loader ends every month with `site/cypher/indexes.cypher`, the full-text index `search` on `Station.code` and `Country.code`/`name`, which the page also creates in WASM. Months built before 2026-12-18 were given `sig` and the index in place, without a rebuild.

## Stores and publication

| Store | Where | Holds |
|---|---|---|
| `store/gmn-202610.rl` | tracked in git (the only tracked store) | October 2026, the test fixture |
| `store/gmn.rl` | GitHub Release `store-YYYYMM`, git-ignored locally | the 12 closed months ([ADR-0007](adr/0007-closed-months-as-release-assets.md)) |
| `store/gmn-latest.rl` | built in the Pages workflow, never committed | the 12 months plus the current partial month ([ADR-0006](adr/0006-daily-partial-month-published-not-committed.md)) |

`data/months.json` is the release manifest: tag, months, size and each month's `Last-Modified` at GMN.

`load/export.py` writes the page data from a store into `site/data/` (git-ignored):

- `stats.json`: months, countries, stations, per-station and per-country stats;
- `pairs-YYYYMM.json`: the last two months' pairs;
- `partners-CC.json`: older months' pairs by country;
- `fov.json`: the FOV polygons.

`--stamp <token>` versions `style.css`, `app.js`, the relative JS imports and `VERSION` in
`site/model.js`, so a browser never mixes two deploys.

## Workflows

| Workflow | Trigger | Does |
|---|---|---|
| `ci.yml` | push to main, pull request, manual | Installs the pinned Relate CLI (sha256 checked) and `relate-db`, downloads the `store-202610` release (the twelve months ending in October that the tests and the README numbers describe; a later release rebuilds every month with the fields of view of its build day, so October's turn candidates move), runs the full Python and Node suites. A gate; publishes nothing |
| `pages.yml` | push to main, `23 6,18 * * *`, manual | Downloads the latest release, builds or reuses `gmn-latest.rl`, exports and stamps `site/`, checks the content, deploys to GitHub Pages and polls the published URL until it answers |
| `monthly.yml` | daily `41 7 * * *`, manual (`today` input) | `build.py --monthly`: from day 2 releases the previous month; otherwise rebuilds the latest release if GMN changed a closed month's file; commits `data/months.json` |
| `uptime.yml` | `17 */6 * * *`, manual | `build.py --check-live`: page title, the stores' `MDBCLB01` header, the release, and data under 2 days old |

If the partial build fails in `pages.yml`, the workflow warns and publishes the 12 closed months as
the latest store instead of failing the deploy.

## MCP server

- stdio, one JSON-RPC message per line; protocol versions `2025-06-18`, `2025-03-26`, `2024-11-05`.
- Opens the store with `relate.connect(path, read_only=True)`; default store is the tracked fixture,
  `--store store/gmn.rl` for 12 months.
- Ten tools, each a named query: `lonely_cameras`, `take_down`, `country_report`, `who_could_turn`,
  `talk_to`, `next_step`, `what_changed`, `witness_chain`, `station_history`, `similar_cameras`. Each declares
  `readOnlyHint` and an output schema, and its `description` explains what every field counts.
- A result carries the query name, the parameters actually used (a missing month becomes the newest
  in the store) and the rows. An unknown station gets a message and up to three close codes.
- Errors: unknown tool or missing argument → JSON-RPC `-32602`; unknown method → `-32601`; a Relate
  error → a tool result with `isError: true`.
- Recorded agent runs against it: [agent-run.md](agent-run.md).

## Errors and observability

- HTTP downloads: 120 s timeout, 3 attempts with backoff, then `failed after 3 attempts: <url>`.
  Optional files (FOV, status pages, summaries) warn and continue.
- Every stop is a `SystemExit` with a message naming the month, file or store; `--check-live` and
  `--check-size` exit 1 with each problem printed.
- There is no logging service: the workflow logs and the uptime job are the observability.

## Tests that pin the backend

| File | Pins |
|---|---|
| `tests/test_load.py` | the fixture matches raw October, offline load, month reload, partial store, layout errors stop before writing, only the fixture is tracked |
| `tests/test_graph.py` | islands, cut points, could-pair limits and eligibility, upload states, FOV timeouts |
| `tests/test_queries.py` | each acceptance example (AE) against the queries, unknown station, Cypher errors name the file |
| `tests/test_history.py` | the 12-month history and "lost a partner" |
| `tests/test_cause.py` | the cause rule, status pages, the partial build and last night |
| `tests/test_export.py` | page data answers like the store, stamping, the 50 MB limit |
| `tests/test_deploy.py` | ETag/Last-Modified downloads, the monthly plan, the live check, the workflows' pinned versions and steps |
| `tests/test_mcp.py` | every tool gives the CLI's rows, read-only, protocol errors, the store is not modified |
| `tests/test_readme.py` | every number in the README against the store |

The page's parity with the CLI is pinned on the Node side; see [FRONTEND.md](FRONTEND.md#tests).

## Pinned versions

Relate CLI 1.2.0 (download and sha256 in every workflow), `relate-db==1.2.0`, `@relate/relate-wasm`
1.2.0 vendored in `site/vendor/relate-wasm`, Node 24 in CI. The loader and the exporter are Python 3
standard library only; no Python version is pinned.
