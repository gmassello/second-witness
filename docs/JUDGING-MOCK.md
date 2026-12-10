# Mock judging — 2026-12-09 (fourth pass)

Weighted score: 4.6/5 (previous pass: 4.4; first pass on 2026-12-09: 4.2)

Evidence read:
- `docs/submission.md`, as published on Devpost after the rewrite (https://devpost.com/software/second-witness-erj8w2; description down from about 1,500 to 628 words), with the new 13-image gallery in the order of the video and Try it out showing the GitHub repo once;
- the demo video v5, https://youtu.be/BVPfpp1St1o (`video/narration.tsv`, `video/story.json`);
- the live page, https://gmassello.github.io/second-witness/;
- `README.md`;
- `revision-ux-second-witness.md`.

No deck: the event does not ask for one. The judges are Neo4j (the Relate team), and they read the Devpost entry, the repo and the video.

## Criteria
| Criterion | Weight | Previous | Score | Evidence | What is missing and where |
|---|---|---|---|---|---|
| Creativity | 20% | 4 | 5 | The idea is the axis and runs on the public page: `docs/submission.md:12` (GMN's status pages show each camera on its own, its coverage maps show where cameras point, neither shows who confirms whom); `docs/submission.md:18` (the graph is who actually saw the same meteor, not a map of where cameras point); `docs/submission.md:10` (Inspiration); video 0:00–0:09 and gallery image 1 (two cameras, one orbit); every camera's page on https://gmassello.github.io/second-witness/ answers from that graph | The contrast with GMN's own tools is in words, not shown side by side; acceptable |
| Usefulness | 20% | 4 | 4 | Live page, in production; video 0:09–0:30 and gallery images 2–3 (live since Dec 6, 1,431 cameras, praise and requests from the list, the questions it answers); `docs/submission.md:20` (feedback turned into changes); `docs/submission.md:26` (the four list requests live within two days); gallery images 9, 10 and 13 show them on the live page (month menu, US003K's 45° and 90° turns, Few partners first); `docs/BRIEF.md:97-100` (R32–R35) | Adoption is still anecdotal: no count of who opened it, by design (static, no analytics). Nothing the text can add |
| Completeness | 20% | 4 | 4 | Public surface where the judge gets a new answer for any of 1,431 cameras; store committed (`store/gmn-202610.rl`); `README.md:142` Setup and run with `# check:` blocks run by `tests/test_readme.py`; CI on every push | A run from a clean clone was not verified in this pass; the MCP and Python runs need a venv and `relate-db` → `hackathon-close` |
| Clarity | 20% | 4 | 5 | Description cut to 628 words in short labelled paragraphs (`docs/submission.md:10-30`), the Relate story now on the first screen; video v5 1:59 with English captions, chapters and a step label per use case ("1/4 · Brazil · lost a partner" … "4/4 · UK000B"), so what is shown matches what is said; 13 captioned gallery images, all 1920×1080, in the order of the video and then the live page (`docs/submission.md:70-102`); README in English and Spanish with the video one click away (`README.md:5`); the page measured for keyboard and screen reader (`revision-ux-second-witness.md`) | Nothing material |
| Effective use of connected context | 20% | 5 | 5 | It is the axis of the entry. `docs/submission.md:18`: one single-file store, islands and cut points stored as relationships, `allShortestPaths`, `CALL { … UNION ALL … }`, 16 queries with equal rows on WebAssembly, the CLI, MCP and the Python client, agent runs linked; `docs/submission.md:46` (`relate --load` from a URL); gallery images 4–8 follow the four surfaces and the architecture. Video: agent calling `station_history` 0:30, the page in production 0:51, the CLI 1:06, the Python client 1:19, the architecture 1:33. Parity tests `tests/page.test.mjs:39` and `tests/test_mcp.py:74` | `relate --load <url>` now appears only in the Statement, since the store download left Try it out; acceptable |

## No evidence
None: every criterion has at least a shown, cited piece of evidence.

## Likely questions
1. How many camera owners actually use it?
   **gap**: the page has no analytics by design (static, no account). The evidence is the mailing-list replies, quoted in the video at 0:09, and the changes made from them (`docs/submission.md:20`, `docs/BRIEF.md:97-100`).
2. Did the operators' feedback change the product, or only the pitch?
   It changed the product: four requests from the list this week (#16578, #16584, #16585) became R32–R35 and shipped as U25–U28, live on the page (`docs/BRIEF.md:97-100`, `docs/BRIEF.md:154-157`, `docs/submission.md:26`).
3. Why compute islands and cut points in the Python loader instead of in Relate?
   They are graph algorithms best run once a month, stored as relationships in the store, so every question stays live Cypher (`docs/submission.md:18`, `docs/adr/0004-loader-computes-islands-cut-points-and-geometry.md`).
4. Can I run it from the README alone?
   `README.md:142` (Setup and run); its `# check:` blocks run in `tests/test_readme.py`, and CI runs the full suite on every push (`.github/workflows/ci.yml`).
5. Why a single-file store and not a directory or in memory?
   One month fits a file git carries; twelve months ship as a release asset that `relate --load <url>` opens without cloning (`docs/adr/0007-closed-months-as-release-assets.md`, `docs/submission.md:46`).
6. How do you know the page, the CLI and the MCP give the same answers?
   Tests compare their rows: `tests/page.test.mjs:39` (every query on WASM equals the CLI) and `tests/test_mcp.py:74` (every tool equals the CLI).
7. Is the Python client or the MCP server a deployed API?
   No. Only the page is in production; the MCP server, the CLI and the Python client are real runs on the same store (`docs/BRIEF.md:184`, `docs/submission.md:18`).
8. Does an AI agent really use the MCP server?
   Yes. Two recorded runs, HU000B and BR001W, are linked from the submission and the README (`docs/agent-run.md`, `docs/submission.md:18`, `README.md:204`). The video shows the BR001W one at 0:30.
9. How good is "Who could turn"?
   It is an estimate from GMN's 100 km fields of view, marked as such (`docs/submission.md:28`); a camera placed toward ES001G ended up pairing with others (`docs/BRIEF.md:39`, D30), and a camera fixed to a wall now sees what smaller turns give (R35).
10. Where does "49% of orbits rest on two cameras" come from?
   `research/metrics-202610.json`, outside the product (`docs/submission.md:14`). The store holds the same `two_station_share` per country (`queries/network.cypher`), but the network-wide figure is not a product query. Partial **gap**.
