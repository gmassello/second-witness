# Second Witness

English · [Español](README.es.md)

**[Open Second Witness →](https://gmassello.github.io/second-witness/)** · **[Demo video (2 min) →](https://youtu.be/BVPfpp1St1o)**

Which meteor cameras of the [Global Meteor Network](https://globalmeteornetwork.org/) (GMN) work alone, and which ones the network leans on.

A meteor only gets an orbit when at least two cameras see it from different places. A camera whose meteors no other camera sees keeps recording, but those meteors never become orbits. Second Witness shows, for every GMN camera, who confirms its meteors, who depends on it, and what its owner could do next.

**Who it is for:** GMN camera owners first, and national coordinators. No account and nothing to install: the page runs in your browser, sends nothing anywhere, and is refreshed twice a day from GMN's public files.

**Live and in use.** The page has been live since 2026-12-06, when it was announced on GMN's mailing list; operators replied the same week, one in Brazil asked how a tag works and got the answer on the page, and a UK coordinator is passing it on (see [What GMN members said](#what-gmn-members-said)).

**Real data, no mocks.** Every number on the page, in this README and in the demo video is computed from GMN's public trajectory files ([globalmeteornetwork.org/data](https://globalmeteornetwork.org/data/)). Each partner comes with GMN trajectory IDs and a link that opens those meteors on GMN's meteor map, so any figure can be checked at the source. The October 2026 fixture in `store/` is a real month frozen for the tests, and the operators quoted below wrote on GMN's public mailing list.

## Use case

GMN is a network of volunteer cameras: in October 2026, 1,431 of them in 46 countries uploaded data. Each one uploads its detections every night; an orbit is solved only when two or more cameras saw the same meteor. Nobody sees the network as a network: when a camera goes dark, the operator whose orbits depended on it is not told, and a camera that detects meteors every night but shares none with anyone looks healthy from its own status page.

Questions it answers. Each link opens a real example on the live page:

| Question | Example |
|---|---|
| Does my camera have a partner? | [ES001G](https://gmassello.github.io/second-witness/#/station/ES001G) |
| Why doesn't my camera pair? | [ES000C](https://gmassello.github.io/second-witness/#/station/ES000C) |
| Should I turn it, and which way? | [AU0047](https://gmassello.github.io/second-witness/#/turn/AU0047) |
| Whom should I talk to? | [ES001G](https://gmassello.github.io/second-witness/#/talk/ES001G) |
| Where are my partners? | [ES001G](https://gmassello.github.io/second-witness/#/map/ES001G) |
| What would the network lose if my camera stopped? | [HU000B](https://gmassello.github.io/second-witness/#/station/HU000B) |
| How has it done over 12 months? | [ES001G](https://gmassello.github.io/second-witness/#/history/station/ES001G) |
| What changed since last month? (coordinators) | [Changes](https://gmassello.github.io/second-witness/#/changes) |
| How fragile is my country? (coordinators) | [Spain](https://gmassello.github.io/second-witness/#/country/ES) |
| Would a new camera here make a difference? | [Indiana](https://gmassello.github.io/second-witness/#/plan?lat=40.4&lon=-86.9) |

What each answer shows, from GMN's own data:

- **Take a station down**: the orbits that lose their second witness, the three-station orbits that drop to two and get less precise, the stations cut off from their island, and each partner with the shared meteors, trajectory IDs and a link that opens the meteor map on that pair.
- **Running with no partner**: cameras that uploaded detections all month and confirmed none. They still count for meteor flux; a missing partner can come from aim, calibration, mask or weather, and the data does not say which.
- **What changed**: stations that stopped confirming since last month (some still upload, with no partner) and what their partners lost.
- **Why a camera is lonely, and last night**: in the current month, a probable cause per camera running with no partner, late or dark, or that uploaded its last 3 or more nights with no detection (clock not synchronized, under half the night recorded, detection that stopped while cameras within 100 km saw meteors, as NZ007P on GMN's list (#16617), cloudy, upload failure, decommissioned, old calibration, or unknown), read from GMN's weblog and nightly summary with the night and file it came from; and the pairs of GMN's latest daily file, with the UTC range it spans and the pairs that are new against last month.
- **Confirms alone**: a partner confirms alone when some of the camera's meteors were seen only by the two of them, so if that partner stops those orbits are lost. With 2 partners and 1 confirming alone, the camera's orbits depend on that one.
- **Who could turn**: for a lonely camera, or one whose orbits rest on a single partner that confirms alone ("2 partners, 1 confirm alone"), nearby installed cameras that are not already its partners and that would share sky if it turned, from GMN's 100 km fields of view, marked as an estimate. A paired camera with two or more partners that confirm it alone is told it does not need to turn. A camera that was already a partner in an earlier month says so, with the latest month and its shared meteors (BR000R toward BR001W: 2026-09, 10). For a camera that can only turn a little, each candidate also shows the shared sky with the turn capped at 45° and at 90°, and the best camera within each cap.
- **Partners on the map**: station codes with a reason, and an optional English message for GMN's mailing list with numbers from the store only.
- **Partners on the map**: for any station, an SVG map (no basemap) with a line to each partner, thicker with more shared meteors, the 100 km fields of view the store holds, and each partner's distance and bearing; cameras at one site are one point.
- **12-month history**: nights, detections, orbits and partners per month. **Lost a partner** marks a month when a camera that shared meteors with this one the month before confirmed no meteor with any camera, and names it with the meteors they shared ([BR001W](https://gmassello.github.io/second-witness/#/history/station/BR001W) in October 2026). A partner that only stopped pairing with this camera but still pairs with others does not count; a camera left with no partner at all is marked **no partner**.
- **Country report**: every camera of the country, one row each with its state, orbits, partners and how many confirm alone ([Croatia](https://gmassello.github.io/second-witness/#/country/HR)); "Few partners first" puts first the running cameras with the fewest partners, to see where the country is thin, above its groups, cut points, neighbours and changes; the closest camera of another group only for a country outside the large European group.
- **Plan a new camera**: enter a position and, optionally, an azimuth and an elevation; the page lists the installed cameras 5–600 km away whose 100 km field the new one would overlap, largest first, with the km² and their orbits this month, each marked as an estimate. The new field is borrowed from the nearest camera with a similar elevation, turned and moved, and the page names it. With no azimuth it suggests up to five headings every 15°. Asked on GMN's list ([#16589](https://globalmeteornetwork.groups.io/g/main/message/16589)); the position stays in the link.
- **Witness chain** between two stations.
- **Labels say what they mean** on the page: "confirms alone", "pending" (started less than 3 nights ago) and "replaced at the same site?" (a code that stopped while a new one appeared at the same place, since a camera keeps its code when it moves within a country) each carry a one-line note.

## What GMN members said

The page was announced on GMN's mailing list on 2026-12-06 ([#16574](https://globalmeteornetwork.groups.io/g/main/message/16574)). Two camera operators replied the same day: "an excellent tool" ([#16575](https://globalmeteornetwork.groups.io/g/main/message/16575)) and "looks cool as well" ([#16576](https://globalmeteornetwork.groups.io/g/main/message/16576)). A UK coordinator ([#16578](https://globalmeteornetwork.groups.io/g/main/message/16578)) set its scope: most UK cameras don't need it, since his pair with up to 47 others, but he will suggest it to operators in sparsely covered areas, where some locations in the far north and west might benefit from repointing. That is the audience: the camera at the edge of the network, not the dense region. The list threads behind the product are in [docs/BRIEF.md](docs/BRIEF.md) § Discovery.

## How to use it

1. On the [home page](https://gmassello.github.io/second-witness/), pick your country and your camera under **Your camera**, or type its code (`ES001G`). Sort and filter the list by name, orbits, status or change this month.
2. Your camera's page says in one sentence how it is doing and the next step: talk to the partner it depends on, check calibration, or an estimated turn toward a camera that could confirm its meteors.
3. Press **Follow** to keep it on the home page, in this browser only. **Link to this list** gives a `#/mine/<codes>` link that carries your cameras to another device.
4. The header switches language (English, Spanish), theme (light, dark) and detail (plain, technical). Every view has its own link to share. Under the header, a path (Whole network › Spain › ES001G › Map) takes you back up, and a station's pages share one row of tabs: summary, who could turn, map, who to talk to, 12-month history and chain.
5. To place a new camera, **New camera** in the header takes a position and, optionally, an aim, and lists the installed cameras that would share its sky; with no aim it suggests headings.

## Numbers in this README

Every number below comes from the shared queries on the committed October 2026 store; `tests/test_readme.py` recomputes each row and fails naming it if one differs.

| Claim | Value |
|---|---|
| GMN cameras that uploaded data in October 2026 | 1,431 |
| Countries those cameras are in | 46 |
| HU000B: two-station orbits lost if it stops | 899 |
| US004L: stations cut off if it stops | 86 |
| Islands in October 2026 | 18 |
| Cameras running with no partner | 115 |
| UK cameras running with no partner | 15 |
| ES000C: nights uploaded | 31 |
| ES000C: detections | 1,797 |
| ES000C: orbits | 0 |
| Stations that stopped confirming since September | 46 |
| …of them still uploading detections | 19 |
| NZ002C: shared meteors lost to stations that stopped confirming | 408 |

## How it uses Relate

| Relate piece | What Second Witness does with it |
|---|---|
| Single-file `.rl` store | One month committed (`store/gmn-202610.rl`), twelve months as a release asset |
| `relate --load <url>` | Query the store straight from GitHub or Pages, without cloning |
| Relate WebAssembly build | The page runs the same Cypher in the browser (`site/vendor/relate-wasm`) |
| `relate-db` Python package | The MCP server (ten read-only tools for a coding agent), and any script: `relate.connect(path, read_only=True).execute(query, params)` |
| Cypher | `allShortestPaths` for the witness chain, `CALL { … UNION ALL … }` to rank whom to talk to, `OPTIONAL MATCH` and parameters across eighteen shared queries |
| `point.distance` | "Plan a new camera" finds the cameras 5–600 km from the position with Relate's spatial distance (`queries/near.cypher`) |
| Full-text index | The search box: `db.index.fulltext.queryNodes` over station codes and country names, forgiving a misspelt country ("brazl" finds Brazil) |
| `vector.similarity.cosine` | "Cameras that see the sky like this one": cosine of a 20-number signature per camera and month (showers and speeds, minus the network's mean) |

**Mode: single-file `.rl` store.** One month of GMN pairs fits in a file that git can carry (the October 2026 fixture, `store/gmn-202610.rl`, 15.1 MB) and that the `relate` CLI opens or loads from a URL with no server and no account. Twelve months (37.6 MB) are published as a GitHub Release asset, so git history does not grow every month ([ADR-0007](docs/adr/0007-closed-months-as-release-assets.md)). A directory store would not travel as one download, and an in-memory store would not be a store a judge can inspect.

**What the graph models.** `(:Station)-[:SHARED {month, meteors, two_station, sample_ids}]->(:Station)`: two stations share a meteor when both appear in the same trajectory of GMN's monthly file. `(:Station)-[:STATS]->(:Month)` holds each station's month: nights uploaded, detections, orbits, partners, its island, the stations it cuts off, its status and what it lost. `COULD_PAIR`, `NEAREST_ISLAND`, `(:Country)-[:STATS]->(:Month)` and `LINK` (the newest month's pairs, for the chain) complete it. The full model is in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

**What is precomputed and what is live.** Islands, cut points, same-site groups, moved codes and "could pair" come from graph algorithms best run once rather than on every question, so the loader computes them once per month and stores them as relationships in the Relate store ([ADR-0004](docs/adr/0004-loader-computes-islands-cut-points-and-geometry.md)). Every answer is then live Cypher: the take-down, the chain (`allShortestPaths`), the history and the reports. The same eighteen `queries/*.cypher` files run in three places with equal rows, checked by tests: the page (Relate's WebAssembly build in the browser), the `relate` CLI and an MCP server built on Relate's Python client (`relate-db`), which a script can also call directly.

**One store, four ways to ask.** Only the page is in production: GMN operators use it at https://gmassello.github.io/second-witness/, where Relate runs as WebAssembly. The MCP server, the CLI and the Python client are real runs on the same store with the same `queries/*.cypher`, not deployed services. The demo video tells four real questions from GMN's mailing list, one per surface:

| Surface | Status | Who asked | Question | What it returned |
|---|---|---|---|---|
| MCP server (`relate-db`), called by an agent | Real run, recorded | An operator in Brazil | How does the "lost a partner" mark work? | `station_history` for BR001W: in October 2026 it lost BR000R, with the 10 meteors they shared in September ([recorded run](docs/agent-run.md#second-run-br001w)) |
| Relate WebAssembly, in the page | In production, used by operators | An operator in Spain | Is turning my camera north worth it? | [ES001G](https://gmassello.github.io/second-witness/#/station/ES001G): in October 2026, 2 partners and 1 confirms it alone, so who to talk to and who could turn; the link opens the latest month with enough data, and a menu picks another |
| `relate` CLI | Real run | A UK coordinator | Which cameras in sparse areas could use it? | `lonely_cameras.cypher` with `country='"UK"'`: the UK cameras that ran in October with no partner (the row below) |
| Relate's Python client (`relate-db`), from a script | Real run | The operator of UK000B, one of those cameras ([#16551](https://globalmeteornetwork.groups.io/g/main/message/16551)) | It "is still out of calibration": should it turn? | `verdict.cypher`, the page's next step, on the twelve-month store: 8 partners in March 2026 and none since, so check its calibration before turning it toward UK007J |

```bash
cp store/gmn-202610.rl /tmp/q.rl && relate --database /tmp/q.rl --max-rows 0 --param country='"UK"' --param month='"202610"' "$(cat queries/lonely_cameras.cypher)"
```

The Python client, with `.venv` from [Setup and run](#setup-and-run) and a copy of the twelve-month `gmn.rl` (release asset, below):

```python
import relate
db = relate.connect("/tmp/sw12.rl", read_only=True)
for row in db.execute(open("queries/verdict.cypher").read(), {"station": "UK000B", "month": "202610"}):
    print(dict(row))
```

It prints `'action': 'turn', 'other': 'UK007J'` with `'paired_before': '202603', 'partners_before': 8`; the page reads that pair as "check its calibration with GMN before turning it".

```mermaid
flowchart LR
  gmn[GMN public files<br/>trajectories, upload index, fields of view] --> loader[load/ loader<br/>Python stdlib + relate CLI]
  loader --> fixture[(store/gmn-202610.rl<br/>committed fixture)]
  loader --> release[(Release asset gmn.rl<br/>12 months)]
  release --> export[load/export.py]
  export --> data[site/data JSON]
  queries[queries/*.cypher] --> cli[relate CLI]
  queries --> page[page: Relate WASM]
  queries --> mcp[MCP server: relate-db]
  queries --> py[Python script: relate-db]
  fixture --> cli
  release --> cli
  data --> page
  fixture --> mcp
```

**What the graph cannot know.** A camera that uploads zero detections may face clouds or have a broken lens; both look the same in the index, unless the camera detected earlier in the month and a camera within 100 km saw 10 or more meteors on each of the same nights, which the cause `no_detection` uses. The participating-stations column lists only the stations GMN's solver kept, so a pair's count undercounts who saw a meteor. Slow re-entry events fall outside GMN's pipeline. "Could pair" is an estimate from today's fields of view, not a measured orbit. The current month's counts change during the day, because GMN rewrites its files several times a day and its solver goes back several days, so past nights can still gain orbits.

Second Witness reads GMN's static files directly and does not depend on GMN's Datasette.

## Setup and run

How the loader, the stores, the workflows and the MCP server work is in [docs/BACKEND.md](docs/BACKEND.md); the page, in [docs/FRONTEND.md](docs/FRONTEND.md); the map of every document, in [AGENTS.md](AGENTS.md).

You need the `relate` CLI 1.2.0 and Python 3 (standard library only).

```bash
curl -fsSL https://relatedb.ai/install.sh | sh
git clone https://github.com/gmassello/second-witness && cd second-witness
```

**First take-down, offline, from the committed store.** Opening a `.rl` rewrites it, so query a copy:

```bash
# check: prints 899
cp store/gmn-202610.rl /tmp/sw.rl
relate --database /tmp/sw.rl --param station='"HU000B"' --param month='"202610"' "$(cat queries/take_down.cypher)"
```

The first row says `orbits_lost` 899: if HU000B stopped, 899 October orbits would lose their second witness. Parameters are JSON, so the month goes quoted.

**The page** is published at https://gmassello.github.io/second-witness/ and refreshed twice a day with the current month. While the current month has under 15 days the page opens on the latest closed month; the month menu picks any month with pairs, and the chosen month travels in the link (`?m=202609`).

**Without cloning**, Relate loads the store from GitHub:

```bash
relate --load https://github.com/gmassello/second-witness/raw/main/store/gmn-202610.rl \
  "MATCH (s:Station {code: 'HU000B'})-[t:STATS {month: '202610'}]->() RETURN t.two_station_orbits AS orbits_lost, t.three_station_orbits AS third_witness, t.cut_off AS cut_off"
```

**Twelve months** (November 2025 to October 2026), straight from Pages, or with the current month as of today from `gmn-latest.rl`:

```bash
relate --load https://gmassello.github.io/second-witness/gmn.rl \
  "MATCH (m:Month) RETURN m.id AS month ORDER BY month"
```

Or download the release asset:

```bash
curl -L -o store/gmn.rl https://github.com/gmassello/second-witness/releases/download/store-202610/gmn.rl
cp store/gmn.rl /tmp/sw12.rl
relate --database /tmp/sw12.rl --param station='"ES000C"' "$(cat queries/station_history.cypher)"
```

**The page**, locally:

```bash
python3 load/export.py --store store/gmn-202610.rl
python3 -m http.server 8000 --bind 127.0.0.1 --directory site
```

Then open `http://127.0.0.1:8000/#/station/HU000B`. Every station and country has its own link (`#/station/ES000C`, `#/country/ES`, `#/turn/ES000C`, `#/talk/NZ002C`, `#/chain/DE0001/HU000B`, `#/history/station/ES000C`, `#/changes`, and a list of your cameras as `#/mine/ES001G,ES001H`), in English or Spanish, light or dark, plain or technical.

**The MCP server** for a coding agent (stdio, read-only, ten named tools: `take_down`, `next_step`, `what_changed`, `lonely_cameras`, `country_report`, `who_could_turn`, `talk_to`, `witness_chain`, `station_history`, `similar_cameras`):

```bash
python3 -m venv .venv && .venv/bin/pip install relate-db==1.2.0
.venv/bin/python mcp/server.py                     # the October fixture
.venv/bin/python mcp/server.py --store store/gmn.rl  # twelve months
```

A recorded agent run asking about HU000B is in [docs/agent-run.md](docs/agent-run.md).

**Tests**:

```bash
python3 -m unittest discover -s tests && node --test
```

**Rebuild from GMN** (downloads about 100 MB a month into `research/raw/`):

```bash
python3 load/build.py --rebuild 202610
```

## Where the data lives

- `store/gmn-202610.rl`: October 2026, committed, the store a judge can open offline.
- `store-202610` [release asset](https://github.com/gmassello/second-witness/releases/tag/store-202610) `gmn.rl`: twelve months, November 2025 to October 2026; `data/months.json` lists it.
- `site/data/`: the page's JSON, exported from the store by Cypher queries, never committed.
- `queries/`: the eighteen questions, shared by the page, the MCP server and the CLI.
- `docs/`: the product brief, plan, architecture and decisions.
- `docs/IMPROVEMENTS.md`: what the hackathon's winners had in common and what to improve next.

Nothing personal is stored: GMN publishes stations by code only, and so does Second Witness.

## Works with the meteor map

Every pair Second Witness shows links to GMN's [meteor map](https://tammojan.github.io/meteormap/) (GPL-3.0) on that month, filtered to the meteors both stations saw and centred on the pair, so a coordinator checks the number in a tool GMN volunteers already use. Second Witness adds the network view the map does not have: who depends on whom, and what a take-down costs. It does not copy the map's code.

## Data and credit

Data: Global Meteor Network, licensed CC BY 4.0, from https://globalmeteornetwork.org/data/. As GMN asks, please cite the site and Vida et al. (2020) and Vida et al. (2021), as listed on that page.

Code: MIT ([LICENSE](LICENSE)).
