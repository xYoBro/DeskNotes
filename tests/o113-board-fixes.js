// o113 (Dec 20, the Dec 20 bug sweep, board): V range + m<digit> keeps a selection and sets `.`; a counted Review verb undoes every card's schedule;
// ⌘K while the day bar has focus types into capture; u and CTRL-R leave later pin changes alone; Space and ↵ on a focused dial block work as on the board;
// p and P while typing fast never paste. Runs in Chrome (node tests/run.js tests/o113-board-fixes.js chromium); in a stand-in DOM the day bar gets a box.
async (page, ctx, browserName) => {
  const ok = {}, info = {}, errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => { if(!/jsdom/i.test(navigator.userAgent)) return;   // no layout here: the day bar needs a box to take focus, and its tiles animate
    const gcr = Element.prototype.getClientRects; Element.prototype.getClientRects = function(){ return this.id === 'barwrap' ? [{top: 0, left: 0, width: 1, height: 1, bottom: 1, right: 1}] : gcr.call(this); };
    Element.prototype.animate = Element.prototype.animate || function(){ return {currentTime: 0, cancel(){}, finish(){}}; };
    const D = window.HTMLDialogElement && HTMLDialogElement.prototype; if(D && !D.close){ D.showModal = D.show = function(){ this.setAttribute('open', ''); }; D.close = function(){ if(!this.hasAttribute('open')) return; this.removeAttribute('open'); this.dispatchEvent(new Event('close')); }; Object.defineProperty(D, 'open', {configurable: true, get(){ return this.hasAttribute('open'); }, set(v){ v ? this.setAttribute('open', '') : this.removeAttribute('open'); }}); }
  });
  await page.clock.install({time: new Date('2026-11-16T08:10:00')});
  const URL = 'file:///workspace/lifeos/DeskNotes.html?seed=navsim&now=2026-11-16T08:10';
  const W = ms => page.waitForTimeout(ms || 90), ev = (f, a) => page.evaluate(f, a);
  const K = async (...ks) => { for(const k of ks){ await page.keyboard.press(k); await W(60); } };
  const T = async s => { for(const ch of s){ await page.keyboard.press(ch === ' ' ? 'Space' : ch); await W(40); } };
  const open = async () => { await page.goto(URL); await ev(() => localStorage.clear()); await page.reload(); await W(500); };
  const grp = id => ev(id => { const c = byId(id); return c ? group(c) : null; }, id);

  // 1. V l m 2 moves two cards to Tomorrow, keeps a card selected, and `.` repeats the move on the next card
  await open(); await K('Space', '1'); await W(300);
  const L0 = await ev(() => selList());
  await K('x'); await W(4500);
  await K('V', 'l', 'm', '2'); await W(300);
  const a = await ev(() => ({sel: S.sel, rep: S.rep, vis: !!S.vis})); info.vmove = a;
  ok.vMoveKeepsSelection = !!a.sel && !a.vis;
  ok.vMoveSetsDot = !!a.rep && a.rep.k === 'm' && a.rep.n === 2;
  ok.vMoveMoved = (await grp(L0[1])) === 'd1' && (await grp(L0[2])) === 'd1';
  await K('l'); await W(100); const nx = await ev(() => S.sel);
  await K('.'); await W(300);
  ok.dotRepeatsMove = !!nx && (await grp(nx)) === 'd1' && (await ev(() => S.cards.filter(c => c.place === 'archive' && c.arch === 'done').length)) === 1;

  // 2. Review: 3 x marks three cards done in one step; u gives all three their schedule back, and they come back in the next Review
  await open();
  await ev(() => { rvSync(); Object.keys(S.rv).slice(0, 8).forEach(id => { S.rv[id].due = S.day; }); RVGEN++; render(); });
  await K('Space', 'r'); await W(300);
  const q = await ev(() => S.rvq.slice()), due0 = await ev(q => q.slice(0, 3).map(id => S.rv[id] ? S.rv[id].due : null), q);
  await K('3', 'x'); await W(300);
  ok.reviewCountDone = (await ev(q => q.slice(0, 3).every(id => byId(id).place === 'archive'), q));
  await K('u'); await W(300);
  const due1 = await ev(q => q.slice(0, 3).map(id => S.rv[id] ? S.rv[id].due : null), q); info.review = {due0, due1};
  ok.reviewUndoBack = await ev(q => q.slice(0, 3).every(id => byId(id).place !== 'archive'), q);
  ok.reviewUndoKeepsSchedule = due0.every(d => d != null) && due1.every((d, i) => d === due0[i]);
  await K('Escape'); await W(300); await K('Space', 'r'); await W(300);
  ok.reviewQueueAgain = (await ev(() => S.rvq.slice(0, 3))).join() === q.slice(0, 3).join();
  await K('Escape'); await W(200);

  // 3. ⌘K while the day bar has focus opens capture and the letters go into it
  await open(); await K('Space', '1'); await W(300); await K('j'); await W(100); await K('j'); await W(100);
  const barF = await ev(() => S.barF); info.barF = barF; ok.barHadFocus = barF != null;
  await K('Control+k'); await W(200); await T('hello'); await W(100);
  const cap = await ev(() => ({on: document.querySelector('#cap').classList.contains('on'), v: document.querySelector('#capi').value, act: document.activeElement && document.activeElement.id})); info.cap = cap;
  ok.cmdkFromBarTypes = cap.on && cap.v === 'hello' && cap.act === 'capi';
  await K('Escape'); await W(200);

  // 4. a pin made after u stays through CTRL-R
  await open(); await K('Space', '1'); await W(300);
  await K('x'); await W(300); await K('u'); await W(300);
  await K('l'); await W(100); await K('Space', 'p'); await W(200);
  const pinned = await ev(() => S.pins.filter(Boolean).slice());
  await K('Control+r'); await W(300);
  const p1 = await ev(() => S.pins.filter(Boolean).slice()); info.redoPins = {pinned, p1};
  ok.redoKeepsLaterPin = pinned.length === 1 && p1.includes(pinned[0]);

  // 5. a pin made after x stays through u; u puts a done card back in its own pin and does not bring back a pin taken off later
  await open(); await K('Space', '1'); await W(300);
  await K('x'); await W(300); await K('Space', 'p'); await W(200);
  const pA = await ev(() => S.pins.filter(Boolean).slice());
  await K('u'); await W(300);
  const pB = await ev(() => S.pins.filter(Boolean).slice());
  ok.undoKeepsLaterPin = pA.length === 1 && pB.join() === pA.join();
  await K('Space', 'p'); await W(200); const pC = await ev(() => S.pins.filter(Boolean).slice());   // two pins: the earlier card and this one
  await K('l'); await W(100); const gone = await ev(() => S.sel); await K('x'); await W(300);
  await K('h'); await K('h'); await W(100); await K('Space', 'p'); await W(200);   // takes the other pin off
  await K('u'); await W(300);
  const pF = await ev(() => S.pins.filter(Boolean).slice()); info.undoPins = {pA, pB, pC, gone, pF};
  ok.undoRestoresOnlyGonePin = pC.length === 2 && pF.join() === [gone].join();

  // 6. Space on a focused dial block starts the leader; Space 2 goes to Tomorrow
  await open(); await K('Space', '1'); await W(300); await K('j'); await W(200);
  const onMark = await ev(() => !!document.activeElement && document.activeElement.classList.contains('bmark')); info.onMark = onMark;
  await K('Space'); await W(50); const pk = await ev(() => S.pk.p);
  ok.spaceOnDialLeads = onMark && pk === '␣';
  await K('2'); await W(300);
  ok.space2FromDial = await ev(() => S.mode === 'pile' && S.pile === 'd1');

  // 7. ↵ on a focused dial block fans it and selects its card; ↵ again opens that card
  await open(); await K('Space', '1'); await W(300); await K('j'); await W(150);
  await K('Enter'); await W(300);
  const f1 = await ev(() => ({spread: S.spread, sel: S.sel})); info.fan1 = f1;
  ok.enterOnDialFans = !!f1.spread && !!f1.sel;
  await K('Enter'); await W(300);
  const f2 = await ev(sel => ({ed: !!S.ed && S.ed.id === sel}), f1.sel);
  ok.enterAgainOpens = !!f1.sel && f2.ed;
  await K('Escape'); await W(200); await K('Escape'); await W(200);

  // 8. letters typed fast on the board are prose: the p of "apple" pastes nothing
  await open(); await K('Space', '1'); await W(300);
  await K('y', 'y'); await W(1200);
  const n0 = await ev(() => S.cards.length);
  await T('apple'); await W(300);
  const pr = await ev(n0 => ({added: S.cards.length - n0, note: document.querySelector('#note').textContent}), n0); info.prose = pr;
  ok.proseGuardP = pr.added === 0 && /^Typing\?/.test(pr.note);

  const pass = Object.values(ok).every(Boolean) && !errors.length;
  return {pass, ok, info, errors: errors.slice(0, 5)};
}
