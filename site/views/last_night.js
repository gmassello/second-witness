export async function data(app) {
  const rows = await app.run('last_night', {});
  return { view: 'last_night', rows, from: rows[0]?.night_from ?? null, to: rows[0]?.night_to ?? null, base: rows[0]?.night_base ?? null };
}

export function render(v, ui) {
  const { h, tr, num, stationLink } = ui;
  const utc = (iso) => `${iso.slice(0, 10)} ${iso.slice(11, 16)} UTC`;
  return h('div', {},
    h('section', { class: 'card head' },
      h('h1', {}, tr('last_night_title')),
      v.from ? h('p', { class: 'muted' }, tr('last_night_range', { from: utc(v.from), to: utc(v.to), n: num(v.rows.length), new: num(v.rows.filter((r) => r.new).length), base: v.base ? `${v.base.slice(0, 4)}-${v.base.slice(4)}` : '—' })) : null,
      h('p', {}, tr('last_night_note'))),
    h('section', { class: 'card' },
      v.rows.length
        ? h('ol', { class: 'lonely' }, v.rows.map((r) => h('li', {}, stationLink(r.a), ' + ', stationLink(r.b), ' ',
          h('span', { class: 'muted' }, tr('last_night_row', { meteors: num(r.meteors), two: num(r.two_station) })),
          r.new ? [' ', h('strong', { class: 'badge' }, ui.code('new'))] : null)))
        : h('p', { class: 'muted' }, tr('last_night_none'))),
    ui.credit());
}
