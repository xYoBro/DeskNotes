// o118 (Dec 21, three key slips on the board): in Review a count before j says "not now" to that many cards in one undo step, and no count runs past the end of Review
// onto the place it goes back to; yy p puts the copy right after the card and P right before it where the place's order allows (Today's loose cards, Later);
// after a V range is moved, done or tossed, `.` acts on as many cards as the range held, and a count before `.` replaces that number.
// Runs in Chrome (node tests/run.js tests/o118-board-key-slips.js chromium); in a stand-in DOM dialogs and animations get stand-ins.
async (page, ctx, browserName) => {
  const ok = {}, info = {}, errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => { if(!/jsdom/i.test(navigator.userAgent)) return;   // no layout or dialogs here
    Element.prototype.animate = Element.prototype.animate || function(){ return {currentTime: 0, cancel(){}, finish(){}}; };
    const D = window.HTMLDialogElement && HTMLDialogElement.prototype; if(D && !D.close){ D.showModal = D.show = function(){ this.setAttribute('open', ''); }; D.close = function(){ if(!this.hasAttribute('open')) return; this.removeAttribute('open'); this.dispatchEvent(new Event('close')); }; Object.defineProperty(D, 'open', {configurable: true, get(){ return this.hasAttribute('open'); }, set(v){ v ? this.setAttribute('open', '') : this.removeAttribute('open'); }}); }
  });
  await page.clock.install({time: new Date('2026-11-16T08:10:00')});
  const URL = 'file:///workspace/lifeos/DeskNotes.html?seed=navsim&now=2026-11-16T08:10';
  const W = ms => page.waitForTimeout(ms || 90), ev = (f, a) => page.evaluate(f, a);
  const K = async (...ks) => { for(const k of ks){ await page.keyboard.press(k); await W(60); } };
  const open = async () => { await page.goto(URL); await ev(() => localStorage.clear()); await page.reload(); await W(500); };
  const grp = id => ev(id => { const c = byId(id); return c ? group(c) : null; }, id);
  const dueAll = () => ev(() => { rvSync(); Object.keys(S.rv).slice(0, 8).forEach(id => { S.rv[id].due = S.day; }); RVGEN++; render(); });
  const where = () => ev(() => { const l = selList(); return {sel: S.sel, l, si: l.indexOf(S.sel), t: S.sel && byId(S.sel) ? byId(S.sel).t : null}; });

  // 1. Review: 3j says not now to three cards; one u takes all three back; 99j ends Review and leaves Priority alone; 99x does too
  await open(); await dueAll(); await K('Space', 'r'); await W(300);
  const q = await ev(() => S.rvq.slice()), u0 = await ev(() => S.undo.length), due0 = await ev(q => q.map(id => S.rv[id] ? S.rv[id].due : null), q);
  await K('3', 'j'); await W(300);
  const r1 = await ev(q => ({i: S.rvi, id: S.rvq && S.rvq[S.rvi], undo: S.undo.length, done: S.rvDone[S.day] || 0, due: q.map(id => S.rv[id] ? S.rv[id].due : null)}), q); info.r1 = r1; info.q = q;
  ok.review3jMovesThree = r1.i === 3 && r1.id === q[3] && r1.done === 3;
  ok.review3jDefersThree = q.slice(0, 3).every((id, i) => r1.due[i] > due0[i]) && r1.due[3] === due0[3];
  ok.review3jOneUndoStep = r1.undo === u0 + 1;
  await K('u'); await W(300);
  const r2 = await ev(q => ({i: S.rvi, id: S.rvq && S.rvq[S.rvi], done: S.rvDone[S.day] || 0, due: q.map(id => S.rv[id] ? S.rv[id].due : null)}), q); info.r2 = r2;
  ok.review3jUndoAll = r2.i === 0 && r2.id === q[0] && !r2.done && r2.due.every((d, i) => d === due0[i]);
  await K('Control+r'); await W(300);
  ok.review3jRedo = (await ev(() => S.rvi)) === 3;
  await K('u'); await W(300);
  const pri0 = await ev(() => S.desk.slice()), arch0 = await ev(() => S.cards.filter(c => c.place === 'archive').length);
  await K('9', '9', 'j'); await W(400);
  const r3 = await ev(() => ({mode: S.mode, desk: S.desk.slice(), arch: S.cards.filter(c => c.place === 'archive').length, undo: S.undo.length})); info.r3 = r3;
  ok.review99jEndsReview = r3.mode !== 'review' && r3.undo === u0 + 1;
  ok.review99jLeavesPlace = r3.desk.join() === pri0.join() && r3.arch === arch0;
  await open(); await dueAll(); await K('Space', 'r'); await W(300);
  const n4 = await ev(() => S.rvq.length), pri4 = await ev(() => S.desk.slice());
  await K('9', '9', 'x'); await W(400);
  const r4 = await ev(() => ({mode: S.mode, desk: S.desk.slice(), arch: S.cards.filter(c => c.place === 'archive').length})); info.r4 = {n4, ...r4};
  ok.review99xStopsAtEnd = r4.mode !== 'review' && r4.arch === n4 && r4.desk.join() === pri4.join();

  // 2. yy p puts the copy right after the card, P right before it, 2p two copies after it; u takes them back. Today's loose cards and Later
  await open(); await K('Space', '1'); await W(300); await K('l', 'l'); await W(100);
  const t0 = await where(); info.t0 = t0;
  await K('y', 'y'); await K('p'); await W(300);
  const t1 = await where(); info.t1 = t1;
  ok.pPutsAfter = t1.t === t0.t + ' 2' && t1.si === t0.si + 1 && t1.l[t0.si] === t0.sel;
  await K('u'); await W(300);
  ok.pUndo = (await where()).l.join() === t0.l.join();
  await ev(id => { S.sel = id; renderLayer(); }, t0.sel); await K('y', 'y'); await K('P'); await W(300);
  const t2 = await where(); info.t2 = t2;
  ok.bigPPutsBefore = t2.t === t0.t + ' 2' && t2.si === t0.si && t2.l[t0.si + 1] === t0.sel;
  await K('u'); await W(300);
  await ev(id => { S.sel = id; renderLayer(); }, t0.sel); await K('y', 'y'); await K('2', 'p'); await W(300);
  const t3 = await where(); info.t3 = t3.l.slice(0, 6);
  ok.countPutsAfter = t3.l.length === t0.l.length + 2 && t3.l[t0.si] === t0.sel && t3.si === t0.si + 2 && !t0.l.includes(t3.l[t0.si + 1]);
  await K('u'); await W(300);
  ok.countPutUndo = (await where()).l.join() === t0.l.join();
  await K('Space', '6'); await W(300); await K('j', 'j'); await W(100);
  const l0 = await where(); info.l0 = l0.t;
  await K('y', 'y'); await K('p'); await W(300);
  const l1 = await where(), days = await ev(ids => ids.map(id => byId(id).plan), [l0.sel, l1.sel]); info.l1 = {si: l1.si, days};
  ok.laterPutsAfter = l1.si === l0.si + 1 && l1.l[l0.si] === l0.sel && days[0] === days[1] && (await grp(l1.sel)) === 'later';
  await K('u'); await W(300);
  await K('y', 'y'); await K('P'); await W(300);
  const l2 = await where(); info.l2 = l2.si;
  ok.laterBigPPutsBefore = l2.si === l0.si && l2.l[l0.si + 1] === l0.sel;

  // 3. V l m 2, then `.` on the next card moves two cards (one u); V l x, then `.`, marks two done; 1. after a range acts on one
  await open(); await K('Space', '1'); await W(300);
  const L0 = await ev(() => selList());
  await K('l'); await W(100); await K('V', 'l', 'm', '2'); await W(300);
  ok.vMoveMoved = (await grp(L0[1])) === 'd1' && (await grp(L0[2])) === 'd1';
  const a = await ev(() => ({sel: S.sel, l: selList(), undo: S.undo.length})), i0 = a.l.indexOf(a.sel); info.vm = {sel: a.sel, l: a.l.slice(0, 5)};
  await K('.'); await W(300);
  const g3 = [await grp(a.l[i0]), await grp(a.l[i0 + 1]), await grp(a.l[i0 + 2])]; info.vmDot = g3;
  ok.dotRangeMove = g3[0] === 'd1' && g3[1] === 'd1' && g3[2] === 'today';
  ok.dotRangeOneUndo = (await ev(() => S.undo.length)) === a.undo + 1;
  await K('u'); await W(300);
  ok.dotRangeUndo = (await grp(a.l[i0])) === 'today' && (await grp(a.l[i0 + 1])) === 'today';
  await open(); await K('Space', '1'); await W(300);
  await K('V', 'l', 'x'); await W(300);
  const d0 = await ev(() => S.cards.filter(c => c.place === 'archive').length);
  await K('.'); await W(300);
  const d1 = await ev(() => S.cards.filter(c => c.place === 'archive').length); info.vx = {d0, d1};
  ok.dotRangeDone = d0 === 2 && d1 === 4;
  await K('1', '.'); await W(300);
  ok.dotCountReplaces = (await ev(() => S.cards.filter(c => c.place === 'archive').length)) === 5;

  const pass = Object.values(ok).every(Boolean) && !errors.length;
  return {pass, ok, info, errors: errors.slice(0, 5)};
}
