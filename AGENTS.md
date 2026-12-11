@~/Documents/dotfiles/projects/hackathon/CLAUDE.md

Source of truth: `docs/BRIEF.md` (Second Witness). `research/` holds the measurements behind the brief and is not part of the product.

## Where the documentation is

The system as built, current:

- [README.md](README.md) ([español](README.es.md)) — what the product does, for whom, every published number with the command behind it, how it uses Relate, setup and data sources. Start here.
- [docs/BACKEND.md](docs/BACKEND.md) — the loader, the stores and their publication, the workflows, the MCP server, errors and the backend tests.
- [docs/FRONTEND.md](docs/FRONTEND.md) — the page in production: boot, routes, state, language and register, accessibility, styling and the page tests.
- [docs/DESIGN.md](docs/DESIGN.md) — the design tokens the page must match (a test compares them), with [design-preview.html](docs/design-preview.html).
- [docs/adr/](docs/adr/) — the seven decisions behind the architecture, one file each.

Specialized references:

- [docs/BRIEF.md](docs/BRIEF.md) — the product contract: requirements (R), flows (F), acceptance examples (AE) and the evidence from GMN's list (D). The tests cite its AE numbers.
- [docs/agent-run.md](docs/agent-run.md) — recorded agent runs against the MCP server.
- [revision-ux-second-witness.md](revision-ux-second-witness.md) — the measured usability and accessibility review of the published page, and its fixes.
- [docs/HACKATHON.md](docs/HACKATHON.md), [docs/judging.tsv](docs/judging.tsv) — the event's rules, dates and judging criteria.

Plans, delivery and history (not a description of the current system):

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — the design written before building (2026-11-23); where it differs from the code, the code and the documents above win.
- [docs/PLAN.md](docs/PLAN.md), [docs/USE-CASES.md](docs/USE-CASES.md) and `cases/` — the units and the use cases used to build it.
- [PENDING.md](PENDING.md) — the delivery checklist (site, video, submission).
- [docs/submission.md](docs/submission.md), [docs/JUDGING-MOCK.md](docs/JUDGING-MOCK.md), [docs/social.md](docs/social.md), [docs/outreach.md](docs/outreach.md) — the Devpost text, the mock judging, launch posts and the outreach on GMN's list.
- `research/` — the measurements behind the brief; not part of the product. `video/` — the demo video's script and pipeline.

## Commands

```bash
# install: Relate CLI 1.2.0 (the event's required technology); the loader is Python 3 stdlib + this CLI
curl -fsSL https://relatedb.ai/install.sh | sh
python3 -m venv .venv && .venv/bin/pip install relate-db==1.2.0   # MCP server only (U9)
# MCP server (U9): stdio, read-only, default the October fixture; --store store/gmn.rl for 12 months
.venv/bin/python mcp/server.py
# load (U1): one month into store/gmn.rl (downloads are cached in research/raw/)
python3 load/build.py 202610
python3 load/build.py --rebuild 202610                                  # the 12 months ending in 202610
python3 load/build.py 202610 --fresh --store store/gmn-202610.rl        # the committed October fixture
python3 load/build.py --partial                                         # current month into store/gmn-latest.rl
python3 load/build.py --release 202610                                  # gh release store-202610 + data/months.json
# open the store (on a copy: opening a .rl rewrites it, and the fixture is tracked; --max-rows 0, or an agent shell caps reads at 100 rows)
cp store/gmn-202610.rl /tmp/q.rl && relate --database /tmp/q.rl --max-rows 0 "MATCH (s:Station {code:'HU000B'})-[t:STATS]->() RETURN t.two_station_orbits"
# page data (U4): site/data/stats.json + pairs-<YYYYMM>.json from the store (git-ignored)
python3 load/export.py --store store/gmn.rl
python3 load/export.py --check-size                                     # tracked repo under 50 MB
# run one shared query (U3): parameters as JSON, so the month goes quoted
relate --database /tmp/q.rl --max-rows 0 --param station=HU000B --param month='"202610"' "$(cat queries/take_down.cypher)"
# dev (U5): static page, no build step; export the page data first
python3 load/export.py --store store/gmn-202610.rl && python3 -m http.server 8000 --bind 127.0.0.1 --directory site
# full suite: Python loader/queries/MCP tests + Node page tests (node --test finds *.test.mjs itself; a directory argument fails)
python3 -m unittest discover -s tests && node --test
# single test
python3 -m unittest tests.test_graph.TestGraph.test_ae8_us004l_cuts_off_86_that_still_share_meteors
python3 -m unittest tests.test_readme   # every number in README.md against the store; runs its '# check:' blocks
# lint: none — no build step and no linter dependency; the parity tests are the gate
# type-check: none — plain JavaScript and Python, no type checker added
# deploy (U11): push to main, or `gh workflow run pages.yml`; .github/workflows/pages.yml publishes site/ on Pages on every push and twice a day (06:23 and 18:23 UTC; GitHub delays or skips scheduled runs),
# with the latest release's gmn.rl, the current month from `python3 load/build.py --partial` (gmn-latest.rl, never committed) and a content check;
# a push reuses the cached gmn-latest.rl when it holds the current UTC month; any run that had to query GMN (schedule, manual, or a push with no usable cache) saves it;
# `python3 load/export.py --stamp <sha>-<run>` versions every code, style, data and query URL of the deployed copy, so a browser never mixes versions
# monthly (U11): .github/workflows/monthly.yml runs `python3 load/build.py --monthly` daily: releases the previous month from day 2,
# or rebuilds and replaces the latest release when a closed month's Last-Modified changed (ADR-0007); `gh workflow run monthly.yml -f today=2026-12-02`
# CI and uptime (U12): .github/workflows/ci.yml runs the full suite on every push; .github/workflows/uptime.yml checks the public site every 6 h
python3 load/build.py --check-live https://gmassello.github.io/second-witness/   # page, gmn.rl, gmn-latest.rl, release; as_of and Month.generated under 2 days
gh workflow run uptime.yml
```

U1 to U28 are built (U20, plan a new camera, on 2026-12-10); the other lines follow `docs/PLAN.md` and become real as each unit lands.
