# Medium case: owners on the October 2026 fixture

A subset of the delivery with GMN's real data: one closed month (`store/gmn-202610.rl`, committed). The owners are the ones the BRIEF's discovery names: ES000C (runs alone), ES001G (asked on the list whether to turn, D18), HU000B (the camera the most orbits rest on).

## Actors
- A1. Camera owner.

## Requirements (cited)
R2, R3, R13, R14, R17, R18, R20, R23, R25.

## Acceptance (cited from docs/BRIEF.md)
AE3, AE14, AE19, AE21 (October row), AE25, AE28, AE29.

## Runtime contract
- `python3 cases/medium-october-owners/checks.py store/gmn-202610.rl`; same output and exit codes as the small case.
- Re-run at the close: it must stay green without any change to the fixture, as evidence nothing was tuned by hand for the large case.
