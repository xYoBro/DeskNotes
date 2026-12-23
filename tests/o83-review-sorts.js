async (page, ctx, bn) => {
  // Review sorts the cards (the speed review, 5 Dec 2026). A thought captured on an earlier day that nothing has touched leaves Today and leads Review;
  // Today names how many wait. In Review the card verbs act on the card it shows and move on: j later, m1 today, m2 tomorrow, m 8 keep, dd toss, m due fri and m wait Sam (one key each, 7 Dec).
  if(typeof ctx === 'string') bn = ctx;
  const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('dialog', d => { errs.push('dialog: ' + d.message().slice(0, 60)); d.dismiss(); });
  await page.clock.install({time: new Date('2026-11-16T08:10:00')});
  const NAV = 'file:///workspace/lifeos/DeskNotes.html?seed=navsim&now=2026-11-16T08:10';
  const W = ms => page.waitForTimeout(ms || 90), P = k => page.keyboard.press(k), T = t => page.keyboard.type(t), ev = (f, a) => page.evaluate(f, a);
  const sp = async k => { await P('Space'); await W(40); await P(k); await W(260); };
  const out = {ok: {}, info: {}};
  await page.goto(NAV); await ev(() => localStorage.clear()); await page.reload(); await W(500);
  out.info.inboxAtStart = await ev(() => inboxCards().map(c => c.t));
  // five fictional captures from yesterday, untouched since; one from today; one from yesterday that was given a time
  const ids = await ev(() => { const y = new Date(dateOf(S.day - 1)); y.setHours(21, 5); const mkC = (t, day, at) => { const c = mk(t, {created: iso(at), arrived: day}); c.made = true; derive(c); S.cards.push(c); writePlan(c, 'plan', day, null); setRef(c); return c.id; };
    const ids = ['Idea about the porch light', 'Ask about the seed swap', 'Look up the trail map', 'Note on the reading list', 'Old thought on the bird feeder'].map(t => mkC(t, S.day - 1, y));
    ids.push(mkC('Fresh thought today', S.day, simNow())); const tm = mkC('Timed from yesterday', S.day - 1, y); act(tm, 'time', 'key', {time: 600, end: 630, snap: false, quiet: true}); ids.push(tm); check('test'); go('today'); render(); return ids; });
  const inb = await ev(() => inboxCards().map(c => c.id)), lo = await ev(() => loose().map(c => c.id));
  out.ok.yesterdaysCapturesAreToSort = ids.slice(0, 5).every(id => inb.includes(id)); out.ok.todaysCaptureStays = !inb.includes(ids[5]) && lo.includes(ids[5]); out.ok.timedIsNotToSort = !inb.includes(ids[6]);
  out.ok.theyLeaveToday = ids.slice(0, 5).every(id => !lo.includes(id));
  out.info.sortLine = await ev(() => (document.querySelector('#layer [data-palsort]') || {}).textContent); out.ok.todayNamesThem = /5 captured earlier · Space r sorts them/.test(out.info.sortLine || '');
  // Review opens on them first
  await sp('r'); const q = await ev(() => S.rvq); out.ok.reviewLeadsWithThem = JSON.stringify(q.slice(0, 5).sort()) === JSON.stringify(ids.slice(0, 5).sort());
  out.ok.faceSaysCaptured = await ev(() => /Captured .* to sort/.test(document.querySelector('#layer .rvcard').textContent));
  const shown = () => ev(() => S.rvq && S.rvq[S.rvi]), grp = id => ev(id => { const c = byId(id); if(!c) return 'none'; return c.place === 'archive' ? 'archive' : group(c); }, id);
  let a = await shown(); await P('j'); await W(250); out.ok.jFilesInLater = (await grp(a)) === 'later';
  a = await shown(); await P('m'); await W(60); await T('due fri'); await P('Enter'); await W(300); out.ok.mDueSetsDueAndMovesOn = (await ev(id => byId(id).due != null, a)) && (await shown()) !== a;
  a = await shown(); await P('m'); await W(40); await P('8'); await W(300); out.ok.m8KeepsInReview = await ev(id => byId(id).isRef, a) && (await shown()) !== a;
  a = await shown(); await P('m'); await W(60); await T('wait Sam'); await P('Enter'); await W(300); out.ok.mWaitWaitsAndMovesOn = await ev(id => !!byId(id).wait, a) && (await shown()) !== a;
  out.info.mode = await ev(() => [S.mode, S.rvi, (S.rvq || []).length]); a = await shown(); await P('d'); await P('d'); await W(300); out.ok.ddTosses = (await grp(a)) === 'archive';
  out.ok.inboxEmptied = (await ev(() => inboxCards().length)) === 0;
  out.errs = errs; out.failed = Object.entries(out.ok).filter(([, v]) => v !== true).map(([k]) => k); out.pass = !out.failed.length && !errs.length;
  return out;
}
