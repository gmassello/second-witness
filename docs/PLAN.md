# Second Witness — Plan

> **Historical.** The plan used to build the product, unit by unit. It does not describe the current system: see [AGENTS.md](../AGENTS.md#where-the-documentation-is).

Source: `docs/BRIEF.md`, `docs/ARCHITECTURE.md` · Deadline: 2026-12-11 18:00 -08:00 (2026-12-11 23:00 -03:00) · Hours left at writing: 435.1

## Summary
At the end of the plan a judge opens a public page with no account and sees the GMN cameras that run with no partner, takes any one down, opens a country, follows a witness chain, reads a station's last 12 months and copies an introduction for the mailing list. An agent asks the same questions over MCP and the CLI opens the store from its GitHub Release URL; all three read the same Cypher files. The unit that unblocks the demo is U1 (the store), then U3 (the queries) and U5 (the page).

## Key technical decisions
- One set of Cypher files read by the page, the MCP server and the CLI — chosen over per-adapter query strings because the three must give equal rows (QA-05). settled: user-approved (ADR-0001)
- Monthly slices in one `gmn.rl`; the page data is exported by querying that store — chosen over JSON built straight from GMN because the page must show only what the store holds. settled: user-approved (ADR-0002)
- Closed months published as GitHub Release assets with a fixed October 2026 fixture committed — chosen over committing the store monthly because git history would grow by the whole file each month. settled: user-approved (ADR-0007)
- Own MCP server with named tools on `relate-db==1.2.0` — chosen over Relate's built-in `read_cypher` because R7 asks for named tools. settled: user-approved (ADR-0003)
- Islands, cut points, same-site groups, moved codes, "could pair" and nearest islands computed by the loader and stored in the graph — chosen over all-live Cypher because the cut-point query ran over 10 min in spike S4. settled: user-approved (ADR-0004)
- Graph built from measured pairs (orbits), runs in the browser on Relate WASM, no LLM inside the product, introductions by station code posted by the operator, twelve monthly slices. inherited from BRIEF
- Relate WASM 1.2.0 files copied into `site/vendor/relate-wasm/` — chosen over a CDN because the demo must not depend on a third party during judging. plan-time
- Data window November 2025 → October 2026; November 2026 is added on 2026-12-15, once GMN has settled the month (ADR-0007). plan-time
- Tests with Python `unittest` and `node --test`; no test framework added. plan-time
- Page as plain HTML, CSS and ES modules with no build step. plan-time
- Languages: Cypher (queries), Python 3 stdlib (loader, tests), Python 3 + `relate-db` (MCP), JavaScript + HTML/CSS (page), YAML (workflows). plan-time

## Units
### U1. Monthly loader into the released store
- **Goal:** one command downloads a month of GMN trajectories, station coordinates and the per-night upload index and writes that month's slice into `gmn.rl` (stations, countries, months, `SHARED` pairs with meteors, two-station count and up to three trajectory IDs, `STATS` per station); a rebuild command produces the 12-month store; a closed month is uploaded as the asset of a GitHub Release `store-<YYYYMM>` and listed in `data/months.json`; the October 2026 fixture is committed once
- **Covers:** R1, R6 · F3
- **Files:** `load/build.py`, `load/gmn.py`, `store/gmn-202610.rl`, `data/months.json`, `.gitignore` (`store/gmn.rl`), `tests/test_load.py`
- **Notes:** write with batched `UNWIND $rows` and an index on `Station.code`, 1,000 rows per statement and one transaction per batch (Relate ADR-0155: one statement per node is quadratic; issue #322: a single commit over 64 MB of WAL fails); never match on `id()`; delete the old `.rl` first, then `flush()` and `close()` so the zip is complete. `CREATE INDEX` only registers a name in Relate (ADR-0040); property lookups use automatic indexes. Parse `traj_summary` with the `;` delimiter, strip each field (the writer uses `"; "` and ends lines in `"\n\r"`), skip `#` lines; the station list is the last column and already excludes stations the solver set aside (`ignore_station`); columns are read by position (stations at 85 of 86) and a changed count fails loudly, and reading the two-row header by name is U14; a code with a `_<n>` suffix is the same camera listed twice and is folded into its base code (13 rows in October, D27)
- **Depends on:** —
- **Status:** done
- **Tests:**
  - happy: October 2026 files → the `SHARED` weight between two stations equals the count of trajectories in `traj_summary_monthly_202610.txt` whose participating stations include both. Covers AE1.
  - happy: a fresh clone with no network and no keys → the CLI answers a take-down from the committed `store/gmn-202610.rl`. Covers AE5.
  - happy: spike S8 first → `relate --load` on a test release URL answers a take-down; if not, the README downloads with `curl -L` and opens the local file (ran 2026-11-25: refused by Relate; the fixture's blob URL and Pages serve `--load`)
  - happy: `build.py --rebuild 202610` then `--release 202610` → a release `store-202610` whose `gmn.rl` holds 12 months, `data/months.json` lists it, and no `.rl` but the fixture is tracked (ran 2026-11-25: 12 months, 31.1 MB; rebuilt 2026-11-26 after the `_2` fix: 30.9 MB, 25,442 October pairs; November follows on 2026-12-15, once GMN has settled the month)
  - edge: a month already in the store is loaded again → its slice is replaced, the other months are unchanged
  - happy: `--partial` on 2026-11-25 → the latest month is `202611` with `partial: true` and `as_of: 2026-11-25`, its counts equal that day's `traj_summary_monthly_202611.txt`, the 12 closed months, the latest release and the committed fixture are unchanged. Covers AE23.
  - edge: a station in the trajectories but missing from the coordinates file → stored with null position, not dropped
  - edge: a row that lists the same station twice → counted once; `ES001` never matches `ES001G` (exact codes, station list read from column 85)
  - error: a trajectory file with a column count other than 86 → non-zero exit naming the count, store untouched
  - edge: a row listing `ES0002` and `ES0002_2` → one station, the pair counted once and no `_` code in the store
  - happy: `--release` of a tag that already exists → the asset is replaced (`gh release upload --clobber`) and the manifest keeps one entry

### U2. Graph properties computed by the loader
- **Notes:** islands and cut points in one iterative Tarjan pass (no recursion), O(N+E), with DFS subtree sizes: dedupe parallel edges, update the parent's `low` and size when the child is popped, a root needs two DFS children, use `disc[w]` for back edges; store both `cut_off` (stations outside the largest remaining piece) and the smallest piece, and keep whichever gives US004L = 86. A node-removal BFS is O(N²·(N+E)) and is not used. "Could pair": the first `<Polygon>` of each KML is the 100 km footprint, lon,lat order, ring not closed, longitudes may pass ±180, may be non-convex; score overlap by sampling points with ray-casting point-in-polygon, not by clipping, and report it in km² (an area in square degrees favours high latitudes, D26). The upload index stamp is the night's recording start, about 17 h before the upload (D26): late, dark and silent count 36 h, 3 days and 7 days from the stamp plus that offset, measured once against weblog `Last updated`. WesternMeteorPyLib's `stationsCommonVolume` (MIT) is the 3D reference, too slow to run per station
- **Goal:** after writing a month, the loader stores per station `island`, `cut_off`, `site` and `status` (including `possibly_moved`), plus `COULD_PAIR` (marked estimate) and `NEAREST_ISLAND` relationships, all readable with Cypher
- **Covers:** R8, R10, R11, R12, R14
- **Files:** `load/graph.py`, `load/geometry.py`, `tests/test_graph.py`
- **Depends on:** U1
- **Status:** done (2026-11-27: fixture 14.1 MB, `store-202610` 36.2 MB; the CLI caps reads at 100 rows under an agent harness, so every read passes `--max-rows 0`)
- **Tests:**
  - happy: October 2026 → US004L has `cut_off` = 86 and the 86 stations still share meteors among themselves. Covers AE8.
  - happy: September and October 2026 → 46 stations have status `stopped` and NZ002C lost 408 shared meteors. Covers AE10.
  - happy: October 2026 → Spain and Portugal form an island apart from Europe, with its nearest camera pair about 470 km away. Covers AE11.
  - edge: two cameras at the same site that share meteors → counted as each other's partners; `site` only groups them for display
  - edge: a code that stopped while a new code started within the same-site distance → `possibly_moved`, not `stopped`
  - error: a station with no pointing data → no `COULD_PAIR` for it, no crash
  - happy: ES000C with the 100 km polygons from `kml_fov` → at least one `COULD_PAIR` whose `fov_date` is the fetch date. Covers AE14.
  - edge: a station with no `<CODE>-100km.kml` → no `COULD_PAIR`, `fov100` null
  - edge: two cameras 3 km apart, or 700 km apart, with overlapping polygons → no `COULD_PAIR` (solver range 5–600 km)
  - edge: the current month with a station whose last index stamp is 40 h old → still running (a healthy camera before its next upload); 3 days old → `late`; 4 days old → `dark`; 8 days old → `silent`
  - edge: a camera that re-uploads ten old nights in one day → each night counted on its own date, so it is not shown as running every night
  - edge: a 100 km polygon whose ring crosses itself → overlap still scored, no crash
  - edge: a closed month shown with a pointing entry newer than that month → `COULD_PAIR` marked `aim_changed`
  - error: the `kml_fov` listing returns fewer than half the previous polygons → the previous polygons stay
  - error: `kml_fov` times out → the previous polygons and `fov_date` stay, the loader still writes the month

### U3. Query module and the brief's numbers
- **Goal:** every question is one `queries/<name>.cypher` file (lonely cameras, take down, country, changes, could turn, talk to, chain, station history, country history, search); a test runs each through the CLI on the committed October 2026 fixture and anchors the brief's numbers
- **Covers:** R2, R3, R4, R13, R16, R19
- **Files:** `queries/*.cypher`, `tests/test_queries.py`
- **Depends on:** U1, U2
- **Status:** done (2026-11-27: also touched `load/` for `three_station_orbits`, `Month.sigma2_median`/`sigma3_median`, Country `STATS`, every known station and `LINK`, the newest month's pairs the chain walks because `shortestPath` takes no month filter; queries return codes, the adapters map them to text)
- **Tests:**
  - happy: take down a station that is another station's only partner → that station is listed as losing its only partner. Covers AE2.
  - happy: take down HU000B → 899 orbits lost and at least one trajectory ID per affected partner. Covers AE3.
  - happy: search "BR" → the Brazilian stations. Covers AE4.
  - happy: look up stations → "no data uploaded", "running, no partner" or "uploaded, zero detections" by the index, without claiming why. Covers AE7.
  - happy: Spain → its two-station share equals the count over the October file. Covers AE9.
  - happy: take down a third witness → the shown uncertainty equals the median of the month's three-station trajectories. Covers AE12.
  - happy: lonely cameras → ES000C with 31 nights and 1,797 detections. Covers AE13.
  - happy: the README's queries → HU000B 899, ES000C running with no partner, 46 stopped, US004L 86. Covers AE16.
  - happy: chain between a Spanish and a German station → "no chain: different islands" naming both. Covers AE20.
  - edge: a station code that does not exist → empty rows, not an error
  - error: a query file with a syntax error → the test names the file and Relate's message

### U4. Page data exported from the store
- **Goal:** the loader exports `site/data/stats.json` (12 months of station and country stats) and `site/data/pairs-<YYYYMM>.json` for the latest two months by running queries on `store/gmn.rl`; CI fails if the tracked repo passes 50 MB
- **Covers:** R6, R16
- **Files:** `load/export.py`, `site/data/`, `tests/test_export.py`
- **Depends on:** U3
- **Status:** done (2026-11-27: `site/data/` is git-ignored build output, ADR-0002 amended; `site/cypher/*.cypher` rebuilds the graph in `:memory:`; the chain picks the strongest of the shortest paths and lists are ordered, so the page and the CLI give equal rows)
- **Tests:**
  - happy: export after loading October → every row in `pairs-202610.json` matches the same query on the store
  - edge: only one month in the store → no previous-month file, the page shows "no earlier month"
  - error: store over 50 MB → the size check fails with the size
  - edge: every exported position equals GMN's public 2-decimal value (no offset of our own; ADR-0005)

### U5. Page: lonely cameras, take-down and links
- **Goal:** the static page loads Relate WASM and the latest data, opens on the whole network's fragility (islands, the stations whose loss costs the most or cuts an island) with running cameras with no partner beside it, lets the user search and take any station down with its proof, gives every station and country its own link, and carries the language, theme and plain/technical toggles; the same queries on WASM return the CLI's rows
- **Covers:** R2, R3, R4, R5, R8, R13, R18 · F1, F3
- **Files:** `site/index.html`, `site/app.js`, `site/text.js`, `site/style.css`, `site/vendor/relate-wasm/`, `tests/page.test.mjs`
- **Notes:** no build step: `await init()`, `new RelateDb()`, fetch the JSON, load it with chunked `UNWIND $rows` (about 700 rows per statement), and `JSON.parse(db.execute(q, JSON.stringify(params)))` checking `.error`, since engine errors do not throw; recreate the instance after `isWasmTrap`. Vendor exactly `relate.js`, `relate_bg.wasm` (7.2 MB), `trap.js` and `snippets/relate-wasm-dd0c6225f894802b/js/opfs.js` from `@relate/relate-wasm@1.2.0` with its Apache-2.0 `LICENSE`, and patch `trap.js` with 1.3.0's regex ("too much recursion", "recursive use of an object") so Firefox traps are caught. No worker: paint a loading state, then load pairs in batches of about 5,000 positional rows, yielding between batches; add a worker only if a phone takes over 2 s. Add `?v=N` to data and query fetches (Pages caches for minutes). Chain queries use relationship types in the pattern, never `NONE()`/`WHERE` on edges
- **Depends on:** U4
- **Status:** done (2026-11-27: also `site/model.js`, `site/package.json`, `queries/network.cypher`, the centred link in `take_down.cypher` and AE27 in `tests/test_queries.py`; the vendored package has no LICENSE file, so `package.json` and a `NOTICE` carry its Apache-2.0 terms; only the newest month's pairs load at open)
- **Tests:**
  - happy: open ES000C's link in a new page → ES000C shown running with no partner, 31 nights, 1,797 detections. Covers AE19.
  - happy: every pair shown for October 2026 carries `https://tammojan.github.io/meteormap/?data=2026-10&stations=<A>;<B>` with its two codes, `data` exactly 7 characters (another length sends the meteor map to a daily file and it loads forever), the map centred on the pair with `lat`, `lng` and `zoom` together, and the data's cut-off date beside the link
  - happy: the first screen shows 18 islands with US004L among the stations whose loss cuts an island, and beside them ES000C with the note that it still counts for flux and no claimed reason for having no partner. Covers AE13.
  - happy: each query file run on WASM with the page data → equal rows to the CLI on the store
  - edge: a link to an unknown station → a "not found" message with the search box
  - edge: the parity test of copy keys → every key in English and Spanish, every `_tech` with its `_plain`
  - error: WASM traps → the page shows a reload message and the CLI command
  - happy: every proof shown carries the GMN CC BY 4.0 credit with the site link
  - happy: the February 2026 store, US003Y taken down → US005V is left with no partner and its 8 shared meteors are shown. Covers AE27.

### U6. Country, changes, could turn and chain views
- **Goal:** the country view is also the monthly report (islands, cut points, single-partner and lonely cameras, two-station share, nearest island, printable and linkable); the change view lists stopped stations and what neighbours lost; "who could turn" lists nearby cameras with their aim marked as an estimate; the chain view shows the shortest chain between two stations
- **Covers:** R8, R10, R11, R12, R14, R15, R19 · F2, F5, F6, F7, F9
- **Files:** `site/views/country.js`, `site/views/changes.js`, `site/views/turn.js`, `site/views/chain.js`, `tests/views.test.mjs`
- **Depends on:** U5
- **Status:** done (2026-11-27: also `queries/country.cypher` and `changes.cypher`, Country `three_station_orbits` in `load/gmn.py` with the fixture and release rebuilt, routes in `site/model.js`, dispatch in `site/app.js`, copy in `site/text.js`, print CSS, and `tests/page_setup.mjs` shared by the Node tests)
- **Tests:**
  - happy: ES000C → "who could turn" lists at least one installed camera with azimuth, elevation and the word "estimate". Covers AE14.
  - happy: Spain's country report → each number equals the matching query on the store. Covers AE15.
  - edge: a country with a single station → the report says it has no island of its own to split
  - happy: Spain's report → its groups add up to Spain's station count and its orbit total equals the distinct trajectories with a Spanish station, not the sum per camera
  - edge: a station first seen this month → listed as new, not as lost or lonely
  - error: the chain between two unknown codes → "station not found", not an empty chain

### U7. Talk to and the introduction message
- **Goal:** for a station, "Talk to" lists the stations its owner should contact with each reason, and builds an English message with station codes, numbers from the store and the station's link, ready to paste on GMN's mailing list
- **Covers:** R17 · F8
- **Files:** `site/views/talk.js`, `tests/talk.test.mjs`
- **Depends on:** U6
- **Status:** done (2026-11-27: also `queries/talk_to.cypher` rewritten so `partner_stopped` lists every stopped partner of the previous month (AE18, tested on the 12-month store), the route, dispatch and copy in `site/model.js`, `site/app.js` and `site/text.js`; copy checked with `pbpaste`)
- **Tests:**
  - happy: ES000C → at least one "could turn" camera with "estimate", the list copies as station codes with their reasons, and the optional message names ES000C and that camera with no value outside the store. Covers AE17.
  - edge: a message citing a pair carries that pair's meteor map link
  - happy: NZ002C with September and October → every stopped station that shared meteors with it in September, with "lost shared meteors" and the count. Covers AE18.
  - edge: a station with nobody to talk to → the message is not offered
  - error: the clipboard is not available → the message stays selectable in a text box

### U8. Twelve months of history
- **Goal:** the 12 real months (November 2025 → October 2026) are loaded; a station's history shows one row per month with nights, detections, orbits and partners and marks the month it lost a partner; a country's history shows its two-station share, lonely cameras and island changes per month
- **Covers:** R20, R21 · F10
- **Files:** `load/build.py`, `site/views/history.js`, `tests/test_history.py`
- **Depends on:** U5
- **Status:** done (2026-11-27: also `load/export.py` with `partners-<CC>.json` and `site/cypher/partners.cypher`, `loadCountryPartners` and the route in `site/model.js`, links and copy in `site/app.js`, `site/views/country.js` and `site/text.js`; the Node parity helper now compares nested values, and a 12-month history on WASM equals the CLI)
- **Tests:**
  - happy: ES000C's history → its October 2026 row shows 31 nights, 1,797 detections and 0 orbits. Covers AE21.
  - happy: Spain's history → 12 months listed, October's two-station share equals AE9's. Covers AE22.
  - happy: BR001W's history → October 2026 is marked "lost a partner" and names BR000R, 10 meteors shared in September; a partner that still pairs with others is not counted. Covers AE36.
  - edge: a station that started in June → no rows before June, not zeros
  - error: one month's file missing at GMN → the rebuild stops naming the month; the published store stays as it was

### U9. MCP server with named tools
- **Goal:** a stdio MCP server opens a local `.rl` read-only with `relate-db` (`--store`, default the October fixture `store/gmn-202610.rl`; the README shows `curl -L -o store/gmn.rl` of the release asset for 12 months) and exposes `lonely_cameras`, `take_down`, `country_report`, `who_could_turn`, `talk_to`, `witness_chain` and `station_history`, each running its query file and returning the query name, parameters and rows
- **Covers:** R7 · F4
- **Files:** `mcp/server.py`, `tests/test_mcp.py`, `docs/agent-run.md`
- **Notes:** a stdlib JSON-RPC loop with our named tools, handling: negotiate `protocolVersion` (2025-06-18, 2025-03-26, 2024-11-05), `-32700` on bad JSON, `-32602` for an unknown tool, `title`, `annotations` (`readOnlyHint` true), `outputSchema` and `structuredContent {query, parameters, rows}` plus a text copy, open the store once with `relate.connect(path, read_only=True)` and pass parameters as a dict, logs to stderr; the README also gives `relate serve --database store/gmn.rl --mcp stdio --read-only` as a zero-code fallback with Relate's own `read_cypher`
- **Depends on:** U3
- **Status:** done (2026-11-28: `relate-db==1.2.0` in `.venv` (git-ignored), read-only open leaves the fixture's hash unchanged; recorded run in `docs/agent-run.md`, where a first run misread `third_witness_orbits` until the tool description spelled it out)
- **Tests:**
  - happy: a recorded agent run asks about HU000B → the tool's rows equal the page's take-down for HU000B. Covers AE6.
  - happy: every tool → equal rows to the CLI for the same query and parameters
  - edge: a tool called without `month` → the latest month
  - error: a tool called with an unknown station → an empty result with the station named, the expected format ("6-character GMN code like HU000B") and up to 3 similar codes, `isError` false
  - edge: a tool called without `month` → `parameters` carries the month it resolved, not an empty value
  - edge: months and nights are ordered by date, never by code or file name

### U10. README
- **Goal:** the README shows the architecture diagram (mermaid, rendered by GitHub: GMN → loader → release `gmn.rl` → queries → page / MCP / CLI), says the store uses single-file `.rl` mode and why, what the graph models and cannot know, the judge's one command (`relate --load` of the October fixture's blob URL, and of Pages' `gmn.rl` for 12 months) and first take-down, `curl -L` of the release asset for offline use, and the CC BY 4.0 citation
- **Covers:** R9 · F3
- **Files:** `README.md`, `tests/test_readme.py`
- **Depends on:** U3
- **Status:** done (2026-11-28: the README's numbers live in one table that `tests/test_readme.py` recomputes, and its `# check:` blocks run as written; `relate --load` of the raw GitHub URL checked once by hand; the Pages URL and screenshots wait for U11)
- **Tests:**
  - happy: the README's command on a fresh clone with no keys → a take-down answer. Covers AE5.
  - happy: the README's queries → HU000B 899, ES000C running with no partner, 46 stopped, US004L 86. Covers AE16.
  - edge: the README has a mermaid block naming the components of `docs/ARCHITECTURE.md`
  - edge: the README has a "Works with the meteor map" section crediting GMN's meteor map
  - error: a number in the README that differs from the test's result → the test fails naming it

### U11. Deploy to GitHub Pages
- **Goal:** `site/` is published on GitHub Pages at a public URL that opens without a login, and the URL is in `PENDING.md`; the same workflow runs daily on a schedule, loads the current month with `--partial` and publishes the page data and `gmn-latest.rl` without committing them, starting from the latest release's `gmn.rl`, which it also publishes unchanged as Pages' `gmn.rl` for `relate --load` (S8); a monthly workflow (from day 2, and again whenever GMN revises a released month) runs `build.py <previous month>` with `permissions: contents: write`, creates the release and commits `data/months.json`
- **Covers:** R5 · F3
- **Files:** `.github/workflows/pages.yml`, `.github/workflows/monthly.yml`, `PENDING.md`
- **Depends on:** U5
- **Status:** done (2026-11-28: also `load/gmn.py` (`<file>.headers` with ETag and Last-Modified, conditional download, `last_modified` by HEAD), `load/build.py --monthly` (`plan_monthly`), the page's "data not found" in `site/model.js`, `site/app.js` and `site/text.js`, `tests/test_deploy.py`; Pages enabled with source GitHub Actions)
- **Tests:**
  - happy: push to main → the public URL serves the page whose title is "Second Witness"
  - happy: the scheduled run → the page shows the current month as partial with today's date, and `gmn-latest.rl` answers a take-down with `relate --load`
  - happy: a manual run of the monthly workflow for 202611 → a release `store-202611` exists and `data/months.json` names it
  - edge: the monthly workflow on day 1 of the next month → it does not release the month (day 15 until 2026-12-09)
  - edge: a closed month in the window whose `Last-Modified` changed since the last release → the store is rebuilt and the latest release is replaced
  - edge: the daily job with an unchanged `ETag` → no download, the page keeps the same data
  - edge: the page opened on a phone width → no horizontal scroll
  - error: the data files missing from the deploy → the page shows "data not found" and the workflow fails its content check

### U12. CI and uptime
- **Goal:** every push runs the gates of `## Commands`; a scheduled job checks the public page, Pages' `gmn.rl` and the release URL `releases/latest/download/gmn.rl` every 6 h and goes red if either stops answering with its own content
- **Covers:** —
- **Files:** `.github/workflows/ci.yml`, `.github/workflows/uptime.yml`, `load/gmn.py`, `load/build.py` (`Month.generated` from the file's `# Summary generated on` line)
- **Depends on:** — (CI); U11 (uptime)
- **Status:** done (2026-11-28: also `tests/test_deploy.py`, `CLAUDE.md`, `docs/ARCHITECTURE.md` and `PENDING.md`; the live check is `python3 load/build.py --check-live`, one function `build.live_problems`, which also checks Pages' `gmn-latest.rl` and that the newest month is the partial one); 2026-12-10: CI downloads `store-202610`, not the latest release, because `store-202611` rebuilt October's turn candidates with newer fields of view and three October tests failed
- **Tests:**
  - happy: push to main → CI green; manual run of uptime → green
  - error: the page serves a 404 page or the store URL answers without the `.rl` bundle → uptime red
  - error: the page's `as_of` is more than 2 days old → uptime red
  - error: `as_of` is today but `Month.generated` is more than 2 days old (GMN stopped updating) → uptime red

### U13. Why a camera is lonely, and last night
- **Goal:** the loader reads GMN's nightly camera summaries, the weblog status per country and yesterday's daily trajectory file, and stores a probable `cause` per station and last night's pairs; the page shows the cause on a station and lists last night's pairs with the new ones marked; the MCP's `lonely_cameras` and `take_down` return `cause`
- **Covers:** R22, R24 (R23 moved to U16 on 2026-12-02: the site has no map view yet)
- **Files:** `load/gmn.py`, `load/build.py`, `queries/last_night.cypher`, `queries/lonely_cameras.cypher`, `queries/take_down.cypher`, `site/views/station.js`, `site/views/last_night.js`, `tests/test_cause.py`, `tests/last_night.test.mjs`
- **Notes:** summary path from fields 1 and 2 of the per-night upload index (`<CC>/<CAM>/<CAM>_<stamp>_detected/`), about 1,400 files of 1.8 KB a day; country list from `status/Rmsindexes/country_dataset.json`; summary values are strings (`"False"`); the cause rule is one pure function with the order decommissioned > upload failure > clock > partial night > cloudy > old calibration > unknown, mapping all ten weblog statuses (D24; "Cloudy weather" is green on GMN's page, "Check calibration" is old calibration, an upload failure across a whole country is GMN's server, D27), and "recalibrated" is not "converged"; the night folder comes from `latest/index.html`, whose links carry a double slash (`weblog//`); one stack image (`<P>_captured_stack.jpg`) is shown as evidence only on the station view, loaded on open, never in lists, since GMN's images answered 429 while JSON answered 200; `SHARED_NIGHT` lives only in `gmn-latest.rl`; the daily file is cut by 1° of solar longitude, not by UTC day (D25), so the view's label is the min and max "Beginning UTC Time" of its rows, never "yesterday"; each cause links `weblog/<CC>/<CODE>/latest/`, a 404 there is `no_data` (not dark), about 1,000 dropped frames a night are normal (D27) and never a cause, and `cloudy` is ruled out on a night a partner within 100 km triangulated; a camera with detections but no trajectory in the 12-month window is `not_in_pipeline`; a weblog "cloudy" contradicted by the camera's own detections that night is not taken as the cause
- **Depends on:** U2, U3, U5, U11
- **Status:** done (2026-12-02: R23 moved to U16; the status and latest night come from the 49 country pages `weblog/<CC>/index.html`, not `latest/index.html`, so a camera missing from its country page is `no_data`; a failed download leaves `unknown` and keeps a cached page when there is one, since Pages starts with an empty cache; `clock_synchronized` is "True", "yes" or "False" in real summaries; before the previous month is released, new is against the newest month in the store (`Month.night_base`); also `load/graph.py` (`pending`), `load/export.py`, `site/app.js`, `site/model.js`, `site/text.js`, `site/cypher/pairs.cypher`, `mcp/server.py` and `tests/test_export.py` (GMN rewrote the position history of HU0005, HU000A and PLM002); a real November build gave 191 causes, and a `claude -p` run over MCP read BG000E's cause, night and file right)
- **Tests:**
  - happy: a summary with `clock_synchronized: "False"` for a station running with no partner → cause `clock` with the night and URL. Covers AE24.
  - edge: no summary for the night (404) → cause `unknown`, the load goes on
  - edge: weblog says "Decommissioned" and the summary has a bad clock → `decommissioned` (order of the rule)
  - happy: `--partial` with a sample `traj_summary_yesterday.txt` → last night's pairs equal the file's, pairs absent from October marked new. Covers AE26.
  - edge: a sample daily file whose trajectories cross UTC midnight → the label names both dates
  - error: the weblog times out → causes keep the previous day's value and the job does not fail
  - edge: weblog says "Cloudy weather" but a partner within 100 km has trajectories that night → cause is not `cloudy`
  - edge: `latest/index.html` answers 404 → `no_data`, not `dark`
  - edge: each of the ten weblog statuses → one cause or `unknown`, never a crash
  - edge: a camera whose only detections fall in the last incomplete nights of the partial month → `pending`, not lonely
  - edge: a camera with detections every month and no trajectory in 12 months → `not_in_pipeline`, listed apart from running with no partner
  - edge: weblog says "Cloudy weather" and the camera recorded detections that night → cause is not `cloudy`
  - edge: a daily file with `\n\r` line endings → same pairs as with `\n`

### U14. Column check by header name
- **Goal:** the loader reads the two `#` header lines of each trajectory file and checks that the columns it uses (the trajectory ID and `Participating stations`) sit where it reads them, so a reordered layout with 86 columns stops the load instead of writing a wrong graph
- **Covers:** R1, R6
- **Files:** `load/gmn.py`, `tests/test_load.py`
- **Notes:** names repeat (`Beginning`, `IAU`) and are split over two lines, so match the joined name of the used columns only; keep the 86-column check; see D26
- **Depends on:** U1
- **Status:** done (2026-11-28: also `load/columns.json`, the 86 joined header names of October 2026, identical in all twelve months and November, and `docs/ARCHITECTURE.md`)
- **Tests:**
  - happy: October 2026 → the check passes and the store equals the current build
  - error: a file with 86 columns whose `Participating stations` moved → non-zero exit naming the column, store untouched
  - edge: the four `#` lines (names, units, a dashed rule), `Summary generated on` with or without `+00:00`, and `nan`, `None` or `...` in unused fields → loads; a renamed unused column → a warning, not a stop

### U15. Stations that depend on one partner
- **Goal:** the loader stores `solo_partners` per station and month (partners with two-station orbits) and computes "could pair" also for stations with `solo_partners = 1`, never suggesting a current partner; "talk to" names the only partner that confirms on its own with its two-station orbits; the station view and the MCP say "N partners, M confirm alone"
- **Covers:** R14, R17, R25
- **Files:** `load/graph.py`, `load/geometry.py`, `queries/talk_to.cypher`, `queries/take_down.cypher`, `site/views/station.js`, `site/text.js`, `mcp/server.py`, `tests/test_graph.py`, `tests/test_queries.py`, `tests/views.test.mjs`, `store/gmn-202610.rl` (rebuilt), the `store-202610` release (rebuilt)
- **Notes:** `solo_partners` is computed once in `load/graph.py` and read everywhere else (one place decides); `lonely_cameras` in `load/geometry.py` widens to lonely or `solo_partners = 1`, and its candidates drop the station's current partners; the README numbers read neither `partners` nor `COULD_PAIR`, and `tests/test_readme.py` proves they do not move; the MCP descriptions of `talk_to`, `who_could_turn` and `take_down` say what `solo_partners` counts; see D28
- **Depends on:** U2, U6, U7, U9
- **Status:** done (2026-11-28: also `site/app.js`, `site/views/talk.js`, `README.md`, `docs/ARCHITECTURE.md`, `CLAUDE.md` and `data/months.json`; the fixture and `store-202610` rebuilt, 544 `COULD_PAIR` from 126 stations against 348; a real `claude -p` run over MCP named ES0013 as the only partner that confirms ES001G alone, 137 of 144 orbits)
- **Tests:**
  - happy: ES001G in October 2026 → "talk to" lists ES0013 as the only partner that confirms alone, 137 two-station orbits; "who could turn" has no ES0013 or ES001H. Covers AE28.
  - happy: ES001G → the station view says 2 partners, 1 confirms alone, equal to `take_down`. Covers AE29.
  - edge: a station whose partners all have two-station orbits → no "could pair" rows
  - edge: a lonely camera keeps the same "could pair" rows as before. Covers AE14, AE17.
  - edge: the counts in D28 (28 with one partner, 51 with one that confirms alone) come back from the rebuilt fixture
  - happy: a real `claude -p` run asking about ES001G over MCP says ES0013 is the only partner that confirms alone

### U16. Partner lines on a map
- **Goal:** the page has a map of stations as an inline SVG (no basemap library); picking a station draws a line to each partner coloured by shared meteors, with a panel of partner count, nearest and farthest partner, each partner's distance and bearing, and the `fov100` outlines of the station and its partners
- **Covers:** R23
- **Files:** `site/views/map.js`, `site/app.js`, `site/text.js`, `tests/map.test.mjs`
- **Notes:** split from U13 on 2026-12-02; one point per `site`; a line crossing ±180° is split; distance and bearing from the stored positions, the same haversine as `load/graph.py`
- **Depends on:** U5, U15
- **Status:** done (2026-12-02: also `queries/partner_map.cypher` (distance and bearing in Cypher, the same haversine as `load/graph.py`) and `queries/map_points.cypher`, `load/export.py` (`site/data/fov.json`, 0.94 MB, loaded on the first map), `site/model.js`, `site/style.css`, `tests/page.test.mjs` and `tests/test_queries.py`; outlines are drawn only where the store has `fov100` (ES001H has none); only the 8 partners with the most meteors are labelled on the map, every one is in the list)
- **Tests:**
  - happy: ES001G picked on October 2026 → one line to ES0013 labelled 144, partner count equal to the take-down's. Covers AE25.
  - edge: two cameras at one site → one point
  - edge: a partner across ±180° → the line is split in two

### U17. Your camera first
- **Goal:** the first screen opens with one box that asks for the visitor's camera code and opens its station view; the network's fragility and the lonely cameras follow below, unchanged
- **Covers:** R26 · F11
- **Files:** `site/app.js`, `site/text.js`, `site/style.css`, `tests/page.test.mjs`
- **Notes:** reuses the search query and its results list; the box is the first focusable element after the skip link; copy in EN and ES, plain and technical only where the text differs
- **Depends on:** U5
- **Status:** done (2026-12-06: a country list and a camera list from `queries/cameras.cypher`, sorted A–Z, Z–A, most or fewest orbits, filtered by status, change this month and depends on one partner, plus a typed code, at the top of the home intro; Enter or Open goes to the station; the last camera that opened is kept in this browser only, never one that was not found; the header search stays before it in focus order)
- **Tests:**
  - happy: ES001G typed in the first box of the first screen → ES001G's station view opens. Covers AE30.
  - edge: an unknown code → "not found" with the search's suggestions, no error

### U18. My cameras
- **Goal:** "Follow" on a station keeps its code in this browser; the first screen lists the followed cameras with status, partners and how many confirm alone, above the network; `#/mine/<codes>` shows a list from a link and offers to keep it; nothing leaves the browser and nothing is verified
- **Covers:** R27 · F11
- **Files:** `site/app.js`, `site/model.js`, `site/text.js`, `site/style.css`, `tests/page.test.mjs`
- **Notes:** the list's numbers come from the verdict query (U19) run for each code, so the list, the station view and the MCP cannot disagree; codes are validated against the store before they are kept; storage access wrapped in try/catch like the toggles
- **Depends on:** U17, U15
- **Status:** done (2026-12-06: the list's numbers come from `queries/verdict.cypher`, the same row as the station's sentence, so each camera also shows its next step; `sw-mine` holds the codes, `makeStore` reports a refused write)
- **Tests:**
  - happy: `#/mine/ES001G,ES001H` on October 2026 → ES001G with 2 partners, 1 confirms alone, and ES001H with 5 partners, 4 confirm alone; after following, a new page in the same browser lists both. Covers AE31.
  - edge: a code not in the store in the link → listed as not found, not kept
  - edge: storage unavailable → the list still shows from the link, "Follow" says it cannot keep it

### U19. A plain verdict on the station, and Talk to in overlap order
- **Goal:** a station view opens with one sentence: state, partners, how many confirm alone, and the one next step (talk to the partner that confirms alone, turn toward the largest overlap, or nothing), chosen by one pure function over the answers the view already has; "Talk to" lists the cameras that could pair largest overlap first, as "Who could turn" does
- **Covers:** R28
- **Files:** `queries/verdict.cypher`, `queries/talk_to.cypher`, `site/model.js`, `site/app.js`, `site/views/talk.js`, `site/text.js`, `site/style.css`, `mcp/server.py`, `tests/views.test.mjs`, `tests/test_queries.py`, `tests/test_mcp.py`
- **Notes:** the next step is chosen by one shared query, `queries/verdict.cypher`, so the page, the CLI and an MCP `next_step` tool say the same thing; "Talk to" is ordered in `talk_to.cypher`, not in the view; a camera with no partner that paired in an earlier month leads with that month and suggests its calibration before any turn (D29); the technical register keeps the numbers and adds the sentence, the plain one leads with it
- **Depends on:** U7, U15
- **Status:** done (2026-12-06); 2026-12-09: the calibration advice only in a closed month, after US003K got it 9 days into December
- **Tests:**
  - happy: ES001G → works, 2 partners, 1 confirms alone, talk to ES0013 (137 orbits); ES000C → runs with no partner, turning 43° could pair it with ES000Q, 27 km away, estimate; "Talk to" for ES000C lists ES000Q first. Covers AE32.
  - edge: a station with no partner and no camera that could turn → the sentence says so and suggests nothing
  - edge: a dark or late station → the sentence leads with that and its probable cause
  - happy: on the 12 months ending October 2026 as released in `store-202610`, UK000B → it had 8 partners in March 2026 and none since, check its calibration with GMN first, the turn toward UK007J only as an estimate. Covers AE34.

### U20. Plan a new camera
- **Goal:** a view where the owner enters a position and an aim and sees the installed cameras whose 100 km field the new one would overlap, largest first, with the km² of each overlap and their meteors this month, marked as an estimate; with no aim, it suggests headings (asked on GMN's list, #16589)
- **Covers:** R29 · F12
- **Files:** `site/views/plan.js`, `site/geometry.js`, `site/model.js`, `site/app.js`, `site/text.js`, `site/style.css`, `queries/map_points.cypher`, `tests/plan.test.mjs`
- **Notes:** the new camera has no field of its own, so its shape is a template: the 100 km field of the nearest installed camera with a similar elevation, moved to the entered position and rotated to the entered azimuth, said on the page; the overlap is computed in the browser because the input is the visitor's, with the same grid and local projection as `load/geometry.py`, and a parity test holds the two together; the entered position stays in the browser (BRIEF Safety)
- **Depends on:** U16, U19
- **Status:** done (2026-12-10: built after an operator asked for it on GMN's list (#16589); `map_points.cypher` returns each camera's aim, nights and orbits instead of a new query file; the parity with `load/geometry.py` is the AE33 test against the fixture's "Who could turn" row, within 1%; with no azimuth, 24 headings every 15° ranked by total shared sky, top five shown)
- **Tests:**
  - happy: ES001G's position aimed at azimuth 294.6° and elevation 36° → ES0019 listed with 102,572 km², the same as "Who could turn" for ES001G, every row marked estimate. Covers AE33.
  - edge: a position with no installed camera within 600 km → "no camera in reach", nothing else
  - edge: a position across ±180° → overlaps on both sides are found
  - happy: no azimuth → up to five headings, best first, each a multiple of 15° with at least one camera; picking one keeps the month and the focus
  - error: a latitude over 90 → the page asks again

### U21. Design system applied
- **Goal:** the page follows `docs/DESIGN.md`: its tokens verbatim, Inter and JetBrains Mono, cards, controls and focus ring, icon toggles for language, theme and register, the trail stripe on the home card, a landing counter on the island count and partner lines drawn as trails, both still under reduced motion
- **Covers:** R18
- **Files:** `docs/DESIGN.md`, `docs/design-preview.html`, `site/style.css`, `site/index.html`, `site/app.js`, `site/views/map.js`, `tests/page.test.mjs`, `tests/map.test.mjs`
- **Notes:** built outside the plan on 2026-12-02 and 2026-12-03 (commits `712e459`, `5d6dad9`) and recorded here
- **Depends on:** U5, U16
- **Status:** done (2026-12-03)
- **Tests:**
  - happy: the token blocks of `site/style.css` equal those of `docs/DESIGN.md`, with no stray colour outside them
  - edge: the header has three icon groups with one pressed button per option

### U22. Stations that came back
- **Goal:** the change view lists, after the stations that stopped, the stations that came back: detections with no orbit the month before and orbits now, with their orbits and the partners they recovered; the MCP's changes answer carries them too
- **Covers:** R30 · F5
- **Files:** `queries/changes.cypher`, `site/views/changes.js`, `site/text.js`, `mcp/server.py`, `tests/test_queries.py`, `tests/views.test.mjs`
- **Notes:** read in `changes.cypher` from the two months' `STATS` already in the store, so no reload and no new loader field; the page, the CLI and the MCP get it from the same query; UK000B (D29) is the case to show once its December orbits are in a closed month
- **Depends on:** U6
- **Status:** done (2026-12-06: `change = 'returned'` from the store's previous month in `changes.cypher`; the MCP had no changes tool, so `what_changed` was added and tested in `tests/test_mcp.py`)
- **Tests:**
  - happy: September and October 2026 → 12 stations back, US000U first with 592 orbits and 24 partners after 2,502 detections and no orbit in September. Covers AE35.
  - edge: a station new this month is `new`, not back
  - edge: a station with no detections the month before is not back

### U23. Labels, navigation and the country's cameras after the launch
- **Goal:** the page says what its labels mean ("lost a partner" names the partner that went silent, "confirms alone", "pending", "replaced at the same site?"), a breadcrumb and one row of station tabs replace the scattered link rows, the history lists the newest month first, the country page lists its cameras one by one, "who could turn" tells a well-paired camera it does not need to turn, the home page shows the first 15 lonely cameras, and every deploy versions every page file (D32, D33)
- **Covers:** R10, R14, R15, R20, R27, R28 · F2, F6, F10
- **Files:** `queries/station_history.cypher`, `site/model.js`, `site/app.js`, `site/text.js`, `site/index.html`, `site/style.css`, `site/views/history.js`, `site/views/country.js`, `site/views/turn.js`, `site/views/changes.js`, `site/views/map.js`, `load/export.py`, `.github/workflows/pages.yml`, `mcp/server.py`, `tests/test_history.py`, `tests/nav.test.mjs`, `tests/views.test.mjs`, `tests/test_export.py`
- **Notes:** asked on GMN's list (#16581, answered in #16583); no new query: the country's cameras come from `cameras.cypher` and the largest group from `network.cypher`; the stored value `possibly_moved` keeps its name; a push reuses the last scheduled run's current-month store from the Actions cache
- **Depends on:** U8, U18, U19
- **Status:** done (2026-12-08)
- **Tests:**
  - happy: BR001W's history → October 2026 names BR000R, 10 meteors shared in September. Covers AE36.
  - happy: `crumbs` and `stationTabs` for every route kind; only the current tab is marked
  - happy: Spain's country page lists its cameras once each, confirming first by orbits, and keeps its 470 km closest group; Croatia's has none
  - edge: a paired camera with two or more partners confirming alone does not need to turn; one with a single one still gets the list
  - edge: the deployed copy carries one version token on every relative import, `index.html`'s style and script and `model.js`'s `VERSION`, and none on the vendored Relate build

### U24. Language, keyboard and screen reader
- **Goal:** the page keeps the focus where the user left it while it loads and on every toggle, names each view's browser tab, says in words what it is loading, names countries in the chosen language, and shares with a preview and an icon, with self-hosted fonts
- **Covers:** R31
- **Files:** `site/app.js`, `site/text.js`, `site/index.html`, `site/style.css`, `site/fonts/`, `site/og.png`, `site/views/country.js`, `tests/page.test.mjs`
- **Notes:** from the measured review `revision-ux-second-witness.md` (2026-12-08); built outside the plan and recorded here; the focus fix is one condition in `render()`
- **Depends on:** U21, U23
- **Status:** done (2026-12-08: commits `4ce8bbe` and `7ae5f97`, measured again on the published build)
- **Tests:**
  - happy: on the published page, the camera code field focused in the first second keeps the focus when the data finishes loading; EN, ES, Plain and Technical keep it on the button; `#/station/ES001G` titles its tab "Station ES001G · Second Witness". Covers AE37 (measured in Chrome, not in the automated suite)
  - happy: `index.html` has the link preview and the icon, no Google Fonts, every font file the stylesheet names exists, and the loading copy has no file names, in both languages
  - edge: in Spanish the country page reads "País España (ES)", not the English name from the data

### U27. Default month and month menu
- **Goal:** the page opens on a month with enough data, a menu picks any month with pairs, the partial month says its days so far, and the month travels in the link
- **Covers:** R32
- **Files:** `site/model.js`, `site/app.js`, `site/text.js`, `site/views/talk.js`, `tests/nav.test.mjs`
- **Notes:** asked on GMN's list (#16584); `defaultMonth` is pure and lives in `model.js`; every internal link built by the page carries `?m=` only when the month is not the default; the introduction message always carries it
- **Depends on:** U23, U24
- **Status:** done (2026-12-09)
- **Tests:**
  - happy: `route('#/station/us003k?m=202611')` keeps the view and reads the month; `withMonth` drops `?m=` for the default month. Covers AE38.
  - happy: a partial month cut on day 9 opens on the latest closed month, one cut on day 15 opens on itself. Covers AE38.
  - edge: a malformed `?m=` is ignored; "1 day so far" and "9 días hasta ahora" in both languages

### U26. Earlier partner on who could turn
- **Goal:** each turn candidate says whether it was already a partner, with the latest earlier month and its shared meteors
- **Covers:** R33
- **Files:** `queries/could_turn.cypher`, `site/views/turn.js`, `site/text.js`, `mcp/server.py`, `tests/test_queries.py`, `cases/large-twelve-months-owners/checks.py`
- **Notes:** asked on GMN's list (#16585); the page loads the earlier months' pairs and the country's older partners first, as the station history does; the MCP tool description names the two fields
- **Depends on:** U6, U27
- **Status:** done (2026-12-09)
- **Tests:**
  - happy: on the 12-month store, BR000R toward BR001W in October 2026 → 2026-09, 10 shared meteors. Covers AE39.
  - edge: a candidate that never shared a meteor → both fields null; the page-vs-CLI parity on the fixture still holds

### U28. Few partners first on a country's page
- **Goal:** a toggle orders a country's cameras by fewest partners, running cameras first, and the turn link follows the same rule as the loader
- **Covers:** R34
- **Files:** `site/model.js`, `site/views/country.js`, `site/text.js`, `tests/views.test.mjs`
- **Notes:** asked on GMN's list (#16578); `fewPartnersFirst` and `canTurn` are pure in `model.js`, and `canTurn` matches `geometry.lonely_cameras`; the toggle re-orders the rows in place, so the focus stays on it
- **Depends on:** U23
- **Status:** done (2026-12-09)
- **Tests:**
  - happy: the United Kingdom in October 2026 → UK000B, UK001E, UK003V first. Covers AE40.
  - edge: cameras that upload nothing go last; a paired camera with one partner that confirms alone gets the turn link

### U32. A camera that uploads but stopped detecting
- **Goal:** in the current month, a camera that detected earlier in the month and whose last 3+ uploaded nights had 0 detections, while on each of those nights a camera within 100 km had 10 or more, gets the cause `no_detection` and the verdict action `detect`, even if it paired earlier in the month
- **Files:** `load/gmn.py`, `load/build.py`, `queries/take_down.cypher`, `queries/lonely_cameras.cypher`, `site/app.js`, `site/text.js`, `mcp/server.py`, `tests/test_cause.py`
- **Notes:** from GMN's list, NZ007P (#16613–#16625): RMS failed on every image from a restart on Dec 5, the camera kept uploading and GMN's status page said "unknown"; `quiet_nights` is the trailing run of nights in GMN's index with 0 detections; on 2026-12-19 a looser first rule (any station in last night's daily file) flagged 93 cameras, mostly regional clouds in Croatia and Italy and cameras that never detect, and the strict rule flags 5 (UK000Y, UK0039, RO0010, CZ000K, RO000Y)
- **Status:** done (2026-12-19)
- **Tests:**
  - happy: NZ007P's index 25, 0, 1, 5, 37, 0, 0, 0 → 3 quiet nights; with a neighbour seeing meteors → no_detection
  - edge: nobody near → cloudy; 2 nights → not enough; a short night → partial_night

### U29. Spatial reach in Cypher
- **Goal:** "Plan a new camera" finds the cameras 5–600 km from the position with Relate's `point.distance`, not the page's haversine
- **Covers:** R29
- **Files:** `queries/near.cypher`, `site/geometry.js`, `site/views/plan.js`, `tests/plan.test.mjs`, `tests/page.test.mjs`
- **Notes:** after the retro (`docs/IMPROVEMENTS.md` item 3); the field overlap stays in `geometry.js`, since Relate has no polygon operations; `km` is rounded to 0.1 so WASM and the CLI give equal rows
- **Status:** done (2026-12-18)
- **Tests:**
  - happy: from 47.5, 19.0 every row is 5–600 km and within 1 km of the haversine
  - edge: AE33 (ES001G toward ES0019) keeps its km and km²

### U30. Full-text search
- **Goal:** the search box uses a Relate full-text index and forgives a misspelt country
- **Files:** `site/cypher/indexes.cypher`, `load/build.py`, `site/model.js`, `queries/search.cypher`, `tests/test_queries.py`
- **Notes:** prefix on codes and names, fuzzy only on country names of 4+ letters (fuzzy on codes matched any code two edits away); text other than letters, digits and spaces returns nothing
- **Status:** done (2026-12-18)
- **Tests:**
  - happy: "brazl" → BR; "BR" still lists Brazilian stations (AE4)
  - edge: "hu000b" → only HU000B; "(x" → no rows

### U31. Cameras that see the sky like yours
- **Goal:** a station's page and the MCP tool `similar_cameras` list the five cameras with the most similar month, by `vector.similarity.cosine`
- **Files:** `load/gmn.py`, `load/build.py`, `queries/similar.cypher`, `site/model.js`, `site/app.js`, `site/text.js`, `mcp/server.py`, tests
- **Notes:** the signature uses meteor showers only as a fingerprint of what a camera sees, not as shower science, which stays out of scope; exact cosine over every camera of the month (about 1,140), not the approximate vector index, so the page and the CLI give equal rows; adds about 240 KB gzipped to `stats.json`
- **Status:** done (2026-12-18)
- **Tests:**
  - happy: HU000B → five other cameras, scores descending, all in [-1, 1]
  - edge: shares add up per block; a station under 20 orbits has no signature and no rows

### U25. Partial turn on who could turn
- **Goal:** each turn candidate carries the overlap with the turn capped at 45° and at 90°, and the page names the best candidate within each cap
- **Covers:** R35
- **Files:** `load/geometry.py`, `load/build.py`, `queries/could_turn.cypher`, `site/views/turn.js`, `site/text.js`, `mcp/server.py`, `tests/test_graph.py`
- **Notes:** asked on GMN's list (#16585); the capped turn keeps the direction of the full turn; besides the top 5 by full overlap, the loader keeps the best candidate at 45° and at 90°; months built before this unit carry nulls and the page leaves the line out, so the October fixture was not rebuilt (an offline rebuild would read December's newer fields of view and move 401 rows)
- **Depends on:** U6, U26
- **Status:** done (2026-12-09)
- **Tests:**
  - happy: a lonely camera turning about 90° → km² at 45° ≤ at 90° ≤ full. Covers AE41.
  - edge: `geometry.py` self-check on the synthetic squares; a turn under 45° keeps the full overlap at both caps

## Cut line
| Tier | Units | Why |
|---|---|---|
| must | U1, U2, U3, U4, U5, U6, U7, U8, U9, U10, U11, U12 | user-directed: all twelve ship by the deadline; with 435 h left, the margin for video, submission and deck is kept by building in dependency order and stopping at U12 before polishing |
| must | U14 | the column check by name closes a silent wrong-graph risk found by two reviews (D25, D26); about 1 h |
| should | U15 | a real operator's question on the list (#16543, D28); reuses the U6 and U7 code, so it comes before U13 |
| should | U13 | added after the web review of 2026-11-25 (D23, D24); built only after U12, and R24 is the first to drop if time runs short; R23 moved to U16 |
| should | U16 | the partner map (R23), split from U13 because the site has no map view; built last |
| must | U19 | the owner review of 2026-12-03 (BRIEF A1, R28): one sentence that tells an owner what to do, and "Talk to" put the best candidate last; about 4 h |
| must | U17 | the owner review: the first screen asks for the visitor's camera before the network; about 2 h |
| should | U18 | an owner with several cameras (D15); about 4 h, after U17 |
| should | U22 | the GMN list's UK000B (D29): the change view shows who came back, not only who stopped; about 3 h, after U18 |
| done | U27 | default month and month menu (R32), asked on GMN's list (#16584); 2026-12-09 |
| done | U26 | earlier partner on who could turn (R33), asked on GMN's list (#16585); 2026-12-09 |
| done | U28 | few partners first on a country's page (R34), asked on GMN's list (#16578); 2026-12-09 |
| done | U25 | partial turn on who could turn (R35), asked on GMN's list (#16585); 2026-12-09 |
| done | U20 | where to put a new camera (D10, D16, D34): cut on 2026-12-08 because nobody had asked; an operator asked on GMN's list (#16589) on 2026-12-09, so it was built on 2026-12-10 |
| done | U21 | design system applied outside the plan, recorded |
| done | U24 | language, keyboard and screen reader (R31), built after the UX review of 2026-12-08 and recorded |
| done | U29 | spatial reach in Cypher with `point.distance`, after the retro; 2026-12-18 |
| done | U30 | full-text search, after the retro; 2026-12-18 |
| done | U31 | cameras that see the sky like yours with `vector.similarity.cosine`, after the retro; 2026-12-18 |
| done | U32 | a camera that uploads but stopped detecting (NZ007P on GMN's list, #16613); 2026-12-19 |

On 2026-12-09 with 71 h left, every must unit is done; the remaining time goes to the delivery (video, submission, close), not to new units. On 2026-12-10 with 47 h left the delivery is in (video v5, submission, close audit) and no unit is added; only fixes to what is live. The exception is U20, asked for on the list the day before (#16589): one view, no new query file and no new data file.

## Risks
- Downloading 12 real months (59–118 MB of trajectories each; November 2025 is 87 MB) and an older month with a different layout — likelihood: baja (checked on 2026-11-23: November 2025 and May 2026 both have 86 columns) — mitigation: load month by month with the column check of U1 and cache downloads under `research/raw/` — fallback: a shorter window, stated in the README and BRIEF
- The MCP server needs Python and `relate-db` on the judge's machine — likelihood: media — mitigation: the README gives the install line and a recorded agent run in `docs/agent-run.md` — fallback: the CLI command and the page answer the same questions
- A slow phone loading 2.5 MB of WASM plus the data — likelihood: media — mitigation: load the latest month first and the rest on demand — fallback: the README's screenshots and the CLI command
- The mailing list answers after the deadline or not at all — likelihood: alta — mitigation: the BRIEF keeps the assumptions marked as unconfirmed — fallback: the submission cites the list threads (D9–D16) instead of replies
- GMN's `kml_fov` is slow (listing 11 s on 2026-11-25, over 120 s for another client) — likelihood: media — mitigation: fetch each `<CODE>-100km.kml` by name (0.8 s) and use the listing only for dates — fallback: keep the previous polygons with their date
- Relate WASM traps on a query in front of the camera — likelihood: baja — mitigation: the parity test runs every query on WASM in CI — fallback: the page shows the reload message and the CLI command

## Out of scope
- More than 12 months; other networks (EDMOND, FRIPON) — deferred by the BRIEF
- Orbit quality, meteor showers and any science on the meteors; changing anything in GMN or in a station; telling a cloudy night from a broken lens; storing operators' names or contacts or sending messages — outside this product (BRIEF)
