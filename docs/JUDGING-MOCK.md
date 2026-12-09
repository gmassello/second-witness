# Mock judging — 2026-12-08

Weighted score: 4.0/5

Evidence read: `docs/submission.md` (as published on Devpost, https://devpost.com/software/second-witness-erj8w2), the demo video https://youtu.be/kr5djkqW6og (`video/narration.tsv`), the live page https://gmassello.github.io/second-witness/, `README.md`. No deck: the event does not ask for one. Judges are Neo4j (the Relate team), reading the Devpost entry, the repo and the video.

## Criteria
| Criterion | Weight | Score | Evidence | What is missing and where |
|---|---|---|---|---|
| Creativity | 20% | 4 | `docs/submission.md:16` (a graph of who saw the same meteor, not a coverage map); `docs/submission.md:10` (Inspiration); video 0:09–0:20 (two cameras, one orbit) | The idea is shown, not argued against alternatives: no sentence says what GMN or operators use today and why this view is new. One line in "What connects to what" → `hackathon-submission` |
| Usefulness | 20% | 4 | Live page anyone can use; `docs/submission.md:24-28` (announced on GMN's list 2026-12-06, operators' replies, a question answered on the page); `README.md:13`, `README.md:50`; video 0:26–1:05 (three real operator questions) | Adoption is anecdotal: no count of who opened it. The Brazil story is told twice (`:24` and `:28`), which reads as padding rather than more evidence → merge "Reception" into "In production" and "Built with the people who use it" (`hackathon-submission`) |
| Completeness | 20% | 4 | Public surface where the judge gets a new answer for any of 1,431 cameras (https://gmassello.github.io/second-witness/); store committed (`store/gmn-202610.rl`); `README.md:115` Setup and run with `# check:` blocks run by `tests/test_readme.py`; CI on every push | Not verified from a clean clone in this pass; the MCP setup needs a venv and `relate-db`. A cold-clone run belongs to `hackathon-close` |
| Clarity | 20% | 4 | Video 1:59 with English captions and chapters; 9 captioned gallery images led by Relate running and the architecture; README in English and Spanish; `docs/submission.md:36-38` (Known limitations, Left out on purpose) | The description is long (about 6,600 characters) and repeats itself (`:24`, `:26`, `:28`; "live and in use" twice). A judge skimming the first screen gets the problem but not yet the Relate story → tighten (`hackathon-submission`) |
| Effective use of connected context | 20% | 4 | `docs/submission.md:22` (single-file store, `relate --load <url>`, `allShortestPaths`, `CALL { … UNION ALL … }`, 16 queries in CLI, WebAssembly and MCP with equal rows); `tests/page.test.mjs:39`, `tests/test_mcp.py:74`; gallery image 1 (`docs/screenshots/8-relate-cli-mcp.png`); video 1:05–1:31 | The agent side is under-shown: a recorded agent run exists (`docs/agent-run.md`) but neither the Devpost text nor the video points to it; the video shows the MCP as a raw `tools/call`. One sentence and the link in "How it uses Relate" → `hackathon-submission`. The video line at 1:31 ("what Cypher cannot compute") reads as a gap in Relate; fixing it needs a new render and upload → `hackathon-record-video`, only if time allows |

## No evidence
None: every criterion has at least a shown, cited piece of evidence.

## Likely questions
1. How many camera owners actually use it?
   **gap**: the page has no analytics by design (static, no account). The evidence is the mailing-list replies and the question answered on the page (`README.md:50`, `docs/submission.md:24`).
2. Why compute islands and cut points in the Python loader instead of in Relate?
   They are run once a month and stored as relationships, so every question stays live Cypher, fast in the browser (`docs/submission.md:22`, `docs/adr/0004-loader-computes-islands-cut-points-and-geometry.md`).
3. Can I run it from the README alone?
   `README.md:115` (Setup and run); its `# check:` blocks run in `tests/test_readme.py`, and CI runs the full suite on every push (`.github/workflows/ci.yml`).
4. Why a single-file store and not a directory or in memory?
   One month fits a file git carries; twelve months ship as a release asset that `relate --load <url>` opens without cloning (`README.md:79`, `docs/adr/0007-closed-months-as-release-assets.md`).
5. How do you know the page, the CLI and the MCP give the same answers?
   Tests compare their rows: `tests/page.test.mjs:39` (every query on WASM equals the CLI), `tests/test_mcp.py:74` (every tool equals the CLI).
6. Does an AI agent really use the MCP server?
   Yes, a recorded run of an MCP client asking about HU000B (`docs/agent-run.md`, linked from `README.md:175`); the Devpost text does not mention it.
7. How good is "Who could turn"?
   It is an estimate from GMN's 100 km fields of view, marked as such (`docs/submission.md:36`); the first measured check is ES001G against ES001N in January (`docs/submission.md:34`).
8. What happens when GMN changes its files?
   The loader stops before writing when the trajectory columns change, and the published store stays as it was (`docs/ARCHITECTURE.md:97`, `docs/ARCHITECTURE.md:122`).
9. Is the data licensed for this?
   GMN data is CC BY 4.0, credited on every page footer and in the README (`README.md:203`).
10. Where does "49% of orbits rest on two cameras" come from?
   `research/metrics-202610.json`, outside the product (`docs/submission.md:14`); the store holds the same `two_station_share` per country (`queries/network.cypher:23`), but the network-wide figure is not a product query. Partial **gap**.
