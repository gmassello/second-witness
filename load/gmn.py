import calendar
import datetime
import json
import os
import re
import statistics
import sys
import time
import urllib.error
import urllib.request
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
from itertools import combinations
from pathlib import Path

import geometry

BASE = os.environ.get("GMN_BASE", "https://globalmeteornetwork.org")
HEADERS = {"User-Agent": "second-witness/0.1 (GMN network analysis)"}
COLUMNS = 86
COL_STATIONS = 85
COL_VGEO_SIGMA = 16
SAMPLE_IDS = 3
WORKERS = 4
SUFFIX = re.compile(r"_\d+$")
STATION = re.compile(r"[A-Z]{2}[0-9A-Z]{4}")
TRAJ_ID = re.compile(r"\d{14}_\w+")
MAX_SKIPPED = 0.05
SHOWERS = ("QUA", "LYR", "ETA", "SDA", "CAP", "PER", "KCG", "DRA", "ORI", "STA", "NTA", "LEO", "GEM", "URS")
SPEEDS = (20, 40, 60)
SIG_MIN = 20
NEAR_DETECTIONS = 10
NAMES = json.loads((Path(__file__).resolve().parent / "columns.json").read_text())
USED = {0: "Unique trajectory identifier", 2: "Beginning UTC Time", 4: "IAU code", 15: "Vgeo km/s", COL_VGEO_SIGMA: "+/- sigma", COL_STATIONS: "Participating stations"}


DAILY_URL = f"{BASE}/data/traj_summary_data/daily/traj_summary_yesterday.txt"
CAUSES = ("decommissioned", "server", "upload_failure", "clock", "partial_night", "no_detection", "cloudy", "old_calibration", "unknown", "no_data")
CLOUDY = ("Cloudy weather", "Cloudy night")
BLOCK = re.compile(r"</svg>\s*([A-Z0-9]+)</h2>(.*?)(?=</svg>\s*[A-Z0-9]+</h2>|\Z)", re.S)
STATUS = re.compile(r"Status:\s*([^<]+?)\s*</h3>")
LATEST = re.compile(r"/([A-Z0-9]+_\d{8}_\d{6}_\d+)_detected/\">[^<]*</a>\s*-\s*Latest night")


class LayoutError(Exception):
    pass


def headers_path(dest):
    return dest.with_name(dest.name + ".headers")


def saved_headers(dest):
    p = headers_path(dest)
    return json.loads(p.read_text()) if p.exists() else {}


def traj_url(month):
    return f"{BASE}/data/traj_summary_data/monthly/traj_summary_monthly_{month}.txt"


def last_modified(url):
    req = urllib.request.Request(url, headers=HEADERS, method="HEAD")
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.headers.get("Last-Modified")


def get(url, dest, force=False):
    if dest.exists() and dest.stat().st_size > 0 and not force:
        return True
    gone = dest.with_suffix(dest.suffix + ".404")
    if gone.exists() and not force:
        return False
    dest.parent.mkdir(parents=True, exist_ok=True)
    headers = dict(HEADERS)
    etag = saved_headers(dest).get("etag") if dest.exists() else None
    if etag:
        headers["If-None-Match"] = etag
    req = urllib.request.Request(url, headers=headers)
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=120) as r:
                tmp = dest.with_suffix(dest.suffix + ".part")
                tmp.write_bytes(r.read())
                tmp.replace(dest)
                headers_path(dest).write_text(json.dumps({"etag": r.headers.get("ETag"), "last_modified": r.headers.get("Last-Modified")}))
            return True
        except urllib.error.HTTPError as e:
            if e.code == 304:
                return True
            if e.code == 404:
                gone.touch()
                return False
            time.sleep(2 * (attempt + 1))
        except (urllib.error.URLError, TimeoutError, ConnectionError):
            time.sleep(2 * (attempt + 1))
    raise SystemExit(f"failed after 3 attempts: {url}")


def fetch(month, cache, fresh=False):
    year, mon = int(month[:4]), int(month[4:])
    traj = cache / month / f"traj_summary_monthly_{month}.txt"
    get(traj_url(month), traj, force=fresh)
    get(f"{BASE}/data/kml_fov/GMN_station_coordinates_public.json", cache / "GMN_station_coordinates_public.json", force=fresh)
    get(f"{BASE}/status/gmncountries2.json", cache / "gmncountries2.json")
    get(f"{BASE}/status/Rmsindexes/country_dataset.json", cache / "country_dataset.json")
    countries = json.loads((cache / "country_dataset.json").read_text())
    days = [f"{month}{d:02d}" for d in range(1, calendar.monthrange(year, mon)[1] + 1)]
    jobs = [(c, d) for c in countries for d in days]
    with ThreadPoolExecutor(max_workers=WORKERS) as pool:
        list(pool.map(lambda j: get(f"{BASE}/status/Rmsindexes/{j[0]}/{year}/{j[0]}_{j[1]}.json", cache / month / "index" / j[0] / f"{j[0]}_{j[1]}.json", force=fresh), jobs))


def read_status(html):
    out = {}
    for code, body in BLOCK.findall(html):
        st, night = STATUS.search(body), LATEST.search(body)
        out[code] = {"status": st.group(1) if st else None, "prefix": night.group(1) if night else None}
    return out


def country_down(page):
    live = [e["status"] for e in page.values() if e["status"] != "Decommissioned"]
    return bool(live) and all(st == "Upload failure" for st in live)


def summary_url(prefix):
    code = prefix.split("_")[0]
    return f"{BASE}/weblog/{code[:2]}/{code}/{prefix}_detected/{prefix}_observation_summary.json"


def cause(entry, summ, url, code, near, down, quiet=0, min_quiet=3):
    latest = f"{BASE}/weblog/{code[:2]}/{code}/latest/"
    if entry is None:
        return {"cause": "no_data", "night": None, "url": latest}
    st, summ = entry.get("status") or "", summ or {}
    prefix = entry.get("prefix") or ""
    night = (summ.get("start_time") or "")[:10] or (f"{d[:4]}-{d[4:6]}-{d[6:8]}" if (d := prefix.split("_")[1] if "_" in prefix else "") else None)
    fits, expected = parse_float(summ.get("total_fits") or ""), parse_float(summ.get("total_expected_fits") or "")
    detected = parse_float(summ.get("detections_after_ml") or "") or 0
    if st == "Decommissioned":
        c = "decommissioned"
    elif st == "Upload failure":
        c = "server" if down else "upload_failure"
    elif str(summ.get("clock_synchronized", "")).strip().lower() in ("false", "no"):
        c = "clock"
    elif fits is not None and expected and fits < expected / 2:
        c = "partial_night"
    elif near and not detected and max(quiet, parse_float(summ.get("days_since_last_detection") or "") or 0) >= min_quiet:
        c = "no_detection"
    elif st in CLOUDY and not detected and not near:
        c = "cloudy"
    elif st == "Check calibration":
        c = "old_calibration"
    else:
        c = "unknown"
    return {"cause": c, "night": night, "url": url or latest}


def quiet_get(url, dest, force=False):
    try:
        return get(url, dest, force=force)
    except SystemExit as e:
        print(f"warning: {e}", file=sys.stderr)
        return False


def fetch_status(cache):
    countries = json.loads((cache / "country_dataset.json").read_text())
    with ThreadPoolExecutor(max_workers=WORKERS) as pool:
        list(pool.map(lambda cc: quiet_get(f"{BASE}/weblog/{cc}/index.html", cache / "status" / f"{cc}.html", force=True), countries))


def read_statuses(cache):
    out = {}
    for f in sorted((cache / "status").glob("*.html")):
        page = read_status(f.read_text(encoding="utf-8", errors="replace"))
        down = country_down(page)
        out.update({code: {**e, "down": down} for code, e in page.items()})
    return out, {f.stem for f in (cache / "status").glob("*.html")}


def summary_path(cache, prefix):
    return cache / "weblog" / f"{prefix}_observation_summary.json"


def fetch_summaries(prefixes, cache):
    with ThreadPoolExecutor(max_workers=WORKERS) as pool:
        list(pool.map(lambda p: quiet_get(summary_url(p), summary_path(cache, p)), prefixes))


def read_summary(cache, prefix):
    p = summary_path(cache, prefix) if prefix else None
    try:
        return json.loads(p.read_text()) if p and p.exists() else None
    except json.JSONDecodeError:
        return None


def night_data(path):
    trajs = read_trajectories(path)
    with open(path, encoding="utf-8") as f:
        times = [c[2].strip() for c in (line.split(";") for line in f if not line.startswith("#") and line.strip()) if len(c) > 2 and c[2].strip()]
    iso = lambda t: t[:19].replace(" ", "T")
    return {"pairs": pairs(trajs), "stations": sorted({x for _, st, _ in trajs for x in st}),
            "from": iso(min(times)) if times else None, "to": iso(max(times)) if times else None}


def generated(path):
    with open(path, encoding="utf-8") as f:
        m = re.match(r"# Summary generated on (\d{4}-\d\d-\d\d) (\d\d:\d\d:\d\d)", f.readline())
    return f"{m.group(1)}T{m.group(2)}" if m else None


def header_names(rows):
    rows = [r[1:].rstrip("\n").split(";") for r in rows if ";" in r and not set(r[1:].replace(";", "").strip()) <= {"-"}]
    if len(rows) < 2:
        return None
    return [re.sub(r"\s+", " ", f"{a.strip()} {b.strip()}").strip() for a, b in zip(rows[0], rows[1])] if len(rows[0]) == len(rows[1]) else []


def check_header(path, names):
    if names is None:
        raise LayoutError(f"{path}: no column header")
    if len(names) != COLUMNS:
        raise LayoutError(f"{path}: header has {len(names)} columns, expected {COLUMNS}")
    for i, want in USED.items():
        if names[i] != want:
            raise LayoutError(f"{path}: column {i} is '{names[i]}', expected '{want}'")
    for i, (got, want) in enumerate(zip(names, NAMES)):
        if i not in USED and got != want:
            print(f"warning: {path}: column {i} is '{got}', expected '{want}'", file=sys.stderr)


def salvage(c):
    if abs(len(c) - COLUMNS) > 5 or not TRAJ_ID.fullmatch(c[0].strip()):
        return None
    try:
        n = int(c[-2])
    except ValueError:
        return None
    stations = tuple(sorted({SUFFIX.sub("", s.strip()) for s in c[-1].split(",") if s.strip()}))
    return stations if n >= 2 and len(stations) == n and all(STATION.fullmatch(s) for s in stations) else None


def read_trajectories(path):
    out, head, checked = [], [], False
    rows, skipped, salvaged, first_bad = 0, 0, 0, None
    with open(path, encoding="utf-8") as f:
        for line in f:
            if line.startswith("#"):
                head.append(line)
                continue
            if not line.strip():
                continue
            if not checked:
                check_header(path, header_names(head))
                checked = True
            rows += 1
            c = line.rstrip("\r\n").split(";")
            if len(c) == COLUMNS:
                stations = tuple(sorted({SUFFIX.sub("", s.strip()) for s in c[COL_STATIONS].split(",") if s.strip()}))
                out.append((c[0].strip(), stations, parse_float(c[COL_VGEO_SIGMA])))
                continue
            first_bad = first_bad or len(c)
            stations = salvage(c)
            if stations:
                salvaged += 1
                out.append((c[0].strip(), stations, None))
            else:
                skipped += 1
    if skipped > MAX_SKIPPED * rows:
        raise LayoutError(f"{path}: {skipped} of {rows} rows malformed (first: {first_bad} columns, expected {COLUMNS})")
    if skipped or salvaged:
        print(f"warning: {path}: {skipped} malformed rows skipped, {salvaged} salvaged", file=sys.stderr)
    return out


def signature(codes, speeds):
    shower = [0] * (len(SHOWERS) + 2)
    for code in codes:
        shower[0 if code == "..." else SHOWERS.index(code) + 1 if code in SHOWERS else -1] += 1
    speed = [0] * (len(SPEEDS) + 1)
    for v in speeds:
        speed[sum(v >= s for s in SPEEDS)] += 1
    share = lambda xs: [round(x / sum(xs), 3) if sum(xs) else 0.0 for x in xs]
    return share(shower) + share(speed)


def signatures(path):
    codes, speeds = defaultdict(list), defaultdict(list)
    with open(path, encoding="utf-8") as f:
        for line in f:
            c = line.split(";")
            if line.startswith("#") or len(c) != COLUMNS:
                continue
            v = parse_float(c[15])
            for s in {SUFFIX.sub("", x.strip()) for x in c[COL_STATIONS].split(",") if x.strip()}:
                codes[s].append(c[4].strip())
                if v is not None:
                    speeds[s].append(v)
    raw = {s: signature(codes[s], speeds[s]) for s in codes if len(codes[s]) >= SIG_MIN}
    mean = [sum(col) / len(raw) for col in zip(*raw.values())] if raw else []
    return {s: [round(x - m, 3) for x, m in zip(v, mean)] for s, v in raw.items()}


def detected_nights(per_night):
    return {(cam, night) for (cam, night), n in per_night.items() if n >= NEAR_DETECTIONS}


def parse_float(s):
    try:
        v = float(s)
    except ValueError:
        return None
    return v if v == v and abs(v) != float("inf") else None


def median_sigma(trajs, n):
    vals = sorted(v for _, st, v in trajs if len(st) == n and v is not None)
    return statistics.median(vals) if vals else None


def country_rows_stats(trajs):
    orbits, two, three = Counter(), Counter(), Counter()
    for _, st, _ in trajs:
        for c in {s[:2] for s in st}:
            orbits[c] += 1
            two[c] += len(st) == 2
            three[c] += len(st) == 3
    return {c: {"country": c, "orbits": orbits[c], "two_station_orbits": two[c], "three_station_orbits": three[c],
                "two_station_share": round(two[c] / orbits[c], 6)} for c in orbits}


def pairs(trajs):
    acc = {}
    for tid, stations, _ in trajs:
        for a, b in combinations(stations, 2):
            p = acc.setdefault((a, b), {"a": a, "b": b, "meteors": 0, "two_station": 0, "sample_ids": []})
            p["meteors"] += 1
            p["two_station"] += len(stations) == 2
            if len(p["sample_ids"]) < SAMPLE_IDS:
                p["sample_ids"].append(tid)
    return list(acc.values())


def read_index(month_dir):
    per_night, last = {}, {}
    for f in sorted((month_dir / "index").glob("*/*.json")):
        try:
            rows = json.loads(f.read_text())
        except json.JSONDecodeError:
            continue
        for cam, stamp, night, n in rows:
            per_night[cam, night] = max(per_night.get((cam, night), 0), int(n or 0))
            last[cam] = max(last.get(cam, ""), stamp)
    return per_night, last


def stamp_iso(stamp):
    d, t = stamp.split("_")[:2]
    return f"{d[:4]}-{d[4:6]}-{d[6:]}T{t[:2]}:{t[2:4]}:{t[4:6]}"


def at_or_before(history, cutoff):
    dates = sorted(d for d in history if d <= cutoff)
    return history[dates[-1]] if dates else None


def month_end(month):
    year, mon = int(month[:4]), int(month[4:])
    return f"{month[:4]}-{month[4:]}-{calendar.monthrange(year, mon)[1]:02d}T23:59:59"


def station_rows(trajs, per_night, last, coords, month, sigs=None):
    orbits, two, three, partners = Counter(), Counter(), Counter(), defaultdict(set)
    for _, stations, _ in trajs:
        for s in stations:
            orbits[s] += 1
            two[s] += len(stations) == 2
            three[s] += len(stations) == 3
            partners[s].update(x for x in stations if x != s)
    nights, detections, first, quiet = Counter(), Counter(), {}, defaultdict(list)
    for (cam, night), n in sorted(per_night.items()):
        quiet[cam] = [] if n else quiet[cam] + [night]
        nights[cam] += 1
        detections[cam] += n
        if n:
            first[cam] = min(first.get(cam, night), night)
    cutoff = month_end(month)
    rows = []
    for code in sorted(set(orbits) | set(nights)):
        e = at_or_before(coords.get(code, {}), cutoff) or {}
        p = e.get("pointing") or {}
        rows.append({
            "code": code,
            "country": code[:2],
            "lat": e.get("lat"),
            "lon": e.get("lon"),
            "nights": nights[code],
            "detections": detections[code],
            "orbits": orbits[code],
            "sig": (sigs or {}).get(code),
            "quiet_nights": len(quiet[code]) if detections[code] else 0,
            "quiet_run": quiet[code] if detections[code] else [],
            "two_station_orbits": two[code],
            "three_station_orbits": three[code],
            "partners": len(partners[code]),
            "az": p.get("azim_center"),
            "alt": p.get("alt_center"),
            "last_upload": stamp_iso(last[code]) if code in last else None,
            "aim_newer": max(coords.get(code, {}) or [""]) > cutoff,
            "first_night": first.get(code),
        })
    return rows


def country_rows(stations, names_file):
    names = {}
    if names_file.exists():
        names = {c["code"]: c["name"] for c in json.loads(names_file.read_text())}
    return [{"code": c, "name": names.get(c, c)} for c in sorted({s["country"] for s in stations})]


def month_data(month, cache):
    month_dir = cache / month
    traj_file = month_dir / f"traj_summary_monthly_{month}.txt"
    trajs = read_trajectories(traj_file)
    coords_file = cache / "GMN_station_coordinates_public.json"
    coords = json.loads(coords_file.read_text()) if coords_file.exists() else {}
    per_night, last = read_index(month_dir)
    stations = station_rows(trajs, per_night, last, coords, month, signatures(traj_file))
    cutoff = month_end(month)
    positions = {c: (e["lat"], e["lon"]) for c, h in coords.items() if (e := at_or_before(h, cutoff))}
    return {
        "stations": stations,
        "countries": country_rows(stations, cache / "gmncountries2.json"),
        "pairs": pairs(trajs),
        "positions": positions,
        "detected": detected_nights(per_night),
        "known": [{"code": c, "country": c[:2]} for c in sorted(coords)],
        "country_stats": country_rows_stats(trajs),
        "meta": {"sigma2_median": median_sigma(trajs, 2), "sigma3_median": median_sigma(trajs, 3), "generated": generated(traj_file)},
    }


def kml_path(cache, code):
    return cache / "kml" / f"{code}-100km.kml"


def fetch_fov(codes, cache, fresh=False):
    def one(code):
        try:
            return get(f"{BASE}/data/kml_fov/{code}-100km.kml", kml_path(cache, code), force=fresh)
        except SystemExit:
            return False
    with ThreadPoolExecutor(max_workers=WORKERS) as pool:
        return sum(pool.map(one, codes))


def read_fov(codes, cache):
    polys, dates = {}, {}
    for code in codes:
        f = kml_path(cache, code)
        if not f.exists() or f.stat().st_size == 0:
            continue
        poly = geometry.parse_kml(f.read_text(errors="replace"))
        if poly:
            polys[code] = poly
            dates[code] = datetime.datetime.fromtimestamp(f.stat().st_mtime, datetime.UTC).date().isoformat()
    return polys, dates


def window(last_month, n=12):
    y, m = int(last_month[:4]), int(last_month[4:])
    out = []
    for _ in range(n):
        out.append(f"{y:04d}{m:02d}")
        y, m = (y, m - 1) if m > 1 else (y - 1, 12)
    return sorted(out)


def self_check():
    t = [("a", ("A", "B"), 1.0), ("b", ("A", "B", "C"), 2.0), ("c", ("A", "B"), None)]
    assert median_sigma(t, 2) == 1.0 and median_sigma(t, 3) == 2.0
    assert country_rows_stats([("a", ("ES0001", "PT0001"), None), ("b", ("ES0001", "ES0002", "PT0002"), None)])["ES"]["three_station_orbits"] == 1
    assert parse_float(" nan") is None and parse_float("x") is None
    p = {(x["a"], x["b"]): x for x in pairs(t)}
    assert p["A", "B"]["meteors"] == 3 and p["A", "B"]["two_station"] == 2
    assert p["B", "C"]["sample_ids"] == ["b"]
    assert window("202610")[0] == "202511" and window("202610")[-1] == "202610"
    assert stamp_iso("20261002_180000_000000") == "2026-10-02T18:00:00"
    assert month_end("202602") == "2026-02-28T23:59:59"
    print("ok")


if __name__ == "__main__":
    self_check()
