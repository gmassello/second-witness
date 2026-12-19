import json
import shutil
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "load"))
from test_load import NAMES, build, cypher, header, write_common, write_month
import gmn

ROOT = Path(__file__).resolve().parent.parent
QUERIES = ROOT / "queries"
STATUSES = ["All ok", "Cloudy weather", "Cloudy night", "Upload failure", "Check camera connection", "Check calibration",
            "In deployment", "No detections for 14-30 days", "Decommissioned", "Unknown", "Waiting for data"]
SUMMARY = "https://globalmeteornetwork.org/weblog/ES/ES0003/ES0003_20261124_172553_955501_detected/ES0003_20261124_172553_955501_observation_summary.json"


def block(code, status, prefix):
    cc, cam = code[:2], code
    return (f'<div class="station"><div class="latest-night-text">\n'
            f'<h2><svg height="20" width="20"><circle cx="10" cy="10" r="10" fill="#00FF00" /></svg>{cam}</h2>\n'
            f'<h3>Somewhere</h3>\n<h3>Status: {status}</h3>\n'
            f'<h3><a href="https://globalmeteornetwork.org/weblog/{cc}/{cam}/">Archive</a></h3>\n'
            f'<h3><a href="https://globalmeteornetwork.org/weblog/{cc}/{cam}/{prefix}_detected/">2026-11-24 17:25:53</a> - Latest night</h3>\n'
            f'<h3><a href="https://globalmeteornetwork.org/weblog/{cc}/{cam}/{prefix}_detected/">2026-11-24 17:25:53</a> - Latest successful recalibration</h3>\n'
            f'</div></div>\n')


def summary(**kw):
    s = {"clock_synchronized": "True", "total_fits": "1694", "total_expected_fits": "1750", "detections_after_ml": "0",
         "dropped_frame_rate": "36.9", "start_time": "2026-11-24 17:25:53+00:00", "stationID": "ES0003"}
    return {**s, **kw}


def cause(status="All ok", summ=None, near=False, country_down=False, present=True):
    return gmn.cause({"status": status, "prefix": "ES0003_20261124_172553_955501"} if present else None,
                     summ, SUMMARY if summ else None, "ES0003", near, country_down)


class TestCauseRule(unittest.TestCase):
    def test_ae24_clock_not_synchronized_with_night_and_url(self):
        c = cause(summ=summary(clock_synchronized="False"))
        self.assertEqual((c["cause"], c["night"], c["url"]), ("clock", "2026-11-24", SUMMARY))

    def test_clock_written_as_no_is_a_bad_clock_and_yes_is_not(self):
        self.assertEqual(cause(summ=summary(clock_synchronized="no"))["cause"], "clock")
        self.assertEqual(cause(summ=summary(clock_synchronized="yes"))["cause"], "unknown")

    def test_no_summary_is_unknown(self):
        c = cause(summ=None)
        self.assertEqual(c["cause"], "unknown")
        self.assertEqual(c["url"], "https://globalmeteornetwork.org/weblog/ES/ES0003/latest/")

    def test_decommissioned_wins_over_a_bad_clock(self):
        self.assertEqual(cause("Decommissioned", summary(clock_synchronized="False"))["cause"], "decommissioned")

    def test_every_status_gives_a_cause(self):
        for st in STATUSES:
            for summ in (None, summary(), summary(clock_synchronized="False", total_fits="100")):
                self.assertIn(cause(st, summ)["cause"], gmn.CAUSES, st)

    def test_the_order_of_the_rule(self):
        self.assertEqual(cause("Upload failure", summary(clock_synchronized="False"))["cause"], "upload_failure")
        self.assertEqual(cause("Upload failure", country_down=True)["cause"], "server")
        self.assertEqual(cause("Cloudy weather", summary(total_fits="500"))["cause"], "partial_night")
        self.assertEqual(cause("Cloudy weather", summary())["cause"], "cloudy")
        self.assertEqual(cause("Check calibration", summary())["cause"], "old_calibration")
        self.assertEqual(cause("All ok", summary(dropped_frame_rate="99"))["cause"], "unknown")

    def test_quiet_nights_with_a_neighbour_seeing_meteors_is_no_detection_nz007p(self):
        c = gmn.cause({"status": "All ok", "prefix": "ES0003_20261124_172553_955501"}, summary(), SUMMARY, "ES0003", True, False, quiet=3)
        self.assertEqual(c["cause"], "no_detection")
        self.assertEqual(gmn.cause({"status": "All ok", "prefix": "x"}, summary(days_since_last_detection="4.1"), SUMMARY, "ES0003", True, False)["cause"], "no_detection")

    def test_quiet_nights_with_nobody_near_stay_cloudy_and_two_nights_are_not_enough(self):
        self.assertEqual(gmn.cause({"status": "Cloudy weather", "prefix": "x"}, summary(), SUMMARY, "ES0003", False, False, quiet=5)["cause"], "cloudy")
        self.assertEqual(gmn.cause({"status": "All ok", "prefix": "x"}, summary(), SUMMARY, "ES0003", True, False, quiet=2)["cause"], "unknown")
        self.assertEqual(gmn.cause({"status": "All ok", "prefix": "x"}, summary(total_fits="500"), SUMMARY, "ES0003", True, False, quiet=5)["cause"], "partial_night")

    def test_detected_keeps_only_nights_with_ten_or_more_detections(self):
        self.assertEqual(gmn.NEAR_DETECTIONS, 10)
        per_night = {("HR0024", "20261218"): 5, ("HR0025", "20261218"): 22, ("HR002V", "20261218"): 0}
        self.assertEqual(gmn.detected_nights(per_night), {("HR0025", "20261218")})

    def test_a_camera_that_never_detected_has_no_quiet_run(self):
        row = gmn.station_rows([], {("UK001Q", f"202612{d:02d}"): 0 for d in range(1, 9)}, {}, {}, "202612")[0]
        self.assertEqual((row["quiet_nights"], row["quiet_run"]), (0, []))

    def test_quiet_nights_count_the_trailing_run_of_zero_detections(self):
        per_night = {("NZ007P", f"202612{d:02d}"): n for d, n in zip(range(1, 9), (25, 0, 1, 5, 37, 0, 0, 0))}
        row = gmn.station_rows([], per_night, {}, {}, "202612")[0]
        self.assertEqual(row["quiet_nights"], 3)

    def test_cloudy_not_taken_when_the_camera_detected_meteors(self):
        self.assertNotEqual(cause("Cloudy weather", summary(detections_after_ml="12"))["cause"], "cloudy")

    def test_cloudy_not_taken_when_a_station_within_100_km_triangulated(self):
        self.assertNotEqual(cause("Cloudy weather", summary(), near=True)["cause"], "cloudy")

    def test_missing_from_the_country_page_is_no_data(self):
        self.assertEqual(cause(present=False)["cause"], "no_data")


class TestWeblogPage(unittest.TestCase):
    def test_reads_status_and_latest_night(self):
        html = block("ES0013", "All ok", "ES0013_20261201_172553_955501") + block("ES0002", "Decommissioned", "ES0002_20250610_203549_412015")
        got = gmn.read_status(html)
        self.assertEqual(got["ES0013"], {"status": "All ok", "prefix": "ES0013_20261201_172553_955501"})
        self.assertEqual(got["ES0002"]["status"], "Decommissioned")

    def test_summary_url_from_prefix(self):
        self.assertEqual(gmn.summary_url("ES0003_20261124_172553_955501"), SUMMARY)

    def test_country_down_counts_only_cameras_still_running(self):
        page = {"A": {"status": "Upload failure"}, "B": {"status": "Decommissioned"}}
        self.assertTrue(gmn.country_down(page))
        self.assertFalse(gmn.country_down({**page, "C": {"status": "All ok"}}))
        self.assertFalse(gmn.country_down({"B": {"status": "Decommissioned"}}))


def daily_line(tid, utc, stations, eol="\n\r"):
    f = [" x"] * 86
    f[0], f[2], f[-1] = tid, f" {utc} ", " " + ",".join(stations)
    return ";".join(f) + eol


def write_daily(src, rows, eol="\n\r"):
    d = src / "daily"
    d.mkdir(parents=True, exist_ok=True)
    lines = [l.replace("\n\r", eol) for l in header(NAMES)] + [daily_line(*r, eol=eol) for r in rows]
    (d / "traj_summary_yesterday.txt").write_text("".join(lines))


DAILY = [("20261124180000_a", "2026-11-24 18:00:00.100000", ["ES0001", "ES0002"]),
         ("20261124230000_b", "2026-11-24 23:00:00.000000", ["ES0001", "PT0001"]),
         ("20261125030000_c", "2026-11-25 03:30:00.500000", ["ES0001", "PT0001", "ES0002"])]


class TestDailyFile(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())

    def tearDown(self):
        shutil.rmtree(self.tmp)

    def test_crlf_and_lf_give_the_same_pairs_and_range(self):
        write_daily(self.tmp / "a", DAILY, "\n\r")
        write_daily(self.tmp / "b", DAILY, "\n")
        a = gmn.night_data(self.tmp / "a" / "daily" / "traj_summary_yesterday.txt")
        b = gmn.night_data(self.tmp / "b" / "daily" / "traj_summary_yesterday.txt")
        self.assertEqual(a, b)
        self.assertEqual((a["from"], a["to"]), ("2026-11-24T18:00:00", "2026-11-25T03:30:00"))
        self.assertEqual({(p["a"], p["b"]): p["meteors"] for p in a["pairs"]},
                         {("ES0001", "ES0002"): 2, ("ES0001", "PT0001"): 2, ("ES0002", "PT0001"): 1})


COORDS = {
    "ES0001": {"2026-01-01T00:00:00": {"lat": 40.0, "lon": -3.0, "ht": 600, "pointing": {"azim_center": 90.0, "alt_center": 40.0}}},
    "ES0002": {"2026-01-01T00:00:00": {"lat": 41.0, "lon": -3.5, "ht": 600, "pointing": {"azim_center": 180.0, "alt_center": 35.0}}},
    "ES0003": {"2026-01-01T00:00:00": {"lat": 40.3, "lon": -3.2, "ht": 600, "pointing": {"azim_center": 0.0, "alt_center": 35.0}}},
    "ES0004": {"2026-01-01T00:00:00": {"lat": 43.0, "lon": -8.0, "ht": 600, "pointing": {"azim_center": 0.0, "alt_center": 35.0}}},
    "ES0005": {"2026-01-01T00:00:00": {"lat": 37.0, "lon": -6.0, "ht": 600, "pointing": {"azim_center": 0.0, "alt_center": 35.0}}},
    "ES0006": {"2026-01-01T00:00:00": {"lat": 42.0, "lon": 2.0, "ht": 600, "pointing": {"azim_center": 0.0, "alt_center": 35.0}}},
    "PT0001": {"2026-01-01T00:00:00": {"lat": 39.0, "lon": -8.0, "ht": 100, "pointing": {"azim_center": 45.0, "alt_center": 30.0}}},
}
PREFIX = {c: f"{c}_20261124_172553_955501" for c in COORDS}


def night(code, day, n):
    return [code, f"{day}_180000_000000", day, n]


def make_partial(tmp):
    src = tmp / "raw"
    write_common(src, COORDS)
    (src / "country_dataset.json").write_text(json.dumps(["ES", "PT"]))
    write_month(src, "202610", [("20261001000000_a", ["ES0001", "PT0001"])],
                [("ES", "20261001", [night("ES0003", "20261001", 4), night("ES0005", "20261001", 6)])])
    write_month(src, "202611", [("20261101000000_a", ["ES0001", "ES0002"])], [
        ("ES", "20261110", [night("ES0003", "20261110", 9), night("ES0004", "20261110", 3), night("ES0005", "20261110", 2),
                            night("ES0001", "20261110", 5), night("ES0002", "20261110", 5)]),
        ("ES", "20261124", [night("ES0006", "20261124", 7), night("ES0001", "20261124", 4)]),
    ])
    status = src / "status"
    status.mkdir()
    (status / "ES.html").write_text(block("ES0003", "Cloudy weather", PREFIX["ES0003"]) + block("ES0004", "All ok", PREFIX["ES0004"])
                                    + block("ES0001", "All ok", PREFIX["ES0001"]))
    weblog = src / "weblog"
    weblog.mkdir()
    (weblog / f"{PREFIX['ES0004']}_observation_summary.json").write_text(json.dumps(summary(clock_synchronized="False", stationID="ES0004")))
    (weblog / f"{PREFIX['ES0003']}_observation_summary.json").write_text(json.dumps(summary()))
    write_daily(src, DAILY)
    base = tmp / "gmn.rl"
    r = build("202610", "--source", str(src), "--store", str(base))
    assert r.returncode == 0, r.stderr
    latest = tmp / "gmn-latest.rl"
    result = build("--partial", "--as-of", "2026-11-25T12:00:00", "--source", str(src), "--store", str(base), "--out", str(latest))
    return latest, result


class TestPartialBuild(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = Path(tempfile.mkdtemp())
        cls.latest, cls.result = make_partial(cls.tmp)

    @classmethod
    def tearDownClass(cls):
        shutil.rmtree(cls.tmp)

    def q(self, query):
        return cypher(self.latest, query)

    def stat(self, code):
        return self.q(f"MATCH (s:Station {{code:'{code}'}})-[t:STATS {{month:'202611'}}]->() RETURN t.status AS status, t.cause AS cause, t.cause_night AS night, t.cause_url AS url")[0]

    def test_the_load_goes_on_without_pt_page(self):
        self.assertEqual(self.result.returncode, 0, self.result.stderr)

    def test_ae24_clock_on_a_lonely_station(self):
        s = self.stat("ES0004")
        self.assertEqual((s["status"], s["cause"], s["night"]), ("running_no_partner", "clock", "2026-11-24"))
        self.assertTrue(s["url"].endswith(f"{PREFIX['ES0004']}_observation_summary.json"))

    def test_cloudy_ruled_out_by_a_neighbour_in_the_daily_file(self):
        self.assertEqual(self.stat("ES0003")["cause"], "unknown")

    def test_missing_from_the_weblog_is_no_data(self):
        self.assertEqual(self.stat("ES0005")["cause"], "no_data")

    def test_paired_station_gets_no_cause(self):
        self.assertIsNone(self.stat("ES0001")["cause"])

    def test_detections_only_in_the_last_nights_is_pending(self):
        self.assertEqual(self.stat("ES0006")["status"], "pending")

    def test_ae26_last_night_pairs_equal_the_file_and_new_is_marked(self):
        rows = self.q("MATCH (a:Station)-[s:SHARED_NIGHT]->(b:Station) RETURN a.code AS a, b.code AS b, s.meteors AS n, s.new AS new ORDER BY a, b")
        self.assertEqual([(r["a"], r["b"], r["n"], r["new"]) for r in rows],
                         [("ES0001", "ES0002", 2, True), ("ES0001", "PT0001", 2, False), ("ES0002", "PT0001", 1, True)])

    def test_night_base_names_the_month_new_is_against(self):
        m = self.q("MATCH (m:Month {id:'202611'}) RETURN m.night_base AS b")[0]
        self.assertEqual(m["b"], "202610")

    def test_label_names_both_utc_dates(self):
        m = self.q("MATCH (m:Month {id:'202611'}) RETURN m.night_from AS f, m.night_to AS t")[0]
        self.assertEqual((m["f"][:10], m["t"][:10]), ("2026-11-24", "2026-11-25"))

    def run_query(self, name, **params):
        from test_queries import run_file
        return run_file(QUERIES / f"{name}.cypher", store=self.latest, **params)

    def test_last_night_query(self):
        rows = self.run_query("last_night")
        self.assertEqual(len(rows), 3)
        self.assertEqual(rows[0]["night_from"][:10], "2026-11-24")
        self.assertEqual(sum(r["new"] for r in rows), 2)

    def test_lonely_cameras_and_take_down_return_the_cause(self):
        rows = {r["station"]: r for r in self.run_query("lonely_cameras", month="202611", country=None)}
        self.assertEqual(rows["ES0004"]["cause"], "clock")
        self.assertEqual(rows["ES0004"]["cause_url"][-5:], ".json")
        self.assertNotIn("ES0006", rows)
        t = self.run_query("take_down", station="ES0004", month="202611")[0]
        self.assertEqual((t["cause"], t["cause_night"]), ("clock", "2026-11-24"))

    def test_not_in_pipeline_listed_apart(self):
        rows = {r["station"]: r for r in self.run_query("lonely_cameras", month="202611", country=None)}
        self.assertTrue(rows["ES0005"]["not_in_pipeline"])
        self.assertFalse(rows["ES0004"]["not_in_pipeline"])


if __name__ == "__main__":
    if sys.argv[1:2] == ["--make"]:
        latest, result = make_partial(Path(sys.argv[2]))
        sys.exit(result.returncode or print(latest))
    unittest.main()
