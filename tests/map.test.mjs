import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { SITE, MONTH, cli, canon, loadApp } from './page_setup.mjs';

const model = await import(path.join(SITE, 'model.js'));
const map = await import(path.join(SITE, 'views', 'map.js'));
const { TEXT, t } = await import(path.join(SITE, 'text.js'));

let app;
let cleanup;
before(async () => { ({ app, cleanup } = await loadApp()); });
after(() => cleanup());

test('the map route and its link', () => {
  assert.deepEqual(model.route('#/map/es001g'), { view: 'map', code: 'ES001G' });
});

test('ES001G: one line to ES0013 labelled 144, partner count equal to the take-down, nearest and farthest (AE25)', async () => {
  const v = await map.data(app, model.route('#/map/ES001G'));
  assert.equal(v.view, 'map');
  assert.deepEqual(v.lines.map((l) => [l.partner, l.meteors]), [['ES0013', 144]]);
  const down = (await app.run('take_down', { station: 'ES001G', month: MONTH })).filter((r) => r.partner);
  assert.equal(v.partners.length, down.length);
  assert.deepEqual([v.nearest.partner, v.nearest.km], ['ES001H', 0]);
  assert.deepEqual([v.farthest.partner, v.farthest.km], ['ES0013', 283]);
  assert.ok(v.fov.ES001G && v.fov.ES0013, 'fov outlines of the station and its partner');
});

test('the partner map and map points on WASM equal the CLI', async () => {
  for (const [name, params] of [['partner_map', { station: 'ES001G', month: MONTH }], ['partner_map', { station: 'HU000B', month: MONTH }], ['map_points', { month: MONTH }]]) {
    assert.deepEqual(canon(await app.run(name, params)), canon(cli(name, params)), `${name} ${JSON.stringify(params)}`);
  }
});

test('map lines are drawn as trails: one gradient per line, dash length set', async () => {
  const v = await map.data(app, model.route('#/map/HU000B'));
  const out = map.svg(v, (k) => k);
  assert.equal((out.match(/<linearGradient /g) || []).length, v.lines.length);
  const lines = out.match(/<line [^>]*>/g) || [];
  assert.ok(lines.length >= v.lines.length);
  assert.ok(lines.every((l) => /stroke-dasharray="\d/.test(l) && /stroke="url\(#t\d+\)"/.test(l)));
});

test('two cameras at one site are one point', () => {
  const pts = map.points([
    { station: 'ES001G', lat: 36.88, lon: -2.02, site: '36.88,-2.02' },
    { station: 'ES001H', lat: 36.88, lon: -2.02, site: '36.88,-2.02' },
    { station: 'ES0013', lat: 38.84, lon: 0.03, site: '38.84,0.03' },
  ]);
  assert.equal(pts.length, 2);
  assert.deepEqual(pts.find((p) => p.site === '36.88,-2.02').codes, ['ES001G', 'ES001H']);
});

test('a line across ±180° is split in two at the edges', () => {
  const s = map.segments({ lat: -40, lon: 179 }, { lat: -42, lon: -179 });
  assert.equal(s.length, 2);
  assert.deepEqual(s[0][1], { lat: -41, lon: 180 });
  assert.deepEqual(s[1][0], { lat: -41, lon: -180 });
  assert.equal(map.segments({ lat: 0, lon: 10 }, { lat: 1, lon: 20 }).length, 1);
});

test('meteor bands', () => {
  assert.deepEqual([1, 2, 9, 10, 49, 50, 144].map(map.band), [1, 2, 2, 3, 3, 4, 4]);
});

test('map copy in both languages', () => {
  for (const k of ['map_link', 'map_title', 'map_partners', 'map_partners_one', 'map_nearest', 'map_farthest', 'map_legend', 'map_none', 'map_row', 'map_fov']) {
    for (const lang of ['en', 'es']) assert.ok(k in TEXT[lang] || `${k}_plain` in TEXT[lang], `${lang} ${k}`);
    assert.notEqual(t('es', k), t('en', k), k);
  }
});
