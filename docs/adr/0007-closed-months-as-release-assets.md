---
status: accepted
date: 2026-11-25
decision-makers: [German]
consulted: []
informed: []
---

# 0007. Closed months published as GitHub Release assets; a fixed October fixture committed

## Context and Problem Statement

ADR-0002 commits `store/gmn.rl` once a month. A `.rl` is a zip, so git cannot store a delta: every monthly commit adds the whole file to history, 13.2–33.2 MB per month once 12 months are loaded (S5), about 1 GB in two to three years if the tool is left running for GMN. GitHub also disables scheduled workflows in a public repository after 60 days without activity, which would stop the daily job of ADR-0006. The rules ask for a persistent Relate store "committed to the repo or shown in the demo" (`docs/HACKATHON.md`). Where do closed months live so the repo does not grow with use?

## Decision Drivers

* QA-04: the repo stays small however many months are loaded
* R5, AE5: a fresh clone answers a take-down with no network
* C1: a persistent store judges can inspect
* ADR-0006: the daily job keeps running without a person

## Considered Options

* A — commit `store/gmn.rl` every month (ADR-0002 as written)
* B — each closed month is built into `gmn.rl` and uploaded as the asset of a GitHub Release `store-<YYYYMM>`; the repo commits once a fixed fixture, `store/gmn-202610.rl` (October 2026, 10.2 MB with up to three trajectory IDs per pair, measured in U1), plus a small `data/months.json` per month
* C — Git LFS

## Decision Outcome

Chosen option "B", because the repo's history grows only by the 10.2 MB fixture, once, the fixture keeps the offline clone, the parity tests and C1, and the monthly commit of `data/months.json` is the activity that keeps the scheduled workflows enabled.

### Consequences

* Good: the CLI and the MCP open the latest 12 months from one stable URL, `https://github.com/gmassello/second-witness/releases/latest/download/gmn.rl`; each asset may be up to 2 GB.
* Good: the page is unchanged; it reads `site/data/*.json` from Pages and never the `.rl` (S6).
* Bad: the 12-month store needs network; offline, only the October fixture answers.
* Bad: `relate --load` refuses GitHub release URLs by design (spike S8 failed, 2026-11-25), so the one-command `--load` reads the 12-month store from GitHub Pages, where the deploy copies the latest release's `gmn.rl`, and the October fixture from its `blob` URL in the repo; the release URL is for `curl -L` and the MCP.
* Amended 2026-11-26: GMN rewrites closed monthly files for weeks (October's on 2026-11-13; older months on 2026-10-28), so a month is released on day 15 of the next month, not on day 2, and the monthly job compares the `Last-Modified` of the 12 months in the window with the last release and rebuilds and replaces it when one changed (`--release` replaces an existing tag's asset); the daily job downloads only when the `ETag` changed.
* Amended 2026-12-09: a month is released from day 2 of the next month, as soon as GMN's monthly file exists, and replaced by the same `Last-Modified` check while GMN keeps revising it. Waiting for day 15 left the page's default month two months behind for half of every month (#16584: "Default dates is current month? So just 9 days"), and a revised release costs one rebuild, not a wrong answer.
* To watch: if the monthly job stops, the cron is disabled after 60 days; uptime turns red when `as_of` is over 2 days old and `gh workflow enable` restores it.

### Confirmation

Spike S8 (failed: `--load` refuses release URLs; Pages serves the copy), U1 (`build.py <YYYYMM>` creates the release and lists it in `data/months.json`; the tracked size grows by under 10 KB) and U11 (the daily job starts from the latest asset).

## Pros and Cons of the Options

### A — monthly commit

* Good, because the store sits next to the code.
* Bad, because history grows by the full store every month and cannot shrink without rewriting it.

### B — release assets and a fixed fixture

* Good, because the repo stays flat and the URL is stable.
* Bad, because a release step per month and two store locations.

### C — Git LFS

* Good, because the file stays in the tree.
* Bad, because the free quota is 1 GB of bandwidth a month and every clone or `--load` spends it.

## More Information

Amends ADR-0002 (where closed months are stored) and ADR-0006 (what the daily job starts from). GitHub limits: 100 MB per tracked file, 2 GB per release asset; scheduled workflows in public repositories are disabled after 60 days of no repository activity.
