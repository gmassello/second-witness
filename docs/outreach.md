# Outreach — validating Second Witness with GMN

- **Channel**: https://globalmeteornetwork.groups.io/g/main (new topic, posted by the author)
- **Posted**: 2026-11-23, new topic "Would a "who confirms whom" view of the network help?", signed German; approved by the moderators as #16511; six replies and our answer by 2026-11-25
- **Figures**: `research/metrics-202610.json` (`liveness.running_no_partner`, `liveness.running_no_partner_top`, `multiplicity.2`, `two_station_share`)
- **List threads it builds on**: #16152 (unmatched detections not tracked), #16294 and #16295 (a lone camera asking for partners), #12017 and #14763 (coverage tools, which camera to fix first)

## Message

Subject: Would a "who confirms whom" view of the network help?

Hi all,

I'm building a small open tool on GMN's public data (CC BY 4.0) that looks at the network as pairs of stations that actually confirmed the same meteor, instead of overlapping fields of view.

A few things it found for October 2026:

- 115 stations uploaded detections but shared no meteor with any other station, so none of them became an orbit. One camera uploaded on all 31 nights, with 1,797 detections and zero orbits.
- 62,267 of the 126,593 orbits (49%) rest on exactly two stations, so losing either one loses the orbit.
- The network splits into islands that never confirm each other, and some single stations are the only link between a group and the rest.

Five questions before I go further:

1. In July (#16152) a GMN coordinator mentioned that GMN doesn't track how many of a station's detections never become an orbit. Would coordinators and operators use that number per station and per country, together with the list of cameras that run with no partner?
2. Would it help to see, for one station, who loses their only partner if it goes dark, and which nearby camera could turn to pair with a lonely one?
3. Would operators use a suggestion of whom to talk to (by station code), with a short message to post here, to set up new pairs?
4. In the daily Rmsindexes JSON files, is the fourth field of each row the number of detections that night?
5. Should cameras at the same site count as a single witness when deciding whether a camera "has a partner"? As I understand it, RMS only keeps two co-located cameras in a solution when a third camera elsewhere saw the meteor too.

It only reads GMN's public files and sends nothing anywhere. Any feedback, including "we already do this", is very welcome.

Thanks,
German

## Replies

- **#16512, ES001G/ES001H, 2026-11-24**: the operator is thinking of turning his camera from south to north, because the Moon interferes and to overlap more with other stations; asks whether it is worth the effort and whether he needs new IDs. An operator asking the R14 question ("which camera could turn to pair") in reply to the post.
- **#16513, no station (a GMN operator), 2026-11-24**: no new ID; only a new calibration of the new patch of sky after a night with a full frame of stars, and the list helps if needed.
- **#16514, no station (a GMN coordinator), 2026-11-24**: IDs are country- and camera-specific and do not change when the camera moves within the same country (a new country means a new prefix); a new pointing needs a new platepar (SkyFit2); pointing north would overlap more, though mountains may block the view.

- **Our reply to #16512, ES001G/ES001H, 2026-11-24**: asked the operator for his station codes to show, from October's data, his partners with shared meteors and sample trajectory IDs, and how many of his orbits rest on two stations; said the tool cannot predict a new pointing but can compare the first full month after the turn; disclosed the hackathon (ends December 11) and the MIT repo.
- **#16516, ES001J/ES001L/ES001N, 2026-11-24**: the operator says his station is to the west and that he is setting up a new camera, ES001N, pointing toward ES001G, waiting for good data to make its platepar: "Nice to put a name to local stations."
- **#16517, no station (a GMN coordinator), 2026-11-24**, answering questions 1, 2, 3 and 5:
  - Q1: cameras without a partner "would be interesting", but the number of unmatched detections "would not necessarily tell us much": a camera can fail to match because of miscalibration, a bad mask or weather, and part of the unmatched events are not meteors. RMS also measures meteor flux, which needs no matching and matters to users in the space sector.
  - Q2 and Q3: "might be useful", but not all operators are on the list and only GMN's lead has the full list of camera owners; UKMON has contacts for about 90% of UK cameras, none for the European cameras that could pair with eastern UK.
  - Q5: no. Co-located cameras point in different directions and rarely see the same meteor (his four in Oxfordshire rarely overlap). The solver considers all pairs more than 50 km apart, so two co-located cameras may both be kept when a third camera is more than 50 km away.
- **#16524, ES001G/ES001H, 2026-11-25**: the operator's cameras are ES001G and ES001H; the meteormap in GMN's Meteor Trajectory Viewer already shows which stations confirm meteors with his cameras (mostly ES0019 and ES0013) in past periods; the ES001N will add many trajectories, so he may wait for it; asks how much the Moon (or the Sun, for contrail detection) affects detection.
- **Analysis of #16517, no station, 2026-11-25**: checked against October 2026's file. Same-site cameras rarely make an orbit alone (16 two-station orbits under 1 km), as the coordinator said; but 7,423 of 62,267 two-station orbits have stations under 50 km apart, so 50 km is not a hard limit in the data and no pair is dropped by distance. His doubt on talk-to is about reaching owners, so R17 now gives codes a coordinator can pass on.
- **Our reply to #16524, ES001G/ES001H, 2026-11-25**: October 2026 for ES001G and ES001H: ES001G 144 orbits, all with ES0013 and 137 with ES0013 alone; ES001H 52 orbits with ES0013 (30), ES0019 (10), ES001L (9) and ES000U (5); meteor map link for ES001G + ES0013 (checked: 144 meteors).
- **Our reply to #16517, no station, 2026-11-25**: unmatched detections dropped as a figure; same-site cameras kept separate (16 two-station orbits under 1 km in October); asked whether 50 km is a preference, given 7,423 two-station orbits (12%) under 50 km; talk-to gives codes a coordinator can pass on (219 of 235 UK cameras with a partner already share meteors with a continental camera); asked question 4 again.
- **Our reply to #16516 (#16530), ES001J/ES001L/ES001N, 2026-11-25**: November so far (GMN file generated 2026-11-25 09:49 UTC, trajectories to Nov 24): ES001J 273 orbits (ES0019 163, PT0002 48, ES0016 45, ES000U 42); ES001L 75 orbits (ES0019 38, ES0013 24, ES001H 14), 73 on two stations; ES001L + ES001H already 14 shared meteors against 9 in all of October; ES001N in no orbit yet. Our other replies in the thread: #16528 and #16529.
- **#16531, no station (a GMN coordinator), 2026-11-25**: corrects himself: the minimum is 5.0 km, not 50 km. Pairs A+C and B+C are both valid when A and B are 5 km apart but each 100 km from C, and the solver can merge them into (A+C)+(B+C); that is how co-located stations end in one solution. Other constraints: convergence angle over 3 degrees, 600 km maximum between stations, plus velocity and altitude limits. Agrees with our reading of `CorrelateEngine.py`; no reply needed.
- **Our reply to #16531 (#16535), no station, 2026-11-25**: thanks; "could turn" stays marked as an estimate because of the convergence-angle and velocity limits; the project will be built over the next weeks, open at https://github.com/gmassello/second-witness with the plan in `docs/PLAN.md` (the repo link was first given in #16515).

- **#16537/#16538, JP0007 (inferred from #16543), 2026-11-26**: a new operator in Japan introduces a free public meteor viewer built on GMN's data for people who have never seen a meteor shower; #16538 fixes the link. Another operator praised the interface (#16539).
- **Our reply (#16540), JP0007 (inferred), 2026-11-26**: congratulations from Argentina, a fellow software builder; one line on Second Witness (which stations confirm each other's meteors and which cameras still wait for a partner), no link.
- **#16543, JP0007 (inferred), 2026-11-28**: the Voyascope author thanks us; thinks his new station can currently pair only with JP0001 and asks whether our data shows the same. He gives no code; the only new Japanese station in November is JP0007 (calibrated 2026-11-20 near Kyoto, pointing east-southeast toward Tokyo), first orbit on Nov 20: 12 orbits from Nov 20 to Nov 25 (GMN file generated 2026-11-28 13:44 UTC), all with JP0001, 9 on two stations and 3 with JP0003 as well; JP0001's only other partner is JP0003.
- **Our reply to #16543 (#16544), JP0007 (inferred), 2026-11-28**: if his station is JP0007, yes: 12 orbits since Nov 20, all with JP0001 (9 on JP0001 alone, 3 adding JP0003), so JP0001 is his only partner; JP0005 and JP0006 are closer (250-300 km) but point south and south-west and share none of his orbits; meteor map link for JP0001 + JP0007 (checked: 12 meteors); counts can still grow; asked for his code if it is another one.
- **Our correction (#16545), JP0007 (inferred), 2026-11-28**: the store counts JP0003 as his second partner too (3 shared meteors, always with JP0001), so "only partner" was loose: if JP0001 goes dark he loses 9 of 12 orbits and the other 3 fall back to JP0003 + JP0007; link to https://gmassello.github.io/second-witness/#/station/JP0007 (checked: 12 orbits, 2 partners). A candidate example for the video and the submission: a new operator's question answered by the published page.
- **Our links fix (#16546), JP0007 (inferred), 2026-11-28**: the links in #16544 and #16545 came out wrapped in a Google redirect (copied from Gmail); resent clean: the Second Witness page for JP0007 first, then the meteor map for JP0001 + JP0007.
- **#16570-#16572, ES001J/ES001L/ES001N, 2026-12-06** (other topic, not a reply): ES001N has been running for two weeks; a calibration question on `vignetting_coeff`, solved by a GMN coordinator (`use_flat` must be false on GMN cameras). Nothing to answer. Its first full month is December: ES001N has 80 orbits to Dec 5, 71 with ES001H and 1 with ES001G (BRIEF D30). Owed: the comparison promised to the operator of ES001G in our reply to #16512, due in early January from December's closed file.
- **#16551-#16553, UK000B, 2026-12-03** (other topic, not a reply): UK000B had been out of calibration for about 100 days; a volunteer put a platepar on the server. The page listed it as running with no partner in October (31 nights, 311 detections, 0 orbits); it has 7 orbits from Dec 3 to Dec 5 (BRIEF D29). Nothing to answer.
- **Our launch post (#16574), no station, 2026-12-06**: new topic "Second Witness is live: which stations confirm your camera's meteors", with the site link, asking for suggestions from operators and coordinators. One like.
- **#16575 and #16576, no station (two GMN operators), 2026-12-06**: short praise ("an excellent tool", "looks cool as well"). Nothing to answer.
- **#16578, no station (a GMN coordinator, UK), 2026-12-07**: will suggest it to UK operators in sparsely covered areas; most UK cameras don't need it (his pair with up to 47 others), but some in the far north and west might benefit from repointing. Confirms who the page is for: cameras at the edge of the network, not dense regions.
- **Our reply to #16578 (#16580), no station, 2026-12-07**: thanks to the three for the kind words and to the coordinator for sharing it with UK operators; his dense-versus-sparse point helps shape what comes next; congratulations on the ukmon-pitools wiki; the page also works on a phone (site link, clean).
- **#16581, no station (a GMN operator, Brazil), 2026-12-07**: "a very useful tool"; asks how the "lost a partner" tag works. To answer: `load/graph.py` `annotate()` marks a station in month M when a station it shared meteors with in M-1 confirmed no meteor with anyone in M while it still has a partner; the figure is the meteors they shared in M-1. Example: BR001W shared 10 with BR000R in September; BR000R ran 15 nights in October with no partner, so BR001W shows "lost a partner" with 10.
- **#16582, no station (a GMN operator), 2026-12-07**: "Very cool." Nothing to answer.
- **Our reply to #16581 (#16583), BR001W/BR000R, 2026-12-08**: the rule in plain words; his question improved the page: the 12-month history now names the partner that went silent (BR001W in October: BR000R, 10 shared meteors; link checked); also new: breadcrumb, tabs per camera, every camera on the country page (link to BR, checked) and Follow → My cameras. BRIEF R20 and AE36 cite #16581.
- **#16584, NZ002X/NZ003C, 2026-12-08**: praise ("we are part of a network, not stand alone"); asks whether the default is the current month (yes: December, 9 days so far); quotes December's detections and partners for both cameras and likes the 12-month history.
- **#16585, US003K/CAWEC3, 2026-12-09**: written as US0003K; the only camera in Indiana, pointing almost due south at a high angle; surprised to pair with CAWEC3, 429 km ENE (October: 2 orbits, 1 partner). Got the suggestion to turn 165° counterclockwise toward CAWEC3, but the camera is fixed to an SSE wall; may have some room to the east, with a street light there. Asks "can I be a better partner?".
- **#16586 and #16587, ES001N, 2026-12-09** (other topic, not a reply): a fireball missed by detection but in captured_thumbs left a halo lasting at least 4 minutes; a list member explains it as the meteor's ionized trail drifted by upper-atmosphere winds. Nothing to answer.
- **#16561 and #16563, US004L (also names US002W and US004B), 2026-12-04** (other topic, not a reply): the operator of US004L saw 18 November Orionids (NOO) on Dec 2, and US002W and US004B 26 and 23 on Dec 1; asks why the NOO flux plot has not been generated since 2022 and whether RMS confuses NOO with MON. A GMN coordinator points to the yearly radiant plots instead. Nothing to answer.
- **#16573 and #16577, US0079, 2026-12-06** (other topic, not a reply): stopped saving and uploading after a power cut on Nov 26 or 27; a GMN coordinator says to delete the folder RMS keeps reprocessing (`US0079_20261126_...`). Nothing to answer.

Not answered on the list: question 4 (the fourth Rmsindexes field). Answered from GMN's own status page on 2026-11-25: it is the night's meteor count, used to name `<ID>_<stamp>_stack_<N>_meteors.jpg`. The 50 km question is answered by the solver's code, and the coordinator confirmed it in #16531: 5 km minimum when seeding a pair, 600 km maximum (`wmpl/Trajectory/CorrelateEngine.py` L109-112).
