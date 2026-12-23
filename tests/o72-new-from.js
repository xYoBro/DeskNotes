async (page, ctx, bn) => {
  // Nov 29: Space f, a new card from this one (Nov 30: from a template, from anywhere; title gets today's date). Any note is a template: the copy takes its text (fields at their starting values, headings, lines), not its times,
  // history or place; a #template tag stays behind and a title ending "template" drops the word. A fresh sheet's empty field shows a dash on the sheet (fictional cards only).
  const URL = 'file:///workspace/lifeos/DeskNotes.html?demo&now=2026-11-16T20:10&cixcheck', out = {ok: {}, info: {}}, errs = [], W = ms => page.waitForTimeout(ms || 150), ev = (f, a) => page.evaluate(f, a), K = async (...ks) => { for(const k of ks){ await page.keyboard.press(k); await W(70); } };
  const cmd = async c => { await page.keyboard.press(':'); await W(80); await page.keyboard.type(c); await W(80); await page.keyboard.press('Enter'); await W(260); };   // Dec 7: the bolt-ons are commands (:ai :paste :template)
  page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if(/cix stale/.test(m.text())) errs.push(m.text().slice(0, 160)); });
  await page.clock.install({time: new Date('2026-11-16T20:10:00')});
  await page.goto(URL); await ev(() => localStorage.clear()); await page.reload(); await W(400);
  const TPL = '#template\nA Mothership marine.\n## Stats\nStrength:: 30\nSpeed:: 30\nIntellect:: 25\nCombat:: 35\n## Saves\nSanity:: 20\nFear:: 25\nBody:: 30\n## Now\nHealth:: 10/10\nWounds:: 0/2\nStress:: 2\nLocation::\nRead the rules ^rules1\n## Gear\n- vaccsuit\n- revolver  {2026-11-10 09:00}';
  await ev(t => { const mkN = (t, notes, extra) => { const c = mk(t, {raw: true, place: 'drawer', created: '2026-11-10 09:00', notes}); Object.assign(c, extra || {}); derive(c); setRef(c); S.cards.push(c); return c; };
    mkN('Fictional Mothership character template', t); mkN('Fictional Kai', 'Health:: 4/5'); mkN('Fictional Ironsworn', 'state: [[Fictional Kai]]\n- [[Fictional Kai]]');
    const L = mkN('Fictional Ironsworn 2026-11', '[[Fictional Ironsworn]]\nHealth:: 4', {logBy: deskMe().id, made: true}); L.stamps = [null, '2026-11-15 19:02:00']; derive(L);
    CXF++; CXM++; CXT++; render(); }, TPL);
  const openT = async t => { await K('Escape', 'Escape', 'Space', 'Space'); await W(120); await page.keyboard.type(t, {delay: 15}); await K('Enter'); await W(120);
    for(let i = 0; i < 8; i++){ if(await ev(t => S.sel && byId(S.sel) && byId(S.sel).t === t, t)) break; await K('j'); } await K('Enter'); await W(300); return ev(t => !!S.ed && byId(S.ed.id).t === t, t); };
  const n0 = await ev(() => S.cards.filter(c => !/^Trail /.test(c.t)).length), tpl0 = await ev(() => S.cards.find(c => /template$/.test(c.t)).notes);

  // ===== 1. from the open template: Space f, type the name, Esc. The copy is the template's text, cleaned
  out.ok.opens = await openT('Fictional Mothership character template');
  await cmd('template'); await W(400);
  out.info.fresh = await ev(() => S.ed && {t: $('#ed-title').value, sel: $('#ed-title').selectionEnd - $('#ed-title').selectionStart, active: document.activeElement === $('#ed-title'), note: ($('#note') || {}).textContent || ''});
  out.ok.titleReady = !!out.info.fresh && out.info.fresh.t === 'Fictional Mothership character 2026-11-16' && out.info.fresh.sel === out.info.fresh.t.length && out.info.fresh.active;
  out.ok.saysWhereFrom = !!out.info.fresh && /new card from Fictional Mothership character template/.test(out.info.fresh.note);
  await page.keyboard.type('Fictional Dax'); await K('Escape', 'Escape'); await W(300);
  out.info.dax = await ev(() => { const c = S.cards.find(x => x.t === 'Fictional Dax'); return c && {notes: c.notes, stamps: c.stamps.filter(Boolean).length, hist: (c.hist || []).length, place: c.place}; });
  out.info.counts = await ev(n => [n, S.cards.length, S.cards.slice(n).map(c => c.t)], n0); out.ok.oneNewCard = await ev(n => S.cards.filter(c => !/^Trail /.test(c.t)).length === n + 1, n0);
  out.ok.copiesFields = !!out.info.dax && /^Strength:: 30$/m.test(out.info.dax.notes) && /^Health:: 10\/10$/m.test(out.info.dax.notes) && /^## Gear$/m.test(out.info.dax.notes) && /^Location::$/m.test(out.info.dax.notes) && /^A Mothership marine\.$/m.test(out.info.dax.notes.split('\n')[0]);
  out.ok.tagStaysBehind = !!out.info.dax && !/#template/.test(out.info.dax.notes);
  out.ok.noTimesOrIds = !!out.info.dax && !/\{2026/.test(out.info.dax.notes) && !/\^rules1/.test(out.info.dax.notes) && /^Read the rules$/m.test(out.info.dax.notes) && /^- revolver$/m.test(out.info.dax.notes) && out.info.dax.stamps === 0 && out.info.dax.hist === 0;
  out.ok.templateUntouched = await ev(t => S.cards.find(c => /template$/.test(c.t)).notes === t, tpl0);

  // ===== 2. from a selected card, without opening it; Esc straight away keeps nothing
  await K('Escape', 'Escape', 'Space', 'Space'); await W(120); await page.keyboard.type('Fictional Mothership character template', {delay: 10}); await K('Enter'); await W(150);
  for(let i = 0; i < 8; i++){ if(await ev(() => S.sel && byId(S.sel) && /template$/.test(byId(S.sel).t))) break; await K('j'); }
  out.info.selBefore = await ev(() => S.sel && byId(S.sel).t);
  await cmd('template'); await W(400);
  out.info.second = await ev(() => S.ed && $('#ed-title').value);
  out.ok.fromSelected = out.info.second === 'Fictional Mothership character 2026-11-16';
  await K('Escape', 'Escape'); await W(200);
  out.ok.escAtOnceMakesNothing = await ev(n => S.cards.filter(c => !/^Trail /.test(c.t)).length === n + 1, n0);   // as Space n: a copy left as it opened is not kept

  // ===== 3. a log is a record, not a template: on a log, Space f lists the templates and leaves the log out
  await openT('Fictional Ironsworn 2026-11'); const n3 = await ev(() => S.cards.length);
  await K('Escape'); await cmd('template'); await W(300);
  out.info.logAsk = await ev(() => S.ask && S.ask.kind === 'tpl' && S.ask.ids.map(id => byId(id).t));
  out.ok.logLeftOut = Array.isArray(out.info.logAsk) && out.info.logAsk.join('|') === 'Fictional Mothership character template';
  await K('Escape'); await W(150);
  out.ok.logRefused = await ev(n => S.cards.length === n && !S.ask, n3);

  // ===== 4. the new sheet in a band: its empty field shows a dash, and a click logs the first value
  await ev(() => { const b = mk('Fictional Mothership run', {raw: true, place: 'drawer', created: '2026-11-16 20:00', notes: 'state: [[Fictional Dax]]\n- [[Fictional Dax]]'}); derive(b); setRef(b); S.cards.push(b); CXF++; CXM++; CXT++; render(); });
  await openT('Fictional Mothership run'); await W(300);
  out.info.sheet = await ev(() => { const v = document.querySelector('#conn .sheet-v'); if(!v || v.closest('[hidden]')) return null; const r = [...v.querySelectorAll('[data-shn]')].map(x => x.dataset.shn + '=' + x.querySelector('b').textContent + (x.classList.contains('nil') ? ' nil' : '')); return {r, heads: [...v.querySelectorAll('h4')].map(x => x.textContent)}; });
  out.ok.sheetFromTemplate = !!out.info.sheet && out.info.sheet.heads.join(',') === 'Stats,Saves,Now' && out.info.sheet.r.includes('Strength=30') && out.info.sheet.r.includes('Location=– nil');
  await page.click('#conn [data-shn="Location"]'); await W(400); await page.keyboard.type('Prospero station'); await K('Escape'); await W(300);
  out.info.after = await ev(() => { const v = document.querySelector('#conn [data-shn="Location"]'); return v && v.querySelector('b').textContent + (v.classList.contains('nil') ? ' nil' : '') + (v.querySelector('em') ? ' ' + v.querySelector('em').textContent : ''); });
  out.ok.firstValueLands = out.info.after === 'Prospero station was –';
  await page.screenshot({path: '/workspace/review-scratch/o72-new-from.png'});

  // ===== 5. help says it
  out.ok.inHelp = await ev(() => KEYMAP.some(r => r.k === ':template' && /template/.test(r.d)) && /:template/.test(faqHTML()));
  out.ok.noErrors = errs.length === 0; out.info.errs = errs.slice(0, 5);
  return out;
}
