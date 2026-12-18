# Improvements after the Relate by Neo4j Hackathon

Judging closed on 2026-12-17 with 3 prizes, 5 Community Choice picks and 18 honorable mentions over 700+ projects; Second Witness did not place. Nothing here is applied: it is the backlog for a next iteration.

## What the winners had in common

| Project | What it does | Stack | Key fact |
|---|---|---|---|
| 1st [Vine Context](https://devpost.com/software/vine-context) | Shared memory for a team's AI agents, synced peer to peer, with conflicts kept visible | Relate (embedded + WebAssembly), hybrid vector + text search | 485 test cases, 30 releases, installers for 3 OSes; "100 of 100 runs, 5 replicas identical" on its front page (`docs/MEASURED.md`) |
| 2nd [MyHealthCoach (Klarbefund)](https://devpost.com/software/myhealthcoach-my-local-health-graph-not-the-cloud-s) | A local-first health graph of lab reports and Apple Watch data | Relate on iOS, Mac, Android (JNI), Windows (Relate.Net) and WebAssembly; FULLTEXT, vectors, MCP | `/try/` runs Cypher in the browser; `JUDGES.md` with 1, 5 and 15 minute paths |
| 3rd [Karto](https://devpost.com/software/karto) | An MCP proxy that turns an agent's tool calls into a context graph, every link citing its source | Relate via `relate.connect`, MCP | Agents invented 0 links with Karto against 12 (Sonnet) and 17 (Haiku) without it, over 4 rounds of up to 90 runs; 1,139 tests |

Patterns that repeat across the winners:

1. **A measured claim up front (3 of 3).** Each puts one reproducible number on its front page or in a judge guide: 100/100 identical replicas, 0 against 12–17 invented links, a guided 1/5/15 minute path.
2. **Much more tested and released (3 of 3).** Roughly two to three times our test count, with several green workflows and published releases or store builds.
3. **More of Relate, used live (3 of 3).** Vector or full-text search, Relate on several platforms, or Cypher typed by the user in the browser, not only reading a precomputed graph.
4. **Try it with nothing installed (3 of 3).** Recorded replays, a `/try/` query page, or a browser app.

## Where Second Witness stands

The Devpost benchmark against the winners (step 2) did not run: `relate.devpost.com` answered 403 to `gallery.py` behind Cloudflare, and the winners were read from the announcement email and the gallery in Chrome.

Deep review of the 3 prizewinners' repos (same probes on both sides, nothing executed; scale /10):

| Competitor | Competitor score | Second Witness score | Report |
|---|---|---|---|
| Vine Context (1st) | 9 | 8 | [md](competitors/competidores-relate-vine-context.md) · [html](competitors/competidores-relate-vine-context.html) |
| MyHealthCoach (2nd) | 8.5 | 8 | [md](competitors/competidores-relate-relate-hackathon-team.md) · [html](competitors/competidores-relate-relate-hackathon-team.html) |
| Karto (3rd) | 9 | 8 | [md](competitors/competidores-relate-karto.md) · [html](competitors/competidores-relate-karto.html) |

What we already had going for us: real users with dated, linked replies from GMN's list in the README (`README.md:13`, § What GMN members said), which none of the three shows; a "How it uses Relate" table by piece (`README.md:84`); Relate's WebAssembly build already running the shared queries in the page (`site/vendor/relate-wasm`).

## Improvements to apply

Ordered by how much each one moves a judging criterion. Suggestions the repo already meets (real users quoted, Relate table) were dropped.

| # | Change | Criterion | Effort | Where |
|---|---|---|---|---|
| 1 | **Measure the MCP server with agents (3 of 3 reports).** Run N questions with and without the store and publish the difference with its command, as Karto did; put the number on the README's first screen. | Connected context, Clarity | medium | `mcp/server.py`, `docs/agent-run.md`, `README.md` |
| 2 | **Let the judge type Cypher in the page.** The WebAssembly build is already loaded; a small query box over the month's store turns "runs in the browser" into something to try. | Connected context, Completeness | medium | `site/index.html`, `site/app.js`, `site/views/` |
| 3 | **Done (U29–U31, 2026-12-18): `point.distance`, a full-text index and `vector.similarity.cosine`.** **Use a Relate capability beyond reading a precomputed graph.** Full-text search over station codes and countries, or a graph computation done live in Cypher instead of in the loader. | Connected context, Creativity | high | `queries/`, `load/build.py`, `site/app.js` |
| 4 | **A judge guide with 1, 5 and 15 minute paths.** One file linked from the top of the README and Devpost. | Clarity | low | `JUDGES.md` (new), `README.md`, `docs/submission.md` |
| 5 | **More assertions per query result, and say a clean-clone install was run.** Each shared query checked on several rows, not one; a CI job from a fresh clone. | Completeness | medium | `tests/test_graph.py`, `tests/page.test.mjs`, `.github/workflows/ci.yml`, `README.md` |
| 6 | **Fix the video/page mismatch for UK000B** (UK007J in video v5, UK0087 on the live page), recorded in the close audit of 2026-12-10. | Clarity | low | `video/`, `docs/submission.md` |
| 7 | **A case for a wider audience** than camera operators, such as a meteorite-recovery team or a planetarium. | Usefulness | medium | `docs/USE-CASES.md`, `README.md` |

## Caveats

- The competitor repos were read, never executed; the agents could not open any Devpost page (403), so videos and Built With were not seen.
- Test counts are approximate and counted differently per report (Karto's count of ours covered Python only); compare orders of magnitude.
- Vine Context has 17 commits after the 2026-12-11 deadline; the judged version could not be rebuilt. MyHealthCoach has 17 of 213 commits before the event opened, and its own `docs/DEVPOST.md` declares the scanner existed before.
- Each agent scored Second Witness on its own from the same base (Creativity 5, Usefulness 4, Completeness 4, Clarity 5, Connected context 5 from `docs/JUDGING-MOCK.md`); they moved Usefulness and Completeness in different directions.
- The other `competidores-relate-*` reports in `docs/competitors/` are from the survey during the event (Blind Flange, Floorpoof, Patchroom, Precedent), not winners.
