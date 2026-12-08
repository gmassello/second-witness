# Submission — Second Witness

## Title (-)
Second Witness

## Tagline (1-200)
Which meteor cameras of the Global Meteor Network work alone, which ones the network leans on, and what each camera's owner can do next.

## Description (-)
**Inspiration.** On GMN's mailing list, camera owners ask the same things: who confirms my meteors, and is it worth turning my camera to overlap more with others? The answers were in GMN's public files, but nobody saw the cameras as a network. I wanted each owner to get that answer in one sentence, for their own camera.

Second Witness tells the owner of a meteor camera who confirms their meteors, who depends on their camera, and what to do next: talk to the partner it rests on, check its calibration, or turn it toward a camera that could share its sky.

A meteor only gets an orbit when two cameras in different places saw it. In October 2026, 1,431 volunteer cameras <!-- src: tests.test_readme row "GMN cameras that uploaded data in October 2026" --> in 46 countries <!-- src: tests.test_readme row "Countries those cameras are in" --> uploaded to the Global Meteor Network (GMN), and nobody sees it as a network. That month, 115 cameras <!-- src: python3 -m unittest tests.test_readme (row "Cameras running with no partner") --> detected meteors and shared none: ES000C uploaded all 31 nights <!-- src: tests.test_readme row "ES000C: nights uploaded" --> with 1,797 detections <!-- src: tests.test_readme row "ES000C: detections" --> and 0 orbits <!-- src: tests.test_readme row "ES000C: orbits" -->. 49% of the month's orbits rest on exactly two cameras <!-- src: python3 -c "import json; print(json.load(open('research/metrics-202610.json'))['two_station_share'])" -->: if HU000B stopped, 899 orbits <!-- src: tests.test_readme row "HU000B: two-station orbits lost if it stops" --> would lose their second witness. Between September and October 46 stations stopped <!-- src: tests.test_readme row "Stations that stopped since September" -->, and their partners were not told; NZ002C lost 408 shared meteors <!-- src: tests.test_readme row "NZ002C: shared meteors lost to stations that stopped" -->. The network is 18 islands <!-- src: tests.test_readme row "Islands in October 2026" --> that never confirm each other, and US004L alone ties 86 stations <!-- src: tests.test_readme row "US004L: stations cut off if it stops" --> to the rest of North America.

**What connects to what.** Two stations are linked when both appear in the same trajectory of GMN's public monthly file. That graph of who actually saw the same meteor, not a map of fields of view, says what breaks: a station's take-down, the partner a camera depends on, the cameras running every night with nobody to confirm them, and, from GMN's 100 km fields of view, who could pair by turning, marked as an estimate.

**Real data, no mocks.** Every figure comes from GMN's public trajectory files, refreshed twice a day, and every partner carries GMN trajectory IDs with a link to GMN's meteor map, so it can be checked at the source; the video's mailing-list messages are real, and its CLI and MCP panels are captured runs.

**How to use it.** Open https://gmassello.github.io/second-witness/, pick your country and camera or type its code. Its page says in one sentence how it is doing and the next step; Follow keeps it on your home page, and a link carries your list to another device. Coordinators get what changed since last month (who stopped, who came back), a country report that lists every camera, and a 12-month history that names the partner a camera lost. A breadcrumb and one row of tabs per station move between the answers. English or Spanish, light or dark, plain or technical. No account: the page is static files and runs in the browser.

**How it uses Relate.** One month of pairs is a single-file `.rl` store committed to the repo; twelve months are a release asset that `relate --load <url>` opens without cloning. Islands, cut points and "could pair" come from graph algorithms best run once rather than on every question, so the loader computes them once a month and stores them as relationships in the Relate store; every answer is then live Cypher (`allShortestPaths` for the witness chain, `CALL { … UNION ALL … }` to rank whom to talk to). The same sixteen `queries/*.cypher` files run in three places with equal rows, checked by tests: the `relate` CLI, the page (Relate's WebAssembly build) and an MCP server on `relate-db` with nine read-only tools for a coding agent.

**Reception.** Live and in use since it was announced on GMN's mailing list on 2026-12-06; an operator in Brazil asked how the "lost a partner" tag works and the answer went onto the page. On launch day two operators called it "an excellent tool" and said it "looks cool as well"; a UK coordinator will suggest it to operators in sparsely covered areas, where repointing might help. That is the audience: the camera at the edge of the network.

**In production, with real users.** Second Witness is live and in use, and I'm very happy about that. Camera owners open it from their phone or a computer, with no account, and every number is real: GMN's public data, refreshed twice a day.

**Built with the people who use it.** I talked directly with camera owners through GMN's mailing list: I announced the page there, answered their questions with their own stations' numbers, and listened to what they needed. When an operator in Brazil asked how the "lost a partner" tag works, the answer went onto the page that week, and the 12-month history now names the partner a camera lost.

**Challenges I ran into.** Some answers, like the network's islands or which station holds them together, come from graph algorithms that are best run once rather than on every question. The loader computes them once a month and stores them as relationships in the Relate store, so every user question stays a live Cypher query, fast even in the browser. GMN rewrites the current month during the day, so the page rebuilds it twice a day. And the same 16 queries had to return equal rows in the CLI, the browser (WebAssembly) and the MCP server: tests check it on every push.

**What I learned.** A graph of who saw the same meteor says more than a coverage map, and the fastest way to know what matters is to ask the people who run the cameras.

**What's next.** Keep iterating with the people who use it: listening to camera owners on GMN's mailing list, taking their feedback and turning it into changes on the live page, as I did during the hackathon. The first one is already promised: in January, comparing ES001G with the first full month of the camera its neighbour aimed toward it. Second Witness is in production and already runs at the network's full scale (all 1,431 cameras <!-- src: tests.test_readme row "GMN cameras that uploaded data in October 2026" --> in 46 countries <!-- src: tests.test_readme row "Countries those cameras are in" -->) as static files with no server to grow, and it stays open source (MIT) and free: no account, no ads, no paid tier.

**Known limitations.** A camera that uploads zero detections may face clouds or have a broken lens; the data cannot tell them apart. GMN's participating-stations column lists only the stations its solver kept, so a pair's count undercounts who saw a meteor. "Who could turn" is an estimate from today's fields of view, not a measured orbit. The current month changes during the day, because GMN rewrites its files and its solver goes back several days.

**Left out on purpose.** No science on the meteors themselves: orbit quality and showers are properties of the trajectory, not of who saw it. Nothing is changed in GMN or in a station: acting on an answer is the operator's or coordinator's call. No names or contacts and no messages sent: GMN publishes stations by code only, and the operator decides whether to post the introduction the page drafts.

## Built with (-)
Relate 1.2.0 (CLI, WebAssembly build, relate-db), Cypher, Python 3 standard library, JavaScript, HTML, CSS, GitHub Pages, GitHub Actions, MCP

Devpost tags: relate, cypher, python, javascript, webassembly, html5, css3, github, github-actions, mcp, neo4j, graph-database, astronomy, open-data, citizen-science

## Try it out (-)
- https://gmassello.github.io/second-witness/
- https://github.com/gmassello/second-witness
- https://github.com/gmassello/second-witness/releases/download/store-202610/gmn.rl (twelve months; `relate --load <url>`)
- https://globalmeteornetwork.org/ (where the data comes from)

## Video (-)
https://youtu.be/t0qG6K5DvQY (1:59, public, English captions)

## Statement (-)
**Relate capabilities:** single-file `.rl` store, `relate --load` from a URL, the Relate WebAssembly build in the browser, the `relate-db` Python package for the MCP server, Cypher (`allShortestPaths`, `CALL` subqueries with `UNION ALL`, `OPTIONAL MATCH`, parameters).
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
One month of GMN pairs fits in a single .rl file that git carries and the relate CLI opens or loads from a URL with no server; twelve months ship as a GitHub Release asset, and the page and MCP server query the same file format.

### I confirm my repo is public and Relate is running in my code
Ticked by the author.

## Contribution (-)
I built Second Witness alone, end to end: the idea, after reading what camera operators ask on the Global Meteor Network mailing list; the loader that turns GMN's public trajectory files into a single-file Relate store, with islands, cut points and "could pair" computed once a month; the sixteen shared Cypher queries; the static page that runs them in the browser through Relate's WebAssembly build; the MCP server on relate-db; the tests that keep the CLI, the page and the MCP returning equal rows; the GitHub Actions that refresh the data twice a day; and the demo video. I also announced it on GMN's list, answered operators' questions there, and turned their feedback into changes on the live page. An AI coding assistant helped write code, tests and docs under my direction.

## Screenshots
| # | Archivo | Que muestra |
|---|---|---|
| 1 | `docs/screenshots/8-relate-cli-mcp.png` | Relate running: ES001G on the page (Relate WebAssembly in the browser) beside the captured relate CLI and MCP server runs of `queries/take_down.cypher`, same rows |
| 2 | `docs/screenshots/9-architecture.png` | How Second Witness uses Relate: GMN files, the loader, one `.rl` store, sixteen shared queries, and the browser, CLI and MCP that run them |
| 3 | `docs/screenshots/1-home.png` | Home: your camera picker, what it is and for whom, the questions with live examples, the network's islands and the cameras running with no partner |
| 4 | `docs/screenshots/2-station-es001g.png` | A camera's page, with the breadcrumb and the station tabs: one-sentence verdict, what the network loses if it stops, each partner with trajectory IDs as proof |
| 5 | `docs/screenshots/3-turn-au0047.png` | AU0047, months with no orbit: five cameras it could pair with by turning, each with the turn and the shared sky, marked as an estimate |
| 6 | `docs/screenshots/4-take-down-hu000b.png` | HU000B: the take-down of a station many orbits rest on |
| 7 | `docs/screenshots/5-map-es001g.png` | ES001G's partners on the map with 100 km fields of view, distance and bearing |
| 8 | `docs/screenshots/6-changes.png` | What changed this month: stations that stopped, came back, and what their partners lost |
| 9 | `docs/screenshots/7-country-hr.png` | Croatia's country page: the counts and every camera one by one with its state, orbits, partners and how many confirm alone |

## Gallery captions (-)
In gallery order, one per row of `## Screenshots`.

1. Relate running: the page (WebAssembly), the relate CLI and the MCP server return the same rows for ES001G
2. How Second Witness uses Relate: one store, 16 shared Cypher queries, three ways to run them
3. Home: pick your camera; the network's islands and the cameras running with no partner
4. ES001G: one-sentence verdict, what the network loses if it stops, partners with trajectory IDs as proof
5. AU0047: cameras it could pair with by turning, marked as an estimate
6. HU000B: 899 orbits would lose their second witness if it stopped <!-- src: tests.test_readme row "HU000B: two-station orbits lost if it stops" -->
7. ES001G's partners on the map, with 100 km fields of view
8. What changed this month: stations that stopped, came back, and what their partners lost
9. Croatia: every camera of the country, with its state, orbits and partners

## Criteria coverage
| Criterion | Weight | Paragraph |
|---|---|---|
| Creativity | 20% | "What connects to what": a graph of who saw the same meteor instead of a coverage map |
| Usefulness | 20% | Opening line, the October figures, "How to use it", "Reception" (GMN list replies) |
| Completeness | 20% | "How to use it" (live page), "How it uses Relate" (CLI, page and MCP with equal rows), Try it out |
| Clarity | 20% | "How to use it", "Known limitations", "Left out on purpose"; README in English and Spanish |
| Effective use of connected context | 20% | "How it uses Relate", "What connects to what" |
