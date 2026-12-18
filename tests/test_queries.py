import json
import re
import shutil
import statistics
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from test_load import FIXTURE, RAW_OCT, cypher

ROOT = Path(__file__).resolve().parent.parent
QUERIES = ROOT / "queries"
NAMES = ["network", "lonely_cameras", "last_night", "partner_map", "map_points", "take_down", "country", "changes", "could_turn", "talk_to", "chain",
         "station_history", "country_history", "search", "verdict", "cameras", "near", "similar"]
MONTH = "202610"
SUFFIX = re.compile(r"_\d+$")
STORE12 = ROOT / "store" / "gmn.rl"


def run_file(path, store=FIXTURE, **params):
    with tempfile.TemporaryDirectory() as tmp:
        copy = Path(tmp) / "q.rl"
        shutil.copy(store, copy)
        args = ["relate", "--database", str(copy), "--max-rows", "0", "--jsonl"]
        for k, v in params.items():
            args += ["--param", f"{k}={json.dumps(v)}"]
        r = subprocess.run(args + [Path(path).read_text()], capture_output=True, text=True)
    if r.returncode != 0 or '"error"' in r.stdout:
        raise AssertionError(f"{Path(path).name}: {(r.stdout + r.stderr).strip().splitlines()[0]}")
    return [json.loads(line) for line in r.stdout.splitlines() if line.startswith("{")]


def run_file_query(store, query):
    with tempfile.TemporaryDirectory() as tmp:
        bad = Path(tmp) / "inline.cypher"
        bad.write_text(query)
        return run_file(bad, store=store)


def q(name, **params):
    return run_file(QUERIES / f"{name}.cypher", **params)


def raw_rows():
    with open(RAW_OCT, encoding="utf-8") as f:
        for line in f:
            if line.startswith("#") or not line.strip():
                continue
            c = line.split(";")
            st = {SUFFIX.sub("", s.strip()) for s in c[85].split(",") if s.strip()}
            yield c, st


@unittest.skipUnless(FIXTURE.exists(), "needs the committed fixture")
class TestQueries(unittest.TestCase):
    def test_every_query_is_one_file(self):
        self.assertEqual(sorted(p.stem for p in QUERIES.glob("*.cypher")), sorted(NAMES))

    def single_partner(self):
        rows = cypher(FIXTURE, "MATCH (p:Station)-[t:STATS {month:'202610', partners: 1}]->(), (p)-[:SHARED {month:'202610'}]-(x:Station) RETURN p.code AS lone, x.code AS hub ORDER BY lone LIMIT 1")
        return rows[0]["lone"], rows[0]["hub"]

    def test_ae2_take_down_lists_who_loses_its_only_partner(self):
        lone, hub = self.single_partner()
        rows = q("take_down", station=hub, month=MONTH)
        self.assertIn((lone, "loses_only_partner"), {(r["partner"], r["effect"]) for r in rows})
        for r in rows:
            if r["effect"] == "loses_only_partner":
                self.assertEqual([p["partner"] for p in q("take_down", station=r["partner"], month=MONTH)], [hub])

    def test_ae3_hu000b_take_down_loses_899_with_proof(self):
        rows = q("take_down", station="HU000B", month=MONTH)
        self.assertEqual(rows[0]["orbits_lost"], 899)
        affected = [r for r in rows if r["two_station"] > 0]
        self.assertEqual(sum(r["two_station"] for r in affected), 899)
        for r in affected:
            self.assertGreaterEqual(len(r["sample_ids"]), 1)
            self.assertTrue(r["link"].startswith(f"https://tammojan.github.io/meteormap/?data=2026-10&stations=HU000B;{r['partner']}"), r["link"])
            self.assertRegex(r["link"], r"[?&]data=\d{4}-\d{2}&")
            self.assertEqual(sum(f"&{k}=" in r["link"] for k in ("lat", "lng", "zoom")) % 3, 0, r["link"])
            self.assertIn("CC BY 4.0", r["credit"])

    @unittest.skipUnless(RAW_OCT.exists(), "needs research/raw/202610")
    def test_ae3_orbits_lost_equals_raw_two_station_count(self):
        n = sum(1 for _, st in raw_rows() if len(st) == 2 and "HU000B" in st)
        self.assertEqual(q("take_down", station="HU000B", month=MONTH)[0]["orbits_lost"], n)

    def test_ae4_search_br_lists_brazilian_stations(self):
        rows = q("search", text="BR")
        stations = [r["code"] for r in rows if r["kind"] == "station"]
        self.assertGreater(len(stations), 5)
        self.assertTrue(all(c.startswith("BR") for c in stations), stations[:5])
        self.assertIn("BR", [r["code"] for r in rows if r["kind"] == "country"])

    def test_search_forgives_a_misspelt_country_and_keeps_codes_exact(self):
        self.assertIn("BR", [r["code"] for r in q("search", text="brazl") if r["kind"] == "country"])
        self.assertEqual([r["code"] for r in q("search", text="hu000b")], ["HU000B"])
        self.assertEqual(q("search", text="(x"), [])

    def test_similar_lists_five_other_cameras_by_cosine(self):
        rows = q("similar", station="HU000B", month=MONTH)
        self.assertEqual(len(rows), 5)
        self.assertNotIn("HU000B", [r["station"] for r in rows])
        self.assertTrue(all(-1 <= r["score"] <= 1 for r in rows))
        self.assertEqual([r["score"] for r in rows], sorted((r["score"] for r in rows), reverse=True))

    def test_search_by_country_name(self):
        rows = q("search", text="spa")
        self.assertIn({"kind": "country", "code": "ES"}, [{"kind": r["kind"], "code": r["code"]} for r in rows])

    def test_ae25_es001g_partner_map_distance_and_bearing(self):
        rows = {r["partner"]: r for r in q("partner_map", station="ES001G", month=MONTH)}
        self.assertEqual(set(rows), {"ES0013", "ES001H"})
        self.assertEqual((rows["ES0013"]["meteors"], rows["ES0013"]["km"], rows["ES0013"]["bearing"]), (144, 283.0, 39.0))
        self.assertEqual((rows["ES001H"]["km"], rows["ES001H"]["site"]), (0.0, rows["ES001H"]["station_site"]))
        self.assertEqual(len(rows), len([r for r in q("take_down", station="ES001G", month=MONTH) if r["partner"]]))

    def test_map_points_are_the_month_stations_with_a_position(self):
        rows = q("map_points", month=MONTH)
        self.assertTrue(all(r["lat"] is not None and r["site"] for r in rows))
        self.assertIn("ES001G", {r["station"] for r in rows})

    def test_ae7_status_from_the_index_without_a_cause(self):
        self.assertEqual(q("take_down", station="ES000C", month=MONTH)[0]["status"], "running_no_partner")
        zero = q("lonely_cameras", country=None, month=MONTH)
        self.assertNotIn("uploaded_zero", {r["status"] for r in zero})
        absent = cypher(FIXTURE, "MATCH (s:Station) OPTIONAL MATCH (s)-[t:STATS {month:'202610'}]->() WITH s, t WHERE t IS NULL RETURN s.code AS code ORDER BY code LIMIT 1")
        self.assertTrue(absent, "known stations without data are loaded")
        known = q("take_down", station=absent[0]["code"], month=MONTH)
        self.assertEqual([r["status"] for r in known], ["no_upload"])
        for r in q("take_down", station="ES000C", month=MONTH):
            self.assertIsNone(r["cause"])

    @unittest.skipUnless(RAW_OCT.exists(), "needs research/raw/202610")
    def test_ae9_spain_two_station_share_equals_the_file(self):
        total = two = 0
        for _, st in raw_rows():
            if any(s.startswith("ES") for s in st):
                total += 1
                two += len(st) == 2
        es = q("country", country="ES", month=MONTH)[0]
        self.assertEqual((es["orbits"], es["two_station_orbits"]), (total, two))
        self.assertAlmostEqual(es["two_station_share"], two / total, places=4)

    def test_country_report_groups_add_up(self):
        es = q("country", country="ES", month=MONTH)[0]
        self.assertEqual(sum(es["groups"].values()), es["stations"])
        self.assertEqual(es["groups"]["running_no_partner"], es["running_no_partner"])
        self.assertEqual(es["nearest"][0]["km"], 470)
        self.assertGreater(es["three_station_orbits"], 0)

    def test_changes_carries_upload_state(self):
        rows = q("changes", month=MONTH)
        self.assertTrue(all("upload" in r and "last_upload" in r for r in rows))

    def test_country_neighbours_and_islands(self):
        es = q("country", country="ES", month=MONTH)[0]
        self.assertIn("PT", es["neighbours"])
        self.assertGreaterEqual(len(es["islands"]), 1)

    @unittest.skipUnless(RAW_OCT.exists(), "needs research/raw/202610")
    def test_ae12_third_witness_uncertainty_is_the_three_station_median(self):
        sig = []
        for c, st in raw_rows():
            try:
                v = float(c[16])
            except ValueError:
                continue
            if len(st) == 3 and v == v:
                sig.append(v)
        rows = q("take_down", station="HU000B", month=MONTH)
        self.assertGreater(rows[0]["third_witness_orbits"], 0)
        self.assertAlmostEqual(rows[0]["sigma3_median"], statistics.median(sig), places=6)

    def test_network_fragility_on_one_screen(self):
        r = q("network", month=MONTH)[0]
        self.assertEqual(len(r["islands"]), 18)
        self.assertEqual(r["cut_points"][0], {"station": "US004L", "cut_off": 86, "island": r["cut_points"][0]["island"]})
        self.assertEqual(r["top_losses"][0], {"station": "HU000B", "orbits_lost": 899})
        self.assertIn("ES", {c["country"] for c in r["countries"]})

    @unittest.skipUnless(STORE12.exists(), "needs the 12-month store/gmn.rl")
    def test_ae27_us003y_down_leaves_us005v_with_no_partner(self):
        rows = run_file(QUERIES / "take_down.cypher", store=STORE12, station="US003Y", month="202602")
        us = next(r for r in rows if r["partner"] == "US005V")
        self.assertEqual((us["effect"], us["meteors"]), ("loses_only_partner", 8))

    @unittest.skipUnless(STORE12.exists(), "needs the 12-month store/gmn.rl")
    def test_ae18_nz002c_lists_every_stopped_september_partner(self):
        expected = {r["code"]: r["n"] for r in run_file_query(STORE12,
            "MATCH (x:Station {code:'NZ002C'})-[s:SHARED {month:'202609'}]-(p:Station)-[t:STATS {month:'202610'}]->() "
            "WHERE t.change IN ['stopped', 'possibly_moved'] RETURN p.code AS code, s.meteors AS n")}
        rows = run_file(QUERIES / "talk_to.cypher", store=STORE12, station="NZ002C", month="202610")
        got = {r["other"]: r["n"] for r in rows if r["reason"] == "partner_stopped"}
        self.assertTrue(expected)
        self.assertEqual(got, expected)
        self.assertTrue(all(r["month"] == "202609" and r["link"].startswith("https://tammojan.github.io/meteormap/?data=2026-09&") for r in rows if r["reason"] == "partner_stopped"))

    @unittest.skipUnless(STORE12.exists(), "needs the 12-month store/gmn.rl")
    def test_ae39_a_turn_candidate_that_was_a_partner_says_when(self):
        rows = {r["other"]: r for r in run_file(QUERIES / "could_turn.cypher", store=STORE12, station="BR000R", month=MONTH)}
        self.assertEqual((rows["BR001W"]["paired_month"], rows["BR001W"]["paired_meteors"]), ("202609", 10))
        self.assertEqual((rows["BR000D"]["paired_month"], rows["BR000D"]["paired_meteors"]), (None, None))

    @unittest.skipUnless(STORE12.exists(), "needs the 12-month store/gmn.rl")
    def test_ae35_twelve_stations_came_back_us000u_first(self):
        rows = run_file(QUERIES / "changes.cypher", store=STORE12, month=MONTH)
        back = sorted((r for r in rows if r["change"] == "returned"), key=lambda r: (-r["orbits"], r["station"]))
        self.assertEqual(len(back), 12)
        u = back[0]
        self.assertEqual((u["station"], u["orbits"], u["partners"], u["detections_before"]), ("US000U", 592, 24, 2502))
        sept = {r["c"]: r for r in run_file_query(STORE12, "MATCH (s:Station)-[t:STATS {month:'202609'}]->() RETURN s.code AS c, t.detections AS d, t.orbits AS o")}
        for r in back:
            self.assertTrue(sept[r["station"]]["d"] > 0 and sept[r["station"]]["o"] == 0, r["station"])
        codes = {r["station"] for r in back}
        self.assertFalse(codes & {r["station"] for r in rows if r["change"] == "new"})
        zero = run_file_query(STORE12, "MATCH (s:Station)-[a:STATS {month:'202609'}]->(), (s)-[b:STATS {month:'202610'}]->() "
                                       "WHERE a.detections = 0 AND b.orbits > 0 RETURN s.code AS c")
        self.assertTrue(zero)
        self.assertFalse({z["c"] for z in zero} & codes)

    def test_fixture_has_no_previous_month_so_nothing_came_back(self):
        self.assertFalse([r for r in q("changes", month=MONTH) if r["change"] == "returned"])

    def test_talk_to_link_matches_take_down_link(self):
        lone, hub = self.single_partner()
        talk = next(r for r in q("talk_to", station=lone, month=MONTH) if r["reason"] == "only_partner")
        down = next(r for r in q("take_down", station=lone, month=MONTH) if r["partner"] == hub)
        self.assertEqual(talk["link"], down["link"])

    def test_ae13_lonely_cameras_lists_es000c(self):
        rows = q("lonely_cameras", country=None, month=MONTH)
        es = next(r for r in rows if r["station"] == "ES000C")
        self.assertEqual((es["nights"], es["detections"]), (31, 1797))
        self.assertEqual(len(rows), 115)
        self.assertEqual(q("lonely_cameras", country="ES", month=MONTH)[0]["country"], "ES")

    def test_one_month_store_cannot_say_a_camera_is_out_of_the_pipeline(self):
        rows = q("lonely_cameras", country=None, month=MONTH)
        self.assertEqual([r["station"] for r in rows if r["not_in_pipeline"]], [])

    def test_ae16_the_readme_numbers(self):
        self.assertEqual(q("take_down", station="HU000B", month=MONTH)[0]["orbits_lost"], 899)
        self.assertEqual(q("take_down", station="US004L", month=MONTH)[0]["cut_off"], 86)
        stopped = [r for r in q("changes", month=MONTH) if r["change"] in ("stopped", "possibly_moved")]
        self.assertEqual(len(stopped), 46)
        self.assertEqual(next(r for r in q("changes", month=MONTH) if r["station"] == "NZ002C")["lost"], 408)

    def test_ae20_chain_across_islands_names_both(self):
        r = q("chain", station="ES0019", other="DE0001")[0]
        self.assertEqual(r["reason"], "different_islands")
        self.assertTrue(r["island"] and r["other_island"] and r["island"] != r["other_island"])
        self.assertIsNone(r["path"])

    def test_chain_within_an_island(self):
        r = q("chain", station="DE0001", other="HU000B")[0]
        self.assertIsNone(r["reason"])
        self.assertEqual((r["path"][0], r["path"][-1]), ("DE0001", "HU000B"))
        self.assertEqual(len(r["meteors"]), len(r["path"]) - 1)
        self.assertEqual(r["month"], MONTH)

    def test_could_turn_es000c(self):
        rows = q("could_turn", station="ES000C", month=MONTH)
        self.assertGreaterEqual(len(rows), 1)
        self.assertTrue(all(r["estimate"] and r["az"] is not None and r["other_az"] is not None for r in rows))

    def test_ae28_es001g_talks_to_its_only_partner_that_confirms_alone(self):
        rows = q("talk_to", station="ES001G", month=MONTH)
        self.assertIn(("ES0013", "only_partner", 137), {(r["other"], r["reason"], r["n"]) for r in rows})
        turn = {r["other"] for r in q("could_turn", station="ES001G", month=MONTH)}
        self.assertFalse(turn & {"ES0013", "ES001H"}, turn)

    def test_ae29_es001g_has_two_partners_and_one_confirms_alone(self):
        rows = q("take_down", station="ES001G", month=MONTH)
        self.assertEqual(rows[0]["solo_partners"], 1)
        self.assertEqual(len([r for r in rows if r["partner"]]), 2)

    def test_ae32_verdict_es001g_talks_to_es0013_and_es000c_turns_to_es000q(self):
        g = q("verdict", station="ES001G", month=MONTH)[0]
        self.assertEqual((g["status"], g["partners"], g["solo_partners"], g["action"], g["other"], g["n"]), ("paired", 2, 1, "talk", "ES0013", 137))
        c = q("verdict", station="ES000C", month=MONTH)[0]
        self.assertEqual((c["status"], c["action"], c["other"], c["turn_deg"], c["km"], c["estimate"]), ("running_no_partner", "turn", "ES000Q", 43, 27, True))
        self.assertEqual(q("talk_to", station="ES000C", month=MONTH)[0]["other"], "ES000Q")

    def test_verdict_turn_is_the_first_who_could_turn(self):
        c = q("verdict", station="ES000C", month=MONTH)[0]
        top = q("could_turn", station="ES000C", month=MONTH)[0]
        self.assertEqual((c["other"], c["n"], c["km"], c["turn_deg"]), (top["other"], top["km2"], top["km"], top["turn_deg"]))

    def test_talk_to_order_only_partner_then_stopped_then_largest_overlap(self):
        rank = {"only_partner": 0, "partner_stopped": 1, "could_pair": 2}
        for code in ("ES000C", "ES001G", self.single_partner()[0]):
            rows = q("talk_to", station=code, month=MONTH)
            keys = [(rank[r["reason"]], -r["n"], r["other"]) for r in rows]
            self.assertEqual(keys, sorted(keys), code)

    def test_verdict_lonely_with_nothing_to_turn_suggests_nothing(self):
        code = cypher(FIXTURE, "MATCH (s:Station)-[t:STATS {month:'202610', status:'running_no_partner'}]->() "
                               "WHERE NOT (s)-[:COULD_PAIR {month:'202610'}]->() RETURN s.code AS c ORDER BY c LIMIT 1")[0]["c"]
        v = q("verdict", station=code, month=MONTH)[0]
        self.assertEqual((v["action"], v["other"], v["estimate"]), ("none", None, False))

    def test_verdict_no_upload_leads_with_the_upload(self):
        code = cypher(FIXTURE, "MATCH (s:Station)-[t:STATS {month:'202610', status:'no_upload'}]->() RETURN s.code AS c ORDER BY c LIMIT 1")[0]["c"]
        v = q("verdict", station=code, month=MONTH)[0]
        self.assertEqual((v["status"], v["action"], v["other"]), ("no_upload", "upload", None))

    @unittest.skipUnless(STORE12.exists(), "needs the 12-month store/gmn.rl")
    def test_ae34_uk000b_paired_in_march_and_turn_is_only_an_estimate(self):
        v = run_file(QUERIES / "verdict.cypher", store=STORE12, station="UK000B", month=MONTH)[0]
        self.assertEqual((v["paired_before"], v["partners_before"], v["partners"]), ("202603", 8, 0))
        self.assertEqual((v["action"], v["other"], v["estimate"]), ("turn", "UK007J", True))
        self.assertIsNone(q("verdict", station="UK000B", month=MONTH)[0]["paired_before"])

    @unittest.skipUnless(STORE12.exists(), "needs the 12-month store/gmn.rl")
    def test_ae34_no_calibration_advice_in_a_partial_month(self):
        with tempfile.TemporaryDirectory() as tmp:
            copy = Path(tmp) / "partial.rl"
            shutil.copy(STORE12, copy)
            subprocess.run(["relate", "--database", str(copy), "MATCH (m:Month {id: '202610'}) SET m.partial = true"], capture_output=True, check=True)
            v = run_file(QUERIES / "verdict.cypher", store=copy, station="UK000B", month=MONTH)[0]
        self.assertIsNone(v["paired_before"])
        self.assertEqual((v["action"], v["other"]), ("turn", "UK007J"))

    def test_cameras_lists_the_month_with_country_orbits(self):
        rows = {r["station"]: r for r in q("cameras", month=MONTH)}
        g = rows["ES001G"]
        self.assertEqual((g["country"], g["orbits"], g["status"], g["solo_partners"]), ("ES", 144, "paired", 1))
        self.assertEqual(g["country_orbits"], q("country", country="ES", month=MONTH)[0]["orbits"])
        self.assertEqual(sum(1 for r in rows.values() if r["status"] == "running_no_partner"), len(q("lonely_cameras", country=None, month=MONTH)))

    def test_d28_counts(self):
        r = run_file_query(FIXTURE, "MATCH ()-[t:STATS {month:'202610'}]->() WHERE t.status = 'paired' "
                                    "RETURN sum(CASE WHEN t.partners = 1 THEN 1 ELSE 0 END) AS one, sum(CASE WHEN t.solo_partners = 1 THEN 1 ELSE 0 END) AS solo")[0]
        self.assertEqual((r["one"], r["solo"]), (28, 51))

    def test_talk_to_carries_reasons(self):
        self.assertIn("could_pair", {r["reason"] for r in q("talk_to", station="ES000C", month=MONTH)})
        lone, hub = self.single_partner()
        reasons = q("talk_to", station=lone, month=MONTH)
        self.assertIn((hub, "only_partner"), {(r["other"], r["reason"]) for r in reasons})

    def test_station_and_country_history(self):
        h = q("station_history", station="HU000B")
        self.assertEqual([r["month"] for r in h], sorted(r["month"] for r in h))
        self.assertEqual(h[-1]["orbits"], q("take_down", station="HU000B", month=MONTH)[0]["orbits"])
        c = q("country_history", country="ES")
        self.assertEqual(c[-1]["two_station_share"], q("country", country="ES", month=MONTH)[0]["two_station_share"])

    def test_unknown_station_gives_empty_rows(self):
        for name in ("take_down", "could_turn", "talk_to", "station_history", "verdict"):
            self.assertEqual(q(name, station="ZZ9999", month=MONTH), [], name)

    def test_syntax_error_names_the_file_and_relate_message(self):
        with tempfile.TemporaryDirectory() as tmp:
            bad = Path(tmp) / "broken.cypher"
            bad.write_text("MATCH (s:Station RETURN s")
            with self.assertRaises(AssertionError) as e:
                run_file(bad)
        self.assertIn("broken.cypher", str(e.exception))
        self.assertIn("syntax", str(e.exception).lower())


if __name__ == "__main__":
    unittest.main()
