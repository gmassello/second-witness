import json
import shutil
import subprocess
import sys
import tempfile
import time
from pathlib import Path

QUERIES = Path(__file__).resolve().parents[2] / "queries"
OWNERS = ["ES001G", "ES000C", "HU000B", "NZ002C", "JP0001"]


def relate(store, query, **params):
    with tempfile.TemporaryDirectory() as tmp:
        copy = Path(tmp) / "q.rl"
        shutil.copy(store, copy)
        args = ["relate", "--database", str(copy), "--max-rows", "0", "--jsonl"]
        for k, v in params.items():
            args += ["--param", f"{k}={json.dumps(v)}"]
        r = subprocess.run(args + [query], capture_output=True, text=True)
    if r.returncode != 0 or '"error"' in r.stdout:
        raise AssertionError((r.stdout + r.stderr).strip()[:200])
    return [json.loads(line) for line in r.stdout.splitlines() if line.startswith("{")]


def run(store, name, **params):
    return relate(store, (QUERIES / f"{name}.cypher").read_text(), **params)


def expect(cond, message):
    if not cond:
        raise AssertionError(message)


def closed(store):
    months = [r["id"] for r in relate(store, "MATCH (m:Month) WHERE NOT coalesce(m.partial, false) RETURN m.id AS id ORDER BY id")]
    expect(len(months) >= 12, f"{len(months)} closed months, want 12")
    return months


def check_every_owner_history_spans_twelve_months(store):
    months = closed(store)[-12:]
    for code in OWNERS:
        got = {r["month"] for r in run(store, "station_history", station=code)}
        expect(set(months) <= got, f"{code} history misses {sorted(set(months) - got)}")


def check_owner_partner_counts_agree_across_views(store):
    month = closed(store)[-1]
    for code in OWNERS:
        down = [r for r in run(store, "take_down", station=code, month=month) if r["partner"]]
        hist = {r["month"]: r for r in run(store, "station_history", station=code)}[month]
        on_map = run(store, "partner_map", station=code, month=month)
        expect(len(down) == hist["partner_count"] == len(on_map), f"{code} {month}: take-down {len(down)}, history {hist['partner_count']}, map {len(on_map)}")


def check_status_matches_shared_meteors_for_every_camera(store):
    month = closed(store)[-1]
    rows = relate(store, "MATCH (s:Station)-[t:STATS {month: $month}]->() OPTIONAL MATCH (s)-[e:SHARED {month: $month}]-() "
                         "WITH t, count(e) AS n WHERE (t.status = 'paired') <> (n > 0) RETURN count(*) AS bad", month=month)
    expect(rows[0]["bad"] == 0, f"{rows[0]['bad']} cameras whose status disagrees with their shared meteors in {month}")


def check_october_rows_hold_in_the_twelve_month_store(store):
    o = {r["month"]: r for r in run(store, "station_history", station="ES000C")}.get("202610") or {}
    expect((o.get("nights"), o.get("detections"), o.get("orbits")) == (31, 1797, 0), f"ES000C October {o}")


def check_ae39_a_turn_candidate_that_was_a_partner_says_when(store):
    rows = {r["other"]: r for r in run(store, "could_turn", station="BR000R", month="202610")}
    got = (rows.get("BR001W", {}).get("paired_month"), rows.get("BR001W", {}).get("paired_meteors"))
    expect(got == ("202609", 10), f"BR000R toward BR001W: {got}")


CHECKS = [
    check_every_owner_history_spans_twelve_months,
    check_owner_partner_counts_agree_across_views,
    check_status_matches_shared_meteors_for_every_camera,
    check_october_rows_hold_in_the_twelve_month_store,
    check_ae39_a_turn_candidate_that_was_a_partner_says_when,
]


def main():
    if len(sys.argv) != 2:
        print("usage: python3 checks.py <store.rl>   (the released 12-month store: store/gmn.rl)", file=sys.stderr)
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
