# Mock judging — 2026-12-09

Weighted score: 4.2/5 (previous, 2026-12-08: 4.0)

Evidence read:
- `docs/submission.md`, as published on Devpost (https://devpost.com/software/second-witness-erj8w2);
- the demo video v4, https://youtu.be/kr5djkqW6og (`video/narration.tsv`);
- the live page, https://gmassello.github.io/second-witness/;
- `README.md`;
- `revision-ux-second-witness.md`.

No deck: the event does not ask for one. The judges are Neo4j (the Relate team), and they read the Devpost entry, the repo and the video.

## Criteria
| Criterion | Weight | Previous | Score | Evidence | What is missing and where |
|---|---|---|---|---|---|
| Creativity | 20% | 4 | 4 | `docs/submission.md:16` (a graph of who saw the same meteor, not a coverage map); `docs/submission.md:10` (Inspiration); video 0:00–0:09 (two cameras, one orbit) | Unchanged: the idea is shown, not set against what operators use today (GMN's status pages, the Trajectory Viewer); no sentence says why this view is new → one line in "What it does" (`hackathon-submission`) |
| Usefulness | 20% | 4 | 4 | Live page, in production; `docs/submission.md:24` (announced on GMN's list 2026-12-06, replies, the Brazil question answered on the page, a UK coordinator passing it on); video 0:24–1:28 (four real questions from the list: BR001W, ES001G, the UK coordinator, UK000B) | The duplicate reception story was merged into one paragraph. Adoption is still anecdotal: no count of who opened it, by design (static, no analytics) |
| Completeness | 20% | 4 | 4 | Public surface where the judge gets a new answer for any of 1,431 cameras; store committed (`store/gmn-202610.rl`); `README.md:141` Setup and run with `# check:` blocks run by `tests/test_readme.py`; CI on every push; `AGENTS.md` maps the docs, `docs/BACKEND.md` and `docs/FRONTEND.md` describe the system as built; R29 now declared deferred, not promised | A run from a clean clone was not verified in this pass; the MCP and Python runs need a venv and `relate-db` → `hackathon-close` |
| Clarity | 20% | 4 | 4 | Video 1:59 with English captions and chapters, one surface per question, and the page in production badged; 12 captioned gallery images led by the four surfaces; README in English and Spanish with a one-click demo-video link (`README.md:5`); the page measured and fixed for keyboard, screen reader, tab titles and plain loading copy (`revision-ux-second-witness.md`) | The description grew to about 8,300 characters (was 6,600): the four-surface paragraph (`docs/submission.md:22`) is long, and a judge skimming the first screen meets the Relate story late → tighten (`hackathon-submission`) |
| Effective use of connected context | 20% | 4 | 5 | It is the axis of the entry. `docs/submission.md:22`: single-file store, `relate --load <url>`, `allShortestPaths`, `CALL { … UNION ALL … }`, 16 queries with equal rows across WebAssembly, CLI and MCP, and the recorded agent runs linked. The video shows each surface answering a real question: an agent calling `station_history` 0:24, the page in production 0:46, the CLI 1:01, the Python client 1:14, then the architecture 1:28. Gallery images 1–6; parity tests `tests/page.test.mjs:39` and `tests/test_mcp.py:74` | Nothing material. The earlier gaps (agent run not linked, MCP shown as a raw call, the 1:31 line) are closed in v4 and in the text |

## No evidence
None: every criterion has at least a shown, cited piece of evidence.

## Likely questions
1. How many camera owners actually use it?
   **gap**: the page has no analytics by design (static, no account). The evidence is the mailing-list replies and the question answered on the page (`README.md:50`, `docs/submission.md:24`).
2. Why compute islands and cut points in the Python loader instead of in Relate?
   They are graph algorithms best run once a month, stored as relationships in the store, so every question stays live Cypher (`docs/submission.md:22`, `docs/adr/0004-loader-computes-islands-cut-points-and-geometry.md`).
3. Can I run it from the README alone?
   `README.md:141` (Setup and run); its `# check:` blocks run in `tests/test_readme.py`, and CI runs the full suite on every push (`.github/workflows/ci.yml`).
4. Why a single-file store and not a directory or in memory?
   One month fits a file git carries; twelve months ship as a release asset that `relate --load <url>` opens without cloning (`docs/adr/0007-closed-months-as-release-assets.md`, `docs/BACKEND.md`).
5. How do you know the page, the CLI and the MCP give the same answers?
   Tests compare their rows: `tests/page.test.mjs:39` (every query on WASM equals the CLI) and `tests/test_mcp.py:74` (every tool equals the CLI).
6. Is the Python client or the MCP server a deployed API?
   No. Only the page is in production; the MCP server, the CLI and the Python client are real runs on the same store, shown in the video and the README (`docs/BRIEF.md:176`, `docs/submission.md:22`).
7. Does an AI agent really use the MCP server?
   Yes. Two recorded runs, HU000B and BR001W, are linked from the submission and the README (`docs/agent-run.md`, `docs/submission.md:22`, `README.md:100`). The video shows the BR001W one at 0:24.
8. How good is "Who could turn"?
   It is an estimate from GMN's 100 km fields of view, marked as such (`docs/submission.md:32`); a camera placed toward ES001G ended up pairing with others (`docs/BRIEF.md` D30).
9. What happens when GMN changes its files?
   The loader stops before writing when a used trajectory column changes, and the published store stays as it was (`docs/BACKEND.md:24-25`).
10. Where does "49% of orbits rest on two cameras" come from?
   `research/metrics-202610.json`, outside the product (`docs/submission.md:14`). The store holds the same `two_station_share` per country (`queries/network.cypher`), but the network-wide figure is not a product query. Partial **gap**.
