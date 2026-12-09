import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'node:fs';
import { SITE, MONTH, STORE12, cli, canon, loadApp } from './page_setup.mjs';

const model = await import(path.join(SITE, 'model.js'));
const country = await import(path.join(SITE, 'views', 'country.js'));
const changes = await import(path.join(SITE, 'views', 'changes.js'));
const turn = await import(path.join(SITE, 'views', 'turn.js'));
const chain = await import(path.join(SITE, 'views', 'chain.js'));
const { t, verdictText, TEXT } = await import(path.join(SITE, 'text.js'));

let app;
let cleanup;
before(async () => { ({ app, cleanup } = await loadApp()); });
after(() => cleanup());

test('routes for the new views', () => {
  assert.deepEqual(model.route('#/changes'), { view: 'changes' });
  assert.deepEqual(model.route('#/turn/es000c'), { view: 'turn', code: 'ES000C' });
  assert.deepEqual(model.route('#/chain/ES0019/de0001'), { view: 'chain', code: 'ES0019', other: 'DE0001' });
});

test('ES000C: who could turn lists cameras with both aims, marked as an estimate (AE14)', async () => {
  const v = await turn.data(app, model.route('#/turn/ES000C'));
  assert.equal(v.view, 'turn');
  assert.ok(v.rows.length >= 1);
  for (const r of v.rows) {
    for (const k of ['az', 'alt', 'other_az', 'other_alt', 'km2', 'turn_deg']) assert.notEqual(r[k], null, k);
    assert.equal(r.estimate, true);
  }
  assert.match(t('en', 'turn_estimate'), /estimate/i);
});

test('ES001G: 2 partners, 1 confirms alone, from the store (AE29)', async () => {
  const v = await model.view(app, model.route('#/station/ES001G'));
  assert.equal(v.station.solo_partners, 1);
  assert.equal(v.partners.length, 2);
  assert.equal(t('en', 'stats_row', 'plain', { nights: '1', detections: '1', orbits: '1', partners: '2', solo: '1' }), '1 night · 1 detection · 1 orbit · 2 partners, 1 confirms alone');
  assert.match(t('es', 'stats_row', 'plain', { nights: '1', detections: '1', orbits: '1', partners: '2', solo: '1' }), /2 parejas, 1 confirma sola/);
});

test('the station view carries the store verdict and says it in one sentence (AE32)', async () => {
  const g = await model.view(app, model.route('#/station/ES001G'));
  assert.deepEqual(canon([g.verdict]), canon(cli('verdict', { station: 'ES001G', month: MONTH })));
  for (const lang of ['en', 'es']) {
    for (const reg of ['plain', 'tech']) {
      const s = verdictText(lang, reg, g.verdict);
      assert.match(s, /ES0013/);
      assert.match(s, /137/);
      assert.match(s, /\b2\b/);
    }
  }
  const c = await model.view(app, model.route('#/station/ES000C'));
  const en = verdictText('en', 'plain', c.verdict);
  assert.match(en, /ES000Q/);
  assert.match(en, /43/);
  assert.match(en, /27 km/);
  assert.match(en, /estimate/i);
  assert.match(verdictText('es', 'plain', c.verdict), /estimaci/i);
});

test('a camera that paired before leads with that month and calibration (AE34)', () => {
  const v = { station: 'UK000B', status: 'running_no_partner', partners: 0, solo_partners: 0, action: 'turn', other: 'UK007J', n: 7279, km: 205, turn_deg: 166, estimate: true, paired_before: '202603', partners_before: 8 };
  const en = verdictText('en', 'plain', v);
  assert.ok(en.indexOf('calibration') < en.indexOf('UK007J'), en);
  assert.match(en, /2026-03/);
  assert.match(en, /\b8\b/);
  assert.match(en, /estimate/i);
  assert.match(verdictText('es', 'plain', v), /calibraci/);
});

test('verdict sentences for upload and nothing to do', () => {
  assert.match(verdictText('en', 'plain', { station: 'AQ000A', status: 'no_upload', partners: 0, solo_partners: 0, action: 'upload' }), /no data/i);
  const none = verdictText('en', 'plain', { station: 'XX0001', status: 'running_no_partner', partners: 0, solo_partners: 0, action: 'none' });
  assert.doesNotMatch(none, /turn|talk/i);
});

test('counts agree with their noun in both languages', () => {
  assert.equal(t('en', 'back_row', 'plain', { orbits: '1', partners: '1', before: '277', prev: '2026-09' }), '1 orbit with 1 partner; 277 detections and no orbit in 2026-09');
  assert.equal(t('en', 'back_row', 'plain', { orbits: '592', partners: '24', before: '2,502', prev: '2026-09' }), '592 orbits with 24 partners; 2,502 detections and no orbit in 2026-09');
  assert.equal(t('es', 'mine_row', 'plain', { partners: '1', solo: '1' }), '1 pareja · 1 confirma sola');
  assert.equal(t('es', 'mine_row', 'plain', { partners: '5', solo: '4' }), '5 parejas · 4 confirman solas');
  assert.equal(t('en', 'orbits_lost', 'plain', { n: '1' }), '1 orbit loses its second witness');
  for (const lang of ['en', 'es']) {
    const table = TEXT[lang];
    for (const [k, v] of Object.entries({ ...TEXT.en, ...table })) {
      for (const [, unit] of String(v).matchAll(/\{\w+\|(\w+)\}/g)) {
        assert.ok(table[`u_${unit}`] && table[`u_${unit}_one`], `${lang} ${k}: u_${unit}`);
      }
    }
  }
});

test('Spain report: every number is the store query answer (AE15)', async () => {
  const v = await country.data(app, model.route('#/country/ES'));
  assert.equal(v.view, 'country');
  assert.deepEqual(canon([v.report]), canon(cli('country', { country: 'ES', month: MONTH })));
});

test('Spain report: groups add up to its cameras', async () => {
  const { report } = await country.data(app, model.route('#/country/ES'));
  const g = report.groups;
  assert.equal(g.paired + g.running_no_partner + g.uploaded_zero + g.no_upload, report.stations);
  assert.ok(report.single_partner.length <= g.paired);
  assert.ok(report.three_station_orbits > 0);
  assert.ok(report.nearest.length >= 1);
});

test('country: every camera listed once, confirming first, and the closest-group rows only outside the largest group', async () => {
  const es = await country.data(app, model.route('#/country/ES'));
  assert.equal(es.cameras.length, es.report.stations);
  assert.ok(es.cameras.every((r) => r.country === 'ES'));
  assert.equal(new Set(es.cameras.map((r) => r.station)).size, es.cameras.length);
  const first = es.cameras.findIndex((r) => r.status !== 'paired');
  assert.ok(es.cameras.slice(0, first).every((r, i, a) => !i || a[i - 1].orbits >= r.orbits));
  assert.ok(es.cameras.slice(first).every((r) => r.status !== 'paired'));
  assert.deepEqual(es.nearest.map((n) => n.km), [470]);
  const hr = await country.data(app, model.route('#/country/HR'));
  assert.equal(hr.cameras.length, hr.report.stations);
  assert.deepEqual(hr.nearest, []);
});

test('a station first seen this month is new, not lost or lonely', async () => {
  const v = await country.data(app, model.route('#/country/AU'));
  assert.ok(v.report.new.includes('AU000B'));
  assert.ok(!v.report.lost.some((r) => r.station === 'AU000B'));
  assert.ok(!v.lonely.some((r) => r.station === 'AU000B'));
});

test('a country with a single station has no island of its own to split', async () => {
  const v = await country.data(app, model.route('#/country/CK'));
  assert.equal(v.report.stations, 1);
  assert.equal(v.single, true);
  assert.ok(t('en', 'no_island_to_split').length > 10);
});

test('changes: 46 stopped or moved, NZ002C lost 408', async () => {
  const v = await changes.data(app, model.route('#/changes'));
  assert.equal(v.stopped.length, 46);
  assert.equal(v.lost.find((r) => r.station === 'NZ002C').lost, 408);
  assert.ok(v.new.length > 0);
  assert.ok(v.stopped.some((r) => r.change === 'possibly_moved'));
});

test('changes: the fixture has no previous month, so nothing came back', async () => {
  const v = await changes.data(app, model.route('#/changes'));
  assert.deepEqual(v.returned, []);
  for (const key of ['back_title', 'back_note_plain', 'back_note_tech', 'back_row']) assert.ok(t('en', key) !== key && t('es', key) !== key, key);
});

test('12 months: 12 stations came back in October, US000U first (AE35)', { skip: !fs.existsSync(STORE12) && 'needs store/gmn.rl' }, async () => {
  const full = await loadApp(STORE12);
  try {
    const v = await changes.data(full.app, model.route('#/changes'));
    assert.equal(v.returned.length, 12);
    const u = v.returned[0];
    assert.deepEqual([u.station, u.orbits, u.partners, u.detections_before], ['US000U', 592, 24, 2502]);
  } finally {
    full.cleanup();
  }
});

test('chain: unknown codes are not found, different islands are named, a path carries its meteors', async () => {
  const none = await chain.data(app, model.route('#/chain/ZZ9999/ZZ9998'));
  assert.deepEqual([none.view, none.missing], ['not_found', ['ZZ9999', 'ZZ9998']]);
  const apart = await chain.data(app, model.route('#/chain/ES0019/DE0001'));
  assert.equal(apart.row.reason, 'different_islands');
  assert.ok(apart.row.island && apart.row.other_island);
  const path = await chain.data(app, model.route('#/chain/DE0001/HU000B'));
  assert.equal(path.row.reason, null);
  assert.equal(path.row.meteors.length, path.row.path.length - 1);
});

test('station and country history views', async () => {
  const history = await import(path.join(SITE, 'views', 'history.js'));
  assert.deepEqual(model.route('#/history/station/es000c'), { view: 'history', kind: 'station', code: 'ES000C' });
  const s = await history.data(app, model.route('#/history/station/ES000C'));
  const oct = s.rows.find((r) => r.month === MONTH);
  assert.deepEqual([oct.nights, oct.detections, oct.orbits], [31, 1797, 0]);
  const c = await history.data(app, model.route('#/history/country/ES'));
  assert.equal(c.rows[c.rows.length - 1].two_station_share, cli('country', { country: 'ES', month: MONTH })[0].two_station_share);
  assert.equal((await history.data(app, model.route('#/history/station/ZZ9999'))).view, 'not_found');
});

test('12 months: a station history on the page equals the CLI on the store', { skip: !fs.existsSync(STORE12) && 'needs store/gmn.rl' }, async () => {
  const history = await import(path.join(SITE, 'views', 'history.js'));
  const full = await loadApp(STORE12);
  try {
    const t0 = Date.now();
    const v = await history.data(full.app, model.route('#/history/station/HU000B'));
    const ms = Date.now() - t0;
    assert.equal(v.rows.length, 12);
    assert.deepEqual(canon(v.rows), canon(cli('station_history', { station: 'HU000B' }, STORE12)));
    console.log(`history HU000B with partners-HU loaded in ${ms} ms`);
  } finally {
    full.cleanup();
  }
});

test('country: few partners first puts running cameras by fewest partners, and the turn link follows the turn rule (AE40)', async () => {
  const rows = [
    { station: 'A', status: 'no_upload', partners: 0, solo_partners: 0, orbits: 0 },
    { station: 'B', status: 'paired', partners: 3, solo_partners: 1, orbits: 40 },
    { station: 'C', status: 'running_no_partner', partners: 0, solo_partners: 0, orbits: 0 },
    { station: 'D', status: 'paired', partners: 1, solo_partners: 1, orbits: 5 },
    { station: 'E', status: 'paired', partners: 1, solo_partners: 1, orbits: 9 },
  ];
  assert.deepEqual(model.fewPartnersFirst(rows).map((r) => r.station), ['C', 'E', 'D', 'B', 'A']);
  assert.deepEqual(rows.filter(model.canTurn).map((r) => r.station), ['B', 'C', 'D', 'E']);
  const uk = await country.data(app, model.route('#/country/UK'));
  const first = model.fewPartnersFirst(uk.cameras)[0];
  assert.equal(first.status, 'running_no_partner');
  assert.deepEqual(model.fewPartnersFirst(uk.cameras).slice(0, 3).map((r) => r.station), ['UK000B', 'UK001E', 'UK003V']);
});
