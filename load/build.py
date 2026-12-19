import argparse
import datetime
import json
import os
import shutil
import subprocess
import sys
import tempfile
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import geometry
import gmn
import graph

ROOT = Path(__file__).resolve().parent.parent
REPO = "gmassello/second-witness"
RELEASE_DAY = 2
RELEASE_URL = f"https://github.com/{REPO}/releases/latest/download/gmn.rl"
RL_MAGIC = b"MDBCLB01"
TITLE = "<title>Second Witness</title>"
MAX_AGE = datetime.timedelta(days=2)
BATCH = 1000

MONTH = ("MERGE (m:Month {id: $meta.month}) SET m.partial = $meta.partial, m.as_of = $meta.as_of, "
         "m.sigma2_median = $meta.sigma2_median, m.sigma3_median = $meta.sigma3_median, m.generated = $meta.generated, "
         "m.night_from = $meta.night_from, m.night_to = $meta.night_to, m.night_base = $meta.night_base")
DROP_COUNTRY_STATS = "MATCH (:Country)-[t:STATS]->(:Month {id: $meta.month}) DELETE t"
KNOWN = ("UNWIND $known[{i}..{j}] AS r MERGE (s:Station {{code: r.code}}) "
         "WITH s, r WHERE s.country IS NULL SET s.country = r.country")
COUNTRY_STATS = ("UNWIND $country_stats AS r MERGE (c:Country {code: r.country}) WITH c, r MATCH (m:Month {id: $meta.month}) "
                 "CREATE (c)-[:STATS {month: $meta.month, orbits: r.orbits, two_station_orbits: r.two_station_orbits, "
                 "three_station_orbits: r.three_station_orbits, two_station_share: r.two_station_share, running_no_partner: r.running_no_partner, islands: r.islands}]->(m)")
LINK = [s.strip() for s in (ROOT / "site" / "cypher" / "link.cypher").read_text().split(";") if s.strip()]
INDEXES = [s.strip() for s in (ROOT / "site" / "cypher" / "indexes.cypher").read_text().split(";") if s.strip()]
DROP_SHARED = "MATCH (:Station)-[s:SHARED {month: $meta.month}]->(:Station) DELETE s"
DROP_STATS = "MATCH (:Station)-[t:STATS]->(:Month {id: $meta.month}) DELETE t"
DROP_COULD = "MATCH (:Station)-[c:COULD_PAIR {month: $meta.month}]->(:Station) DELETE c"
DROP_NEAREST = "MATCH (:Station)-[n:NEAREST_ISLAND {month: $meta.month}]->(:Station) DELETE n"
COUNTRIES = "UNWIND $countries AS c MERGE (x:Country {code: c.code}) SET x.name = c.name"
STATIONS = ("UNWIND $stations[{i}..{j}] AS r MERGE (s:Station {{code: r.code}}) SET s.country = r.country "
            "WITH s, r WHERE s.pos_month IS NULL OR s.pos_month <= $meta.month "
            "SET s.lat = r.lat, s.lon = r.lon, s.site = r.site, s.pos_month = $meta.month")
FOV = ("UNWIND $fov[{i}..{j}] AS r MATCH (s:Station {{code: r.code}}) "
       "SET s.fov100 = r.poly, s.fov100_date = r.date")
STATS = ("UNWIND $stations[{i}..{j}] AS r MATCH (s:Station {{code: r.code}}), (m:Month {{id: $meta.month}}) "
         "CREATE (s)-[:STATS {{month: $meta.month, nights: r.nights, detections: r.detections, orbits: r.orbits, "
         "two_station_orbits: r.two_station_orbits, three_station_orbits: r.three_station_orbits, partners: r.partners, sig: r.sig, quiet_nights: r.quiet_nights, az: r.az, alt: r.alt, last_upload: r.last_upload, "
         "island: r.island, cut_off: r.cut_off, status: r.status, change: r.change, lost: r.lost, upload: r.upload, solo_partners: r.solo_partners, "
         "cause: r.cause, cause_night: r.cause_night, cause_url: r.cause_url}}]->(m)")
SHARED = ("UNWIND $pairs[{i}..{j}] AS r MATCH (a:Station {{code: r.a}}), (b:Station {{code: r.b}}) "
          "CREATE (a)-[:SHARED {{month: $meta.month, meteors: r.meteors, two_station: r.two_station, sample_ids: r.sample_ids}}]->(b)")
COULD = ("UNWIND $could[{i}..{j}] AS r MATCH (a:Station {{code: r.a}}), (b:Station {{code: r.b}}) "
         "CREATE (a)-[:COULD_PAIR {{month: $meta.month, turn_deg: r.turn_deg, to_az: r.to_az, km: r.km, km2: r.km2, km2_45: r.km2_45, km2_90: r.km2_90, "
         "estimate: true, fov_date: r.fov_date, aim_changed: r.aim_changed}}]->(b)")
NEAREST = ("UNWIND $nearest AS r MATCH (a:Station {code: r.a}), (b:Station {code: r.b}) "
           "CREATE (a)-[:NEAREST_ISLAND {month: $meta.month, km: r.km}]->(b)")
DROP_NIGHT = "MATCH (:Station)-[s:SHARED_NIGHT {month: $meta.month}]->(:Station) DELETE s"
NIGHT = ("UNWIND $night[{i}..{j}] AS r MATCH (a:Station {{code: r.a}}), (b:Station {{code: r.b}}) "
         "CREATE (a)-[:SHARED_NIGHT {{month: $meta.month, meteors: r.meteors, two_station: r.two_station, new: r.new}}]->(b)")
CAUSE_UPLOADS = ("late", "dark", "silent")
NEAR_KM = 100
NO_DETECTION_NIGHTS = 3
PREV = "MATCH (a:Station)-[s:SHARED {{month: '{month}'}}]->(b:Station) RETURN a.code AS a, b.code AS b, s.meteors AS meteors"


def batched(template, n):
    return [template.format(i=i, j=i + BATCH) for i in range(0, n, BATCH)]


def run(store, statements, params):
    with tempfile.TemporaryDirectory() as d:
        args = ["relate", "query", "--database", str(store), "--jsonl"]
        for name, value in params.items():
            f = Path(d) / f"{name}.json"
            f.write_text(json.dumps(value))
            args += ["--fetch-params", f"{name}={f}"]
        r = subprocess.run(args, input=";\n".join(statements) + ";\n", capture_output=True, text=True)
    if r.returncode != 0 or "error" in r.stdout.lower() or "error" in r.stderr.lower():
        raise SystemExit(f"relate failed on {store}:\n{r.stderr or r.stdout}")
    return r.stdout


def write_month(store, month, data, partial=False, as_of=None):
    meta = {"month": month, "partial": partial, "as_of": as_of, "night_from": None, "night_to": None, "night_base": None, **data["meta"]}
    data.setdefault("night", [])
    for s in data["stations"]:
        for k in ("cause", "cause_night", "cause_url"):
            s.setdefault(k, None)
    statements = [MONTH, DROP_SHARED, DROP_STATS, DROP_COULD, DROP_NEAREST, DROP_NIGHT, DROP_COUNTRY_STATS, COUNTRIES]
    statements += batched(KNOWN, len(data["known"]))
    statements += batched(STATIONS, len(data["stations"]))
    statements += batched(FOV, len(data["fov"]))
    statements += batched(STATS, len(data["stations"]))
    statements += batched(SHARED, len(data["pairs"]))
    statements += batched(COULD, len(data["could"]))
    statements += batched(NIGHT, len(data["night"]))
    statements += [NEAREST, COUNTRY_STATS] + INDEXES
    keys = ("countries", "known", "stations", "pairs", "fov", "could", "nearest", "country_stats", "night")
    run(store, statements, {"meta": meta, **{k: data[k] for k in keys}})


def months_in(store):
    out = subprocess.run(["relate", "--database", str(store), "--max-rows", "0", "--jsonl", "MATCH (m:Month) RETURN m.id AS id ORDER BY id"],
                         capture_output=True, text=True, check=True).stdout
    return [json.loads(line)["id"] for line in out.splitlines() if line.startswith("{")]


def previous(month):
    y, m = int(month[:4]), int(month[4:])
    return f"{y - 1:04d}12" if m == 1 else f"{y:04d}{m - 1:02d}"


def store_pairs(store, month):
    out = subprocess.run(["relate", "--database", str(store), "--max-rows", "0", "--jsonl", PREV.format(month=month)],
                         capture_output=True, text=True, check=True).stdout
    return [json.loads(line) for line in out.splitlines() if line.startswith("{")]


def prev_pairs(month, data, store, cache):
    prev = previous(month)
    if prev in data:
        return data[prev]["pairs"]
    if store.exists() and prev in months_in(store):
        return store_pairs(store, prev)
    traj = cache / prev / f"traj_summary_monthly_{prev}.txt"
    return gmn.pairs(gmn.read_trajectories(traj)) if traj.exists() else None


def enrich(month, data, store, cache, offline, now, fresh_fov):
    d = data[month]
    graph.annotate(d, prev_pairs(month, data, store, cache), d.pop("positions"), now)
    partners = graph.adjacency(d["pairs"])
    need = geometry.fov_needed(d["stations"], partners)
    if not offline:
        gmn.fetch_fov(need, cache, fresh=fresh_fov)
    polys, dates = gmn.read_fov(need, cache)
    d["fov"] = [{"code": c, "poly": [v for pt in polys[c] for v in pt], "date": dates[c]} for c in sorted(polys)]
    d["could"] = geometry.could_pair(d["stations"], polys, dates, partners)


def last_night(month, data, store, cache, offline):
    d = data[month]
    daily = cache / "daily" / "traj_summary_yesterday.txt"
    if not offline:
        gmn.quiet_get(gmn.DAILY_URL, daily, force=True)
        gmn.fetch_status(cache)
    try:
        night = gmn.night_data(daily) if daily.exists() else None
    except gmn.LayoutError as e:
        print(f"warning: last night skipped: {e}", file=sys.stderr)
        night = None
    if night:
        base, before = previous(month), prev_pairs(month, data, store, cache)
        older = [m for m in months_in(store) if m < month] if before is None and store.exists() else []
        if older:
            base, before = older[-1], store_pairs(store, older[-1])
        seen = {(p["a"], p["b"]) for p in before or []}
        d["night"] = [{**p, "new": (p["a"], p["b"]) not in seen} for p in night["pairs"]]
        d["meta"].update(night_from=night["from"], night_to=night["to"], night_base=base if before is not None else None)
    statuses, pages = gmn.read_statuses(cache) if (cache / "status").exists() else ({}, set())
    stations = {s["code"]: s for s in d["stations"]}
    seen = [stations[c] for c in (night["stations"] if night else []) if c in stations and stations[c]["lat"] is not None]
    todo = [s for s in d["stations"] if s["status"] == "running_no_partner" or s.get("upload") in CAUSE_UPLOADS or s.get("quiet_nights", 0) >= NO_DETECTION_NIGHTS]
    if not offline:
        gmn.fetch_summaries([p for s in todo if (p := statuses.get(s["code"], {}).get("prefix"))], cache)
    for s in todo:
        entry = statuses.get(s["code"]) or (None if s["country"] in pages else {"status": None, "prefix": None})
        prefix = (entry or {}).get("prefix")
        summ = gmn.read_summary(cache, prefix)
        near = s["lat"] is not None and any(n["code"] != s["code"] and graph.haversine_km((s["lat"], s["lon"]), (n["lat"], n["lon"])) <= NEAR_KM for n in seen)
        if s.get("quiet_nights", 0) >= NO_DETECTION_NIGHTS:
            near = s["lat"] is not None and all(any(n["code"] != s["code"] and (n["code"], night) in d["detected"] and graph.haversine_km((s["lat"], s["lon"]), (n["lat"], n["lon"])) <= NEAR_KM
                                                    for n in d["stations"] if n["lat"] is not None) for night in s["quiet_run"])
        c = gmn.cause(entry, summ, gmn.summary_url(prefix) if summ else None, s["code"], near, (entry or {}).get("down"), s.get("quiet_nights", 0), NO_DETECTION_NIGHTS)
        s.update(cause=c["cause"], cause_night=c["night"], cause_url=c["url"])


def load(store, months, cache, offline, fresh_store=False, partial_as_of=None, base=None, refresh=()):
    data = {}
    for month in months:
        if not offline:
            gmn.fetch(month, cache, fresh=partial_as_of is not None or month in refresh)
        if not (cache / month / f"traj_summary_monthly_{month}.txt").exists():
            raise SystemExit(f"stopped before writing: {month}: no trajectory file at GMN")
        try:
            data[month] = gmn.month_data(month, cache)
        except gmn.LayoutError as e:
            raise SystemExit(f"stopped before writing: {e}")
    store.parent.mkdir(parents=True, exist_ok=True)
    tmp = store.with_name(store.name + ".tmp.rl")
    tmp.unlink(missing_ok=True)
    source = base or store
    if source.exists() and not fresh_store:
        shutil.copyfile(source, tmp)
    now = datetime.datetime.fromisoformat(partial_as_of).replace(tzinfo=None) if partial_as_of else None
    as_of = partial_as_of[:10] if partial_as_of else None
    for month in months:
        enrich(month, data, tmp, cache, offline, now, fresh_fov=partial_as_of is not None)
        if partial_as_of:
            last_night(month, data, tmp, cache, offline)
        write_month(tmp, month, data[month], partial=partial_as_of is not None, as_of=as_of)
        print(f"{month}: {len(data[month]['stations'])} stations, {len(data[month]['pairs'])} pairs")
    run(tmp, LINK, {"latest": months_in(tmp)[-1]})
    tmp.replace(store)


def plan_monthly(today, manifest, current):
    y, m, d = (int(x) for x in today.split("-"))
    target = f"{y - 1}12" if m == 1 else f"{y}{m - 1:02d}"
    latest = next((r for r in manifest.get("releases", []) if r["tag"] == manifest.get("latest")), {})
    released = latest.get("months", [])
    recorded = latest.get("last_modified", {})
    stale = [x for x in released if x in recorded and current.get(x) and current[x] != recorded[x]]
    if d >= RELEASE_DAY and (not released or target > released[-1]):
        return target, stale
    if stale:
        return released[-1], stale
    return None


def monthly(store, cache, manifest, today):
    doc = json.loads(manifest.read_text()) if manifest.exists() else {"releases": []}
    latest = next((r for r in doc["releases"] if r["tag"] == doc.get("latest")), {})
    current = {m: gmn.last_modified(gmn.traj_url(m)) for m in latest.get("months", [])}
    plan = plan_monthly(today, doc, current)
    if not plan:
        print(f"{today}: nothing to release")
        return
    end, stale = plan
    print(f"{today}: releasing {end}" + (f", {', '.join(stale)} changed at GMN" if stale else ""))
    load(store, gmn.window(end), cache, False, fresh_store=True, refresh=set(stale))
    release(store, end, manifest, cache)


def release(store, tag_month, manifest, cache=None):
    months = months_in(store)
    gh = os.environ.get("GH_BIN", "gh")
    tag = f"store-{tag_month}"
    with tempfile.TemporaryDirectory() as d:
        asset = Path(d) / "gmn.rl"
        shutil.copyfile(store, asset)
        notes = f"Second Witness store: GMN trajectories {months[0]}–{months[-1]} as a Relate single-file store. Data: Global Meteor Network, CC BY 4.0."
        if subprocess.run([gh, "release", "view", tag, "--repo", REPO], capture_output=True).returncode == 0:
            subprocess.run([gh, "release", "upload", tag, str(asset), "--repo", REPO, "--clobber"], check=True)
        else:
            subprocess.run([gh, "release", "create", tag, str(asset), "--repo", REPO, "--title", tag, "--notes", notes, "--latest"], check=True)
    doc = json.loads(manifest.read_text()) if manifest.exists() else {"releases": []}
    entry = {"tag": tag, "months": months, "bytes": store.stat().st_size,
             "url": f"https://github.com/{REPO}/releases/download/{tag}/gmn.rl",
             "last_modified": {m: lm for m in months if cache and (lm := gmn.saved_headers(cache / m / f"traj_summary_monthly_{m}.txt").get("last_modified"))}}
    doc["releases"] = [r for r in doc["releases"] if r["tag"] != tag] + [entry]
    doc["latest"] = tag
    manifest.parent.mkdir(parents=True, exist_ok=True)
    manifest.write_text(json.dumps(doc, indent=2) + "\n")
    print(f"released {tag}: {len(months)} months, {entry['bytes']} bytes")


def live_problems(page, heads, stats, now):
    out = [] if TITLE in page else [f"page: no {TITLE}"]
    out += [f"{url}: not a Relate store" for url, head in heads.items() if not head.startswith(RL_MAGIC)]
    newest = max(stats.get("months") or [{}], key=lambda m: m.get("id", ""))
    if not newest.get("partial"):
        return out + [f"stats.json: newest month {newest.get('id')} is not the partial current month"]
    as_of, gen = newest.get("as_of"), newest.get("generated")
    if not as_of or now - datetime.datetime.fromisoformat(as_of) > MAX_AGE:
        out.append(f"stats.json: as_of {as_of} is older than {MAX_AGE.days} days")
    if not gen or now - datetime.datetime.fromisoformat(gen) > MAX_AGE:
        out.append(f"GMN stopped updating: {newest['id']} generated {gen}")
    return out


def fetch(url, n=None):
    req = urllib.request.Request(url, headers={**gmn.HEADERS, **({"Range": f"bytes=0-{n - 1}"} if n else {})})
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            return r.read(n) if n else r.read()
    except (OSError, ValueError) as e:
        return f"{type(e).__name__}: {e}".encode()


def check_live(base, release_url, now):
    base = base.rstrip("/") + "/"
    heads = {u: fetch(u, len(RL_MAGIC)) for u in (base + "gmn.rl", base + "gmn-latest.rl", release_url)}
    try:
        stats = json.loads(fetch(base + "data/stats.json"))
    except ValueError:
        stats = {}
    problems = live_problems(fetch(base).decode("utf-8", "replace"), heads, stats, now)
    for p in problems:
        print(p)
    if problems:
        sys.exit(1)
    print(f"live: {base} fresh")


def main():
    ap = argparse.ArgumentParser(description="Load GMN months into the Second Witness store")
    ap.add_argument("months", nargs="*", help="YYYYMM to add or replace")
    ap.add_argument("--store", type=Path, default=ROOT / "store" / "gmn.rl")
    ap.add_argument("--source", type=Path, default=ROOT / "research" / "raw", help="download cache")
    ap.add_argument("--offline", action="store_true", help="read only the cache")
    ap.add_argument("--fresh", action="store_true", help="start from an empty store")
    ap.add_argument("--rebuild", metavar="YYYYMM", help="rebuild the 12 months ending at YYYYMM")
    ap.add_argument("--partial", action="store_true", help="load the current month into a copy of the store")
    ap.add_argument("--as-of", help="date or UTC date-time of the partial month (default now)")
    ap.add_argument("--out", type=Path, default=ROOT / "store" / "gmn-latest.rl")
    ap.add_argument("--release", metavar="YYYYMM", help="upload the store as release store-YYYYMM")
    ap.add_argument("--manifest", type=Path, default=ROOT / "data" / "months.json")
    ap.add_argument("--monthly", action="store_true", help="release the previous month from day 2, or rebuild the latest release if a closed month changed at GMN")
    ap.add_argument("--today", help="YYYY-MM-DD for --monthly (default today, UTC)")
    ap.add_argument("--check-live", metavar="URL", help="check the published page, its stores and the release, and that the data is under 2 days old")
    ap.add_argument("--release-url", default=RELEASE_URL)
    ap.add_argument("--now", help="UTC date-time for --check-live (default now)")
    a = ap.parse_args()
    if a.check_live:
        check_live(a.check_live, a.release_url, datetime.datetime.fromisoformat(a.now) if a.now else datetime.datetime.now(datetime.UTC).replace(tzinfo=None))
    elif a.monthly:
        monthly(a.store, a.source, a.manifest, a.today or datetime.datetime.now(datetime.UTC).date().isoformat())
    elif a.release:
        release(a.store, a.release, a.manifest, a.source)
    elif a.partial:
        as_of = a.as_of or datetime.datetime.now(datetime.UTC).replace(tzinfo=None).isoformat(timespec="seconds")
        load(a.out, [as_of[:4] + as_of[5:7]], a.source, a.offline, partial_as_of=as_of, base=a.store)
    elif a.rebuild:
        load(a.store, gmn.window(a.rebuild), a.source, a.offline, fresh_store=True)
    elif a.months:
        load(a.store, a.months, a.source, a.offline, fresh_store=a.fresh)
    else:
        ap.error("give months, --rebuild, --partial, --release or --monthly")


if __name__ == "__main__":
    main()
