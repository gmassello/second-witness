import json
import shutil
import subprocess
import sys
import tempfile
import time
from pathlib import Path

QUERIES = Path(__file__).resolve().parents[2] / "queries"
MONTH = "202610"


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


def partners(store, code):
    return [r for r in run(store, "take_down", station=code, month=MONTH) if r["partner"]]


def check_lonely_owner_sees_their_camera_runs_with_no_partner(store):
    s = run(store, "take_down", station="ES000C", month=MONTH)[0]
    expect((s["status"], s["nights"], s["detections"], s["partner"]) == ("running_no_partner", 31, 1797, None),
           f"got {s['status']} {s['nights']} {s['detections']} {s['partner']}")


def check_lonely_owner_gets_cameras_that_could_turn(store):
    rows = run(store, "could_turn", station="ES000C", month=MONTH)
    expect(rows, "no camera could turn for ES000C")
    expect(all(r["estimate"] and r["az"] is not None and r["other_az"] is not None for r in rows), "aim or estimate mark missing")


def check_owner_sees_partners_and_who_confirms_alone(store):
    rows = partners(store, "ES001G")
    expect(len(rows) == 2 and rows[0]["solo_partners"] == 1, f"{len(rows)} partners, {rows[0]['solo_partners'] if rows else None} confirm alone")


def check_owner_map_draws_the_partner_with_distance_and_bearing(store):
    rows = {r["partner"]: r for r in run(store, "partner_map", station="ES001G", month=MONTH)}
    p = rows.get("ES0013") or {}
    expect((p.get("meteors"), p.get("km"), p.get("bearing")) == (144, 283.0, 39.0), f"ES0013 {p}")
    expect(len(rows) == len(partners(store, "ES001G")), "map partners differ from the take-down")


def check_owner_is_told_to_talk_to_the_partner_that_confirms_alone(store):
    rows = run(store, "talk_to", station="ES001G", month=MONTH)
    only = [r for r in rows if r["other"] == "ES0013"]
    expect(only and only[0]["reason"] == "only_partner" and only[0]["n"] == 137, f"ES0013 rows {only}")


def check_owner_sees_what_depends_on_their_camera(store):
    rows = partners(store, "HU000B")
    expect(rows and rows[0]["orbits_lost"] == 899, f"orbits lost {rows[0]['orbits_lost'] if rows else None}")
    expect(all(r["sample_ids"] for r in rows), "a partner without trajectory IDs")


def check_owner_history_has_the_month(store):
    rows = {r["month"]: r for r in run(store, "station_history", station="ES000C")}
    o = rows.get(MONTH) or {}
    expect((o.get("nights"), o.get("detections"), o.get("orbits")) == (31, 1797, 0), f"October row {o}")


CHECKS = [
    check_lonely_owner_sees_their_camera_runs_with_no_partner,
    check_lonely_owner_gets_cameras_that_could_turn,
    check_owner_sees_partners_and_who_confirms_alone,
    check_owner_map_draws_the_partner_with_distance_and_bearing,
    check_owner_is_told_to_talk_to_the_partner_that_confirms_alone,
    check_owner_sees_what_depends_on_their_camera,
    check_owner_history_has_the_month,
]


def main():
    if len(sys.argv) != 2:
        print("usage: python3 checks.py <store.rl>   (the committed fixture: store/gmn-202610.rl)", file=sys.stderr)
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
