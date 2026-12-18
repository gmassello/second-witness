import { cutoff, planHref } from '../model.js';
import { template, reach, shared, headings, MIN_KM, MAX_KM } from '../geometry.js';

const okLat = (x) => Number.isFinite(x) && Math.abs(x) <= 90;
const okLon = (x) => Number.isFinite(x) && Math.abs(x) <= 180;
const valid = (r) => okLat(r.lat) && okLon(r.lon);
const parse = (s) => (String(s).trim() === '' ? NaN : Number(s));

export async function data(app, r, month = app.month) {
  const info = app.monthInfo(month);
  const base = { view: 'plan', month: info, cutoff: cutoff(info), input: r };
  if (!valid(r)) return { ...base, invalid: r.lat !== undefined || r.lon !== undefined };
  const pos = { lat: r.lat, lon: r.lon };
  const cameras = await app.run('map_points', { month });
  const fov = await app.loadFov();
  const tpl = template(pos, r.alt, cameras, fov);
  if (!tpl) return { ...base, tpl: null };
  const others = reach(pos, await app.run('near', { month, lat: pos.lat, lon: pos.lon, min_km: MIN_KM, max_km: MAX_KM }), fov);
  if (Number.isFinite(r.az)) return { ...base, tpl, az: ((r.az % 360) + 360) % 360, rows: shared(tpl, r.az, others) };
  return { ...base, tpl, suggestions: headings(tpl, others).slice(0, 5) };
}

export function render(v, ui) {
  const { h, tr, num, stationLink } = ui;
  const bad = v.invalid ? { lat: !okLat(v.input.lat), lon: !okLon(v.input.lon) } : {};
  const field = (k, step) => h('label', {}, tr(`plan_${k}`), ' ',
    h('input', { id: `plan-${k}`, name: k, type: 'number', step, inputmode: 'decimal', value: v.input[k] ?? '',
      'aria-invalid': bad[k] ? 'true' : null, 'aria-describedby': bad[k] ? 'plan-error' : null }));
  const error = h('p', { id: 'plan-error', role: 'alert', class: 'error' }, v.invalid ? tr('plan_invalid') : '');
  const go = (extra = {}) => {
    const el = (k) => document.getElementById(`plan-${k}`);
    const val = (k) => el(k)?.value ?? '';
    const wrong = [['lat', okLat], ['lon', okLon]].filter(([k, ok]) => !ok(parse(val(k)))).map(([k]) => k);
    if (wrong.length) {
      for (const k of ['lat', 'lon']) {
        if (wrong.includes(k)) { el(k).setAttribute('aria-invalid', 'true'); el(k).setAttribute('aria-describedby', 'plan-error'); }
        else { el(k).removeAttribute('aria-invalid'); el(k).removeAttribute('aria-describedby'); }
      }
      error.textContent = tr('plan_invalid');
      el(wrong[0]).focus();
      return;
    }
    location.hash = ui.monthHref(planHref({ lat: val('lat'), lon: val('lon'), az: val('az'), alt: val('alt'), ...extra }));
  };
  const form = h('form', { class: 'plan-form', novalidate: true, onsubmit: (e) => { e.preventDefault(); ui.keep('plan-show'); go(); } },
    field('lat', 'any'), field('lon', 'any'), field('az', 'any'), field('alt', 'any'),
    h('button', { id: 'plan-show', type: 'submit' }, tr('plan_show')));
  const result = [];
  if (v.tpl === null) result.push(h('p', { class: 'muted' }, tr('plan_no_template')));
  if (v.tpl) {
    const az = v.az ?? v.suggestions?.[0]?.az ?? v.tpl.az;
    result.push(h('p', { class: 'note' }, tr('plan_template', { code: v.tpl.station, alt: num(v.tpl.alt ?? 0), km: num(v.tpl.km), az: num(Math.round(az)) })));
  }
  if (v.rows?.length) result.unshift(h('p', { role: 'status' }, tr('plan_found', { n: num(v.rows.length) })));
  if (v.suggestions?.length) result.unshift(h('p', { role: 'status' }, tr('plan_suggested', { n: num(v.suggestions.length) })));
  if (v.rows) {
    result.push(v.rows.length
      ? h('ul', { class: 'partners' }, v.rows.map((r) => h('li', {},
        h('div', {}, stationLink(r.station), ' ', tr('km', { n: num(r.km) }), h('strong', { class: 'badge' }, tr('estimate')),
          r.status === 'running_no_partner' ? [' ', h('strong', { class: 'badge' }, tr('plan_alone'))] : null),
        h('div', {}, tr('plan_row', { km2: num(r.km2), orbits: num(r.orbits) }), ' · ', h('a', { href: `#/talk/${r.station}` }, tr('tab_talk'))))))
      : h('p', { class: 'muted' }, tr('plan_none')));
  }
  if (v.suggestions) {
    result.push(v.suggestions.length
      ? [h('h2', {}, tr('plan_headings_title')), h('ol', {}, v.suggestions.map((s) => h('li', {},
        tr('plan_heading_row', { az: num(s.az), km2: num(s.km2), n: num(s.cameras) }),
        s.alone ? ` (${tr('plan_heading_alone', { n: num(s.alone) })})` : '', ' ',
        h('button', { type: 'button', onclick: () => { ui.keep('plan-az'); go({ az: s.az }); } }, tr('plan_heading_pick', { az: num(s.az) })))))]
      : h('p', { class: 'muted' }, tr('plan_none')));
  }
  return h('div', {},
    h('section', { class: 'card head' },
      h('h1', {}, tr('plan_title')),
      ui.monthLine(v),
      h('p', {}, tr('plan_intro')),
      form,
      error,
      h('p', { class: 'muted small' }, tr('plan_safety'))),
    v.tpl !== undefined ? h('section', { class: 'card' }, ...result.flat(), ui.credit()) : null);
}
