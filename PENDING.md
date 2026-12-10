# Pending — Relate by Neo4j Hackathon close

Deadline: **2026-12-11 18:00 -08:00** (2026-12-11 23:00 -03:00). Competition:
<https://relate.devpost.com/> · Submission: [submitted](https://devpost.com/software/second-witness-erj8w2) 2026-12-08 · PR: none.

Stages (from `/details/dates`; `/rules` agrees on the days, see `docs/HACKATHON.md` § Timeline): submissions until
2026-12-11 18:00 -08:00, judging 2026-12-11 18:15 -08:00 → 2026-12-16 23:45 -08:00, winners 2026-12-17 18:00 -08:00.

Code status in one line: live at https://gmassello.github.io/second-witness/ since 2026-12-06, refreshed twice a day; U1 to U19 and U21 to U23 built, full suite green in CI.

---

## Surfaces

| Surface | Where | Status | Verified |
|---|---|---|---|
| Repo and CI | `gmassello/second-witness` @ `6b7a4b5` (origin in sync) | public, MIT recognised by GitHub, topics `relate` + `relate-neo4j-hackathon`; **CI red since 97d51db** (first run after the store-202611 release): 2 failures and 1 error in `tests/test_queries.py` (UK000B's turn candidate is now UK0087, not UK007J; `KeyError: 'BR000D'`); Pages, Monthly release and Uptime green | 2026-12-10 |
| Site | https://gmassello.github.io/second-witness/ (Pages deploy twice a day, `gmn.rl` and `gmn-latest.rl` beside it) | ok: `load/build.py --check-live` fresh, every local asset 200, serving 6b7a4b5 | 2026-12-10 |
| Submission | https://devpost.com/software/second-witness-erj8w2 (submitted; editable until 2026-12-11 23:00 -03:00; shorter description, contribution and video v5 on the project and the submission, 2026-12-09) | ok | 2026-12-09 |
| Gallery card | https://relate.devpost.com/project-gallery (published at the deadline) | pending | |
| Upstream PR | none: the event does not ask for one | n/a | |
| Second checkout | none | n/a | |
| Video | https://youtu.be/BVPfpp1St1o (`BVPfpp1St1o`, v5, 1:59, public, English captions, chapters; opens with the page live since Dec 6, 1,431 cameras and operators' praise and requests (#16575, #16576, #16578, #16584, #16585), then MCP, page in production, CLI, Python client; v4 `kr5djkqW6og` now private; v2 `t0qG6K5DvQY` and v1 `iUrVa4ZNjDc` private) | ok | 2026-12-09 |
| Deck | none: the event does not ask for one | n/a | |
| Landing | the site above is the landing | n/a | |

## Billable resources

Written by the skill that creates the resource. Shut down in `hackathon-retro`, once judging ends.

| Resource | Provider | How to delete | Live until |
|---|---|---|---|

## Duplicated facts

| Fact | Real value | Command that produces it | Copies |
|---|---|---|---|
| Video ID | `BVPfpp1St1o` | YouTube Studio; `curl oembed` 200 (v4 `kr5djkqW6og` 403, private) | README.md, README.es.md, docs/submission.md, docs/social.md (2), docs/JUDGING-MOCK.md, PENDING.md, Devpost project and submission: all match (2026-12-10) |
| October 2026 figures (1,431 cameras, 46 countries, 115 alone, 899, 46 stopped, 15 UK) | as in README | `python3 -m unittest tests.test_readme` OK (2026-12-10) | README, docs/submission.md, video v5 narration and captions, gallery captions |

## Known gaps

What does not work, and why. This is what keeps the form from promising too much, and in a
competition where everyone overpromises, saying it is a differentiator.

- **CI is red on main (2026-12-10)** — not on the judge's path (the page is green and fresh), but a judge who opens the repo sees a red badge and a clean clone fails `tests/test_queries.py` against the twelve-month store released as store-202611. Fix the three tests or the data they pin, in the second-witness session.
- ~~**Detections per night**~~ — resolved 2026-11-25: GMN's status page builds the stack image name from that field (`docs/BRIEF.md` § Assumptions).

## Don't break this when you come back

The repo's traps, for whoever touches it three days from now (you, without context).

- `<script>` deletes `<gitignored directory>`: running it loses <what>.

## Out of my control

Not tasks: risks. Each one with its fallback.

- ~~**Devpost registration**~~ — resolved: registered and submitted 2026-12-08.
- **Prize shipping to Argentina** — the rules only say "a country where Neo4j can lawfully ship"; import duties are on the winner. Ask the organizers through the Devpost page or the Neo4j Discord. Fallback: name a recipient address in a country they ship to.
- **The `relate` topic stays on the repo through the winner announcement** — fallback: Neo4j may grant a grace period to add it back (`/rules` §4).
- **The published page stays up through judging** — the `uptime` job (`.github/workflows/uptime.yml`) checks the page, Pages' `gmn.rl` and `gmn-latest.rl` and the release every 6 h, and goes red when the data is more than 2 days old; a red run emails the repo owner. Fallback: the committed October fixture and the CLI command in the README.
- **Relate is experimental and may break** (`/rules` §3) — fallback: pin the exact Relate version that the demo was recorded with.
