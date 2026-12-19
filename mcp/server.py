import argparse
import difflib
import json
import sys
from pathlib import Path

import relate

ROOT = Path(__file__).resolve().parent.parent
QUERIES = ROOT / "queries"
VERSIONS = ("2025-06-18", "2025-03-26", "2024-11-05")
CREDIT = "Data: Global Meteor Network, CC BY 4.0 (https://globalmeteornetwork.org/data/)"
CODE_HINT = "6-character GMN code like HU000B"

STATION = {"type": "string", "description": f"Station code, a {CODE_HINT}"}
COUNTRY = {"type": "string", "description": "Two-letter GMN country prefix like ES"}
MONTH = {"type": "string", "description": "Month as YYYYMM; the latest month in the store when left out"}

TOOLS = {
    "lonely_cameras": {"query": "lonely_cameras", "title": "Cameras running with no partner",
                       "description": "Cameras that uploaded detections this month but shared no meteor with another camera, most detections first. Optional country filter. not_in_pipeline: true when the camera uploaded detections in every month of the store and is in no trajectory of any, so GMN's solver may not process it; list those apart. cause: a probable reason read from GMN's own files, only in the current (partial) month and null in closed months: decommissioned, server (every running camera of the country failed to upload), upload_failure, clock (clock not synchronized), partial_night (under half the night recorded), cloudy (never when the camera detected meteors or a station within 100 km triangulated that night), no_detection (after detecting earlier in the month, it uploaded its last 3 or more nights with 0 detections while on each of those nights a camera within 100 km had 10 or more: meteor detection may be broken, check the RMS log; can apply to a station that paired earlier in the month; quiet_nights is that run), old_calibration, unknown (GMN's files show nothing wrong) or no_data (the camera is not on GMN's weblog); cause_night is the night it was read from and cause_url the observation summary or weblog page it came from.",
                       "props": {"country": COUNTRY, "month": MONTH}, "required": [], "map": {"country": "country"}, "month": True},
    "take_down": {"query": "take_down", "title": "Take a station down",
                  "description": "What the network loses if a station stops. orbits_lost: two-station orbits that lose their second witness and so cannot be solved. third_witness_orbits: three-station orbits that would fall back to two stations, still solved but less precise (median velocity uncertainty sigma3_median vs sigma2_median, km/s). cut_off: stations left outside the largest remaining piece of its island. solo_partners: how many partners confirm its meteors alone, that is, share two-station orbits with it; a station with 2 partners and solo_partners 1 depends on one. One row per partner with shared meteors, two-station meteors, trajectory IDs, a meteor map link and effect (loses_only_partner, left_with_one). The first row also carries the station's cause: a probable reason read from GMN's own files, only in the current (partial) month and null in closed months: decommissioned, server (every running camera of the country failed to upload), upload_failure, clock (clock not synchronized), partial_night (under half the night recorded), cloudy (never when the camera detected meteors or a station within 100 km triangulated that night), no_detection (after detecting earlier in the month, it uploaded its last 3 or more nights with 0 detections while on each of those nights a camera within 100 km had 10 or more: meteor detection may be broken, check the RMS log; can apply to a station that paired earlier in the month; quiet_nights is that run), old_calibration, unknown (GMN's files show nothing wrong) or no_data (the camera is not on GMN's weblog); cause_night is the night it was read from and cause_url the observation summary or weblog page it came from. For what the owner should do next, use next_step.",
                  "props": {"station": STATION, "month": MONTH}, "required": ["station"], "map": {"station": "station"}, "month": True},
    "country_report": {"query": "country", "title": "Country report",
                       "description": "A country's month: its cameras split into groups that add up, two-station share, cut points, neighbour countries, nearest island, stopped and new cameras.",
                       "props": {"country": COUNTRY, "month": MONTH}, "required": ["country"], "map": {"country": "country"}, "month": True},
    "who_could_turn": {"query": "could_turn", "title": "Who could turn",
                       "description": "For a camera with no partner, or a station with only one partner that confirms alone (solo_partners 1), installed cameras that are not already partners, 5-600 km away that would share sky if it turned, with both aims, the turn in degrees and the overlap in km2. An estimate from GMN's 100 km fields of view. km2_45 and km2_90: the overlap in km2 if the turn is capped at 45 or 90 degrees, for a camera that cannot turn fully. paired_month and paired_meteors: the latest earlier month in the store in which the two shared meteors, and how many (null if never).",
                       "props": {"station": STATION, "month": MONTH}, "required": ["station"], "map": {"station": "station"}, "month": True},
    "talk_to": {"query": "talk_to", "title": "Who to talk to",
                "description": "Stations a station's owner could talk to, each with its reason: could pair by turning (estimate); only_partner, the only partner that confirms alone, with n its two-station orbits; or a partner from last month that stopped.",
                "props": {"station": STATION, "month": MONTH}, "required": ["station"], "map": {"station": "station"}, "month": True},
    "next_step": {"query": "verdict", "title": "Next step for a station's owner",
                  "description": "One row: the station's state and the one thing its owner could do next, the same sentence the page shows. status (paired, running_no_partner, uploaded_zero, no_upload), partners (stations sharing meteors this month) and solo_partners (how many confirm its meteors alone). action: detect (cause no_detection: check the RMS log), upload (no data or no detection: check the camera and its upload), talk (talk to other, the only partner that confirms alone, n its two-station orbits), turn (turning turn_deg degrees, negative is counterclockwise, could pair it with other, km away, n km2 of shared sky; estimate true, from GMN's 100 km fields of view, not a measured orbit) or none. paired_before and partners_before: for a camera with no partner in a closed month (null in a partial month), the last earlier month in the store with orbits and its partners then; when set, say first that its calibration should be checked with GMN before any turn, since a camera that used to pair can stop because of its calibration, not its aim. cause: as in take_down.",
                  "props": {"station": STATION, "month": MONTH}, "required": ["station"], "map": {"station": "station"}, "month": True},
    "what_changed": {"query": "changes", "title": "What changed since last month",
                     "description": "Stations whose state changed this month, one row each. change: stopped (it had partners the previous month and confirmed no meteor with any camera this month; its status says whether it still uploads, running_no_partner meaning it does), possibly_moved (stopped while a new code appeared at its site), new (first month in the store), returned (the previous month it uploaded detections with no orbit, now it has orbits; orbits, partners and detections_before say how), or null when the row is only here for lost or upload. possibly_moved is shown on the page as 'replaced at the same site?': GMN keeps a camera's code when it moves within a country (#16514), so a new code at the same site is more likely a new camera. lost: shared meteors its partners lost because a partner stopped. upload: late (no upload for over 36 h), dark (over 3 days) or silent (over 7 days), only in the current partial month; last_upload is the last upload time.",
                     "props": {"month": MONTH}, "required": [], "map": {}, "month": True},
    "witness_chain": {"query": "chain", "title": "Witness chain",
                      "description": "The shortest chain of stations that share meteors between two stations in the store's newest month, with the meteors on each link, or why there is none.",
                      "props": {"from": STATION, "to": STATION}, "required": ["from", "to"], "map": {"from": "station", "to": "other"}, "month": False},
    "similar_cameras": {"query": "similar", "title": "Cameras that see the sky like this one",
                        "description": "The five cameras whose month looks most like this station's, by cosine similarity (Relate's vector.similarity.cosine) of a 20-number signature: the share of its orbits that are sporadic, from each of 14 major showers or another shower, and in four Vgeo bands (<20, 20-40, 40-60, >=60 km/s), each minus the network's mean that month. score 1 is identical, 0 unrelated. Only stations with 20 or more orbits that month have a signature; none for the station gives no rows.",
                        "props": {"station": STATION, "month": MONTH}, "required": ["station"], "map": {"station": "station"}, "month": True},
    "station_history": {"query": "station_history", "title": "Station history",
                        "description": "A station's last 12 months, oldest first: nights, detections, orbits and partners with shared meteors, marking the month it lost a partner. lost: meteors it shared the month before with partners that went silent, that is, confirmed no meteor with any camera this month; gone lists those partners with the meteors each shared, and gone_month is that month. A partner that only stopped pairing with this station but still pairs with others is not counted. mark: lost_partner when lost > 0 (the station still has a partner), no_partner when it uploaded nights and no camera confirmed any of its meteors.",
                        "props": {"station": STATION}, "required": ["station"], "map": {"station": "station"}, "month": False},
}

OUTPUT = {"type": "object", "properties": {"query": {"type": "string"}, "parameters": {"type": "object"},
                                           "rows": {"type": "array", "items": {"type": "object"}},
                                           "message": {"type": "string"}, "suggestions": {"type": "array", "items": {"type": "string"}}},
          "required": ["query", "parameters", "rows"]}


def log(*a):
    print(*a, file=sys.stderr, flush=True)


class Store:
    def __init__(self, path):
        self.db = relate.connect(str(path), read_only=True)
        self.texts = {}
        self.latest = self.rows("MATCH (m:Month) RETURN max(m.id) AS id")[0]["id"]
        self.link_month = (self.rows("MATCH ()-[l:LINK]->() RETURN l.month AS m LIMIT 1") or [{"m": None}])[0]["m"]
        self.codes = [r["c"] for r in self.rows("MATCH (s:Station) RETURN s.code AS c ORDER BY c")]

    def rows(self, query, params=None):
        return [json.loads(json.dumps(dict(r), default=str)) for r in self.db.execute(query, params or {})]

    def run(self, name, params):
        if name not in self.texts:
            self.texts[name] = (QUERIES / f"{name}.cypher").read_text()
        return self.rows(self.texts[name], params)


def call(store, name, args):
    spec = TOOLS[name]
    missing = [k for k in spec["required"] if not args.get(k)]
    if missing:
        raise ValueError(f"missing argument: {', '.join(missing)}")
    params = {dst: (str(args[src]).strip().upper() if args.get(src) is not None else None) for src, dst in spec["map"].items()}
    if spec["month"]:
        params["month"] = str(args.get("month") or store.latest)
    rows = store.run(spec["query"], params)
    shown = dict(params)
    if name == "witness_chain":
        shown["month"] = store.link_month
    out = {"query": spec["query"], "parameters": shown, "rows": rows, "credit": CREDIT}
    unknown = [params[k] for k in ("station", "other") if params.get(k) and params[k] not in store.codes]
    if not rows and unknown:
        code = unknown[0]
        out["message"] = f"No station {code} in this store; expected a {CODE_HINT}."
        same = [c for c in store.codes if c[:2] == code[:2]]
        near = difflib.get_close_matches(code, same, n=3, cutoff=0.5)
        out["suggestions"] = (near + [c for c in difflib.get_close_matches(code, store.codes, n=6, cutoff=0.5) if c not in near])[:3]
    return out


def tool_list():
    return [{"name": n, "title": s["title"], "description": s["description"],
             "inputSchema": {"type": "object", "properties": s["props"], "required": s["required"], "additionalProperties": False},
             "outputSchema": OUTPUT, "annotations": {"title": s["title"], "readOnlyHint": True, "openWorldHint": False}}
            for n, s in TOOLS.items()]


def handle(store, msg):
    method, mid, params = msg.get("method"), msg.get("id"), msg.get("params") or {}
    if method == "initialize":
        asked = params.get("protocolVersion")
        return {"protocolVersion": asked if asked in VERSIONS else VERSIONS[0], "capabilities": {"tools": {"listChanged": False}},
                "serverInfo": {"name": "second-witness", "title": "Second Witness", "version": "0.9.0"},
                "instructions": "Named tools over the Second Witness store of GMN station pairs. Every answer carries the query that produced it and its rows; numbers come only from the store."}
    if method == "ping":
        return {}
    if method == "tools/list":
        return {"tools": tool_list()}
    if method == "tools/call":
        name = params.get("name")
        if name not in TOOLS:
            raise LookupError(f"unknown tool: {name}")
        try:
            result = call(store, name, params.get("arguments") or {})
        except ValueError as e:
            raise LookupError(str(e))
        except relate.Error as e:
            return {"content": [{"type": "text", "text": f"{name}: {e}"}], "isError": True}
        return {"content": [{"type": "text", "text": json.dumps(result)}], "structuredContent": result, "isError": False}
    if mid is None:
        return None
    raise NotImplementedError(method)


def serve(store):
    for line in sys.stdin:
        if not line.strip():
            continue
        try:
            msg = json.loads(line)
        except json.JSONDecodeError as e:
            reply = {"jsonrpc": "2.0", "id": None, "error": {"code": -32700, "message": f"parse error: {e}"}}
        else:
            try:
                result = handle(store, msg)
                if msg.get("id") is None:
                    continue
                reply = {"jsonrpc": "2.0", "id": msg["id"], "result": result}
            except LookupError as e:
                reply = {"jsonrpc": "2.0", "id": msg.get("id"), "error": {"code": -32602, "message": str(e)}}
            except NotImplementedError as e:
                reply = {"jsonrpc": "2.0", "id": msg.get("id"), "error": {"code": -32601, "message": f"method not found: {e}"}}
        sys.stdout.write(json.dumps(reply) + "\n")
        sys.stdout.flush()


def main():
    ap = argparse.ArgumentParser(description="Second Witness MCP server (stdio)")
    ap.add_argument("--store", type=Path, default=ROOT / "store" / "gmn-202610.rl")
    a = ap.parse_args()
    store = Store(a.store)
    log(f"second-witness MCP: {a.store} (latest month {store.latest})")
    serve(store)


if __name__ == "__main__":
    main()
