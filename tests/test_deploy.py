import datetime
import http.server
import json
import os
import sys
import tempfile
import threading
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "load"))
sys.path.insert(0, str(Path(__file__).resolve().parent))
import build
import gmn
from test_load import build as run_build, write_common, write_month

WORKFLOWS = ROOT / ".github" / "workflows"


class Gmn(http.server.BaseHTTPRequestHandler):
    etag = '"v1"'
    modified = "Sat, 31 Oct 2026 23:00:00 GMT"
    full = 0
    conditional = []

    def do_GET(self):
        Gmn.conditional.append(self.headers.get("If-None-Match"))
        if self.headers.get("If-None-Match") == Gmn.etag:
            self.send_response(304)
            self.end_headers()
            return
        Gmn.full += 1
        body = b"# header\n"
        self.send_response(200)
        self.send_header("ETag", Gmn.etag)
        self.send_header("Last-Modified", Gmn.modified)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_HEAD(self):
        self.send_response(200)
        self.send_header("Last-Modified", Gmn.modified)
        self.end_headers()

    def log_message(self, *a):
        pass


class TestConditionalDownload(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = http.server.HTTPServer(("127.0.0.1", 0), Gmn)
        threading.Thread(target=cls.server.serve_forever, daemon=True).start()
        cls.url = f"http://127.0.0.1:{cls.server.server_port}/traj.txt"

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()

    def test_unchanged_etag_downloads_nothing(self):
        with tempfile.TemporaryDirectory() as d:
            dest = Path(d) / "traj.txt"
            Gmn.full, Gmn.conditional = 0, []
            self.assertTrue(gmn.get(self.url, dest, force=True))
            mtime = dest.stat().st_mtime_ns
            self.assertTrue(gmn.get(self.url, dest, force=True))
            self.assertEqual(Gmn.full, 1)
            self.assertEqual(Gmn.conditional, [None, '"v1"'])
            self.assertEqual(dest.stat().st_mtime_ns, mtime)
            self.assertEqual(gmn.saved_headers(dest)["last_modified"], Gmn.modified)

    def test_last_modified_comes_from_a_head_request(self):
        self.assertEqual(gmn.last_modified(self.url), Gmn.modified)


class TestMonthly(unittest.TestCase):
    manifest = {"latest": "store-202610", "releases": [{"tag": "store-202610", "months": ["202609", "202610"],
                                                       "last_modified": {"202609": "A", "202610": "B"}}]}
    same = {"202609": "A", "202610": "B"}

    def test_before_day_15_the_previous_month_is_not_released(self):
        self.assertIsNone(build.plan_monthly("2026-12-14", self.manifest, self.same))

    def test_from_day_15_the_previous_month_is_released(self):
        self.assertEqual(build.plan_monthly("2026-12-15", self.manifest, self.same), ("202611", []))

    def test_a_released_month_is_not_released_again(self):
        self.assertIsNone(build.plan_monthly("2026-11-20", self.manifest, self.same))

    def test_a_changed_closed_month_rebuilds_and_replaces_the_latest_release(self):
        self.assertEqual(build.plan_monthly("2026-11-20", self.manifest, {"202609": "C", "202610": "B"}), ("202610", ["202609"]))

    def test_release_records_last_modified_per_month(self):
        with tempfile.TemporaryDirectory() as d:
            d = Path(d)
            src, store = d / "raw", d / "gmn.rl"
            write_common(src, {})
            write_month(src, "202610", [("20261001000000_a", ["ES0001", "ES0002"])])
            (src / "202610" / "traj_summary_monthly_202610.txt.headers").write_text(json.dumps({"etag": '"x"', "last_modified": "B"}))
            self.assertEqual(run_build("202610", "--source", str(src), "--store", str(store)).returncode, 0)
            fake = d / "gh"
            fake.write_text("#!/bin/sh\n[ \"$2\" = view ] && exit 1\nexit 0\n")
            fake.chmod(0o755)
            manifest = d / "months.json"
            r = run_build("--release", "202610", "--store", str(store), "--manifest", str(manifest), "--source", str(src),
                          env=dict(os.environ, GH_BIN=str(fake)))
            self.assertEqual(r.returncode, 0, r.stderr)
            self.assertEqual(json.loads(manifest.read_text())["releases"][0]["last_modified"], {"202610": "B"})


NOW = datetime.datetime(2026, 11, 28, 15, 0)
PAGE = "<html><head><title>Second Witness</title></head></html>"
RL = b"MDBCLB01" + b"\0" * 8


def stats(as_of="2026-11-28", generated="2026-11-28T13:44:12"):
    return {"months": [{"id": "202610", "partial": False}, {"id": "202611", "partial": True, "as_of": as_of, "generated": generated}]}


class TestGenerated(unittest.TestCase):
    def read(self, first):
        with tempfile.TemporaryDirectory() as d:
            p = Path(d) / "traj.txt"
            p.write_text(first + "#  Unique trajectory; header\n20261101000003_02hHw; 2461345.5\n")
            return gmn.generated(p)

    def test_reads_the_summary_line_with_and_without_offset(self):
        self.assertEqual(self.read("# Summary generated on 2026-11-28 13:44:12.855526+00:00 UTC\n"), "2026-11-28T13:44:12")
        self.assertEqual(self.read("# Summary generated on 2026-11-28 13:44:12.855526 UTC\n"), "2026-11-28T13:44:12")

    def test_no_summary_line_is_none(self):
        self.assertIsNone(self.read(""))


class TestLiveProblems(unittest.TestCase):
    heads = {"https://x/gmn.rl": RL, "https://r/gmn.rl": RL}

    def test_everything_fresh_is_no_problem(self):
        self.assertEqual(build.live_problems(PAGE, self.heads, stats(), NOW), [])

    def test_a_404_page_or_a_store_without_the_bundle_is_named(self):
        p = build.live_problems("<h1>404</h1>", {**self.heads, "https://r/gmn.rl": b"<html>No"}, stats(), NOW)
        self.assertEqual(len(p), 2)
        self.assertIn("https://r/gmn.rl", p[1])

    def test_an_old_as_of_is_a_problem(self):
        self.assertTrue(any("as_of" in x for x in build.live_problems(PAGE, self.heads, stats(as_of="2026-11-25"), NOW)))

    def test_gmn_that_stopped_updating_is_a_problem(self):
        p = build.live_problems(PAGE, self.heads, stats(generated="2026-11-25T06:00:00"), NOW)
        self.assertTrue(any("GMN stopped updating" in x for x in p), p)

    def test_no_partial_month_is_a_problem(self):
        s = {"months": [{"id": "202610", "partial": False}]}
        self.assertTrue(build.live_problems(PAGE, self.heads, s, NOW))


class TestCheckLive(unittest.TestCase):
    def serve(self, d):
        handler = lambda *a, **k: http.server.SimpleHTTPRequestHandler(*a, directory=d, **k)
        server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
        server.RequestHandlerClass.log_message = lambda *a: None
        threading.Thread(target=server.serve_forever, daemon=True).start()
        self.addCleanup(server.shutdown)
        return f"http://127.0.0.1:{server.server_port}/"

    def run_check(self, s):
        with tempfile.TemporaryDirectory() as d:
            (Path(d) / "data").mkdir()
            (Path(d) / "index.html").write_text(PAGE)
            (Path(d) / "gmn.rl").write_bytes(RL)
            (Path(d) / "gmn-latest.rl").write_bytes(RL)
            (Path(d) / "data" / "stats.json").write_text(json.dumps(s))
            base = self.serve(d)
            return run_build("--check-live", base, "--release-url", base + "gmn.rl", "--now", NOW.isoformat())

    def test_fresh_site_exits_zero(self):
        r = self.run_check(stats())
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)

    def test_stale_site_exits_non_zero_naming_the_problem(self):
        r = self.run_check(stats(generated="2026-11-20T00:00:00"))
        self.assertNotEqual(r.returncode, 0)
        self.assertIn("GMN stopped updating", r.stdout + r.stderr)


class TestWorkflows(unittest.TestCase):
    def test_ci_runs_the_gate_on_push_with_pinned_relate(self):
        y = (WORKFLOWS / "ci.yml").read_text()
        for s in ("push:", "python3 -m unittest discover -s tests && node --test", "v1.2.0", "sha256sum -c", "relate-db==1.2.0"):
            self.assertIn(s, y)

    def test_uptime_runs_every_6_hours_with_the_live_check(self):
        y = (WORKFLOWS / "uptime.yml").read_text()
        for s in ("schedule:", "*/6", "workflow_dispatch:", "load/build.py --check-live"):
            self.assertIn(s, y)

    def test_pages_publishes_on_push_and_daily_with_a_content_check(self):
        y = (WORKFLOWS / "pages.yml").read_text()
        for s in ("push:", "schedule:", "load/build.py --partial", "load/export.py", "site/gmn.rl", "site/gmn-latest.rl",
                  "<title>Second Witness</title>", "data/stats.json", "actions/deploy-pages", "v1.2.0", "cp -R queries site/queries"):
            self.assertIn(s, y)

    def test_pages_runs_twice_a_day_so_one_late_run_does_not_age_the_data_past_2_days(self):
        self.assertIn('cron: "23 6,18 * * *"', (WORKFLOWS / "pages.yml").read_text())

    def test_monthly_releases_with_write_permission(self):
        y = (WORKFLOWS / "monthly.yml").read_text()
        for s in ("schedule:", "workflow_dispatch:", "contents: write", "load/build.py --monthly", "data/months.json"):
            self.assertIn(s, y)


if __name__ == "__main__":
    unittest.main()
