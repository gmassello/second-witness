import * as wasm from './vendor/relate-wasm/relate.js';
import { isWasmTrap } from './vendor/relate-wasm/trap.js';
import * as model from './model.js';
import * as countryView from './views/country.js';
import * as changesView from './views/changes.js';
import * as turnView from './views/turn.js';
import * as chainView from './views/chain.js';
import * as talkView from './views/talk.js';
import { copy } from './views/talk.js';
import * as historyView from './views/history.js';
import * as lastNightView from './views/last_night.js';
import * as mapView from './views/map.js';
import * as planView from './views/plan.js';
import { LANGS, REGISTERS, t, locale, verdictText } from './text.js';

const root = document.documentElement;
const main = document.getElementById('main');
const store = model.makeStore((() => { try { return localStorage; } catch { return undefined; } })());
const mineList = () => { try { const x = JSON.parse(store.get('mine') || '[]'); return Array.isArray(x) ? x : []; } catch { return []; } };
const saveMine = (list) => store.set('mine', JSON.stringify(list));
const state = {
  lang: store.get('lang') || (navigator.language || 'en').slice(0, 2),
  register: store.get('register') || 'plain',
  theme: root.dataset.theme || 'light',
  app: null,
};
if (!LANGS.includes(state.lang)) state.lang = 'en';
if (!REGISTERS.includes(state.register)) state.register = 'plain';

const tr = (key, vars) => t(state.lang, key, state.register, vars);
const num = (n) => new Intl.NumberFormat(locale(state.lang)).format(n);
const pct = (x) => new Intl.NumberFormat(locale(state.lang), { style: 'percent', maximumFractionDigits: 1 }).format(x);
const date = (iso) => new Intl.DateTimeFormat(locale(state.lang), { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(`${iso}T00:00:00Z`));
const code = (c) => tr(`code_${c}`);

function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'href' && String(v).startsWith('#/')) el.setAttribute(k, monthHref(v));
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...children.flat().filter((c) => c !== null && c !== undefined && c !== false));
  return el;
}

const stationLink = (c) => h('a', { href: `#/station/${c}`, class: 'code' }, c);
const countryLink = (c) => h('a', { href: `#/country/${c}`, class: 'code' }, c);
const credit = () => h('p', { class: 'credit' }, h('a', { href: model.GMN_URL, rel: 'noopener' }, tr('credit')));
const monthHref = (href) => (state.app ? model.withMonth(href, state.app.month, state.app.defaultMonth) : href);
const monthName = (m) => `${m.id.slice(0, 4)}-${m.id.slice(4)}${m.partial ? ` (${tr('partial_days', { n: num(Number(model.cutoff(m).slice(8))) })})` : ''}`;

function pickMonth(id) {
  state.keepFocus = 'month-pick';
  location.hash = model.withMonth(location.hash, id, state.app.defaultMonth);
}

function monthLine(v) {
  const pairs = state.app?.pairs ?? [];
  const pick = pairs.length > 1 && pairs.includes(v.month.id)
    ? h('label', {}, `${tr('month_label')}: `, h('select', { id: 'month-pick', onchange: (e) => pickMonth(e.target.value) },
      pairs.map((id) => h('option', { value: id, selected: id === v.month.id }, monthName(state.app.monthInfo(id))))))
    : `${tr('month_label')}: ${monthName(v.month)}`;
  return h('p', { class: 'muted' }, pick, ' · ', tr('cutoff', { date: date(v.cutoff) }));
}

function paintChrome() {
  root.lang = state.lang;
  const heading = model.route(location.hash).view === 'home' ? null : main.querySelector('h1');
  document.title = heading ? `${heading.textContent.trim()} · ${tr('title')}` : tr('title');
  document.querySelectorAll('[data-t]').forEach((el) => { el.textContent = tr(el.dataset.t); });
  const search = document.getElementById('search');
  search.placeholder = tr('search_placeholder');
  const camera = document.getElementById('camera');
  if (camera) camera.placeholder = tr('camera_placeholder');
  paintPicker();
  document.getElementById('site-nav').setAttribute('aria-label', tr('nav_label'));
  const followed = mineList();
  const navMine = document.getElementById('nav-mine');
  navMine.hidden = !followed.length;
  navMine.href = monthHref(model.mineHref(followed));
  document.querySelectorAll('#site-nav a[data-t]').forEach((a) => a.setAttribute('href', monthHref(a.getAttribute('href'))));
  navMine.textContent = `${tr('mine_title')} (${num(followed.length)})`;
  document.getElementById('lang-group').setAttribute('aria-label', tr('lang_label'));
  document.getElementById('theme-group').setAttribute('aria-label', tr('theme_label'));
  document.getElementById('register-group').setAttribute('aria-label', tr('register_label'));
  document.querySelectorAll('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === state.lang)));
  document.querySelectorAll('[data-theme-set]').forEach((b) => {
    const label = tr(`theme_${b.dataset.themeSet}`);
    b.setAttribute('aria-label', label);
    b.title = label;
    b.setAttribute('aria-pressed', String(b.dataset.themeSet === state.theme));
  });
  document.querySelectorAll('[data-register-set]').forEach((b) => {
    const label = tr(`register_${b.dataset.registerSet}`);
    b.title = label;
    b.querySelector('.txt').textContent = label;
    b.setAttribute('aria-pressed', String(b.dataset.registerSet === state.register));
  });
  document.getElementById('tagline').textContent = tr('tagline');
  const intro = document.getElementById('intro');
  if (intro) intro.hidden = model.route(location.hash).view !== 'home';
}

function countUp(el, total, text = num) {
  el.textContent = text(total);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  const dur = parseFloat(getComputedStyle(root).getPropertyValue('--dur')) || 1200;
  const io = new IntersectionObserver((es) => {
    if (!es.some((e) => e.isIntersecting)) return;
    io.disconnect();
    let t0 = null;
    const step = (t) => {
      t0 ??= t;
      const p = Math.min((t - t0) / dur, 1);
      el.textContent = text(Math.round((1 - (1 - p) ** 3) * total));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, { threshold: 0.6 });
  io.observe(el);
}

function mineRows(rows, onRemove) {
  return [h('ul', { class: 'mine' }, rows.map((r) => h('li', {},
    h('div', {}, stationLink(r.station), ' ', h('span', { class: 'muted' }, code(r.status)),
      onRemove ? [' ', h('button', { type: 'button', class: 'small', onclick: () => onRemove(r.station) }, tr('unfollow'))] : null),
    h('div', { class: 'small' }, tr('mine_row', { partners: num(r.partners), solo: num(r.solo_partners) })),
    h('div', { class: 'muted small' }, verdictText(state.lang, state.register, r))))),
    rows.some((r) => r.solo_partners > 0) ? h('p', { class: 'muted small' }, tr('confirms_alone_note')) : null];
}

function shareButton(codes) {
  const status = h('span', { class: 'muted small', role: 'status' });
  const url = `${location.origin}${location.pathname}${monthHref(model.mineHref(codes))}`;
  return h('p', { class: 'small' }, h('a', { href: model.mineHref(codes) }, tr('mine_share')), ' ',
    h('button', { type: 'button', class: 'small', onclick: async () => { status.textContent = (await copy(url, navigator.clipboard)) ? tr('copied') : tr('copy_failed'); } }, tr('copy')), ' ', status);
}

function mineCard(rows) {
  return h('section', { class: 'card' },
    h('h2', {}, tr('mine_title')),
    h('p', { class: 'note' }, tr('mine_note')),
    mineRows(rows, (c) => { saveMine(model.unfollow(mineList(), c)); render(); }),
    shareButton(rows.map((r) => r.station)));
}

function mine(v) {
  const status = h('p', { class: 'muted small', role: 'status' });
  const keep = h('button', { type: 'button', class: 'primary', onclick: () => {
    const before = mineList();
    const list = v.rows.reduce((l, r) => model.follow(l, r.station), before);
    status.textContent = saveMine(list) ? tr('mine_kept', { n: num(list.length - before.length) }) : tr('follow_failed');
  } }, tr('mine_keep'));
  return h('section', { class: 'card' },
    h('h1', {}, tr('mine_title')),
    monthLine(v),
    v.rows.length ? mineRows(v.rows) : h('p', { class: 'muted' }, tr('mine_empty')),
    v.missing.length ? h('p', { class: 'note' }, tr('mine_missing', { codes: v.missing.join(', ') })) : null,
    v.rows.length ? [keep, status] : null,
    credit());
}

function followButton(c) {
  const status = h('span', { class: 'muted small', role: 'status' });
  const btn = h('button', { type: 'button', 'aria-pressed': String(mineList().includes(c)) });
  const paint = () => { const on = mineList().includes(c); btn.textContent = on ? tr('following') : tr('follow'); btn.setAttribute('aria-pressed', String(on)); };
  btn.addEventListener('click', () => {
    const list = mineList();
    const next = list.includes(c) ? model.unfollow(list, c) : model.follow(list, c);
    if (!saveMine(next) || JSON.stringify(mineList()) !== JSON.stringify(next)) status.textContent = tr('follow_failed');
    paint();
  });
  paint();
  return [btn, ' ', status];
}

function home(v) {
  const n = v.network;
  const [before, after] = tr('islands', { n: '\u0001' }).split('\u0001');
  const count = h('span', { class: 'display' });
  countUp(count, n.islands.length);
  const figure = h('p', { class: 'big' }, before, count, after);
  const islands = h('section', { class: 'card' },
    h('div', { class: 'band', 'aria-hidden': 'true' }),
    h('h2', {}, tr('network_title')),
    monthLine(v),
    figure,
    h('ol', { class: 'compact' }, n.islands.slice(0, 6).map((i) => h('li', {}, tr('island_row', { n: num(i.stations), countries: i.countries.join(', ') })))),
    h('h3', {}, tr('cuts_title')),
    h('ol', {}, n.cut_points.slice(0, 8).map((c) => h('li', {}, stationLink(c.station), ' ', tr('cut_row', { n: num(c.cut_off) })))),
    h('h3', {}, tr('losses_title')),
    h('ol', {}, n.top_losses.slice(0, 8).map((c) => h('li', {}, stationLink(c.station), ' ', num(c.orbits_lost)))),
    h('p', {}, tr('single_partner', { n: num(n.single_partner) })),
    h('h3', {}, tr('countries_title')),
    h('ol', {}, n.countries.filter((c) => c.orbits >= 500).slice(0, 8).map((c) => h('li', {}, countryLink(c.country), ' ', pct(c.two_station_share), h('span', { class: 'muted' }, ` · ${num(c.orbits)}`)))),
  );
  const running = v.lonely.filter((r) => !r.not_in_pipeline);
  const outside = v.lonely.filter((r) => r.not_in_pipeline);
  const lonely = h('section', { class: 'card' },
    h('h2', {}, `${tr('lonely_title')} (${num(running.length)})`),
    h('p', { class: 'note' }, tr('lonely_note')),
    h('ol', { class: 'lonely' }, (state.lonelyAll ? running : running.slice(0, LONELY_FIRST)).map((r) => h('li', {}, stationLink(r.station), ' ', h('span', { class: 'muted' }, tr('lonely_row', { nights: num(r.nights), detections: num(r.detections) })),
      r.cause && r.cause !== 'unknown' ? [' ', h('strong', { class: 'badge', title: tr(`cause_${r.cause}`, { n: r.quiet_nights }) }, code(`cause_${r.cause}`))] : null, ' ', h('a', { href: `#/turn/${r.station}`, class: 'small' }, tr('turn_link'))))),
    !state.lonelyAll && running.length > LONELY_FIRST ? h('button', { type: 'button', class: 'small', onclick: () => { state.lonelyAll = true; render(); } }, tr('show_all', { n: num(running.length) })) : null,
    outside.length ? [h('h3', {}, `${tr('not_in_pipeline_title')} (${num(outside.length)})`), h('p', { class: 'note' }, tr('not_in_pipeline_note')),
      h('ol', { class: 'lonely' }, outside.map((r) => h('li', {}, stationLink(r.station), ' ', h('span', { class: 'muted' }, tr('lonely_row', { nights: num(r.nights), detections: num(r.detections) })))))] : null,
  );
  const more = h('p', { class: 'links' }, h('a', { href: '#/changes' }, tr('changes_link')), ' · ', h('a', { href: '#/last-night' }, tr('last_night_link')), ' · ', h('a', { href: '#/chain' }, tr('chain_link')), ' · ', h('a', { href: '#/plan' }, tr('plan_link')));
  return h('div', {}, v.mine?.length ? mineCard(v.mine) : null, more, h('div', { class: 'grid' }, islands, lonely));
}

function station(v) {
  const s = v.station;
  const down = h('section', { class: 'card' },
    h('h2', {}, tr('take_down_title', { code: s.station })),
    h('p', { class: 'big' }, tr('orbits_lost', { n: num(s.orbits_lost) })),
    s.third_witness_orbits ? h('p', {}, tr('third', { n: num(s.third_witness_orbits), s3: s.sigma3_median, s2: s.sigma2_median })) : null,
    s.cut_off ? h('p', {}, tr('cut_off', { n: num(s.cut_off) })) : null,
  );
  const partners = h('section', { class: 'card' },
    h('h2', {}, tr('partners_title')),
    v.partners.length ? null : h('p', { class: 'muted' }, tr('no_partners')),
    h('ul', { class: 'partners' }, v.partners.map((p) => h('li', {},
      h('div', {}, stationLink(p.partner), ' ', tr('partner_row', { meteors: num(p.meteors), two: num(p.two_station) }),
        p.effect ? h('strong', { class: 'badge' }, code(p.effect)) : null),
      h('div', { class: 'muted small' }, `${tr('sample_ids')}: `, p.sample_ids.join(', ')),
      h('div', { class: 'small' }, h('a', { href: p.link, rel: 'noopener', target: '_blank' }, tr('map_link')), ' · ', tr('cutoff', { date: date(p.cutoff) })),
    ))),
    credit(),
  );
  const alike = v.similar?.length ? h('section', { class: 'card' },
    h('h2', {}, tr('similar_title')),
    h('p', { class: 'note' }, tr('similar_note')),
    h('ol', {}, v.similar.map((r) => h('li', {}, stationLink(r.station), ' ', h('span', { class: 'muted' }, tr('similar_row', { score: num(r.score), orbits: num(r.orbits) })))))) : null;
  return h('div', {},
    h('section', { class: 'card head' },
      h('div', { class: 'title-row' }, h('h1', {}, tr('station_title', { code: s.station })), h('span', {}, followButton(s.station))),
      v.verdict ? h('p', { class: 'verdict' }, verdictText(state.lang, state.register, v.verdict)) : null,
      h('p', { class: 'status' }, code(s.status), ' · ', countryLink(s.country)),
      h('p', {}, tr('stats_row', { nights: num(s.nights), detections: num(s.detections), orbits: num(s.orbits), partners: num(v.partners.length), solo: num(s.solo_partners) })),
      s.solo_partners > 0 ? h('p', { class: 'muted small' }, tr('confirms_alone_note')) : null,
      s.status === 'pending' ? h('p', { class: 'note' }, tr('pending_note')) : null,
      monthLine(v),
      s.status === 'running_no_partner' && (!s.cause || s.cause === 'unknown') ? h('p', { class: 'note' }, tr('lonely_note')) : null,
      s.cause ? h('p', { class: 'note' }, h('strong', {}, `${tr('cause_title')}: `), tr(`cause_${s.cause}`, { night: s.cause_night, n: s.quiet_nights }),
        s.cause_night ? ` (${tr('cause_night', { night: s.cause_night })})` : '', ' · ', h('a', { href: s.cause_url, rel: 'noopener', target: '_blank' }, tr('cause_source'))) : null),
    h('div', { class: 'grid' }, down, partners), alike);
}

const modules = { country: countryView, changes: changesView, turn: turnView, chain: chainView, talk: talkView, history: historyView, last_night: lastNightView, map: mapView, plan: planView };
const ui = { h, tr, num, pct, date, code, stationLink, countryLink, credit, monthLine, countryName, monthHref, keep: (id) => { state.keepFocus = id; } };

function notFound(v) {
  setTimeout(() => document.getElementById('search').focus());
  return h('section', { class: 'card' }, h('h1', {}, tr('not_found', { code: v.code })), h('p', {}, tr('not_found_hint')));
}

function crumbNav(route) {
  const items = model.crumbs(route);
  if (!items.length) return null;
  const label = (c) => (c.key ? tr(c.key) : c.country ? countryName(c.country) : c.code);
  return h('nav', { class: 'crumbs', 'aria-label': tr('breadcrumb_label') }, h('ol', {}, items.map((c) => h('li', {},
    c.href ? h('a', { href: c.href }, label(c)) : h('span', { 'aria-current': 'page' }, label(c))))));
}

function tabNav(route) {
  const st = model.stationOf(route);
  if (!st) return null;
  return h('nav', { class: 'station-tabs', 'aria-label': tr('station_tabs_label') }, h('ul', {}, model.stationTabs(st, route.view).map((t) => h('li', {},
    h('a', { href: t.href, 'aria-current': t.current ? 'page' : null }, tr(t.key))))));
}

function trapped(r) {
  return h('section', { class: 'card', role: 'alert' }, h('p', {}, tr('trap')), h('pre', {}, r.cli),
    h('button', { type: 'button', onclick: () => location.reload() }, tr('reload')));
}

const LONELY_FIRST = 15;
let lastHash = null;
async function render() {
  const moved = location.hash !== lastHash;
  const first = lastHash === null;
  if (moved) { lastHash = location.hash; state.lonelyAll = false; }
  paintChrome();
  if (!state.app) return;
  const route = model.route(location.hash);
  const month = state.app.pairs.includes(route.month) ? route.month : state.app.defaultMonth;
  if (month !== state.app.month) {
    await state.app.loadPairs(month);
    state.app.month = month;
    fillCameras();
    paintChrome();
  }
  const mod = modules[route.view];
  const r = await model.guard(() => (mod ? mod.data(state.app, route) : model.view(state.app, route, state.app.month, route.view === 'home' ? mineList() : [])), isWasmTrap)
    .catch((e) => ({ view: 'error', message: e.message }));
  const views = { home, station, mine, not_found: notFound };
  const paint = modules[r.view] ? (x) => modules[r.view].render(x, ui) : views[r.view];
  if (pendingCamera && r.view === 'station' && r.station?.station === pendingCamera) {
    store.set('camera', pendingCamera);
    document.getElementById('camera').value = pendingCamera;
  }
  pendingCamera = null;
  const body = r.trap ? trapped(r) : r.view === 'error' ? h('p', { role: 'alert' }, tr('error', { message: r.message })) : paint(r);
  main.replaceChildren(...[crumbNav(route), r.view === 'not_found' ? null : tabNav(route), body].filter(Boolean));
  const heading = route.view === 'home' ? null : main.querySelector('h1');
  if (heading) document.title = `${heading.textContent.trim()} · ${tr('title')}`;
  const keep = state.keepFocus && document.getElementById(state.keepFocus);
  state.keepFocus = null;
  if (keep) keep.focus();
  else {
    if (moved) window.scrollTo(0, 0);
    if (moved && !first) main.focus({ preventScroll: true });
  }
}

let timer;
async function search(e) {
  const text = e.target.value.trim();
  const list = document.getElementById('results');
  clearTimeout(timer);
  if (!text || !state.app) { list.replaceChildren(); return; }
  timer = setTimeout(async () => {
    const rows = (await state.app.run('search', { text })).slice(0, 12);
    list.replaceChildren(...(rows.length ? rows.map((r) => h('li', {}, r.kind === 'station' ? stationLink(r.code) : countryLink(r.code))) : [h('li', { class: 'muted' }, tr('search_none'))]));
  }, 150);
}

const picker = { rows: null, country: '', status: '', change: '', fragile: false, sort: 'az' };
try { Object.assign(picker, JSON.parse(store.get('camera-filters') || '{}'), { rows: null }); } catch {}
const $ = (id) => document.getElementById(id);

function countryName(code, name) {
  try {
    const n = new Intl.DisplayNames([state.lang], { type: 'region' }).of(code);
    if (n && n !== code) return n;
  } catch {}
  return name || code;
}

function fillSelect(el, options, value) {
  el.replaceChildren(...options.map((o) => h('option', { value: o.value, disabled: o.disabled }, o.text)));
  el.value = options.some((o) => o.value === value) ? value : options[0]?.value ?? '';
  el.disabled = false;
}

function paintPicker() {
  if (!picker.rows || !$('country-pick')) return;
  const rows = picker.rows;
  const { country, status, change, fragile, sort } = picker;
  const byCountry = new Map();
  for (const r of model.filterCameras(rows, { status, change, fragile })) {
    const c = byCountry.get(r.country) ?? { code: r.country, label: countryName(r.country, r.country_name), n: r.country_orbits, count: 0 };
    c.count += 1;
    byCountry.set(r.country, c);
  }
  const countries = model.sortBy([...byCountry.values()], 'n', sort);
  const total = [...byCountry.values()].reduce((a, c) => a + c.count, 0);
  fillSelect($('country-pick'), [{ value: '', text: tr('camera_all', { n: num(total) }) },
    ...countries.map((c) => ({ value: c.code, text: `${c.label} (${c.code}) · ${tr('camera_orbits', { n: num(c.n) })}` }))], country);
  const count = (o) => num(model.filterCameras(rows, { country, status, change, fragile, ...o }).length);
  fillSelect($('status-pick'), [{ value: '', text: tr('camera_all', { n: count({ status: '' }) }) },
    ...['paired', 'running_no_partner', 'uploaded_zero', 'no_upload'].map((v) => ({ value: v, text: `${code(v)} (${count({ status: v })})` }))], status);
  fillSelect($('change-pick'), [{ value: '', text: tr('camera_all', { n: count({ change: '' }) }) },
    ...['new', 'stopped', 'possibly_moved'].map((v) => ({ value: v, text: `${code(v)} (${count({ change: v })})` }))], change);
  $('fragile-pick').checked = fragile;
  $('sort-pick').value = sort;
  const cams = model.sortBy(model.filterCameras(rows, picker).map((r) => ({ code: r.station, n: r.orbits })), 'n', sort);
  const saved = store.get('camera') || '';
  fillSelect($('camera-pick'), cams.length
    ? [{ value: '', text: tr('camera_choose', { n: num(cams.length) }) }, ...cams.map((c) => ({ value: c.code, text: `${c.code} · ${tr('camera_orbits', { n: num(c.n) })}` }))]
    : [{ value: '', text: tr('camera_none'), disabled: true }], saved);
}

function setPicker(change) {
  Object.assign(picker, change);
  const { rows, ...keep } = picker;
  store.set('camera-filters', JSON.stringify(keep));
  paintPicker();
}

async function fillCameras() {
  if (!$('country-pick')) return;
  picker.rows = await state.app.run('cameras', { month: state.app.month });
  const saved = picker.rows.find((r) => r.station === store.get('camera'));
  if (saved && !picker.country) picker.country = saved.country;
  paintPicker();
}

let pendingCamera = null;
const openCamera = (text) => {
  const href = model.cameraHref(text);
  if (!href) return;
  pendingCamera = model.route(href).code;
  location.hash = monthHref(href);
};
const cameraForm = $('camera-form');
if (cameraForm) {
  const input = $('camera');
  input.value = store.get('camera') || '';
  cameraForm.addEventListener('submit', (e) => { e.preventDefault(); openCamera(input.value); });
  $('country-pick').addEventListener('change', (e) => setPicker({ country: e.target.value }));
  $('status-pick').addEventListener('change', (e) => setPicker({ status: e.target.value }));
  $('change-pick').addEventListener('change', (e) => setPicker({ change: e.target.value }));
  $('fragile-pick').addEventListener('change', (e) => setPicker({ fragile: e.target.checked }));
  $('sort-pick').addEventListener('change', (e) => setPicker({ sort: e.target.value }));
  $('camera-pick').addEventListener('change', (e) => openCamera(e.target.value));
}

document.getElementById('search').addEventListener('input', search);
document.getElementById('results').addEventListener('click', (e) => { if (e.target.closest('a')) { document.getElementById('results').replaceChildren(); document.getElementById('search').value = ''; } });
document.querySelectorAll('[data-theme-set]').forEach((b) => b.addEventListener('click', () => { state.theme = b.dataset.themeSet; root.dataset.theme = state.theme; store.set('theme', state.theme); paintChrome(); }));
document.querySelectorAll('[data-register-set]').forEach((b) => b.addEventListener('click', () => { state.register = b.dataset.registerSet; store.set('register', state.register); render(); }));
document.querySelectorAll('[data-lang]').forEach((b) => b.addEventListener('click', () => { state.lang = b.dataset.lang; store.set('lang', state.lang); render(); }));
window.addEventListener('hashchange', render);

paintChrome();
main.replaceChildren(h('p', { class: 'loading', role: 'status' }, tr('loading')));
model.guard(() => model.load({
  wasm,
  wasmInput: { module_or_path: new URL('./vendor/relate-wasm/relate_bg.wasm', import.meta.url) },
  getJson: (p) => fetch(p).then((r) => { if (!r.ok) throw new Error(`${p}: ${r.status}`); return r.json(); }),
  getText: (p) => fetch(p).then((r) => { if (!r.ok) throw new Error(`${p}: ${r.status}`); return r.text(); }),
  progress: (step) => main.replaceChildren(h('p', { class: 'loading', role: 'status' }, tr(`loading_${step.split(' ')[0]}`, { arg: (step.split(' ')[1] || '').replace(/^(\d{4})(\d{2})$/, '$1-$2') }))),
}), isWasmTrap).then((app) => {
  if (app.trap) { main.replaceChildren(trapped(app)); return; }
  state.app = app;
  render();
  fillCameras();
}).catch((e) => main.replaceChildren(h('p', { role: 'alert' }, e.message === 'data_missing' ? tr('data_missing') : tr('error', { message: e.message }))));
