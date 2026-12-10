# Submission — Second Witness

## Title (-)
Second Witness

## Tagline (1-200)
Which meteor cameras of the Global Meteor Network work alone, which ones the network leans on, and what each camera's owner can do next.

## Description (-)
**Inspiration.** On GMN's mailing list, camera owners ask the same things: who confirms my meteors? Is it worth turning my camera? The answers were in GMN's public files, but nobody saw the cameras as a network.

**What it does.** Second Witness tells the owner of a meteor camera, in one sentence, who confirms their meteors, who depends on their camera, and what to do next: talk to the partner it rests on, check its calibration, or turn it toward a camera that could share its sky.

**Why it matters.** A meteor only gets an orbit when two cameras in different places see it. In October 2026, 1,431 cameras <!-- src: tests.test_readme row "GMN cameras that uploaded data in October 2026" --> in 46 countries <!-- src: tests.test_readme row "Countries those cameras are in" --> uploaded to the Global Meteor Network (GMN). That month, 115 cameras <!-- src: python3 -m unittest tests.test_readme (row "Cameras running with no partner") --> detected meteors and shared none: ES000C uploaded all 31 nights <!-- src: tests.test_readme row "ES000C: nights uploaded" --> with 1,797 detections <!-- src: tests.test_readme row "ES000C: detections" --> and 0 orbits <!-- src: tests.test_readme row "ES000C: orbits" -->. 49% of the orbits rest on exactly two cameras <!-- src: python3 -c "import json; print(json.load(open('research/metrics-202610.json'))['two_station_share'])" -->: if HU000B stopped, 899 orbits <!-- src: tests.test_readme row "HU000B: two-station orbits lost if it stops" --> would lose their second witness. Between September and October, 46 stations <!-- src: tests.test_readme row "Stations that stopped confirming since September" --> stopped confirming any meteor, and their partners were not told.

**How to use it.** Open https://gmassello.github.io/second-witness/ on a phone or a computer and pick your camera or type its code. Follow it to keep it on your home page. Coordinators get what changed this month, a report per country and a 12-month history per camera. English or Spanish, light or dark, plain or technical. No account.

**How it uses Relate.** The graph is who actually saw the same meteor, not a map of where cameras point: two stations are linked when both appear in the same GMN trajectory. One single-file Relate store holds a year of it. Islands, cut points and "could pair" are computed once a month and stored as relationships; every answer is then live Cypher (`allShortestPaths` for the witness chain, `CALL { … UNION ALL … }` to rank whom to talk to). In production, the page runs the sixteen `queries/*.cypher` files on Relate's WebAssembly build. The same files run from an MCP server on `relate-db`, the `relate` CLI and Relate's Python client, and tests check they return equal rows. The video answers one real list question through each; the recorded agent runs are in [docs/agent-run.md](https://github.com/gmassello/second-witness/blob/main/docs/agent-run.md).

**In production, with real users.** Live since 2026-12-06, when I announced it on GMN's mailing list. Operators called it "an excellent tool", and one wrote that it shows "we are part of a network, not stand alone". I answered their questions with their own stations' numbers and turned their feedback into changes: when an operator in Brazil asked how the "lost a partner" tag works, the 12-month history started naming the lost partner that same week.

**Real data, no mocks.** Every figure comes from GMN's public files, refreshed twice a day by GitHub Actions, and every partner carries GMN trajectory IDs that link to GMN's meteor map.

**Challenges.** Keeping every answer a live query that is fast in a phone's browser, while islands and cut points change every month (the loader stores them as relationships). Keeping the same 16 queries equal in the browser, the CLI and the MCP server (tests on every push).

**Asked on the list, live within two days.** This week operators asked for a month menu, smaller turns for a camera fixed to a wall, whether a suggested camera was already a partner, and the cameras with fewest partners first for coordinators of sparse areas. All four are live on the page. Next: keep doing that, and in January compare ES001G with the first full month of the camera its neighbour aimed toward it. It stays open source (MIT) and free: no account, no ads.

**Known limitations.** Zero detections can mean clouds or a broken lens; the data cannot tell them apart. GMN's file lists only the stations its solver kept, so counts are a lower bound. "Who could turn" is an estimate from today's fields of view.

**Left out on purpose.** No science on the meteors themselves, nothing changed in GMN or in a station, and no names or contacts: GMN publishes stations by code only.

## Built with (-)
Relate 1.2.0 (CLI, WebAssembly build, relate-db), Cypher, Python 3 standard library, JavaScript, HTML, CSS, GitHub Pages, GitHub Actions, MCP

Devpost tags: relate, cypher, python, javascript, webassembly, html5, css3, github, github-actions, mcp, neo4j, graph-database, astronomy, open-data, citizen-science

## Try it out (-)
- https://gmassello.github.io/second-witness/
- https://github.com/gmassello/second-witness
- https://github.com/gmassello/second-witness/releases/download/store-202610/gmn.rl (twelve months; `relate --load <url>`)
- https://globalmeteornetwork.org/ (where the data comes from)

## Video (-)
https://youtu.be/BVPfpp1St1o (1:59, public, English captions)

## Statement (-)
**Relate capabilities:** single-file `.rl` store, `relate --load` from a URL, the Relate WebAssembly build in the browser (the page in production), the `relate-db` Python package for the MCP server and for scripts (Relate's Python client), Cypher (`allShortestPaths`, `CALL` subqueries with `UNION ALL`, `OPTIONAL MATCH`, parameters).
**Third-party tools and data:** Global Meteor Network data (CC BY 4.0; cite the site and Vida et al. 2020 and 2021); links to GMN's meteor map (GPL-3.0, linked, not copied); GitHub Pages and Actions; video music "Event Horizon" by The Grey Room / Density & Time (YouTube Audio Library, no attribution required); video narration is a synthetic macOS voice.
**AI tools:** an AI coding assistant helped write code, tests and documentation under the author's direction; every published figure comes from a command in the repo and every unit has tests.
**Reused code:** none of the author's earlier code; Relate's WebAssembly build is vendored in `site/vendor/relate-wasm` as published by Relate.

## Additional info (-)
### Public GitHub repo URL
https://github.com/gmassello/second-witness

### Which Relate mode does your project use?
Single file

### Path to the persistent store in your repo
store/gmn-202610.rl

### Why did you choose this mode?
One month of GMN pairs fits in a single .rl file that git carries and the relate CLI opens or loads from a URL with no server; twelve months ship as a GitHub Release asset; and the page in production (WebAssembly), the MCP server and Python scripts on relate-db query the same file format.

### I confirm my repo is public and Relate is running in my code
Ticked by the author.

## Contribution (-)
I built Second Witness alone: the idea, from what camera operators ask on GMN's mailing list; the loader that turns GMN's public files into a single-file Relate store; the 16 Cypher queries; the page that runs them in the browser on Relate's WebAssembly build; the MCP server and a Python script on relate-db; the tests and GitHub Actions; and the demo video. I announced it on GMN's list, answered operators there and turned their feedback into changes. An AI coding assistant helped write code, tests and docs under my direction.

## Screenshots
| # | Archivo | Que muestra |
|---|---|---|
| 1 | `docs/screenshots/10-mcp-br001w.png` | MCP: an agent calls `station_history` for BR001W and answers which partner it lost, from the recorded run |
| 2 | `docs/screenshots/2-station-es001g.png` | In production: a camera's page on Relate WebAssembly, with the breadcrumb and the station tabs: one-sentence verdict, what the network loses if it stops, each partner with trajectory IDs as proof |
| 3 | `docs/screenshots/11-cli-uk.png` | relate CLI: `lonely_cameras.cypher` for the UK, the 15 cameras that ran in October with no partner |
| 4 | `docs/screenshots/12-api-uk000b.png` | Relate's Python client: a script runs `verdict.cypher` for UK000B, 8 partners in March 2026 and none since |
| 5 | `docs/screenshots/9-architecture.png` | How Second Witness uses Relate: GMN files, the loader, one `.rl` store, sixteen shared queries, and the MCP server, the browser (in production), the CLI and a Python script that run them |
| 6 | `docs/screenshots/8-relate-cli-mcp.png` | Relate running: ES001G on the page (Relate WebAssembly in the browser) beside the captured relate CLI and MCP server runs of `queries/take_down.cypher`, same rows |
| 7 | `docs/screenshots/1-home.png` | Home: your camera picker, what it is and for whom, the questions with live examples, the network's islands and the cameras running with no partner |
| 8 | `docs/screenshots/3-turn-au0047.png` | AU0047, months with no orbit: five cameras it could pair with by turning, each with the turn and the shared sky, marked as an estimate |
| 9 | `docs/screenshots/4-take-down-hu000b.png` | HU000B: the take-down of a station many orbits rest on |
| 10 | `docs/screenshots/5-map-es001g.png` | ES001G's partners on the map with 100 km fields of view, distance and bearing |
| 11 | `docs/screenshots/6-changes.png` | What changed this month: stations that stopped confirming, came back, and what their partners lost |
| 12 | `docs/screenshots/7-country-hr.png` | Croatia's country page: the counts and every camera one by one with its state, orbits, partners and how many confirm alone |

## Gallery captions (-)
In gallery order, one per row of `## Screenshots`.

1. MCP: an agent asks why BR001W lost a partner; the station_history tool names BR000R and the 10 meteors they shared
2. In production, on Relate WebAssembly: ES001G's verdict, what the network loses if it stops, partners with trajectory IDs as proof
3. relate CLI: the 15 UK cameras that ran in October with no partner <!-- src: tests.test_readme row "UK cameras running with no partner" -->
4. Relate's Python client: UK000B had 8 partners in March 2026 and none since, so check its calibration before turning it
5. How Second Witness uses Relate: one store, 16 shared Cypher queries; the page in production, plus MCP, CLI and Python
6. Relate running: the page (WebAssembly), the relate CLI and the MCP server return the same rows for ES001G
7. Home: pick your camera; the network's islands and the cameras running with no partner
8. AU0047: cameras it could pair with by turning, marked as an estimate
9. HU000B: 899 orbits would lose their second witness if it stopped <!-- src: tests.test_readme row "HU000B: two-station orbits lost if it stops" -->
10. ES001G's partners on the map, with 100 km fields of view
11. What changed this month: stations that stopped confirming, came back, and what their partners lost
12. Croatia: every camera of the country, with its state, orbits and partners

## Criteria coverage
| Criterion | Weight | Paragraph |
|---|---|---|
| Creativity | 20% | "What connects to what": a graph of who saw the same meteor instead of a coverage map |
| Usefulness | 20% | Opening line, the October figures, "How to use it", "In production, with real users" (GMN list replies) |
| Completeness | 20% | "How to use it" (live page), "How it uses Relate" (CLI, page and MCP with equal rows), Try it out |
| Clarity | 20% | "How to use it", "Known limitations", "Left out on purpose"; README in English and Spanish |
| Effective use of connected context | 20% | "How it uses Relate", "What connects to what" |
