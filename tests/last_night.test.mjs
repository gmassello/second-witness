import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { ROOT, SITE, cli, canon, loadApp } from './page_setup.mjs';

const model = await import(path.join(SITE, 'model.js'));
const lastNight = await import(path.join(SITE, 'views', 'last_night.js'));
const { t } = await import(path.join(SITE, 'text.js'));
const CAUSES = ['decommissioned', 'server', 'upload_failure', 'clock', 'partial_night', 'cloudy', 'old_calibration', 'unknown', 'no_data'];

let app;
let cleanup;
let store;
let dir;
before(async () => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sw-night-'));
  const r = spawnSync('python3', [path.join(ROOT, 'tests', 'test_cause.py'), '--make', dir], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  store = r.stdout.trim().split('\n').pop();
  ({ app, cleanup } = await loadApp(store));
});
after(() => { cleanup(); fs.rmSync(dir, { recursive: true, force: true }); });

test('last night, the lonely list and the take-down on WASM equal the CLI on the partial store', async () => {
  for (const [name, params] of [['last_night', {}], ['lonely_cameras', { country: null, month: '202611' }], ['take_down', { station: 'ES0004', month: '202611' }]]) {
    assert.deepEqual(canon(await app.run(name, params)), canon(cli(name, params, store)), name);
  }
});

test('last night: the file pairs, the UTC range of its trajectories and the new ones marked (AE26)', async () => {
  assert.deepEqual(model.route('#/last-night'), { view: 'last_night' });
  const v = await lastNight.data(app, model.route('#/last-night'));
  assert.equal(v.view, 'last_night');
  assert.deepEqual([v.from, v.to], ['2026-11-24T18:00:00', '2026-11-25T03:30:00']);
  assert.deepEqual(v.rows.map((r) => [r.a, r.b, r.meteors, r.new]),
    [['ES0001', 'ES0002', 2, true], ['ES0002', 'PT0001', 1, true], ['ES0001', 'PT0001', 2, false]]);
});

test('the station view carries the probable cause with its night and source (AE24)', async () => {
  const v = await model.view(app, model.route('#/station/ES0004'));
  assert.deepEqual([v.station.cause, v.station.cause_night], ['clock', '2026-11-24']);
  assert.ok(v.station.cause_url.endsWith('_observation_summary.json'));
});

test('every cause has its copy in both languages and both registers', () => {
  for (const lang of ['en', 'es']) {
    for (const c of CAUSES) {
      for (const reg of ['plain', 'tech']) assert.notEqual(t(lang, `cause_${c}`, reg), `cause_${c}`, `${lang} ${c}`);
      assert.notEqual(t(lang, `code_cause_${c}`), `code_cause_${c}`, `${lang} short ${c}`);
    }
    for (const k of ['last_night_title', 'last_night_range', 'last_night_link', 'cause_title', 'code_pending', 'not_in_pipeline_title']) {
      assert.notEqual(t(lang, k), k, `${lang} ${k}`);
    }
  }
});
