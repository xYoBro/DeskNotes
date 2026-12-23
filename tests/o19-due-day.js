async (page, ctx, bn) => {
  // t119u: a card planned today and due in 4 days shows on its due day (day list, day dial, week) as a calm due row, not counted as planned there: "0 planned · 1 due"
  const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('dialog', d => d.accept());
  const BASE = 'file:///workspace/lifeos/DeskNotes.html', W = ms => page.waitForTimeout(ms || 150), ev = (f, a) => page.evaluate(f, a), out = {ok: {}, info: {}};
  await page.goto(BASE + '?mine'); await ev(() => deskForget()); await page.reload(); await W(400);
  await ev(async () => { const D = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'], M = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'], f = x => `${D[x.getDay()]} ${x.getDate()} ${M[x.getMonth()]} ${x.getFullYear()}`;
    const md = `---\nid: 0test00000duecard\nplace: drawer\ncreated: 2026-11-16 09:00\nchanged: 2026-11-16 09:00\n---\n# Call YoBro\nplan ${f(O.dateOf(0))}\ndue ${f(O.dateOf(4))}\n`;
    O.ownImport(await O.zipMake([{name: 'a.md', text: md}, {name: 'b.md', text: md.replace('0test00000duecard', '0test00000duecar2').replace('Call YoBro', 'Call YoBro 2')}]).arrayBuffer()); });
  await W(200); const c = await ev(() => { const c = O.S.cards[0]; return {plan: c.plan, due: c.due, d4: O.dueOn(4).length}; }); out.info.card = c;
  await ev(() => O.go('d4')); await W(300); const t4 = await ev(() => document.querySelector('#layer').innerText);
  out.info.t4 = t4.slice(0, 200); const rows = await ev(() => [...document.querySelectorAll('#layer .cc.vrow')].map(r => ({t: r.querySelector('.vti').textContent, l: r.querySelector('.vt').textContent, x: Math.round(r.getBoundingClientRect().left), y: Math.round(r.getBoundingClientRect().top), due: r.querySelector('.vt').classList.contains('duel')})));
  const col = await ev(() => { const e = document.querySelector('#layer .vt.duel'); return e && getComputedStyle(e).color; });
  await page.keyboard.press('j'); await W(); const s1 = await ev(() => O.S.sel); await page.keyboard.press('j'); await W(); const s2 = await ev(() => O.S.sel);
  if(bn === 'chromium'){ await page.setViewportSize({width: 1512, height: 982}); await W(300); await page.screenshot({path: '/tmp/oto/o19-1512.png'}); }
  await page.keyboard.press('Enter'); await W(400); const opened = await ev(() => O.S.ed && O.byId(O.S.ed.id).t); await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await W(300);
  out.info.rows = {rows, col, s1, s2, opened};
  out.ok.dueDayShows = /0 planned · 2 due/.test(t4) && !/Empty/.test(t4) && rows.length === 2 && rows.every(r => r.due) && rows[0].l === 'Due' && rows[1].l === '' && rows[0].x === rows[1].x && rows[1].y > rows[0].y;
  out.ok.dueSelectOpen = !!s1 && !!s2 && s1 !== s2 && /^Call YoBro/.test(opened || '');
  await ev(() => O.go('today')); await W(300); const t0 = await ev(() => document.querySelector('#layer').innerText); out.ok.todayNotDueRow = !/Due/.test(t0.split('\n').filter(l => /YoBro/.test(l)).join());
  await ev(() => O.openWeek()); await W(300); const wk = await ev(() => [...document.querySelectorAll('.wkdue')].map(e => [e.textContent, e.getAttribute('aria-label')]));
  const fl = await ev(() => [...document.querySelectorAll('.wkflags')].map(e => [...e.children].map(x => x.textContent)));
  out.info.wk = {wk, fl};   // since da47f98 (Dec 20) a day with two or more flags shows one quiet count ("2 due") and names each in its label; an empty column also lists them (.wkflags)
  out.ok.weekDue = wk.length === 1 && wk[0][0] === '2 due' && wk[0][1] === 'Due · Call YoBro, Due · Call YoBro 2' && fl.length === 1 && fl[0].join('|') === 'Due · Call YoBro|Due · Call YoBro 2';
  await ev(() => deskForget());
  out.errs = errs; out.failed = Object.entries(out.ok).filter(([, v]) => v !== true).map(([k]) => k); out.pass = !out.failed.length && !errs.length; return out; }
