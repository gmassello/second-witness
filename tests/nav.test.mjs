import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'site');
const model = await import(path.join(SITE, 'model.js'));
const { TEXT } = await import(path.join(SITE, 'text.js'));
const at = (hash) => model.crumbs(model.route(hash));

test('nav: a station sub-page walks back to its station, its country and the network', () => {
  assert.deepEqual(at('#/history/station/BR001W'), [
    { key: 'home_link', href: '#/' }, { country: 'BR', href: '#/country/BR' }, { code: 'BR001W', href: '#/station/BR001W' }, { key: 'tab_history' }]);
  assert.deepEqual(at('#/station/ES001G').at(-1), { code: 'ES001G' });
  assert.deepEqual(at('#/turn/AU0047').at(-1), { key: 'tab_turn' });
  assert.deepEqual(at('#/chain/DE0001/HU000B').at(-1), { key: 'tab_chain' });
});

test('nav: country, its history and the network pages', () => {
  assert.deepEqual(at('#/'), []);
  assert.deepEqual(at('#/country/ES'), [{ key: 'home_link', href: '#/' }, { country: 'ES' }]);
  assert.deepEqual(at('#/history/country/ES').at(-1), { key: 'tab_history' });
  assert.deepEqual(at('#/changes').at(-1), { key: 'changes_title' });
  assert.deepEqual(at('#/mine/ES001G').at(-1), { key: 'mine_title' });
  assert.deepEqual(at('#/chain//').at(-1), { key: 'tab_chain' });
});

test('nav: station tabs link the same code and mark only the current page', () => {
  const tabs = model.stationTabs('ES001G', 'map');
  assert.equal(tabs.length, 6);
  assert.deepEqual(tabs.filter((t) => t.current).map((t) => t.key), ['tab_map']);
  assert.ok(tabs.every((t) => t.href.includes('ES001G')));
  assert.equal(model.stationOf(model.route('#/history/country/ES')), null);
});

test('nav: every crumb and tab key has copy in both languages', () => {
  const hashes = ['#/station/A', '#/turn/A', '#/map/A', '#/talk/A', '#/history/station/A', '#/chain/A/', '#/changes', '#/last-night', '#/mine/A', '#/history/country/ES'];
  const keys = new Set(hashes.flatMap((x) => at(x).map((c) => c.key).filter(Boolean)));
  for (const k of keys) for (const lang of ['en', 'es']) assert.ok(TEXT[lang][k], `${lang}.${k}`);
});

test('turn: a paired camera with two or more partners confirming alone does not need to turn', () => {
  assert.equal(model.needsTurn({ status: 'paired', solo_partners: 52 }), false);
  assert.equal(model.needsTurn({ status: 'paired', solo_partners: 1 }), true);
  assert.equal(model.needsTurn({ status: 'running_no_partner', solo_partners: 0 }), true);
});

test('month in the link: the route keeps its view and reads ?m=YYYYMM (AE38)', () => {
  assert.deepEqual(model.route('#/station/us003k?m=202611'), { view: 'station', code: 'US003K', month: '202611' });
  assert.deepEqual(model.route('#/turn/US003K'), { view: 'turn', code: 'US003K' });
  assert.deepEqual(model.route('#/?m=202610'), { view: 'home', month: '202610' });
  assert.deepEqual(model.route('#/chain/DE0001/HU000B?m=202610'), { view: 'chain', code: 'DE0001', other: 'HU000B', month: '202610' });
  assert.deepEqual(model.route('#/changes?m=2026'), { view: 'changes' });
  assert.equal(model.withMonth('#/station/US003K', '202611', '202612'), '#/station/US003K?m=202611');
  assert.equal(model.withMonth('#/station/US003K?m=202611', '202612', '202612'), '#/station/US003K');
  assert.equal(model.withMonth('', '202611', '202612'), '#/?m=202611');
});

test('default month: a partial month under 15 days opens on the last closed month (AE38)', () => {
  const months = [{ id: '202610', partial: false }, { id: '202612', partial: true, as_of: '2026-12-09' }];
  assert.equal(model.defaultMonth(months, ['202610', '202612']), '202610');
  assert.equal(model.defaultMonth([months[0], { ...months[1], as_of: '2026-12-15' }], ['202610', '202612']), '202612');
  assert.equal(model.defaultMonth([months[1]], ['202612']), '202612');
  assert.equal(model.defaultMonth([months[0]], ['202610']), '202610');
});

test('the partial month says how many days it has so far, in both languages', async () => {
  const { t } = await import(path.join(SITE, 'text.js'));
  assert.equal(t('en', 'partial_days', 'plain', { n: '9' }), '9 days so far');
  assert.equal(t('en', 'partial_days', 'plain', { n: '1' }), '1 day so far');
  assert.equal(t('es', 'partial_days', 'plain', { n: '9' }), '9 días hasta ahora');
});
