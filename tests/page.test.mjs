import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { SITE, MONTH, cli, canon, loadApp } from './page_setup.mjs';

const model = await import(path.join(SITE, 'model.js'));
const { TEXT, t } = await import(path.join(SITE, 'text.js'));
const { isWasmTrap } = await import(path.join(SITE, 'vendor', 'relate-wasm', 'trap.js'));

let app;
let cleanup;

before(async () => { ({ app, cleanup } = await loadApp()); });
after(() => cleanup());

const CASES = [
  ['network', { month: MONTH }],
  ['take_down', { station: 'HU000B', month: MONTH }],
  ['lonely_cameras', { country: null, month: MONTH }],
  ['country', { country: 'ES', month: MONTH }],
  ['changes', { month: MONTH }],
  ['could_turn', { station: 'ES000C', month: MONTH }],
  ['talk_to', { station: 'ES000C', month: MONTH }],
  ['verdict', { station: 'ES001G', month: MONTH }],
  ['verdict', { station: 'ES000C', month: MONTH }],
  ['chain', { station: 'DE0001', other: 'HU000B' }],
  ['chain', { station: 'ES0019', other: 'DE0001' }],
  ['station_history', { station: 'HU000B' }],
  ['country_history', { country: 'ES' }],
  ['search', { text: 'BR' }],
  ['search', { text: '' }],
  ['cameras', { month: MONTH }],
  ['last_night', {}],
  ['partner_map', { station: 'ES001G', month: MONTH }],
  ['map_points', { month: MONTH }],
  ['near', { month: MONTH, lat: 47.5, lon: 19.0, min_km: 5, max_km: 600 }],
  ['similar', { station: 'HU000B', month: MONTH }],
  ['search', { text: 'brazl' }],
];

test('every query on WASM with the page data gives the CLI rows', async () => {
  const names = fs.readdirSync(path.join(SITE, 'queries')).filter((f) => f.endsWith('.cypher')).map((f) => f.slice(0, -7));
  assert.deepEqual([...new Set(CASES.map(([n]) => n))].sort(), names.sort());
  for (const [name, params] of CASES) {
    assert.deepEqual(canon(await app.run(name, params)), canon(cli(name, params)), `${name} ${JSON.stringify(params)}`);
  }
});

test('the latest month is the newest in the data', () => {
  assert.equal(app.month, MONTH);
  assert.equal(model.cutoff({ id: MONTH, partial: false }), '2026-10-31');
  assert.equal(model.cutoff({ id: '202611', partial: true, as_of: '2026-11-25' }), '2026-11-25');
});

test('ES000C link opens running with no partner, 31 nights, 1,797 detections (AE19)', async () => {
  const v = await model.view(app, model.route('#/station/ES000C'));
  assert.equal(v.view, 'station');
  assert.equal(v.station.status, 'running_no_partner');
  assert.equal(v.station.nights, 31);
  assert.equal(v.station.detections, 1797);
});

test('an unknown station link gives not found', async () => {
  const v = await model.view(app, model.route('#/station/ZZ9999'));
  assert.equal(v.view, 'not_found');
  assert.equal(v.code, 'ZZ9999');
});

test('country links open their view', async () => {
  assert.deepEqual(model.route('#/country/es'), { view: 'country', code: 'ES' });
  assert.equal(model.route('#/').view, 'home');
  assert.equal(model.route('#/station/es000c').code, 'ES000C');
});

test('first screen: 18 islands, US004L cuts, ES000C runs alone (AE13)', async () => {
  const v = await model.view(app, model.route('#/'));
  assert.equal(v.network.islands.length, 18);
  assert.ok(v.network.cut_points.some((c) => c.station === 'US004L'));
  const es = v.lonely.find((r) => r.station === 'ES000C');
  assert.deepEqual([es.nights, es.detections], [31, 1797]);
  assert.ok(t('en', 'lonely_note', 'plain').includes('flux'));
  assert.ok(!/cloud|weather|aim|calibration|mask/i.test(JSON.stringify(es)));
});

test('every pair link opens the meteor map on the month, centred, with its cut-off date', async () => {
  const v = await model.view(app, model.route('#/station/HU000B'));
  const pairs = v.partners;
  assert.ok(pairs.length > 10);
  for (const p of pairs) {
    const u = new URL(p.link);
    assert.equal(u.origin + u.pathname, 'https://tammojan.github.io/meteormap/');
    assert.equal(u.searchParams.get('data'), '2026-10');
    assert.equal(u.searchParams.get('data').length, 7);
    assert.equal(u.searchParams.get('stations'), `HU000B;${p.partner}`);
    const centred = ['lat', 'lng', 'zoom'].filter((k) => u.searchParams.has(k));
    assert.ok(centred.length === 0 || centred.length === 3, p.link);
    assert.equal(p.cutoff, '2026-10-31');
    assert.ok(p.credit.includes('CC BY 4.0'));
  }
  assert.equal(model.GMN_URL, 'https://globalmeteornetwork.org/data/');
});

test('your camera: country, camera and sort pickers first in the intro, and a typed code (AE30)', async () => {
  const html = fs.readFileSync(path.join(SITE, 'index.html'), 'utf8');
  const intro = html.match(/<section id="intro"[\s\S]*?<\/section>/)[0];
  assert.match(intro.match(/<(form|h1|p|ul)\b[^>]*>/)[0], /<form id="camera-form"/);
  for (const id of ['country-pick', 'camera-pick', 'sort-pick', 'status-pick', 'change-pick']) assert.match(intro, new RegExp(`<select[^>]*id="${id}"`), id);
  assert.match(intro, /<input[^>]*id="fragile-pick"[^>]*type="checkbox"|<input[^>]*type="checkbox"[^>]*id="fragile-pick"/);
  assert.match(intro, /<input[^>]*id="camera"/);
  for (const key of ['camera_label', 'camera_open', 'camera_saved', 'camera_placeholder', 'camera_country', 'camera_pick', 'camera_sort', 'camera_status', 'camera_change',
    'camera_fragile', 'camera_type', 'camera_none', 'camera_all', 'camera_orbits', 'sort_az', 'sort_za', 'sort_most', 'sort_least', 'loading_short']) {
    assert.ok(TEXT.en[key] && TEXT.es[key], key);
  }
  assert.equal(model.cameraHref(' es001g '), '#/station/ES001G');
  assert.deepEqual(model.route(model.cameraHref(' es001g ')), { view: 'station', code: 'ES001G' });
  assert.equal(model.cameraHref('   '), null);
});

test('my cameras: route, link, list from the store and from a link (AE31)', async () => {
  assert.deepEqual(model.route('#/mine/es001g, ES001H,es001g'), { view: 'mine', codes: ['ES001G', 'ES001H'] });
  assert.equal(model.mineHref(['ES001G', 'ES001H']), '#/mine/ES001G,ES001H');
  const v = await model.view(app, model.route('#/mine/ES001G,ES001H'));
  assert.equal(v.view, 'mine');
  const pick = (rows) => rows.map((r) => [r.station, r.status, r.partners, r.solo_partners]);
  assert.deepEqual(pick(v.rows), [['ES001G', 'paired', 2, 1], ['ES001H', 'paired', 5, 4]]);
  assert.deepEqual(v.missing, []);
  const home = await model.view(app, { view: 'home' }, MONTH, ['ES001G', 'ES001H']);
  assert.deepEqual(pick(home.mine), pick(v.rows));
  const bad = await model.view(app, model.route('#/mine/ES001G,ZZ9999'));
  assert.deepEqual(bad.missing, ['ZZ9999']);
  assert.deepEqual(bad.rows.map((r) => r.station), ['ES001G']);
  for (const key of ['mine_title', 'mine_note', 'mine_share', 'mine_keep', 'mine_kept', 'mine_missing', 'mine_empty', 'follow', 'following', 'unfollow', 'follow_failed']) {
    assert.ok(TEXT.en[key] && TEXT.es[key], key);
  }
});

test('my cameras: follow keeps order, storage that refuses says so', () => {
  assert.deepEqual(model.follow(['ES001G'], 'ES001H'), ['ES001G', 'ES001H']);
  assert.deepEqual(model.follow(['ES001G', 'ES001H'], 'ES001G'), ['ES001G', 'ES001H']);
  assert.deepEqual(model.unfollow(['ES001G', 'ES001H'], 'ES001G'), ['ES001H']);
  const broken = model.makeStore({ getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); } });
  assert.equal(broken.get('mine'), null);
  assert.equal(broken.set('mine', '[]'), false);
  const mem = {};
  const ok = model.makeStore({ getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; } });
  assert.equal(ok.set('mine', '["ES001G"]'), true);
  assert.equal(mem['sw-mine'], '["ES001G"]');
  assert.equal(model.makeStore(undefined).set('x', '1'), false);
});

test('sortBy: A-Z, Z-A, most and fewest orbits, ties by code', () => {
  const xs = [{ code: 'B', n: 5 }, { code: 'A', n: 5 }, { code: 'C', n: 9 }, { code: 'D', n: 1 }];
  const codes = (mode) => model.sortBy(xs, 'n', mode).map((x) => x.code).join('');
  assert.equal(codes('az'), 'ABCD');
  assert.equal(codes('za'), 'DCBA');
  assert.equal(codes('most'), 'CABD');
  assert.equal(codes('least'), 'DABC');
  assert.equal(xs.map((x) => x.code).join(''), 'BACD');
});

test('filterCameras: country, status, change and depends on one partner', async () => {
  const rows = await app.run('cameras', { month: MONTH });
  const f = (o) => model.filterCameras(rows, o);
  const es = f({ country: 'ES' });
  assert.ok(es.length > 10 && es.every((r) => r.country === 'ES'));
  const fragile = f({ country: 'ES', fragile: true });
  assert.ok(fragile.some((r) => r.station === 'ES001G'));
  assert.ok(fragile.every((r) => r.status === 'paired' && r.solo_partners === 1));
  assert.equal(f({ fragile: true }).length, 51);
  assert.equal(f({ change: 'stopped' }).length, 45);
  assert.equal(f({ status: 'running_no_partner' }).length, cli('lonely_cameras', { country: null, month: MONTH }).length);
  assert.equal(f({}).length, rows.length);
  const g = rows.find((r) => r.station === 'ES001G');
  assert.equal(g.country_orbits, cli('country', { country: 'ES', month: MONTH })[0].orbits);
});

test('home intro: what it is for, for whom, and each question links to a real example', () => {
  const html = fs.readFileSync(path.join(SITE, 'index.html'), 'utf8');
  const intro = html.match(/<section id="intro"[\s\S]*?<\/section>/);
  assert.ok(intro, 'index.html has #intro');
  for (const key of ['intro_title', 'intro_what', 'intro_who', 'intro_questions', 'intro_search']) assert.match(intro[0], new RegExp(`data-t="${key}"`), key);
  const links = [...intro[0].matchAll(/<a href="(#\/[^"]+)" data-t="(intro_q_\w+)"/g)];
  assert.ok(links.length >= 7, `${links.length} questions`);
  for (const [, href, key] of links) {
    const r = model.route(href);
    assert.notEqual(r.view, 'home', href);
    assert.ok(TEXT.en[key] && TEXT.es[key], key);
    if (r.view === 'country') assert.ok(cli('country', { country: r.code, month: MONTH }).length, href);
    else if (r.code) assert.ok(cli('take_down', { station: r.code, month: MONTH }).length, href);
  }
});

test('copy keys: same keys in English and Spanish, every _tech with its _plain', () => {
  assert.deepEqual(Object.keys(TEXT.es).sort(), Object.keys(TEXT.en).sort());
  for (const k of Object.keys(TEXT.en)) {
    if (k.endsWith('_tech')) assert.ok(`${k.slice(0, -5)}_plain` in TEXT.en, k);
    if (k.endsWith('_plain')) assert.ok(`${k.slice(0, -6)}_tech` in TEXT.en, k);
  }
  assert.equal(t('xx', 'title'), TEXT.en.title);
  for (const code of ['running_no_partner', 'uploaded_zero', 'no_upload', 'paired', 'loses_only_partner', 'left_with_one', 'different_islands', 'no_partner']) {
    assert.ok(t('es', `code_${code}`), code);
  }
});

test('header toggles: three icon groups, one pressed button per option, labels in both languages', () => {
  const html = fs.readFileSync(path.join(SITE, 'index.html'), 'utf8');
  assert.equal((html.match(/class="seg"/g) || []).length, 3);
  for (const attr of ['data-lang="en"', 'data-lang="es"', 'data-theme-set="light"', 'data-theme-set="dark"', 'data-register-set="plain"', 'data-register-set="tech"']) {
    assert.match(html, new RegExp(`<button[^>]*${attr}[^>]*aria-pressed=`), attr);
  }
  assert.equal((html.match(/<svg[^>]*aria-hidden="true"/g) || []).length, 5);
  for (const lang of ['en', 'es']) for (const k of ['lang_label', 'theme_label', 'register_label']) assert.notEqual(t(lang, k), k, `${lang} ${k}`);
});

test('shared link has a preview and an icon, fonts are self-hosted, loading steps are in words', () => {
  const html = fs.readFileSync(path.join(SITE, 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(SITE, 'style.css'), 'utf8');
  for (const tag of ['og:title', 'og:description', 'og:image', 'twitter:card', 'theme-color', 'rel="icon"']) assert.ok(html.includes(tag), tag);
  assert.ok(fs.existsSync(path.join(SITE, 'og.png')));
  assert.ok(!/fonts\.googleapis|fonts\.gstatic/.test(html + css));
  const fonts = [...css.matchAll(/url\((fonts\/[^)]+)\)/g)].map((m) => m[1]);
  assert.equal(fonts.length, 2);
  for (const f of fonts) assert.ok(fs.existsSync(path.join(SITE, f)), f);
  for (const lang of ['en', 'es']) for (const k of ['loading_stats', 'loading_pairs', 'loading_partners']) {
    assert.ok(t(lang, k) !== k && !/\b(stats|pairs)\b/.test(t(lang, k)), `${lang} ${k}`);
  }
});

test('site style uses the design system: same token blocks, no stray colours, focus ring, reduced motion', () => {
  const css = fs.readFileSync(path.join(SITE, 'style.css'), 'utf8');
  const design = fs.readFileSync(path.join(SITE, '..', 'docs', 'DESIGN.md'), 'utf8');
  const block = (s, sel) => s.match(new RegExp(`${sel.replace(/[[\]"=]/g, (c) => `\\${c}`)} \\{[\\s\\S]*?\\n\\}`))?.[0];
  for (const sel of [':root', '[data-theme="dark"]']) {
    assert.ok(block(css, sel), `style.css ${sel}`);
    assert.equal(block(css, sel), block(design, sel), sel);
  }
  const rest = css.replace(block(css, ':root'), '').replace(block(css, '[data-theme="dark"]'), '').replace(/@media print \{[\s\S]*?\n\}/, '');
  assert.deepEqual(rest.match(/#[0-9a-f]{3,6}\b/gi) ?? [], []);
  assert.match(css, /:focus-visible/);
  assert.match(css, /prefers-reduced-motion: reduce/);
});

test('a WASM trap gives the reload state with the CLI command', async () => {
  const trapped = await model.guard(async () => { throw new WebAssembly.RuntimeError('unreachable'); }, isWasmTrap);
  assert.equal(trapped.trap, true);
  assert.ok(trapped.cli.startsWith('relate --load '));
  const other = await model.guard(async () => { throw new Error('boom'); }, isWasmTrap).catch((e) => e.message);
  assert.equal(other, 'boom');
});

test('missing page data says data not found', async () => {
  const fail = () => Promise.reject(new Error('data/stats.json: 404'));
  await assert.rejects(model.load({ wasm: null, getJson: fail, getText: fail }), { message: 'data_missing' });
});
