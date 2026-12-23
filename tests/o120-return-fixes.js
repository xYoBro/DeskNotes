// o120 (Dec 23, the Dec 23 Connect and Return sweep): a log's waiting on line is its band's turn, so Review rule 4 asks about the band, never the log, and no view lists the log;
// a waiting on [[card]] line in a log is kept when that card is done; answers to rules 1-5 do not use up rule 6's five a day; m wait Dana counts its five days from now;
// a struck line's link no longer counts as a link; a view never lists the trail and reads due as a whole word; a link offer is scored by its target's own links;
// a card reopens at its exact spot, even after a date on a line above was written out in full. Runs in Chrome (node tests/run.js tests/o120-return-fixes.js chromium) and in a stand-in DOM.
async (page, ctx, browserName) => {
  const ok = {}, info = {}, errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.clock.install({time: new Date('2026-11-16T08:10:00')});
  const URL = 'file:///workspace/lifeos/DeskNotes.html?demo&now=2026-11-16T08:10';
  const W = ms => page.waitForTimeout(ms || 90), ev = (f, a) => page.evaluate(f, a);
  const K = async (...ks) => { for(const k of ks){ await page.keyboard.press(k); await W(70); } };
  const open = async () => { await page.goto(URL); await ev(() => localStorage.clear()); await page.reload(); await W(500); };
  const MK = () => ev(() => { window.mkN = (t, notes, created) => { const c = mk(t, {raw: true, place: 'drawer', created: created || iso(simNow()), notes}); derive(c); setRef(c); S.cards.push(c); return c; };
    window.logOf = (band, lines) => { const L = deskNote(band, true); L.notes = ['[[' + band.t + ']]', ...lines.map(x => x[0])].join('\n'); L.stamps = [null, ...lines.map(x => x[1])]; derive(L); setRef(L); return L; }; });

  // 1. a band whose turn is waiting on Dana, written 8 days ago: Review asks about the band, not its log; show: waiting does not list the log
  await open(); await MK();
  const w = await ev(() => { const b = mkN('Fictional Ironsworn', '- [[Fictional Kai]]'); mkN('Fictional Kai', 'Health:: 5/5');
    const L = logOf(b, [['Kai reaches the ford.', '2026-11-08 09:00:00'], ['waiting on Dana: the ferry letter', '2026-11-08 10:00:00']]); render();
    const q = reviewDue(); return {logWait: L.wait, logIn: q.includes(L), bandIn: q.includes(b), why: RVWHY.get(b.id), txt: rvWhyText(b, RVWHY.get(b.id)), view: viewCards('waiting').includes(L)}; });
  info.wait = w;
  ok.logWaitNotInReview = !w.logIn && !w.logWait;
  ok.bandWaitInReview = w.bandIn && w.why === 'waiting' && w.txt === 'Waiting 8 days on Dana: the ferry letter';
  ok.logWaitNotInView = !w.view;
  // x on that Review card closes the band (as for rule 5), the log stays
  const wx = await ev(() => { const b = S.cards.find(c => c.t === 'Fictional Ironsworn'); S.rvSeen = {}; return reviewDue().indexOf(b); });
  // a newer next: line answers it: the band leaves rule 4
  ok.newerNextAnswers = await ev(() => { const b = S.cards.find(c => c.t === 'Fictional Ironsworn'), L = (bandLogs().get(b) || [])[0]; L.notes += '\nnext: ask the ferryman'; L.stamps = [...L.stamps, '2026-11-09 10:00:00']; derive(L); CXF++; return !reviewDue().includes(b); });

  // 2. waiting on [[a card]] in a log: when the card is done, the log keeps its line and gets no plan line
  await open(); await MK();
  const lw = await ev(() => { const b = mkN('Fictional Launch', '- [[Fictional vendor letter]]'); const v = mkN('Fictional vendor letter', 'from the vendor'); writePlan(v, 'plan', S.day, null); derive(v); setRef(v);
    const L = logOf(b, [['waiting on [[Fictional vendor letter]]', '2026-11-15 10:00:00']]); render(); act(v.id, 'done', 'key', {quiet: true}); render();
    return {notes: L.notes, done: v.place}; });
  info.logWaitDone = lw;
  ok.logKeepsWaitLine = lw.done === 'archive' && lw.notes === '[[Fictional Launch]]\nwaiting on [[Fictional vendor letter]]';

  // 3. three rule-4 cards answered with x: rule 6 still has its five today
  await open();
  const r0 = await ev(() => { const q = reviewDue(); return {rv: q.filter(c => RVWHY.get(c.id) === 'rv').length, w: q.filter(c => RVWHY.get(c.id) === 'waiting').length, first: q.slice(0, 3).map(c => RVWHY.get(c.id))}; });
  await K('Space', 'r'); await W(300); await K('x'); await W(200); await K('x'); await W(200); await K('x'); await W(200); await K('Escape'); await W(300);
  const r1 = await ev(() => { const q = reviewDue(); return {rv: q.filter(c => RVWHY.get(c.id) === 'rv').length, done: S.rvDone[S.day] || 0}; });
  info.rule6 = {r0, r1};
  ok.rule4OutsideFive = r0.first.join() === 'waiting,waiting,waiting' && r0.rv > 0 && r1.rv === r0.rv && r1.done === 0;

  // 4. m wait Dana on a card made weeks ago counts from now: not in Review today; typed in the editor the same
  await open(); await MK();
  const mw = await ev(() => { const c = mkN('Fictional old chore', 'call about it', '2026-10-01 09:00'); writePlan(c, 'plan', S.day + 10, null); derive(c); render();
    act(c.id, 'wait', 'key', {on: 'Dana', quiet: true}); render(); return {id: c.id, since: waitSince(c), inRv: reviewDue().includes(c), txt: rvWhyText(c, 'waiting')}; });
  info.mwait = mw;
  ok.mWaitCountsFromNow = mw.since === 0 && !mw.inRv && mw.txt === 'Waiting 0 days on Dana';
  const tw = await ev(() => { const c = mkN('Fictional older chore', 'x', '2026-10-02 09:00'); writePlan(c, 'plan', S.day + 10, null); derive(c); render(); openEditor(c.id); return c.id; });
  await K('G', 'o'); await page.keyboard.type('waiting on Sam'); await K('Escape', 'Escape'); await W(300);
  const tw1 = await ev(id => { const c = byId(id); return {notes: c.notes, since: waitSince(c), inRv: reviewDue().includes(c)}; }, tw); info.typedWait = tw1;
  ok.typedWaitCountsFromNow = /waiting on Sam/.test(tw1.notes) && tw1.since === 0 && !tw1.inRv;
  // an old waiting line with a time of its own still counts from that time
  ok.oldWaitKeepsItsTime = await ev(() => { const c = mkN('Fictional long wait', 'waiting on Quinn', '2026-10-01 09:00'); c.stamps = ['2026-11-01 09:00']; derive(c); CXF++; return waitSince(c) === -15 && reviewDue().includes(c); });

  // 5. a struck line's link no longer counts: Ves's links here drop it; the live line still links
  await open(); await MK();
  const st = await ev(() => { const ves = mkN('Fictional Ves', 'a smuggler'); const b = mkN('Fictional Quest', '- [[Fictional Kai]]'); mkN('Fictional Kai', 'Health:: 5/5');
    const L = logOf(b, [['~~[[Fictional Ves]] is the hood~~', '2026-11-15 10:00:00'], ['the ford is high', '2026-11-15 10:01:00']]); render();
    const a = {linksIn: linksIn(ves).length, linesIn: linesIn(ves).length, refs: L.refs.slice()};
    L.notes += '\n[[Fictional Ves]] watches the mill'; L.stamps = [...L.stamps, '2026-11-15 10:02:00']; derive(L); CXF++;
    return {a, b: {linksIn: linksIn(ves).length, lines: linesIn(ves).map(l => l.why)}}; });
  info.struck = st;
  ok.struckLinkGone = st.a.linksIn === 0 && st.a.linesIn === 0 && !st.a.refs.includes('fictional ves');
  ok.liveLinkStays = st.b.linksIn === 1 && st.b.lines.join() === 'Fictional Ves watches the mill';

  // 6. views: the trail is never one of a view's cards; due is a whole word
  ok.viewSkipsTrail = await ev(() => { const b = S.cards.find(c => c.t === 'Fictional Quest'); trailAdd(b); CXF++; const v = viewCards('quest'); return v.includes(b) && !v.some(c => c.trail); });
  const dv = await ev(() => { const d = mkN('Fictional duel at dawn', 'swords'), x = mkN('Fictional rent', 'pay rent due fri'); return {duel: viewCards('duel').map(c => c.t), due: viewCards('due').some(c => c === x)}; });
  info.dueWord = dv;
  ok.viewDueIsAWord = dv.duel.join() === 'Fictional duel at dawn' && dv.due;

  // 7. a link offer is scored by how many notes link its target: two lines linking a hub most notes link rank below two lines sharing a rare word
  await open(); await MK();
  const of = await ev(() => { const hub = mkN('Fictional Hub', 'the hub'); for(let i = 0; i < 40; i++) mkN('Fictional spoke ' + i, 'see [[Fictional Hub]]');
    const b1 = mkN('Fictional Alpha', '- [[Fictional Kai]]'), b2 = mkN('Fictional Beta', '- [[Fictional Kai]]'); mkN('Fictional Kai', 'Health:: 5/5');
    logOf(b1, [['met at the [[Fictional Hub]] crossing', '2026-11-15 10:00:00'], ['a quillwort grows by the fen', '2026-11-15 10:05:00']]);
    logOf(b2, [['back by the [[Fictional Hub]] tower', '2026-11-15 11:00:00'], ['more quillwort by the mill', '2026-11-15 11:05:00']]); render(); WIX.mem = -1; wixSync();
    return offersAll().map(o => o.k[0] + ':' + o.name); });
  info.offers = of;
  const iw = of.indexOf('w:Quillwort'), il = of.indexOf('l:Fictional Hub');
  ok.offerScoresByTarget = iw >= 0 && il >= 0 && iw < il;

  // 8. a card reopens at its exact spot: no step left, and a date written out in full on a line above does not move it
  await open(); await MK();
  const sid = await ev(() => { const c = mkN('Fictional spot card', 'first line here\nsecond line here\nthird line here'); render(); return c.id; });
  await ev(id => openEditor(id, false, {spot: true}), sid); await W(100); await ev(() => vplace({l: 3, c: 4}, 'n')); await K('Escape'); await W(200);
  await ev(id => openCard(id), sid); await W(150); const s1 = await ev(() => ({...S.ed.v.cur}));
  await K('Escape'); await W(200); await ev(id => openCard(id), sid); await W(150); const s2 = await ev(() => ({...S.ed.v.cur}));
  ok.spotNoDrift = s1.l === 3 && s1.c === 4 && s2.l === 3 && s2.c === 4;
  await ev(() => vplace({l: 1, c: 0}, 'n')); await K('A'); await page.keyboard.type(' due fri'); await K('Escape'); await ev(() => vplace({l: 3, c: 4}, 'n')); await K('Escape'); await W(200);
  await ev(id => openCard(id), sid); await W(150); const s3 = await ev(() => ({...S.ed.v.cur, line: vbuf()[S.ed.v.cur.l], first: vbuf()[1]}));
  info.spot = {s1, s2, s3};
  ok.spotAfterFullDate = /due Fri 20 Nov 2026/.test(s3.first) && s3.l === 3 && s3.c === 4;
  await K('Escape'); await W(150);

  ok.noErrors = !errors.length;
  const failed = Object.keys(ok).filter(k => !ok[k]);
  return {pass: !failed.length, failed, ok, info, errors};
}
