import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { SITE, MONTH, cli, loadApp } from './page_setup.mjs';

const model = await import(path.join(SITE, 'model.js'));
const geo = await import(path.join(SITE, 'geometry.js'));
const plan = await import(path.join(SITE, 'views', 'plan.js'));

let app;
let cleanup;
before(async () => { ({ app, cleanup } = await loadApp()); });
after(() => cleanup());

const square = (lon, lat, half) => [lon - half, lat - half, lon + half, lat - half, lon + half, lat + half, lon - half, lat + half];

test('plan route keeps position and aim, and month links keep them (#16589)', () => {
  assert.deepEqual(model.route('#/plan?lat=36.88&lon=-2.02&az=294.6&alt=36&m=202610'), { view: 'plan', lat: 36.88, lon: -2.02, az: 294.6, alt: 36, month: '202610' });
  assert.deepEqual(model.route('#/plan?lat=x&lon='), { view: 'plan' });
  assert.equal(model.planHref({ lat: '36.88', lon: '-2.02', az: '', alt: '36' }), '#/plan?lat=36.88&lon=-2.02&alt=36');
  assert.equal(model.withMonth('#/plan?lat=1&lon=2', '202611', '202612'), '#/plan?lat=1&lon=2&m=202611');
  assert.equal(model.withMonth('#/plan?lat=1&lon=2&m=202611', '202612', '202612'), '#/plan?lat=1&lon=2');
  assert.deepEqual(model.crumbs(model.route('#/plan')), [{ key: 'home_link', href: '#/' }, { key: 'plan_title' }]);
});

test('ES001G position aimed at 294.6 and 36 lists ES0019 with the overlap who could turn gives, every row an estimate (AE33)', async () => {
  const turn = cli('could_turn', { station: 'ES001G', month: MONTH }).find((r) => r.other === 'ES0019');
  assert.equal(turn.km2, 102572);
  const v = await plan.data(app, model.route('#/plan?lat=36.88&lon=-2.02&az=294.6&alt=36'));
  assert.equal(v.tpl.station, 'ES001G');
  const row = v.rows.find((r) => r.station === 'ES0019');
  assert.ok(Math.abs(row.km2 - turn.km2) / turn.km2 < 0.01, `${row.km2} vs ${turn.km2}`);
  assert.equal(row.km, turn.km);
  const keys = v.rows.map((r) => [-r.km2, r.station]);
  assert.deepEqual(keys, [...keys].sort((a, b) => a[0] - b[0] || a[1].localeCompare(b[1])));
  assert.ok(v.rows.every((r) => r.km >= geo.MIN_KM && r.km <= geo.MAX_KM));
});

test('with no azimuth the page suggests headings, best first', async () => {
  const v = await plan.data(app, model.route('#/plan?lat=36.88&lon=-2.02'));
  assert.ok(v.suggestions.length > 0 && v.suggestions.length <= 5);
  assert.deepEqual(v.suggestions.map((s) => s.km2), [...v.suggestions.map((s) => s.km2)].sort((a, b) => b - a));
  assert.ok(v.suggestions.every((s) => s.az % 15 === 0 && s.cameras > 0));
});

test('a position with no camera within 600 km lists nothing', async () => {
  const v = await plan.data(app, model.route('#/plan?lat=-60&lon=-150&az=0'));
  assert.deepEqual(v.rows, []);
});

test('an invalid position asks again', async () => {
  const v = await plan.data(app, model.route('#/plan?lat=95&lon=10'));
  assert.equal(v.invalid, true);
});

test('overlaps are found across ±180°', () => {
  const cams = [
    { station: 'T', lat: 0, lon: 179.9, az: 90, alt: 40, nights: 0, orbits: 0 },
    { station: 'E', lat: 0, lon: -179.5, az: 270, alt: 40, nights: 1, orbits: 3, status: 'paired' },
  ];
  const fov = { T: square(-179.6, 0, 0.5), E: square(179.8, 0, 0.5) };
  const pos = { lat: 0, lon: 179.95 };
  const tpl = geo.template(pos, 40, cams, fov);
  const rows = geo.shared(tpl, 90, geo.reach(pos, cams.filter((c) => c.nights > 0).map((c) => ({ ...c, km: geo.haversineKm(pos, c) })), fov));
  assert.deepEqual(rows.map((r) => r.station), ['E']);
  assert.ok(rows[0].km2 > 0);
});

test('the header nav links to plan a new camera on every page, in both languages', async () => {
  const html = fs.readFileSync(path.join(SITE, 'index.html'), 'utf8');
  const nav = html.match(/<nav id="site-nav"[^>]*>(.*?)<\/nav>/s)[1];
  assert.match(nav, /<a href="#\/plan" data-t="nav_plan">New camera<\/a>/);
  const { t } = await import(path.join(SITE, 'text.js'));
  assert.equal(t('en', 'nav_plan'), 'New camera');
  assert.equal(t('es', 'nav_plan'), 'Nueva cámara');
});

test('near.cypher measures with Relate point.distance and agrees with the haversine within 1 km', async () => {
  const pos = { lat: 47.5, lon: 19.0 };
  const rows = await app.run('near', { month: MONTH, lat: pos.lat, lon: pos.lon, min_km: geo.MIN_KM, max_km: geo.MAX_KM });
  assert.ok(rows.length > 50);
  assert.ok(rows.every((r) => r.km >= geo.MIN_KM && r.km <= geo.MAX_KM && Math.abs(r.km - geo.haversineKm(pos, r)) < 1));
  assert.deepEqual(rows.map((r) => r.km), [...rows.map((r) => r.km)].sort((a, b) => a - b));
});
