# Small case: synthetic owners

Own and trivial: seven made-up cameras in Spain and Portugal over two months, built by the real loader from a handmade GMN source. Every owner-facing answer (status, cause, partner, last night) passes once through loader → Relate store → shared Cypher, so a failure here is in the plumbing, not in GMN's data.

## Actors
- A1. Camera owner: knows their station code and asks about their own camera.

## Requirements (from docs/BRIEF.md, cited)
- R2: who loses their only partner if a station goes down.
- R13: a running camera with no partner is listed apart.
- R22: a probable cause for a lonely, late or dark camera, with its night and source file.
- R24: last night's pairs with the UTC range.

## Acceptance
- AE24 (cited): an unsynchronised clock is named as the cause, with the night and the file.
- proposed: a neighbour within 100 km that triangulated that night rules out "cloudy" → `unknown`.
- proposed: a camera with no weblog page → `no_data`, linked to its `latest/` page.

## Data
`python3 tests/test_cause.py --make <dir>` writes the source (`<dir>/raw`), loads 2026-10, then loads 2026-11 as a partial month as of 2026-11-25T12:00 into `<dir>/gmn-latest.rl`, and prints that path.

## Runtime contract
- `python3 cases/small-synthetic-owners/checks.py <store.rl>`: summary line first; exit 0 all green, 1 any failure (also a missing store), 2 wrong usage.
- The store is opened on a temporary copy (opening a `.rl` rewrites it). Queries are `queries/*.cypher`, the same files the page and the MCP run.
