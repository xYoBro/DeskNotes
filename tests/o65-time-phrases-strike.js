async (page, ctx, bn) => {
  // Nov 28 (Core and Rings, after QA): one time phrase and one date phrase everywhere, @ takes a day, ? help answers each way to plan; a log keeps what was written
  // (a deleted line comes back struck through and stops counting); stamps to the second. Fictional cards only.
  const URL = 'file:///workspace/lifeos/DeskNotes.html?demo&now=2026-11-16T08:10&cixcheck', out = {ok: {}, info: {}}, errs = [], W = ms => page.waitForTimeout(ms || 150), ev = (f, a) => page.evaluate(f, a), K = async (...ks) => { for(const k of ks){ await page.keyboard.press(k); await W(70); } };
  page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if(/cix stale/.test(m.text())) errs.push(m.text().slice(0, 160)); });
  await page.clock.install({time: new Date('2026-11-16T08:10:00')});
  await page.goto(URL); await ev(() => localStorage.clear()); await page.reload(); await W(400);
  await ev(() => { const mkN = (t, notes, o) => { const c = mk(t, {raw: true, place: 'drawer', created: iso(simNow()), notes, ...(o || {})}); derive(c); setRef(c); S.cards.push(c); return c; };
    mkN('Fictional Kai', 'A ranger.\nHealth:: 5/5'); mkN('Fictional Ironsworn', 'state: [[Fictional Kai]]');
    const L = mkN('Fictional Ironsworn 2026-11', '[[Fictional Ironsworn]]\nCrossed the ford.\nHealth:: 3\nCamp at the mill.'); L.logBy = deskMe().id; L.stamps = [null, '2026-11-16 07:19:00', '2026-11-16 07:31:05', '2026-11-16 08:02:41']; derive(L);
    mkN('Fictional Errand', 'Pick up the fictional parcel.'); stateSyncAll(); render(); });
  const openT = async t => { await K('Escape', 'Escape', 'Space', 'Space'); await W(120); await page.keyboard.type(t, {delay: 15}); await K('Enter'); await W(120);
    for(let i = 0; i < 6; i++){ if(await ev(t => S.sel && byId(S.sel) && byId(S.sel).t === t, t)) break; await K('j'); } await K('Enter'); await W(250); return ev(t => !!S.ed && byId(S.ed.id).t === t, t); };
  const card = t => ev(t => { const c = S.cards.find(x => x.t === t); return c ? {notes: c.notes, stamps: c.stamps, plan: c.plan, time: c.time, end: c.end, due: c.due, day: S.day} : null; }, t);
  const onLine = s => ev(s => { const B = vbuf(), l = B.findIndex((x, k) => k && x.startsWith(s)); if(l < 1) return false; toNormal(); vplace({l, c: 0}, 'n'); return true; }, s);
  const noteTx = () => ev(() => document.querySelector('#note').textContent);
  // ===== 1. @ takes a day: the same time phrase after it
  const at = await ev(() => ['Call dentist @fri 930', 'Call dentist @tomorrow 2p', 'Standup @nov 20 9-1030', 'Pay rent @+3', 'Haircut @fri', 'Meet @Ana', 'Watch @sunset', 'Lunch @fri 9', 'Run @fri banana', 'mail ana@x.com'].map(t => { const r = timeInTitle(t); return r && (r.bad ? 'bad' : [r.title, r.day ?? null, r.s, r.e]); }));
  out.info.at = at;
  out.ok.atTakesADay = JSON.stringify(at) === JSON.stringify([['Call dentist', 4, 570, 585], ['Call dentist', 1, 840, 855], ['Standup', 4, 540, 630], ['Pay rent', 3, null, null], ['Haircut', 4, null, null], null, null, ['Lunch', 4, 540, 555], 'bad', null]);
  await K('Escape'); await page.keyboard.press('Control+k'); await W(120); await page.keyboard.type('Call dentist @fri 930', {delay: 10}); await K('Enter'); await W(250);
  out.info.capNote = await noteTx(); const cd = await card('Call dentist'); out.info.cd = cd;
  out.ok.captureOnFriday = !!cd && cd.plan === cd.day + 4 && cd.time === 570 && cd.end === 585 && /Captured to Fri 20 Nov at 9:30–9:45/.test(out.info.capNote);
  await page.keyboard.press('Control+k'); await W(120); await page.keyboard.type('Fictional trim @+3', {delay: 10}); await K('Enter'); await W(250);
  const hc = await card('Fictional trim'); out.ok.captureDayOnly = !!hc && hc.plan === hc.day + 3 && hc.time == null && /Captured to Thu 19 Nov( · u undo| Undo u)$/.test(await noteTx());   // Dec 20 (da47f98, note()): "· u undo" shows as an Undo u button while the undo is there
  // ===== 2. the same phrases in a plan line and a due line, written out in full when the card closes
  const ab = await ev(() => ['plan fri 930', 'plan fri 9', 'plan nov 20 2p', 'plan +3 9-1030', 'plan tomorrow 930 45m', 'plan fri 9:30', 'due +3', 'due fri', 'show: due fri'].map(absolutise));
  out.info.ab = ab;
  out.ok.oneDateAndTimePhrase = JSON.stringify(ab) === JSON.stringify(['plan Fri 20 Nov 2026 9:30-9:45', 'plan Fri 20 Nov 2026 9:00-9:15', 'plan Fri 20 Nov 2026 14:00-14:15', 'plan Thu 19 Nov 2026 9:00-10:30', 'plan Tue 17 Nov 2026 9:30-10:15', 'plan Fri 20 Nov 2026 9:30', 'due Thu 19 Nov 2026', 'due Fri 20 Nov 2026', 'show: due fri']);
  await openT('Fictional Errand'); await K('G', 'o'); await page.keyboard.type('plan fri 930'); await K('Escape', 'Escape'); await W(250);
  const er = await card('Fictional Errand'); out.info.er = er;
  out.ok.planLineTyped = /\nplan Fri 20 Nov 2026 9:30-9:45$/.test(er.notes) && er.plan === er.day + 4 && er.time === 570 && er.end === 585;
  await openT('Fictional Errand'); await K('G', 'o'); await page.keyboard.type('due +3'); await K('Escape', 'Escape'); await W(250);
  const er2 = await card('Fictional Errand'); out.info.er2 = er2; out.ok.dueTyped = /\ndue Thu 19 Nov 2026(\n|$)/.test(er2.notes) && er2.due === er2.day + 3;
  // a line written with Enter gets its margin time to the second
  await openT('Fictional Errand'); await K('G', 'o'); await page.keyboard.type('Fictional first thought'); await K('Enter'); await page.keyboard.type('and a second'); await K('Escape', 'Escape'); await W(250);
  out.info.st = (await card('Fictional Errand')).stamps.filter(Boolean); out.ok.stampToTheSecond = out.info.st.length > 0 && out.info.st.every(x => /^2026-11-16 \d\d:\d\d:\d\d$/.test(x));
  // ===== 3. ? help answers each way to plan, one line each
  const faq = await ev(() => { const d = document.createElement('div'); d.innerHTML = faqHTML(); return [...d.querySelectorAll('dt')].map(x => x.textContent + ' | ' + x.nextElementSibling.textContent); });
  const has = q => faq.find(x => x.startsWith(q + ' |')) || '';
  out.ok.helpToday = /Type m@930 for 9:30 today/.test(has('Give something a time'));   // Dec 20 (da47f98) rewrote it: "Type m@930 for 9:30 today"
  out.ok.helpThisWeek = /m fri, fri @2p/.test(has('Plan it on another day'));   // Dec 7: the help says it all with m
  out.ok.helpFurther = /dec 20/.test(has('Plan it on another day')); out.ok.helpPlaces = /m2 Tomorrow/.test(has('Plan it on another day'));
  out.ok.helpDeadline = /Due is the last day/.test(has('Set a due date')); out.ok.helpRepeat = /every Tue/.test(has('Make something repeat'));
  out.ok.helpShort = faq.every(x => x.split(' | ')[1].length <= 170);
  // ===== 4. a log keeps what was written: dd on an earlier line strikes it, where it stood
  out.ok.stateBefore = /^Health:: 3\/5$/m.test((await card('Fictional Kai')).notes);
  await openT('Fictional Ironsworn 2026-11'); out.ok.onHealth = await onLine('Health:: 3'); await K('d', 'd'); await W(100); await K('Escape'); await W(300);
  const L1 = await card('Fictional Ironsworn 2026-11'); out.info.L1 = L1; out.info.strikeNote = await noteTx();
  out.ok.struckInPlace = L1.notes === '[[Fictional Ironsworn]]\nCrossed the ford.\n~~Health:: 3~~\nCamp at the mill.' && L1.stamps[2] === '2026-11-16 07:31:05';
  out.ok.strikeSaysSo = /Struck a line · a log keeps what was written/.test(out.info.strikeNote);
  await ev(() => { stateSyncAll(); }); out.info.kai = (await card('Fictional Kai')).notes; out.ok.struckStopsCounting = /^Health:: 5\/5$/m.test(out.info.kai);
  out.ok.struckInFile = await ev(() => mdOf(S.cards.find(c => c.t === 'Fictional Ironsworn 2026-11')).includes('~~Health:: 3~~  {2026-11-16 07:31:05}'));
  // a line written in this sitting goes freely; an edited line keeps its time and is not struck
  await openT('Fictional Ironsworn 2026-11'); await K('G', 'o'); await page.keyboard.type('Fictional typo line'); await K('Escape'); await W(80); await K('d', 'd'); await W(80);
  await onLine('Crossed the ford.'); await K('A'); await page.keyboard.type(' Wet.'); await K('Escape', 'Escape'); await W(300);
  const L2 = await card('Fictional Ironsworn 2026-11'); out.info.L2 = L2;
  out.ok.freshLineGoesFreely = !/typo/.test(L2.notes); out.ok.editKeepsTime = L2.notes.includes('\nCrossed the ford. Wet.\n') && L2.stamps[1] === '2026-11-16 07:19:00' && !/~~Crossed/.test(L2.notes);
  // u undoes the strike with the rest of the sitting
  await openT('Fictional Ironsworn 2026-11'); await onLine('Camp at the mill.'); await K('d', 'd'); await K('Escape'); await W(250);
  out.ok.struckTwo = (await card('Fictional Ironsworn 2026-11')).notes.endsWith('\n~~Camp at the mill.~~'); if(await ev(() => $('#cap').classList.contains('on'))) await K('Escape');   // leaving a band asks once for a next line; Esc skips
  await K('u'); await W(250); 
  out.ok.undoBringsItBack = (await card('Fictional Ironsworn 2026-11')).notes.endsWith('\nCamp at the mill.');
  out.ok.noErrors = errs.length === 0; if(errs.length) out.info.errs = errs.slice(0, 5);
  await page.screenshot({path: '/workspace/review-scratch/o65-time-strike.png'});
  return out;
}
