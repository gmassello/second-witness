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
  const go = (hash) => { location.hash = hash; scrollTo(0, 0); };
  (async () => {
    await at(0);
    mark('0:00 home'); scrollTo(0, 0);
    await at(6.5);
    const q = byText('h2', /^Questions it answers/);
    if (q) await glide(q.getBoundingClientRect().top + scrollY - 120, 2000);
    await at(14.0);
    await glide(0, 900);
    mark('0:12 picker');
    const input = await find(() => document.getElementById('camera'));
    input.focus();
    for (const c of 'ES000C') { input.value += c; input.dispatchEvent(new Event('input', { bubbles: true })); await wait(0.18); }
    await wait(0.6);
    (byText('button', /^Open$/) || input.form?.querySelector('button'))?.click();
    await at(29.7);
    mark('0:30 turn');
    (await find(() => document.querySelector('a[href="#/turn/ES000C"]')))?.click() ?? go('#/turn/ES000C');
    await at(41.6);
    mark('0:45 es001g'); go('#/station/ES001G');
    await at(44.6);
    mark('0:45 map'); go('#/map/ES001G');
    await at(48.6);
    mark('0:45 talk'); go('#/talk/ES001G');
    await at(53.9);
    mark('1:00 follow'); go('#/station/ES001G');
    (await find(() => byText('button', /^Follow$/)))?.click();
    await at(56.5);
    go('#/');
    const mine = await find(() => byText('h2', /^My cameras/));
    if (mine) await glide(mine.getBoundingClientRect().top + scrollY - 100, 1200);
    await at(60.5);
    mark('end');
  })();
  return 'started';
})()
