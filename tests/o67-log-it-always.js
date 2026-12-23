async (page, ctx, bn) => {
  // Nov 28 (one rule: log it, always): a note's Links here lists each log line that links it, newest first, with its time, and a click opens the log at that line.
  // A band lists its members (a list item that starts with a link, or a line that is only a link); a sentence that opens with a link does not make a band. Fictional cards only.
  const URL = 'file:///workspace/lifeos/DeskNotes.html?demo&now=2026-11-16T08:10&cixcheck', out = {ok: {}, info: {}}, errs = [], W = ms => page.waitForTimeout(ms || 150), ev = (f, a) => page.evaluate(f, a), K = async (...ks) => { for(const k of ks){ await page.keyboard.press(k); await W(60); } };
  page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if(/cix stale/.test(m.text())) errs.push(m.text().slice(0, 160)); });
  await page.clock.install({time: new Date('2026-11-16T08:10:00')});
  await page.goto(URL); await ev(() => localStorage.clear()); await page.reload(); await W(400);
  await ev(() => { const mkN = (t, notes, o) => { const c = mk(t, {raw: true, place: 'drawer', created: iso(simNow()), notes, ...(o || {})}); derive(c); setRef(c); S.cards.push(c); return c; };
    const pool = mkN('Fictional Jacuzzi pool', 'Slide depth:: 9 ft');
    const b = mkN('Fictional Swimming pools', '- [[Fictional Jacuzzi pool]]');
    const lines = ['[[Fictional Swimming pools]]', 'Called the builder about [[Fictional Jacuzzi pool]].', 'Tile quote for the lap pool.', 'The [[Fictional Jacuzzi pool]] slide needs a permit.', '~~[[Fictional Jacuzzi pool]] heater is gas.~~'];
    for(let i = 0; i < 6; i++) lines.push('Visit ' + (i + 1) + ' at [[Fictional Jacuzzi pool]].');
    const L = mkN('Fictional Swimming pools 2026-11', lines.join('\n')); L.logBy = deskMe().id; L.stamps = lines.map((_, i) => i ? '2026-11-15 ' + String(i).padStart(2, '0') + ':10:00' : null); derive(L);
    const prose = mkN('Fictional Ves', '[[Fictional Kai]] is watched by the hood.\nA debt collector.'); mkN('Fictional Kai', 'A ranger.');
    const list2 = mkN('Fictional Marsh camp', '[[Fictional Kai]]\n* [[Fictional Ves]] the hood');
    window.__ids = {pool: pool.id, b: b.id, L: L.id, prose: prose.id, list2: list2.id}; render(); });
  // ===== 1. Links here: one row per linking log line, newest first, five, then a row for the rest; a struck line is not listed
  await ev(() => openEditor(__ids.pool)); await W(300);
  // Dec 20 (da47f98, the rail's preview rows): a linking note that is not a log line is a .pair row, its title in a summary to preview and ↗ to open; log lines stay .cl.in buttons
  out.info.rows = await ev(() => { const h = [...document.querySelectorAll('#conn h3')].find(x => /^Linked from/.test(x.textContent)), rows = []; for(let e = h && h.nextElementSibling; e && e.tagName !== 'H3'; e = e.nextElementSibling) rows.push(e);
    return rows.map(b => b.classList.contains('pair') ? {t: b.querySelector('summary').textContent, s: '', ln: undefined, pair: true} : {t: b.querySelector('b').textContent, s: (b.querySelector('span') || {}).textContent || '', ln: b.dataset.ln}); });
  const r = out.info.rows || [], rl = r.filter(x => x.ln != null);
  out.ok.onePerLine = rl.length === 5;
  out.ok.newestFirst = rl.length === 5 && /Visit 6/.test(rl[0].t) && /Visit 2/.test(rl[4].t);
  out.ok.moreRow = r.some(x => /^3 more in Fictional Swimming pools 2026-11$/.test(x.t));
  out.ok.timeShown = rl.length > 0 && /^Fictional Swimming pools 2026-11 · Sun 10:10$/.test(rl[0].s);
  out.ok.struckLeftOut = !r.some(x => /heater/.test(x.t));
  out.ok.bandRowKept = r.some(x => x.t === 'Fictional Swimming pools' && x.ln == null);
  // a click opens the log at that line, in Normal
  await ev(() => { const b = [...document.querySelectorAll('#conn .cl.in')].find(x => /Visit 3 at/.test(x.textContent)); b.click(); }); await W(350);
  out.info.at = await ev(() => S.ed && {id: S.ed.id, m: S.ed.v.m, line: vbuf()[S.ed.v.cur.l]});
  out.ok.opensAtLine = !!out.info.at && out.info.at.id === (await ev(() => __ids.L)) && /^Visit 3 at \[\[Fictional Jacuzzi pool\]\]\.$/.test(out.info.at.line) && out.info.at.m !== 'i';
  await K('Escape', 'Escape'); await W(250);
  // ===== 2. a band lists links; a sentence that opens with a link is only a link
  out.ok.listIsBand = await ev(() => isBand(byId(__ids.b)) && isBand(byId(__ids.list2)));
  out.ok.proseNotBand = await ev(() => !isBand(byId(__ids.prose)));
  out.ok.listMembers = await ev(() => bandTitles(byId(__ids.list2)).join('|') === 'fictional kai|fictional ves');
  out.ok.helpOneRule = await ev(() => /Write a line in a band from anywhere/.test(faqHTML()) && /Links here/.test(faqHTML()) && /Make a band/.test(faqHTML()));
  out.errs = errs; out.ok.noErrors = errs.length === 0;
  out.pass = Object.values(out.ok).every(Boolean); return out;
}
