import { cutoff, needsTurn } from '../model.js';

export async function data(app, r, month = app.month) {
  const [station] = await app.run('take_down', { station: r.code, month });
  if (!station) return { view: 'not_found', code: r.code };
  for (const m of app.months ?? []) if (m.id < month && app.loadPairs) await app.loadPairs(m.id);
  if (app.loadCountryPartners) await app.loadCountryPartners(r.code.slice(0, 2));
  const rows = await app.run('could_turn', { station: r.code, month });
  const info = app.monthInfo(month);
  return { view: 'turn', month: info, cutoff: cutoff(info), station, rows };
}

export function render(v, ui) {
  const { h, tr, num, stationLink } = ui;
  const s = v.station;
  const best = (k) => v.rows.filter((r) => r[k] > 0).sort((a, b) => b[k] - a[k] || a.other.localeCompare(b.other))[0];
  const b45 = best('km2_45');
  const b90 = best('km2_90');
  const capped = (r) => Math.abs(r.turn_deg) > 45 && r.km2_45 != null;
  return h('div', {},
    h('section', { class: 'card head' },
      h('h1', {}, tr('turn_title', { code: s.station })),
      ui.monthLine(v),
      h('p', { class: 'note' }, tr('turn_estimate', { code: s.station }))),
    h('section', { class: 'card' },
      needsTurn(s) ? null : h('p', {}, tr('turn_not_needed', { code: s.station, solo: num(s.solo_partners) })),
      b45 || b90 ? h('p', {}, [b45 && tr('turn_best', { cap: num(45), other: b45.other, km2: num(b45.km2_45) }), b90 && tr('turn_best', { cap: num(90), other: b90.other, km2: num(b90.km2_90) })].filter(Boolean).join(' · ')) : null,
      v.rows.length ? h('ul', { class: 'partners' }, v.rows.map((r) => h('li', {},
        h('div', {}, stationLink(r.other), ' ', tr('km', { n: num(r.km) }), h('strong', { class: 'badge' }, tr('estimate')),
          r.paired_month ? [' ', h('strong', { class: 'badge' }, tr('paired_before', { month: `${r.paired_month.slice(0, 4)}-${r.paired_month.slice(4)}`, n: num(r.paired_meteors) }))] : null),
        h('div', {}, tr('turn_row', { from: num(r.az), to: num(r.to_az), deg: num(r.turn_deg), km2: num(r.km2) })),
        capped(r) ? h('div', { class: 'small' }, tr('turn_capped', { km2_45: num(r.km2_45), km2_90: num(r.km2_90) })) : null,
        h('div', { class: 'muted small' }, tr('aims', { code: s.station, az: num(r.az), alt: num(r.alt), other: r.other, oaz: num(r.other_az), oalt: num(r.other_alt) }),
          ' · ', tr('fov_date', { date: r.fov_date }), r.aim_changed ? h('strong', { class: 'badge' }, tr('aim_changed')) : null))))
        : needsTurn(s) ? h('p', { class: 'muted' }, tr('turn_none')) : null,
      ui.credit()));
}
