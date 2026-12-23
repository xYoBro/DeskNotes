async (page, ctx, bn) => {
  // Review's seven fixed rules (the best-of-four design, D-68, 7 Dec 2026), and :tossed. Each rule brings its own cards, in order, and the card says which rule;
  // j on a rule card is "seen, not now"; Later comes back in a week, Someday in a month; Kept is not reviewed. :tossed lists the last 30 days' tosses and m brings one back.
  // Real key presses; fictional cards only.
  if(typeof ctx === 'string') bn = ctx;
  const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('dialog', d => { errs.push('dialog: ' + d.message().slice(0, 60)); d.dismiss(); });
  await page.clock.install({time: new Date('2026-11-16T08:10:00')});
  const NAV = 'file:///workspace/lifeos/DeskNotes.html?seed=navsim&now=2026-11-16T08:10';
  const W = ms => page.waitForTimeout(ms || 90), P = k => page.keyboard.press(k), T = t => page.keyboard.type(t), ev = (f, a) => page.evaluate(f, a);
  const sp = async k => { await P('Space'); await W(40); await P(k); await W(260); };
  const out = {ok: {}, info: {}};
  const fresh = async () => { await page.goto(NAV); await ev(() => localStorage.clear()); await page.reload(); await W(500); };
  const noteTxt = () => ev(() => document.querySelector('#note').textContent.trim());

  await fresh();
  const ids = await ev(() => { const day = S.day, mkC = (t, n, cr) => { const c = mk(t, {notes: n || '', created: cr || '2026-11-01T09:00'}); c.made = true; c.someday = false; S.cards.push(c); derive(c); setRef(c); fileKey(6, c.id); return c; };
    const clash = mkC('Ferry times', 'leaves 9:15\n⚑ the other desk: leaves 9:45');
    const passed = mkC('Call the vet clinic'); writePlan(passed, 'plan', day - 2, 600, 615); derive(passed);
    const wait = mkC('Quote for the fence', 'waiting on Dana'); wait.stamps = ['2026-11-08T10:00:00']; derive(wait);
    const fresh = mkC('Paint sample', 'waiting on Lee'); fresh.stamps = ['2026-11-14T10:00:00']; derive(fresh);
    const band = mkC('Pottery class', '- [[Ferry times]]'); const L = logAppend(band, 'glazed the first bowl'); L.stamps[L.stamps.length - 1] = '2026-11-13T18:00:00'; derive(L);
    const kept = mkC('Kiln manual', 'cone 6'); keyAct('keep', kept.id); check('t'); render();
    return {clash: clash.id, passed: passed.id, wait: wait.id, fresh: fresh.id, band: band.id, kept: kept.id}; });
  const q = await ev(() => { const q = reviewDue(); return q.map(c => [c.id, RVWHY.get(c.id)]); }); out.info.q = q.slice(0, 8);
  const at = id => q.findIndex(x => x[0] === id), why = id => (q.find(x => x[0] === id) || [])[1];
  out.ok.clashFirst = at(ids.clash) === 0 && why(ids.clash) === 'clash';
  out.ok.order = at(ids.passed) > at(ids.clash) && at(ids.wait) > at(ids.passed) && at(ids.band) > at(ids.wait);
  out.ok.rulesNamed = why(ids.passed) === 'passed' && why(ids.wait) === 'waiting' && why(ids.band) === 'nonext';
  out.ok.waitingNeedsFiveDays = at(ids.fresh) < 0;
  out.ok.keptNotReviewed = !(await ev(id => !!S.rv[id], ids.kept)) && at(ids.kept) < 0;
  await sp('r'); let s = await ev(() => ({mode: S.mode, w: (document.querySelector('#layer .rvw') || {}).textContent, k: (document.querySelector('#layer .rvk') || {}).textContent, id: S.rvq && S.rvq[S.rvi]}));
  out.info.card = s; out.ok.cardSaysClash = s.mode === 'review' && /^Clash/.test(s.w) && s.id === ids.clash && /j not now/.test(s.k) && /m8 keep/.test(s.k);
  await P('j'); await W(150); s = await ev(() => ({w: (document.querySelector('#layer .rvw') || {}).textContent, id: S.rvq && S.rvq[S.rvi]}));
  out.ok.jMovesOn = s.id !== ids.clash; out.ok.clashStays = (await ev(id => byId(id).place !== 'archive' && byId(id).notes.includes('⚑'), ids.clash));
  while((await ev(() => S.rvq && S.rvq[S.rvi])) && (await ev(() => S.rvq[S.rvi])) !== ids.passed){ await P('j'); await W(120); }
  s = await ev(() => (document.querySelector('#layer .rvw') || {}).textContent); out.ok.cardSaysPassed = /^Its time passed/.test(s);
  await P('j'); await W(120); s = await ev(() => (document.querySelector('#layer .rvw') || {}).textContent); out.ok.cardSaysWaiting = /^Waiting 8 days on Dana/.test(s); out.info.w = s;
  await P('Escape'); await W(120);
  const q2 = await ev(() => reviewDue().map(c => c.id)); out.ok.seenNotAskedAgainToday = !q2.includes(ids.clash) && !q2.includes(ids.passed);
  const q3 = await ev(() => { S.day += 1; CXF++; const r = reviewDue().map(c => c.id); S.day -= 1; CXF++; return r; }); out.ok.passedAgainNextDay = q3.includes(ids.passed) && q3.includes(ids.clash);
  // rule 6: fixed intervals
  const iv = await ev(() => { const c = S.cards.find(x => group(x) === 'later' && S.rv[x.id]); if(!c) return null; S.rvq = [c.id]; S.rvi = 0; S.mode = 'review'; reviewAct(c.id, 'keep'); return S.rv[c.id].due - S.day; }); out.ok.laterWeekly = iv === 7;
  await ev(() => { S.mode = 'today'; S.rvq = null; render(); });

  // :tossed
  await fresh(); const tid = await ev(() => { const c = mk('Old flyer for the fair', {notes: '', created: '2026-11-10T09:00'}); c.made = true; c.someday = false; S.cards.push(c); derive(c); setRef(c); fileKey(6, c.id); check('t'); go('later'); S.sel = c.id; render(); return c.id; });
  await P('d'); await W(40); await P('d'); await W(200);
  await P(':'); await W(80); await T('tossed'); await W(80); await P('Enter'); await W(250);
  s = await ev(() => ({mode: S.mode, tag: S.dv && S.dv.tag, sel: S.sel, head: (document.querySelector('#layer .dtagh b') || {}).textContent})); out.info.tossed = s;
  out.ok.tossedLists = s.mode === 'drawer' && s.tag === '_tossed' && s.sel === tid && /^Tossed/.test(s.head);
  await P('m'); await W(40); await P('1'); await W(250); s = await ev(id => ({place: byId(id).place, g: group(byId(id))}), tid); out.ok.mBringsBack = s.place !== 'archive' && s.g === 'today';

  out.ok.noErrors = !errs.length; out.info.errs = errs.slice(0, 5);
  out.pass = Object.values(out.ok).every(Boolean); return out; }
