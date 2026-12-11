# Use cases — Second Witness

> **Historical.** The use cases and checks written to build the product. The current behaviour is in [README.md](../README.md), [BACKEND.md](BACKEND.md) and [FRONTEND.md](FRONTEND.md).

Source: docs/BRIEF.md (R, F, AE cited by ID) and docs/PLAN.md (tiers from its Cut line).

The primary user is the **camera owner**: the volunteer who runs one or a few GMN cameras, knows their station codes and asks about their own camera (BRIEF D10, D15, D18, D19, D27, D28). The BRIEF's A1 is the camera owner; the coordinator (A4), the judge (A2) and the coding agent (A3) are secondary here. The page cannot know who the visitor is: it is a static site with no accounts, and GMN publishes stations by code only, so an owner is whoever types their code.

The page's home opens with what it is for, for whom, and these questions, each linked to a real example (`site/index.html` `#intro`).

The owner's questions, and the flow that answers each today:

| # | Owner question | Evidence | Answered by |
|---|---|---|---|
| 1 | Does my camera have a partner? | D10, D27, D28 | station view, R13, R25 |
| 2 | Is it working, and why does it not pair? | D15, D20 | R11 status, R22 cause |
| 3 | Should I turn it, and which way? | D18 (ES001G) | F6, R14 |
| 4 | Whom should I talk to? | D19 | F8, R17 |
| 5 | What depends on my camera? | D13 | F1, R2 |
| 6 | Where do I put a new camera? | D10, D16, D34 | F12, R29 (U20, asked on the list in #16589) |
| 7 | I run several cameras | D15 | F11, R26, R27 (U17, U18) |
| 8 | Which month am I looking at? | #16584 | R32 (U27): default month, month menu, `?m=` |
| 9 | Was that camera my partner before? | #16585 | R33 (U26) |
| 10 | Where is my country thin? (coordinator) | #16578 | R34 (U28) |
| 11 | My camera can only turn a little | #16585 | R35 (U25) |

## Features

| Feature | IDs | Actor | Tier | Criterion | In the demo surface |
|---|---|---|---|---|---|
| Take it down: what depends on my camera | F1 · R1, R2, R3, R4 | A1 | must | Usefulness | yes |
| My camera's link and status (paired, running with no partner, uploaded zero, no upload, late, dark) | R13, R18 | A1 | must | Clarity | yes |
| Who could turn | F6 · R14 | A1 | must | Creativity | yes |
| Talk to, and the introduction message | F8 · R17, R18 | A1 | must | Usefulness | yes |
| My camera's last 12 months | F10 · R20 | A1 | must | Usefulness | no |
| Witness chain to another camera | F9 · R19 | A1, A2 | must | Effective use of connected context | no |
| What changed since last month | F5 · R11 | A4 | must | Usefulness | no |
| Network fragility and country report | F2 · R8, R10, R12, R15, R21 | A4 | must | Creativity, Clarity | yes |
| Judge check from a clone or the page | F3 · R5, R6, R9, R16 | A2 | must | Completeness | yes |
| Agent asks over MCP | F4 · R7 | A3 | must | Effective use of connected context | no |
| Partners and how many confirm alone | R25 (U15) | A1 | should | Clarity | no |
| Why my camera is lonely, and last night | R22, R24 (U13) | A1 | should | Usefulness | no |
| My partners on a map | R23 (U16) | A1 | should | Clarity | no |
| Your camera first | F11 · R26 (U17) | A1 | must | Usefulness | yes |
| A plain verdict on my station, Talk to in overlap order | R28 (U19) | A1 | must | Clarity | yes |
| My cameras, followed in this browser | F11 · R27 (U18) | A1 | should | Usefulness | yes |
| Plan a new camera | F12 · R29 (U20) | A1 | done | Creativity | no |
| Default month and month menu | R32 (U27) | A1, A4 | done | Usefulness | yes |
| Earlier partner on who could turn | R33 (U26) | A1 | done | Usefulness | yes |
| Few partners first on a country's page | R34 (U28) | A4 | done | Usefulness | yes |
| Partial turn on who could turn | R35 (U25) | A1 | done | Usefulness | yes |
| Language, keyboard and screen reader | R31 (U24) | A1, A4 | done | Clarity | yes |

## Happy paths

### F1. Take it down — R1, R2, R3, R4
Initial state: the public page, October 2026, the owner of HU000B.
1. The owner types `HU0` in the search box and picks HU000B.
2. The station view lists its partners, each with the meteors shared, sample trajectory IDs and a meteor map link.
3. The take-down card says 899 two-station orbits lose their second witness if HU000B stops.

| Criterion | How it is proven |
|---|---|
| AE2 | `tests/test_queries.py` `test_ae2_take_down_lists_who_loses_its_only_partner` |
| AE3 | `tests/test_queries.py` `test_ae3_hu000b_take_down_loses_899_with_proof`, `test_ae3_orbits_lost_equals_raw_two_station_count`; `cases/medium-october-owners` `check_owner_sees_what_depends_on_their_camera` |
| AE4 | `tests/test_queries.py` `test_ae4_search_br_lists_brazilian_stations` |
| AE8 | `tests/test_graph.py` `test_ae8_us004l_cuts_off_86_that_still_share_meteors` |
| AE12 | `tests/test_queries.py` `test_ae12_third_witness_uncertainty_is_the_three_station_median` |
| AE27 | `tests/test_queries.py` `test_ae27_us003y_down_leaves_us005v_with_no_partner` |
| AE1 | `tests/test_load.py` `test_ae1_fixture_matches_raw_october` |

### My camera's link and status — R13, R18 (no flow in the BRIEF)
Initial state: the owner of ES000C opens `#/station/ES000C` from a bookmark.
1. The view says "running, no partner", 31 nights, 1,797 detections, 0 orbits.
2. A note says the camera still measures meteor flux, and that aim, calibration, mask or weather can leave detections unmatched (D20).

| Criterion | How it is proven |
|---|---|
| AE7 | `tests/test_queries.py` `test_ae7_status_from_the_index_without_a_cause` |
| AE13 | `tests/page.test.mjs` "first screen: 18 islands, US004L cuts, ES000C runs alone (AE13)"; `tests/test_queries.py` `test_ae13_lonely_cameras_lists_es000c` |
| AE19 | `tests/page.test.mjs` "ES000C link opens running with no partner, 31 nights, 1,797 detections (AE19)"; `cases/medium-october-owners` `check_lonely_owner_sees_their_camera_runs_with_no_partner` |
| proposed: status agrees with shared meteors for every camera of the month | `cases/large-twelve-months-owners` `check_status_matches_shared_meteors_for_every_camera` |
| the plain register shows the note | `screenshot` |

### F6. Who could turn — R14
Initial state: the owner of ES001G, who asked on the list whether turning north is worth it (D18), opens "who could turn".
1. The view lists installed cameras nearby, each with both cameras' current aim, the turn in degrees and the overlap in km², marked as an estimate; the first is ES0019 (turn 167°, 102,572 km²).
2. For ES000C, which runs alone, at least one camera is listed the same way.
3. For HR002X, paired with 52 partners that confirm it alone, the view says it does not need to turn.

| Criterion | How it is proven |
|---|---|
| AE14 | `tests/test_graph.py` `test_ae14_es000c_could_pair_marked_estimate`; `tests/views.test.mjs` "ES000C: who could turn lists cameras with both aims, marked as an estimate (AE14)"; `cases/medium-october-owners` `check_lonely_owner_gets_cameras_that_could_turn` |

### F8. Introduce — R17, R18, R14, R11, R2
Initial state: the owner of ES001G opens "Talk to".
1. ES0013 is listed first as the only partner that confirms its meteors on its own, for 137 two-station orbits.
2. Cameras that could pair by turning follow, marked as an estimate (ES0016, ES000U, PT0002).
3. The owner copies the message, which carries ES001G's link, and posts it on the GMN list themselves.

| Criterion | How it is proven |
|---|---|
| AE17 | `tests/talk.test.mjs` "ES000C: could turn is listed as an estimate and the message uses only store values (AE17)" |
| AE18 | `tests/test_queries.py` `test_ae18_nz002c_lists_every_stopped_september_partner` |
| AE28 | `tests/test_queries.py` `test_ae28_es001g_talks_to_its_only_partner_that_confirms_alone`; `cases/medium-october-owners` `check_owner_is_told_to_talk_to_the_partner_that_confirms_alone` |
| the copy button puts the message on the clipboard | `screenshot` and `pbpaste` after a real click |

### Partners and how many confirm alone — R25 (no flow in the BRIEF)
Initial state: the owner of ES001G opens the station view.
1. It says "2 partners, 1 confirms alone": ES0013 (144 meteors, 137 two-station) and ES001H (7, same site).

| Criterion | How it is proven |
|---|---|
| AE29 | `tests/test_queries.py` `test_ae29_es001g_has_two_partners_and_one_confirms_alone`; `tests/views.test.mjs` "ES001G: 2 partners, 1 confirms alone, from the store (AE29)"; `cases/medium-october-owners` `check_owner_sees_partners_and_who_confirms_alone` |

### My partners on a map — R23 (no flow in the BRIEF)
Initial state: the owner of ES001G clicks "on the map".
1. One line goes to ES0013 labelled 144; ES001H sits on ES001G's own point.
2. The panel says 2 partners, nearest ES001H at 0 km, farthest ES0013 at 283 km, bearing 39°.

| Criterion | How it is proven |
|---|---|
| AE25 | `tests/map.test.mjs` "ES001G: one line to ES0013 labelled 144, …(AE25)"; `tests/test_queries.py` `test_ae25_es001g_partner_map_distance_and_bearing`; `cases/medium-october-owners` `check_owner_map_draws_the_partner_with_distance_and_bearing` |
| proposed: the map, the take-down and the history give the same partner count | `cases/large-twelve-months-owners` `check_owner_partner_counts_agree_across_views` |
| the trail is drawn, and fully drawn under reduced motion | `screenshot` |

### Why my camera is lonely, and last night — R22, R24 (no flow in the BRIEF)
Initial state: the current month, partial, as of 2026-11-25; the owner of a camera running with no partner.
1. The station view says "probable cause: clock not synchronized", with the night (2026-11-24) and a link to GMN's summary file.
2. "Last night" lists the pairs of GMN's latest daily file with its UTC range, the new ones marked.

| Criterion | How it is proven |
|---|---|
| AE24 | `tests/test_cause.py` `test_ae24_clock_not_synchronized_with_night_and_url`; `tests/last_night.test.mjs` "…probable cause with its night and source (AE24)"; `cases/small-synthetic-owners` `check_owner_with_unsynced_clock_sees_why` |
| AE26 | `tests/test_cause.py` `test_ae26_last_night_pairs_equal_the_file_and_new_is_marked`; `tests/last_night.test.mjs` "last night: …(AE26)" |
| proposed: never "cloudy" when a neighbour within 100 km triangulated that night | `cases/small-synthetic-owners` `check_cloudy_is_not_claimed_when_a_neighbour_triangulated` |

### F10. History — R20, R21, R18
Initial state: the 12-month store ending in October 2026; the owner of ES000C opens "Last 12 months".
1. One row per month; October 2026 shows 31 nights, 1,797 detections, 0 orbits.

| Criterion | How it is proven |
|---|---|
| AE21 | `tests/test_history.py` `test_ae21_es000c_october_row`; `cases/large-twelve-months-owners` `check_october_rows_hold_in_the_twelve_month_store` |
| AE22 | `tests/test_history.py` `test_ae22_spain_twelve_months_and_october_share` |
| AE36 | `tests/test_history.py` `test_ae36_br001w_names_the_partner_it_lost_in_october` |

### F9. Witness chain — R19, R3
Initial state: October 2026; the owner picks their camera and a German one.
1. A Spanish and a German station give "no chain: different islands", naming both islands.

| Criterion | How it is proven |
|---|---|
| AE20 | `tests/test_queries.py` `test_ae20_chain_across_islands_names_both` |

### F5. What changed since last month — R11, R30 (coordinator)
1. The change view lists 46 stopped stations; NZ002C lost 408 shared meteors.
2. Below them, 12 stations that came back; US000U first, 592 orbits with 24 partners after a September with 2,502 detections and no orbit.

| Criterion | How it is proven |
|---|---|
| AE10 | `tests/test_graph.py` `test_ae10_46_stopped_and_nz002c_lost_408` |
| AE35 | `tests/test_queries.py` `test_ae35_twelve_stations_came_back_us000u_first`, `tests/views.test.mjs` "12 months: 12 stations came back" |

### F2. Where is the network fragile — R8, R10, R12, R15, R21 (coordinator)
1. Spain's report: its island with Portugal, the nearest other island about 470 km away, 94% of its orbits on two stations.
2. Every camera of the country is listed once, confirming first by orbits; a country inside the large European group (Croatia) shows no closest-group pairs.

| Criterion | How it is proven |
|---|---|
| AE9 | `tests/test_queries.py` `test_ae9_spain_two_station_share_equals_the_file` |
| AE11 | `tests/test_graph.py` `test_ae11_spain_and_portugal_island_470_km_away` |
| AE15 | `tests/views.test.mjs` "Spain report: every number is the store query answer (AE15)" |

### F3. Judge check — R5, R6, R9, R16 (judge)
1. A fresh clone runs the README's first take-down offline on the committed fixture.

| Criterion | How it is proven |
|---|---|
| AE5 | `tests/test_load.py` `test_ae5_fixture_answers_offline`; `tests/test_readme.py` `test_ae5_first_take_down_runs_offline_from_the_fixture` |
| AE16 | `tests/test_queries.py` `test_ae16_the_readme_numbers`; `tests/test_readme.py` `test_ae16_every_number_in_the_table_comes_from_the_store` |
| AE23 | partial: `tests/test_deploy.py` `test_no_partial_month_is_a_problem`, `test_an_old_as_of_is_a_problem`, and `python3 load/build.py --check-live https://gmassello.github.io/second-witness/`; no test compares the partial month against a same-day load of GMN's file |

### F4. Agent asks — R7 (coding agent)
| Criterion | How it is proven |
|---|---|
| AE6 | `tests/test_mcp.py` `test_ae6_hu000b_take_down` and the recorded run in `docs/agent-run.md` |

### F11. My cameras — R26, R27, R28
Initial state: October 2026; the owner of ES001G and ES001H, on a browser that never opened the page.
1. The first screen asks for a camera: a country list and a camera list, sorted A–Z, Z–A or by orbits, filtered by status, change this month or depending on one partner, or a code typed by hand; the owner picks Spain, then ES001G, and its station view opens.
2. The view opens with one sentence: it works, 2 partners, 1 confirms alone; talk to ES0013, the only one that confirms its meteors on its own (137 orbits).
3. The owner presses "Follow" on ES001G and ES001H; the first screen now lists both above the network.
4. The owner copies `#/mine/ES001G,ES001H` and opens it on a phone: the same two cameras, nothing to sign in to.
5. On the 12-month store `store-202610`, the owner of UK000B opens it: it had 8 partners in March 2026 and none since; check its calibration with GMN before turning toward UK007J, an estimate (D29).

| Criterion | How it is proven |
|---|---|
| AE30 | `tests/page.test.mjs` "your camera box: a combo first in the intro that opens the station" |
| AE31 | `tests/page.test.mjs` "my cameras: route, link, list from the store and from a link" |
| AE32 | `tests/test_queries.py` `test_ae32_verdict_es001g_talks_to_es0013_and_es000c_turns_to_es000q`, `tests/views.test.mjs` "the station view carries the store verdict" |
| AE34 | `tests/test_queries.py` `test_ae34_uk000b_paired_in_march_and_turn_is_only_an_estimate` and `test_ae34_no_calibration_advice_in_a_partial_month` (`store-202610`, the release CI downloads), `tests/views.test.mjs` "a camera that paired before" |
| the page never sends the codes anywhere | `screenshot` of the network panel with no request carrying a code |

### Default month and month menu — R32 (no flow in the BRIEF)
Initial state: the published page on 2026-12-09, with October 2026 closed and December 2026 partial (cut on day 9), as an operator asked on GMN's list (#16584).
1. The page opens on November 2026, the latest closed month (released from day 2 since 2026-12-09), because December has under 15 days.
2. The month line is a menu; December reads "2026-12 (9 days so far)".
3. The owner picks a month: the link gains `?m=YYYYMM`, the view reloads that month and the focus stays on the menu.

| Criterion | How it is proven |
|---|---|
| AE38 | `tests/nav.test.mjs` "month in the link", "default month" and "the partial month says how many days it has so far"; checked in Chrome on the local page |

### Earlier partner on who could turn — R33 (no flow in the BRIEF)
Initial state: the 12-month store; the owner of BR000R opens who could turn for October 2026 (as US003K's owner asked about CAWEC3, #16585).
1. Each candidate keeps its turn and overlap, marked as an estimate.
2. BR001W also reads "already partners in 2026-09 (10 shared meteors)"; BR000D, never a partner, has no such note.

| Criterion | How it is proven |
|---|---|
| AE39 | `tests/test_queries.py` `test_ae39_a_turn_candidate_that_was_a_partner_says_when`; `cases/large-twelve-months-owners` `check_ae39_a_turn_candidate_that_was_a_partner_says_when` |

### Few partners first — R34 (coordinator, no flow in the BRIEF)
Initial state: October 2026; the UK coordinator who asked on the list about sparse areas (#16578) opens the United Kingdom.
1. The camera table lists every camera by state and orbits.
2. "Few partners first" puts first UK000B, UK001E and UK003V, running with no partner; the button reads pressed and keeps the focus.
3. Each of them, and each paired camera resting on one partner that confirms alone, links to who could turn.

| Criterion | How it is proven |
|---|---|
| AE40 | `tests/views.test.mjs` "country: few partners first…"; checked in Chrome on the local page |

### Partial turn — R35 (no flow in the BRIEF)
Initial state: the published page in December 2026; the owner of US003K, whose camera is fixed to a wall (#16585), opens who could turn.
1. Above the list: the best camera turning at most 45° and at most 90°.
2. Each candidate whose full turn is over 45° adds "If it can only turn a little: N km² with 45°, M km² with 90°". On 2026-12-09, CAWEC3 (full turn 165°, 6,781 km²) kept 6,768 km² with 45°.
3. Months built before the unit carry no capped values, and the line is left out.

| Criterion | How it is proven |
|---|---|
| AE41 | `tests/test_graph.py` `test_ae41_a_capped_turn_shares_no_more_sky_than_the_full_turn`; `load/geometry.py` self-check; checked in Chrome on the local page with December's store |

### Language, keyboard and screen reader — R31 (no flow in the BRIEF)
Initial state: the published page on a clean load, measured in `revision-ux-second-witness.md` (2026-12-08).
1. The owner focuses the camera code field in the first second; when the data finishes loading, the focus is still there.
2. EN, ES, Plain and Technical change the copy and keep the focus on the pressed button; `html lang` follows the language.
3. `#/station/ES001G` titles the tab "Station ES001G · Second Witness" (Spanish: "Estación ES001G · Second Witness").

| Criterion | How it is proven |
|---|---|
| AE37 | measured in Chrome on the published page (U24), not in the automated suite; `tests/page.test.mjs` checks the focus ring and the self-hosted fonts |

### F12. Plan a new camera — R29
Initial state: October 2026; an owner who wants a second camera at ES001G's site.
1. The owner enters ES001G's position, azimuth 294.6° and elevation 36°.
2. The page lists the installed cameras the new field would overlap, largest first; ES0019 shows 102,572 km², every row marked estimate.
3. The owner opens ES0019 and its "Talk to".
4. With no azimuth, the page suggests up to five headings every 15°, best first; picking one fills the azimuth and lists the cameras (an operator asked for both on the list, #16589).

| Criterion | How it is proven |
|---|---|
| AE33 | `tests/plan.test.mjs` "ES001G position aimed at 294.6 and 36 lists ES0019…" (within 1% of the fixture's "Who could turn" row); checked in Chrome on the local page |
| the template field is named on the page | `screenshot` |

## Test cases

### Small — `cases/small-synthetic-owners/`
Seven made-up cameras over two months, built by the real loader (`python3 tests/test_cause.py --make <dir>`). Run: `python3 cases/small-synthetic-owners/checks.py <dir>/gmn-latest.rl`. Units: U1, U2, U3, U13.

| Layer | Criterion | How it is proven |
|---|---|---|
| Product | an owner with an unsynchronised clock sees the cause, the night and the file | `check_owner_with_unsynced_clock_sees_why` |
| Product | "cloudy" is not claimed when a neighbour triangulated | `check_cloudy_is_not_claimed_when_a_neighbour_triangulated` |
| Product | no weblog page gives `no_data` | `check_owner_without_a_weblog_page_sees_no_data` |
| Product | the owner sees the partner that depends on them, with the meteor map link | `check_owner_sees_the_partner_that_depends_on_them` |
| Product | last night lists pairs with their UTC range | `check_last_night_lists_pairs_with_their_utc_range` |
| System | the loader, the store and the shared queries run once end to end with no network | the suite runs on a store built from a local source; exit 0 |
| System | the suite catches a broken answer | a copy with ES0003's cause set to `cloudy` fails 1 check (run on 2026-12-03) |

### Medium — `cases/medium-october-owners/`
GMN's real October 2026 on the committed fixture. Run: `python3 cases/medium-october-owners/checks.py store/gmn-202610.rl`. Units: U1–U7, U15, U16. Re-run at the close as evidence nothing was tuned by hand.

| Layer | Criterion | How it is proven |
|---|---|---|
| Product | AE19, AE14, AE29, AE25, AE28, AE3, AE21 (October row) on real data | the 7 checks of the suite |
| System | the page, the CLI and the MCP read the same `queries/*.cypher` | `tests/page.test.mjs` "every query on WASM with the page data gives the CLI rows"; `tests/test_mcp.py` |
| System | the suite catches a broken answer | a copy with the ES001G–ES0013 edge deleted fails 3 checks (run on 2026-12-03) |

### Large — `cases/large-twelve-months-owners/`
The released 12-month store. Run: `python3 cases/large-twelve-months-owners/checks.py store/gmn.rl`. Units: U1, U8, U11, U15, U16.

| Layer | Criterion | How it is proven |
|---|---|---|
| Product | five owners' histories span the 12 closed months | `check_every_owner_history_spans_twelve_months` |
| Product | the partner count agrees across take-down, history and map | `check_owner_partner_counts_agree_across_views` |
| Product | no camera's status disagrees with its shared meteors | `check_status_matches_shared_meteors_for_every_camera` |
| Product | October 2026 rows hold in the 12-month store | `check_october_rows_hold_in_the_twelve_month_store` |
| System | the published page serves this store and the partial month, both fresh | `python3 load/build.py --check-live https://gmassello.github.io/second-witness/` |
| System | the suite catches a broken answer | a copy with HU000B's October status set to `running_no_partner` fails 1 check (run on 2026-12-03) |

## Out of scope
- Alerts by email or push, and storing owners' names or contacts (BRIEF: Outside this product).
- Telling a cloudy night from a broken lens (BRIEF: Outside this product).
- Languages beyond English and Spanish.
