import { cutoff } from '../model.js';

export async function data(app, r, month = app.month) {
  const rows = await app.run('changes', { month });
  const info = app.monthInfo(month);
  return {
    view: 'changes', month: info, cutoff: cutoff(info),
    stopped: rows.filter((x) => x.change === 'stopped' || x.change === 'possibly_moved'),
    new: rows.filter((x) => x.change === 'new'),
    returned: rows.filter((x) => x.change === 'returned').sort((a, b) => b.orbits - a.orbits || a.station.localeCompare(b.station)),
    prev: app.months.map((m) => m.id).filter((id) => id < month).sort().pop() ?? null,
    lost: rows.filter((x) => x.lost > 0),
    late: rows.filter((x) => x.upload),
  };
}

export function render(v, ui) {
  const { h, tr, num, stationLink } = ui;
  const list = (items, row) => (items.length ? h('ol', { class: 'lonely' }, items.map(row)) : h('p', { class: 'muted' }, tr('none')));
  return h('div', {},
    h('section', { class: 'card head' }, h('h1', {}, tr('changes_title')), ui.monthLine(v), h('p', {}, tr('changes_note'))),
    h('div', { class: 'grid' },
      h('section', { class: 'card' },
        h('h2', {}, `${tr('stopped_title')} (${num(v.stopped.length)})`),
        list(v.stopped, (r) => h('li', {}, stationLink(r.station), ' ', ui.code(r.change))),
        v.stopped.some((r) => r.change === 'possibly_moved') ? h('p', { class: 'muted small' }, tr('possibly_moved_note')) : null),
      h('section', { class: 'card' },
        h('h2', {}, `${tr('back_title')} (${num(v.returned.length)})`),
        h('p', { class: 'note' }, tr('back_note')),
        list(v.returned, (r) => h('li', {}, stationLink(r.station), ' ', tr('back_row', { orbits: num(r.orbits), partners: num(r.partners), before: num(r.detections_before), prev: v.prev ? `${v.prev.slice(0, 4)}-${v.prev.slice(4)}` : '' })))),
      h('section', { class: 'card' },
        h('h2', {}, `${tr('lost_title')} (${num(v.lost.length)})`),
        list(v.lost, (r) => h('li', {}, stationLink(r.station), ' ', tr('lost_row', { n: num(r.lost) })))),
      h('section', { class: 'card' },
        h('h2', {}, `${tr('new_title')} (${num(v.new.length)})`),
        list(v.new, (r) => h('li', {}, stationLink(r.station)))),
      v.month.partial ? h('section', { class: 'card' },
        h('h2', {}, `${tr('upload_title')} (${num(v.late.length)})`),
        h('p', { class: 'note' }, tr('upload_note')),
        list(v.late, (r) => h('li', {}, stationLink(r.station), ' ', ui.code(r.upload), h('span', { class: 'muted small' }, ` · ${r.last_upload}`)))) : null),
    ui.credit());
}
