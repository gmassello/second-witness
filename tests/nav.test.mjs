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
