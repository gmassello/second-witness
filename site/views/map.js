import { cutoff } from '../model.js';

const W = 640;
const PAD = 0.08;
const HMAX = 560;
export const LABELS = 8;
const TRAILS = 12;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function band(n) {
  return n >= 50 ? 4 : n >= 10 ? 3 : n >= 2 ? 2 : 1;
}

export function points(rows) {
  const by = new Map();
  for (const r of rows) {
    const key = r.site || r.station;
    if (!by.has(key)) by.set(key, { site: key, lat: r.lat, lon: r.lon, codes: [] });
    by.get(key).codes.push(r.station);
  }
  return [...by.values()].map((p) => ({ ...p, codes: p.codes.sort() }));
}

export function segments(a, b) {
  if (Math.abs(b.lon - a.lon) <= 180) return [[a, b]];
  const edge = a.lon > 0 ? 180 : -180;
  const lon2 = b.lon + (a.lon > 0 ? 360 : -360);
  const lat = a.lat + ((edge - a.lon) / (lon2 - a.lon)) * (b.lat - a.lat);
  return [[a, { lat, lon: edge }], [{ lat, lon: -edge }, b]];
}

export async function data(app, r, month = app.month) {
  const info = app.monthInfo(month);
  const rows = await app.run('partner_map', { station: r.code, month });
  const all = await app.run('map_points', { month });
  const self = all.find((p) => p.station === r.code)
    ?? (rows[0] ? { station: r.code, lat: rows[0].station_lat, lon: rows[0].station_lon, site: rows[0].station_site } : null);
  if (!self) {
    const known = await app.run('take_down', { station: r.code, month });
    if (!known.length) return { view: 'not_found', code: r.code };
  }
  const fovAll = await app.loadFov();
  const fov = Object.fromEntries([r.code, ...rows.map((p) => p.partner)].filter((c) => fovAll[c]).map((c) => [c, fovAll[c]]));
  const placed = rows.filter((p) => p.km !== null && p.km !== undefined);
  const byKm = [...placed].sort((a, b) => a.km - b.km || a.partner.localeCompare(b.partner));
  return {
    view: 'map', month: info, cutoff: cutoff(info), code: r.code, station: self && self.lat !== null ? self : null,
    partners: rows, lines: self ? placed.filter((p) => p.site !== self.site) : [],
    nearest: byKm[0] ?? null, farthest: byKm[byKm.length - 1] ?? null, fov, context: all,
  };
}

function frame(v) {
  const lats = [v.station.lat];
  const lons = [v.station.lon];
  for (const p of v.lines) { lats.push(p.lat); lons.push(p.lon); }
  for (const poly of Object.values(v.fov)) {
    for (let i = 0; i < poly.length; i += 2) { lons.push(poly[i]); lats.push(poly[i + 1]); }
  }
  let [minLat, maxLat, minLon, maxLon] = [Math.min(...lats), Math.max(...lats), Math.min(...lons), Math.max(...lons)];
  if (maxLat - minLat < 1) { minLat -= 0.5; maxLat += 0.5; }
  if (maxLon - minLon < 1) { minLon -= 0.5; maxLon += 0.5; }
  const k = Math.cos(((minLat + maxLat) / 2) * Math.PI / 180);
  const dx = (maxLon - minLon) * k;
  const dy = maxLat - minLat;
  const s = Math.min((W * (1 - 2 * PAD)) / dx, (HMAX * (1 - 2 * PAD)) / dy);
  const H = Math.round(Math.max(dy * s / (1 - 2 * PAD), 260));
  const ox = (W - dx * s) / 2;
  const oy = (H - dy * s) / 2;
  const xy = (p) => [+(ox + (p.lon - minLon) * k * s).toFixed(1), +(oy + (maxLat - p.lat) * s).toFixed(1)];
  const inside = (p) => p.lat >= minLat && p.lat <= maxLat && p.lon >= minLon && p.lon <= maxLon;
  return { H, xy, inside };
}

export function svg(v, tr) {
  const { H, xy, inside } = frame(v);
  const out = [];
  const label = (x, y, text, cls = '') => (x > W * 0.7
    ? `<text${cls} x="${x - 9}" y="${y + 4}" text-anchor="end">${esc(text)}</text>`
    : `<text${cls} x="${x + 9}" y="${y + 4}">${esc(text)}</text>`);
  for (const [code, poly] of Object.entries(v.fov)) {
    const pts = [];
    for (let i = 0; i < poly.length; i += 2) pts.push(xy({ lon: poly[i], lat: poly[i + 1] }).join(','));
    out.push(`<polygon class="fov${code === v.code ? ' own' : ''}" points="${pts.join(' ')}"><title>${esc(tr('map_fov', { code }))}</title></polygon>`);
  }
  const partnerSites = new Set(v.lines.map((p) => p.site));
  for (const p of points(v.context.filter(inside))) {
    if (p.site === v.station.site || partnerSites.has(p.site)) continue;
    const [x, y] = xy(p);
    out.push(`<a href="#/map/${esc(p.codes[0])}"><circle class="ctx" cx="${x}" cy="${y}" r="2.5"><title>${esc(p.codes.join(', '))}</title></circle></a>`);
  }
  const named = new Set([...v.lines].sort((a, b) => b.meteors - a.meteors).slice(0, LABELS).map((p) => p.partner));
  const defs = [];
  v.lines.forEach((p, i) => {
    const segs = segments(v.station, p);
    const [ax, ay] = xy(segs[0][0]);
    const [bx, by] = xy(segs[segs.length - 1][1]);
    defs.push(`<linearGradient id="t${i}" gradientUnits="userSpaceOnUse" x1="${ax}" y1="${ay}" x2="${bx}" y2="${by}"><stop offset="0" stop-color="var(--accent)" stop-opacity="0.45"/><stop offset="0.55" stop-color="var(--accent)"/><stop offset="1" stop-color="var(--trail)"/></linearGradient>`);
    const delay = Math.min(i, TRAILS) * 40;
    for (const [a, b] of segs) {
      const [x1, y1] = xy(a);
      const [x2, y2] = xy(b);
      const len = Math.ceil(Math.hypot(x2 - x1, y2 - y1)) || 1;
      out.push(`<line class="b${band(p.meteors)} draw" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="url(#t${i})" stroke-dasharray="${len}" style="--len:${len};animation-delay:${delay}ms"/>`);
    }
    if (!named.has(p.partner)) return;
    const [a, b] = segs[0];
    const [x1, y1] = xy(a);
    const [x2, y2] = xy(b);
    out.push(`<text class="count" x="${(x1 + x2) / 2}" y="${(y1 + y2) / 2 - 4}" text-anchor="middle">${esc(p.meteors)}</text>`);
  });
  for (const p of points(v.lines.map((l) => ({ station: l.partner, lat: l.lat, lon: l.lon, site: l.site })))) {
    const [x, y] = xy(p);
    out.push(`<a href="#/map/${esc(p.codes[0])}"><circle class="partner" cx="${x}" cy="${y}" r="5"><title>${esc(p.codes.join(', '))}</title></circle></a>`);
    if (p.codes.some((c) => named.has(c))) out.push(label(x, y, p.codes.join(', ')));
  }
  const [sx, sy] = xy(v.station);
  const here = v.context.filter((c) => c.site === v.station.site).map((c) => c.station);
  const own = [...new Set([v.code, ...here])].join(', ');
  out.push(`<circle class="self" cx="${sx}" cy="${sy}" r="7"><title>${esc(own)}</title></circle>`, label(sx, sy, own, ' class="own"'));
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="map-title"><title id="map-title">${esc(tr('map_title', { code: v.code }))}</title><defs>${defs.join('')}</defs>${out.join('')}</svg>`;
}

export function render(v, ui) {
  const { h, tr, num, stationLink } = ui;
  const head = h('section', { class: 'card head' },
    h('h1', {}, tr('map_title', { code: v.code })), ui.monthLine(v),
    h('p', { class: 'links' }, h('a', { href: `#/station/${v.code}` }, tr('station_title', { code: v.code }))));
  if (!v.station) return h('div', {}, head, h('section', { class: 'card' }, h('p', { class: 'muted' }, tr('map_none'))), ui.credit());
  const figure = h('div', { class: 'map' });
  figure.innerHTML = svg(v, tr);
  const panel = h('section', { class: 'card' },
    h('p', { class: 'big' }, tr(v.partners.length === 1 ? 'map_partners_one' : 'map_partners', { n: num(v.partners.length) })),
    v.nearest ? h('p', {}, tr('map_nearest', { code: v.nearest.partner, km: num(v.nearest.km) })) : null,
    v.farthest ? h('p', {}, tr('map_farthest', { code: v.farthest.partner, km: num(v.farthest.km) })) : null,
    v.partners.length ? h('ol', { class: 'lonely' }, v.partners.map((p) => h('li', {}, stationLink(p.partner), ' ',
      h('span', { class: 'muted' }, tr('map_row', { meteors: num(p.meteors), km: p.km === null ? '—' : num(p.km), bearing: p.bearing === null ? '—' : num(p.bearing) })))))
      : h('p', { class: 'muted' }, tr('no_partners')),
    h('p', { class: 'note small' }, tr('map_legend')));
  return h('div', {}, head, h('div', { class: 'grid' }, h('section', { class: 'card' }, figure), panel), ui.credit());
}
