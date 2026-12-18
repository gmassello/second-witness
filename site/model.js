export const VERSION = 2;
export const CHUNK = 700;
export const GMN_URL = 'https://globalmeteornetwork.org/data/';
export const CLI = 'relate --load https://github.com/gmassello/second-witness/blob/main/store/gmn-202610.rl --param station=\'"HU000B"\' --param month=\'"202610"\' "$(cat queries/take_down.cypher)"';

const versioned = (p) => `${p}?v=${VERSION}`;

function statements(text) {
  return text.split(';').map((s) => s.trim()).filter(Boolean);
}

function execute(db, query, params) {
  const out = JSON.parse(db.execute(query, JSON.stringify(params)));
  if (out.error) throw new Error(out.error);
  return out.rows;
}

async function unwind(db, text, name, doc, pause) {
  for (const stmt of statements(text)) {
    const key = stmt.match(new RegExp(`\\$${name}\\.(\\w+)`))[1];
    const rows = doc[key] || [];
    for (let i = 0; i < rows.length; i += CHUNK) {
      execute(db, stmt, { [name]: { [key]: rows.slice(i, i + CHUNK) } });
      await pause();
    }
  }
}

export async function load({ wasm, wasmInput, getJson, getText, pause = () => new Promise((r) => setTimeout(r)), progress = () => {} }) {
  const stats = await getJson(versioned('data/stats.json')).catch(() => { throw new Error('data_missing'); });
  await wasm.default(wasmInput);
  const db = new wasm.RelateDb();
  progress('stats');
  await unwind(db, await getText(versioned('cypher/stats.cypher')), 'stats', stats, pause);
  for (const stmt of statements(await getText(versioned('cypher/indexes.cypher')))) execute(db, stmt, {});
  const pairsText = await getText(versioned('cypher/pairs.cypher'));
  const loaded = new Set();
  const loadPairs = async (month) => {
    if (loaded.has(month) || !stats.pairs.includes(month)) return;
    loaded.add(month);
    progress(`pairs ${month}`);
    await unwind(db, pairsText, 'pairs', await getJson(versioned(`data/pairs-${month}.json`)), pause);
  };
  const latest = defaultMonth(stats.months, stats.pairs);
  await loadPairs(latest);
  const partnersText = await getText(versioned('cypher/partners.cypher'));
  const countries = new Set();
  const loadCountryPartners = async (cc) => {
    if (countries.has(cc) || !(stats.partners || []).includes(cc)) return;
    countries.add(cc);
    progress(`partners ${cc}`);
    await unwind(db, partnersText, 'partners', await getJson(versioned(`data/partners-${cc}.json`)), pause);
  };
  for (const stmt of statements(await getText(versioned('cypher/link.cypher')))) execute(db, stmt, { latest });
  const months = stats.months;
  const queries = {};
  let fov;
  return {
    db,
    loadFov: async () => (fov ??= await getJson(versioned('data/fov.json')).catch(() => ({}))),
    months,
    loadPairs,
    loadCountryPartners,
    pairs: stats.pairs,
    defaultMonth: latest,
    month: latest,
    monthInfo: (id) => months.find((m) => m.id === id),
    async run(name, params) {
      queries[name] ??= await getText(versioned(`queries/${name}.cypher`));
      try {
        return execute(db, queries[name], params);
      } catch (e) {
        e.message = `${name}: ${e.message}`;
        throw e;
      }
    },
  };
}

export function cutoff(month) {
  if (month.partial && month.as_of) return month.as_of;
  const y = Number(month.id.slice(0, 4));
  const m = Number(month.id.slice(4));
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return `${month.id.slice(0, 4)}-${month.id.slice(4)}-${String(last).padStart(2, '0')}`;
}

export function makeStore(storage) {
  return {
    get: (k) => { try { return storage.getItem(`sw-${k}`); } catch { return null; } },
    set: (k, v) => { try { storage.setItem(`sw-${k}`, v); return true; } catch { return false; } },
  };
}

export function parseCodes(text) {
  const codes = decodeURIComponent(text || '').split(/[\s,]+/).map((c) => c.trim().toUpperCase()).filter(Boolean);
  return [...new Set(codes)].slice(0, 20);
}

export const follow = (list, code) => (list.includes(code) ? [...list] : [...list, code]);
export const unfollow = (list, code) => list.filter((c) => c !== code);
export const mineHref = (codes) => `#/mine/${codes.join(',')}`;

async function verdicts(app, codes, month) {
  const rows = [];
  const missing = [];
  for (const c of codes) {
    const [v] = await app.run('verdict', { station: c, month });
    if (v) rows.push(v); else missing.push(c);
  }
  return { rows, missing };
}

export function cameraHref(text) {
  const code = String(text ?? '').trim().toUpperCase();
  return code ? `#/station/${encodeURIComponent(code)}` : null;
}

export function sortBy(items, key, mode) {
  const alpha = (a, b) => String(a.label ?? a.code).localeCompare(String(b.label ?? b.code)) || String(a.code).localeCompare(String(b.code));
  const cmp = {
    az: alpha,
    za: (a, b) => alpha(b, a),
    most: (a, b) => b[key] - a[key] || String(a.code).localeCompare(String(b.code)),
    least: (a, b) => a[key] - b[key] || String(a.code).localeCompare(String(b.code)),
  }[mode] ?? alpha;
  return [...items].sort(cmp);
}

export function filterCameras(rows, { country, status, change, fragile } = {}) {
  return rows.filter((r) => (!country || r.country === country)
    && (!status || r.status === status)
    && (!change || r.change === change)
    && (!fragile || (r.status === 'paired' && r.solo_partners === 1)));
}

export function route(hash) {
  const [path, query = ''] = (hash || '').split('?');
  const r = pathRoute(path);
  const q = new URLSearchParams(query);
  const month = q.get('m');
  if (r.view === 'plan') for (const k of PLAN_KEYS) if (q.get(k) !== null && q.get(k) !== '' && Number.isFinite(Number(q.get(k)))) r[k] = Number(q.get(k));
  return /^\d{6}$/.test(month ?? '') ? { ...r, month } : r;
}

export const PLAN_KEYS = ['lat', 'lon', 'az', 'alt'];

export function planHref(v) {
  const q = new URLSearchParams();
  for (const k of PLAN_KEYS) if (v[k] !== null && v[k] !== undefined && v[k] !== '' && Number.isFinite(Number(v[k]))) q.set(k, String(Number(v[k])));
  const s = q.toString();
  return s ? `#/plan?${s}` : '#/plan';
}

export function withMonth(href, month, dflt) {
  const [path, query = ''] = (href || '#/').split('?');
  const q = new URLSearchParams(query);
  q.delete('m');
  if (month && month !== dflt) q.set('m', month);
  const s = q.toString();
  return s ? `${path}?${s}` : path;
}

export function defaultMonth(months, pairs) {
  const info = (id) => months.find((m) => m.id === id);
  const last = pairs[pairs.length - 1];
  const m = info(last);
  if (pairs.length > 1 && m?.partial && Number(cutoff(m).slice(8)) < 15) return pairs[pairs.length - 2];
  return last;
}

function pathRoute(hash) {
  const [, kind, a, b] = (hash || '').replace(/^#\/?/, '/').split('/');
  const up = (x) => decodeURIComponent(x || '').trim().toUpperCase();
  if (['station', 'country', 'turn', 'talk'].includes(kind) && a) return { view: kind, code: up(a) };
  if (kind === 'mine') return { view: 'mine', codes: parseCodes(a) };
  if (kind === 'changes') return { view: 'changes' };
  if (kind === 'plan') return { view: 'plan' };
  if (kind === 'last-night') return { view: 'last_night' };
  if (kind === 'map' && a) return { view: 'map', code: up(a) };
  if (kind === 'chain') return { view: 'chain', code: up(a), other: up(b) };
  if (kind === 'history' && (a === 'station' || a === 'country') && b) return { view: 'history', kind: a, code: up(b) };
  return { view: 'home' };
}

export async function view(app, r, month = app.month, mine = []) {
  const info = app.monthInfo(month);
  const date = cutoff(info);
  if (r.view === 'station') {
    const rows = await app.run('take_down', { station: r.code, month });
    if (!rows.length) return { view: 'not_found', code: r.code };
    const s = rows[0];
    const partners = rows.filter((p) => p.partner).map((p) => ({ ...p, cutoff: date }));
    const [verdict] = await app.run('verdict', { station: r.code, month });
    const similar = await app.run('similar', { station: r.code, month });
    return { view: 'station', month: info, cutoff: date, station: s, partners, verdict, similar };
  }
  if (r.view === 'mine') return { view: 'mine', month: info, cutoff: date, codes: r.codes, ...(await verdicts(app, r.codes, month)) };
  const [network] = await app.run('network', { month });
  const lonely = await app.run('lonely_cameras', { country: null, month });
  return { view: 'home', month: info, cutoff: date, network, lonely, mine: (await verdicts(app, mine, month)).rows };
}

export async function guard(fn, isTrap) {
  try {
    return await fn();
  } catch (e) {
    if (isTrap(e)) return { trap: true, cli: CLI };
    throw e;
  }
}

const STATION_TABS = [
  ['station', 'tab_summary', (c) => `#/station/${c}`],
  ['turn', 'tab_turn', (c) => `#/turn/${c}`],
  ['map', 'tab_map', (c) => `#/map/${c}`],
  ['talk', 'tab_talk', (c) => `#/talk/${c}`],
  ['history', 'tab_history', (c) => `#/history/station/${c}`],
  ['chain', 'tab_chain', (c) => `#/chain/${c}/`],
];

export function stationOf(r) {
  if (r.view === 'history') return r.kind === 'station' ? r.code : null;
  return ['station', 'turn', 'talk', 'map', 'chain'].includes(r.view) && r.code ? r.code : null;
}

export function stationTabs(code, current) {
  return STATION_TABS.map(([view, key, href]) => ({ key, href: href(code), current: view === current }));
}

export function crumbs(r) {
  if (r.view === 'home') return [];
  const home = { key: 'home_link', href: '#/' };
  const st = stationOf(r);
  if (st) {
    const c = st.slice(0, 2);
    if (r.view === 'station') return [home, { country: c, href: `#/country/${c}` }, { code: st }];
    return [home, { country: c, href: `#/country/${c}` }, { code: st, href: `#/station/${st}` }, { key: stationTabs(st, r.view).find((t) => t.current).key }];
  }
  if (r.view === 'country') return [home, { country: r.code }];
  if (r.view === 'history') return [home, { country: r.code, href: `#/country/${r.code}` }, { key: 'tab_history' }];
  return [home, { key: { changes: 'changes_title', last_night: 'last_night_title', mine: 'mine_title', chain: 'tab_chain', plan: 'plan_title' }[r.view] }];
}

const STATE_ORDER = ['paired', 'pending', 'running_no_partner', 'uploaded_zero', 'no_upload'];

export function countryCameras(rows, country) {
  const rank = (s) => { const i = STATE_ORDER.indexOf(s); return i < 0 ? STATE_ORDER.length : i; };
  return rows.filter((r) => r.country === country)
    .sort((a, b) => rank(a.status) - rank(b.status) || b.orbits - a.orbits || a.station.localeCompare(b.station));
}

const RUNNING = ['paired', 'pending', 'running_no_partner'];

export function fewPartnersFirst(rows) {
  const idle = (r) => (RUNNING.includes(r.status) ? 0 : 1);
  return [...rows].sort((a, b) => idle(a) - idle(b) || a.partners - b.partners || a.solo_partners - b.solo_partners
    || b.orbits - a.orbits || a.station.localeCompare(b.station));
}

export function canTurn(r) {
  return r.status === 'running_no_partner' || (r.status === 'paired' && r.solo_partners === 1);
}

export function needsTurn(s) {
  return !(s.status === 'paired' && s.solo_partners >= 2);
}
