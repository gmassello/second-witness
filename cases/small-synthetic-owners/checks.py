import json
import shutil
import subprocess
import sys
import tempfile
import time
from pathlib import Path

QUERIES = Path(__file__).resolve().parents[2] / "queries"
MONTH = "202611"


def run(store, name, **params):
    with tempfile.TemporaryDirectory() as tmp:
        copy = Path(tmp) / "q.rl"
        shutil.copy(store, copy)
        args = ["relate", "--database", str(copy), "--max-rows", "0", "--jsonl"]
        for k, v in params.items():
            args += ["--param", f"{k}={json.dumps(v)}"]
        r = subprocess.run(args + [(QUERIES / f"{name}.cypher").read_text()], capture_output=True, text=True)
    if r.returncode != 0 or '"error"' in r.stdout:
        raise AssertionError(f"{name}: {(r.stdout + r.stderr).strip()[:200]}")
    return [json.loads(line) for line in r.stdout.splitlines() if line.startswith("{")]


def expect(cond, message):
    if not cond:
        raise AssertionError(message)


def station(store, code):
    rows = run(store, "take_down", station=code, month=MONTH)
    expect(rows, f"{code} not found")
    return rows


def check_owner_with_unsynced_clock_sees_why(store):
    s = station(store, "ES0004")[0]
    expect(s["status"] == "running_no_partner", f"status {s['status']}")
    expect((s["cause"], s["cause_night"]) == ("clock", "2026-11-24"), f"cause {s['cause']} {s['cause_night']}")
    expect(s["cause_url"].endswith("_observation_summary.json"), f"url {s['cause_url']}")


def check_cloudy_is_not_claimed_when_a_neighbour_triangulated(store):
    s = station(store, "ES0003")[0]
    expect(s["cause"] == "unknown", f"cause {s['cause']}, want unknown, not cloudy")


def check_owner_without_a_weblog_page_sees_no_data(store):
    s = station(store, "ES0005")[0]
    expect(s["cause"] == "no_data" and s["cause_url"].endswith("/latest/"), f"{s['cause']} {s['cause_url']}")


def check_owner_sees_the_partner_that_depends_on_them(store):
    rows = station(store, "ES0001")
    pairs = {(r["partner"], r["effect"]) for r in rows}
    expect(("ES0002", "loses_only_partner") in pairs, f"partners {pairs}")
    expect(all(r["link"] and "stations=ES0001;" in r["link"] for r in rows), "each partner carries the meteor map link")


def check_last_night_lists_pairs_with_their_utc_range(store):
    rows = run(store, "last_night")
    expect(rows, "no pairs last night")
    expect(all(r["night_from"] and r["night_to"] for r in rows), "UTC range missing")


CHECKS = [
    check_owner_with_unsynced_clock_sees_why,
    check_cloudy_is_not_claimed_when_a_neighbour_triangulated,
    check_owner_without_a_weblog_page_sees_no_data,
    check_owner_sees_the_partner_that_depends_on_them,
    check_last_night_lists_pairs_with_their_utc_range,
]


def main():
    if len(sys.argv) != 2:
        print("usage: python3 checks.py <store.rl>   (build it with: python3 tests/test_cause.py --make <dir>)", file=sys.stderr)
        return 2
    store = sys.argv[1]
    started = time.monotonic()
    results = []
    for check in CHECKS:
        try:
            expect(Path(store).is_file(), f"no store at {store}")
            check(store)
            results.append((check.__name__, None))
        except Exception as exc:
            results.append((check.__name__, f"{type(exc).__name__}: {exc}"))
    failed = [r for r in results if r[1]]
    print(f"checks: {len(results) - len(failed)} passed, {len(failed)} failed, {time.monotonic() - started:.1f}s, {store}")
    for name, error in results:
        print(f"{'FAIL' if error else 'ok  '} {name}" + (f" — {error}" if error else ""))
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
