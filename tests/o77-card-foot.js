async (page, ctx, bn) => {
  // Nov 30, "bottom is cluttered": a card's foot says each thing once. An event is one line: its day and time, where by name, its description, faded;
  // which calendar only when two hold it. A dated card says its date, not "Later" too. "i to type · Esc closes" shows on the first eight cards, then never. Fictional data only.
  const URL = 'file:///workspace/lifeos/DeskNotes.html?demo&now=2026-11-30T19:00', out = {ok: {}, info: {}}, errs = [], W = ms => page.waitForTimeout(ms || 150), ev = (f, a) => page.evaluate(f, a), K = async (...ks) => { for(const k of ks){ await page.keyboard.press(k); await W(70); } };
  page.on('pageerror', e => errs.push(e.message));
  await page.clock.install({time: new Date('2026-11-30T19:00:00')});
  await page.goto(URL); await ev(() => localStorage.clear()); await page.reload(); await W(400);
  const ics = (cal, evs) => ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Fictional//EN', 'X-WR-CALNAME:' + cal, ...evs.flatMap(e => ['BEGIN:VEVENT', ...e, 'END:VEVENT']), 'END:VCALENDAR'].join('\r\n');
  const church = ['UID:fict-church', 'DTSTART:20261205T170000', 'DTEND:20261205T180000', 'SUMMARY:Fictional service', 'LOCATION:Fictional Chapel of St. Sample 13305 Sample Pike\\, Hydes\\, MD 21082'];
  const standup = ['UID:fict-both', 'DTSTART:20261203T090000', 'DTEND:20261203T093000', 'SUMMARY:Fictional standup', 'LOCATION:Room 2 North', 'DESCRIPTION:Bring the fictional notes'];
  await ev(([a, b]) => { icsImport(a, 'Home.ics'); icsImport(b, 'Work.ics'); }, [ics('Home', [church, standup]), ics('Work', [standup.map(l => l === 'UID:fict-both' ? 'UID:fict-both-work' : l)])]);
  const foot = () => ev(() => { const f = document.querySelector('#ed-from'), w = document.querySelector('#ed .foot .chip.where'), h = document.querySelector('#ed .vhint');
    return {from: f ? f.textContent : null, tip: f ? f.title : '', fromH: f ? Math.round(f.getBoundingClientRect().height) : 0, where: w ? w.textContent : null, hint: h ? h.textContent : '', footLines: (() => { const ys = new Set([...document.querySelectorAll('#ed .foot > *')].map(e => Math.round(e.getBoundingClientRect().top))); return ys.size; })()}; });
  const open = async t => { await K('Escape', 'Escape'); if(!(await ev(t => { const c = S.cards.find(c => c.t === t); if(c) openEditor(c.id); return !!c; }, t))) return {}; await W(300); return foot(); };

  // ===== 1. an event: one line, when then where by name; no "From", no "Later", no second row
  out.info.cals = await ev(() => S.cards.filter(c => c.cal).map(c => c.t + '|' + c.plan)); out.info.evs = await ev(() => EVS.length);
  const f1 = await open('Fictional service'); out.info.f1 = f1;
  out.ok.eventOneLine = f1.from === 'Sat 5 Dec · 17:00–18:00 · Fictional Chapel of St. Sample' && f1.where === null && f1.footLines === 1 && f1.fromH < 26;
  out.ok.wholePlaceInTip = /13305 Sample Pike, Hydes, MD 21082/.test(f1.tip);
  // ===== 2. the same event from two calendars: the source shows, since the copies might differ; a room number stays in the place
  const f2 = await open('Fictional standup'); out.info.f2 = f2;
  out.ok.twoSources = /^Thu · 9:00–9:30 · Room 2 North · in 2 calendars · Bring the fictional notes$/.test(f2.from || '') && /From .*Home \+ .*Work/.test(f2.tip);
  // ===== 3. a dated card that is not an event: its date, not "Later" too; a card in Today keeps "Today"
  await ev(() => { const a = mk('Fictional dentist', {raw: true, place: 'drawer', created: '2026-11-20 09:00', notes: 'plan dec 5 9:30'}); derive(a); S.cards.push(a);
    const b = mk('Fictional call', {raw: true, place: 'drawer', created: '2026-11-20 09:00', notes: 'plan today 20:00'}); derive(b); S.cards.push(b); render(); });
  const f3 = await open('Fictional dentist'), f4 = await open('Fictional call'); out.info.f34 = [f3.where, f4.where];
  out.ok.dateNotLater = /^Sat 5 Dec · 9:30/.test(f3.where || '') && /^Today · 20:00/.test(f4.where || '');
  // ===== 4. the how-to under a card: the first eight cards, then never; a pending key still shows
  const n0 = await ev(() => +localStorage.getItem('desknotes-hint-opens'));
  let shown = 0; for(let i = n0; i < 8; i++){ const f = await open('Fictional call'); if(/press i to type/.test(f.hint)) shown++;   /* da47f98 reworded it: "Click text or press i to type" */ }
  const f9 = await open('Fictional call'); out.info.hint = {n0, shown, after: f9.hint};
  out.ok.hintFades = n0 > 0 && n0 < 8 && shown === 8 - n0 && f9.hint === '';
  await K('d'); await W(100); out.ok.pendingStillShows = /^d…$/.test(await ev(() => document.querySelector('#ed .vhint').textContent)); await K('Escape');
  await open('Fictional standup');
  await page.screenshot({path: '/workspace/review-scratch/o77-card-foot.png'});
  out.ok.noErrors = errs.length === 0; out.info.errs = errs.slice(0, 5);
  return out;
}
