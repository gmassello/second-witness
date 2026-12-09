# Large case: owners on the 12-month store

The full delivery: the released store with the 12 closed months (`store/gmn.rl`, from the latest `store-YYYYMM` release). Owners are checked across views and months, and every camera of the latest closed month once.

## Actors
- A1. Camera owner.

## Requirements (cited)
R6, R13, R20, R23, R25, R33.

## Acceptance
- AE21 (cited): ES000C's October 2026 row holds in the 12-month store.
- AE39 (cited): BR000R's turn toward BR001W says they were partners in 2026-09, with 10 shared meteors.
- proposed: for ES001G, ES000C, HU000B, NZ002C and JP0001 the partner count is the same in the take-down, the history and the map.
- proposed: in the latest closed month no camera is `paired` without shared meteors, or has shared meteors without being `paired`.

## Runtime contract
- `python3 cases/large-twelve-months-owners/checks.py store/gmn.rl`; same output and exit codes as the small case.
