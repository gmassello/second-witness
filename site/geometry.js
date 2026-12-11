export const MIN_KM = 5;
export const MAX_KM = 600;
export const GRID = 40;
export const ALT_NEAR = 10;
export const HEADINGS = 24;
const KM_LAT = 110.574;
const KM_LON = 111.320;
const rad = (d) => (d * Math.PI) / 180;

export function haversineKm(a, b) {
  const dlat = rad(b.lat - a.lat);
  const dlon = rad(b.lon - a.lon);
  const h = Math.sin(dlat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dlon / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(Math.min(1, h)));
}

export function polygon(flat) {
  const pts = [];
  for (let i = 0; i < flat.length; i += 2) pts.push([flat[i], flat[i + 1]]);
  return pts;
}

export function toLocal(poly, lat0, lon0) {
  const k = KM_LON * Math.cos(rad(lat0));
  return poly.map(([lon, lat]) => [((((lon - lon0 + 180) % 360) + 360) % 360 - 180) * k, (lat - lat0) * KM_LAT]);
}

export function rotate(poly, deg) {
  const c = Math.cos(rad(deg));
  const s = Math.sin(rad(deg));
  return poly.map(([x, y]) => [x * c + y * s, -x * s + y * c]);
}

export function inside([x, y], poly) {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

function bbox(poly) {
  const xs = poly.map((p) => p[0]);
  const ys = poly.map((p) => p[1]);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}

export function overlapKm2(p, q) {
  const a = bbox(p);
  const b = bbox(q);
  const [x0, y0, x1, y1] = [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.min(a[3], b[3])];
  if (x0 >= x1 || y0 >= y1) return 0;
  const dx = (x1 - x0) / GRID;
  const dy = (y1 - y0) / GRID;
  let hits = 0;
  for (let i = 0; i < GRID; i++) {
    for (let j = 0; j < GRID; j++) {
      const pt = [x0 + (i + 0.5) * dx, y0 + (j + 0.5) * dy];
      if (inside(pt, p) && inside(pt, q)) hits++;
    }
  }
  return hits * dx * dy;
}

export function template(pos, alt, cameras, fov) {
  const near = cameras.filter((c) => fov[c.station] && c.az !== null && c.az !== undefined)
    .map((c) => ({ c, km: haversineKm(pos, c), da: alt === null || alt === undefined || c.alt === null ? 0 : Math.abs(c.alt - alt) }));
  const pool = near.filter((n) => n.da <= ALT_NEAR);
  const best = (pool.length ? pool : near).sort((a, b) => a.km - b.km || a.da - b.da || a.c.station.localeCompare(b.c.station))[0];
  if (!best) return null;
  return { station: best.c.station, az: best.c.az, alt: best.c.alt, km: Math.round(best.km), shape: toLocal(polygon(fov[best.c.station]), best.c.lat, best.c.lon) };
}

export function reach(pos, cameras, fov) {
  return cameras.filter((c) => fov[c.station] && (c.nights > 0 || c.orbits > 0))
    .map((c) => ({ ...c, km: haversineKm(pos, c) }))
    .filter((c) => c.km >= MIN_KM && c.km <= MAX_KM)
    .map((c) => ({ ...c, poly: toLocal(polygon(fov[c.station]), pos.lat, pos.lon) }));
}

export function shared(tpl, az, others) {
  const own = rotate(tpl.shape, az - tpl.az);
  return others.map((o) => ({ station: o.station, km: Math.round(o.km), km2: Math.round(overlapKm2(own, o.poly)), orbits: o.orbits ?? 0, status: o.status }))
    .filter((r) => r.km2 > 0)
    .sort((a, b) => b.km2 - a.km2 || a.station.localeCompare(b.station));
}

export function headings(tpl, others, n = HEADINGS) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const az = (360 / n) * i;
    const rows = shared(tpl, az, others);
    out.push({ az, km2: rows.reduce((s, r) => s + r.km2, 0), cameras: rows.length, alone: rows.filter((r) => r.status === 'running_no_partner').length, best: rows[0]?.station ?? null });
  }
  return out.filter((h) => h.km2 > 0).sort((a, b) => b.km2 - a.km2 || a.az - b.az);
}
