(() => {
  scrollTo(0, 0);
  const D = 30;
  const t0 = performance.now();
  window.__marks = [];
  const mark = (name) => window.__marks.push([name, ((performance.now() - t0) / 1000).toFixed(2)]);
  const wait = (s) => new Promise((r) => setTimeout(r, s * 1000));
  const at = (s) => wait(Math.max(0, D + s - (performance.now() - t0) / 1000));
  const find = async (fn, tries = 50) => { for (let i = 0; i < tries; i++) { const el = fn(); if (el) return el; await wait(0.1); } return null; };
  const byText = (sel, re) => [...document.querySelectorAll(sel)].find((e) => re.test(e.textContent.trim()));
  const glide = (y, ms = 1500) => new Promise((r) => {
    const from = scrollY, start = performance.now();
    const step = (now) => { const k = Math.min(1, (now - start) / ms); scrollTo(0, from + (y - from) * (0.5 - Math.cos(Math.PI * k) / 2)); k < 1 ? requestAnimationFrame(step) : r(); };
    requestAnimationFrame(step);
  });
  const go = (hash) => { location.hash = hash; };
  const tab = async (re) => (await find(() => byText('nav.station-tabs a', re)))?.click();
  (async () => {
    await at(0);
    mark('0:00 home');
    await at(6);
    mark('0:07 es001g');
    const input = await find(() => document.getElementById('camera'));
    if (input) {
      input.focus(); input.value = '';
      for (const c of 'ES001G') { input.value += c; input.dispatchEvent(new Event('input', { bubbles: true })); await wait(0.15); }
      await wait(0.5);
      (byText('button', /^Open$/) || input.form?.querySelector('button'))?.click();
    } else go('#/station/ES001G');
    await at(15);
    await tab(/^Who could turn$/);
    await at(24);
    mark('0:27 talk');
    await tab(/^Who to talk to$/);
    await at(31);
    mark('0:34 history');
    go('#/history/station/BR001W');
    await at(44);
    mark('0:48 country');
    go('#/country/HR');
    await at(47);
    const table = await find(() => document.querySelector('main table'));
    if (table) await glide(table.getBoundingClientRect().top + scrollY - 140, 1800);
    await at(56);
    mark('0:59 relate');
    go('#/station/ES001G');
    await at(73);
    mark('1:15 arch');
    go('#/');
    await at(85);
    mark('1:27 actions');
    await at(94);
    mark('1:37 home');
    await at(104);
    mark('end');
  })();
  return 'started';
})()
