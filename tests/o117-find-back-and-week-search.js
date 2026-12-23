// o117 (Dec 21, two navigation fixes): ctrl+o in a note that Find (f) opened from the board closes it and gives back the board's place, mode, selection and focus,
// ctrl+i opens the note again and ctrl+o comes back once more, from Today and from a pile; / in the week (Space c) searches every card in the seven columns,
// the week cursor follows the match (into a merged block too), n and N go on and wrap, and Esc puts the cursor and the selection back exactly, with no stray selection.
// Runs in Chrome (node tests/run.js tests/o117-find-back-and-week-search.js chromium); in a stand-in DOM, dialogs get show/close.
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
  const T = async s => { for(const ch of s){ await page.keyboard.press(ch === ' ' ? 'Space' : ch); await W(40); } };
  const open = async () => { await page.goto(URL); await ev(() => localStorage.clear()); await page.reload(); await W(500); };
  // the board as the user sees it: every place, mode and selection key, the open note and where focus is
  const board = () => ev(() => JSON.stringify({v: ['mode','pile','p','sel','spread','zone','view0','dd','page','under','dv','palPg','fanPg'].map(k => S[k]), hist: S.hist, ed: S.ed ? S.ed.id : null,
    focus: document.activeElement && (document.activeElement.dataset.id || document.activeElement.id || document.activeElement.className)}));
  const edId = () => ev(() => S.ed ? S.ed.id : null);
  const noteText = () => ev(() => ($('#note') || {}).textContent || '');

  // 1. Today: f stand ↵ opens the stand-up; ctrl+o closes it and gives back the board exactly; ctrl+i opens it again; ctrl+o comes back again
  await open(); await K('Space', '1'); await W(300); await K('l', 'l'); await W(100);
  const b0 = await board(); info.b0 = b0;
  await K('f'); await T('stand'); await K('Enter'); await W(200);
  const found = await edId(); info.found = found;
  ok.findOpened = !!found && await ev(id => byId(id).t === 'Team stand-up', found);
  await K('Control+o'); await W(200);
  const b1 = await board(), n1 = await noteText(); info.b1 = b1; info.n1 = n1;
  ok.findBackClosesNote = (await edId()) === null && !/where you started/.test(n1);
  ok.findBackRestoresBoard = b1 === b0;
  await K('Control+i'); await W(200);
  ok.findForwardReopens = (await edId()) === found;
  await K('Control+o'); await W(200);
  ok.findBackAgain = (await edId()) === null && (await board()) === b0;
  await K('Control+o'); await W(200);   // nothing was opened before the found note
  ok.findBackStops = (await edId()) === null && /where you started/.test(await noteText());

  // 2. a pile (Later, page and selection): the same return, back to that pile, page and card
  await open(); await K('Space', '6'); await W(300); await K('j'); await W(100);
  const p0 = await board(); info.p0 = p0;
  ok.pileHasSel = await ev(() => S.mode === 'pile' && S.sel != null);
  await K('f'); await T('book'); await K('Enter'); await W(200);
  ok.pileFindOpened = !!(await edId());
  await K('Control+o'); await W(200);
  const p1 = await board(); info.p1 = p1;
  ok.pileFindBack = (await edId()) === null && p1 === p0;

  // 3. note to note still returns to the first note (o93 covers the exact spot)
  await open(); await K('Space', '1'); await W(300); await K('l', 'l'); await W(100);
  await K('f'); await T('stand'); await K('Enter'); await W(200);
  const first = await edId();
  await K('Control+f'); await T('book club'); await K('Enter'); await W(200);
  const second = await edId(); info.noteToNote = [first, second];
  await K('Control+o'); await W(200);
  ok.noteToNoteBack = !!second && second !== first && (await edId()) === first;
  await K('Control+o'); await W(200);
  ok.noteToNoteThenBoard = (await edId()) === null && (await board()) === b0;

  // 4. the week: / searches every card shown in the seven columns, the cursor follows, Esc puts it all back
  await open(); await K('Space', 'c'); await W(300);
  const wkState = () => ev(() => JSON.stringify({wk: ['offset','d','i','t','fan','fi'].map(k => S.wk[k]), sel: S.sel, cur: wkFocusCard(), hf: !!S.hf}));
  const w0 = await wkState(); info.w0 = w0;
  ok.weekStartsOnFirst = await ev(() => S.mode === 'week' && wkFocusCard() === byId(wkFocusCard()).id && byId(wkFocusCard()).t === 'Lunch with Sam');
  await K('/'); await T('stand');
  const w1 = await ev(() => ({d: S.wk.d, cur: wkFocusCard() && byId(wkFocusCard()).t, sel: S.sel})); info.w1 = w1;
  ok.weekFindsOtherDay = w1.d === 1 && w1.cur === 'Team stand-up';
  ok.weekNoStraySel = w1.sel === null;
  await K('Escape'); await W(100);
  const w2 = await wkState(); info.w2 = w2;
  ok.weekEscRestores = w2 === w0;
  await K('/'); await T('physio');   // the second card of a merged block: the cursor fans the block on it
  const w3 = await ev(() => ({d: S.wk.d, fan: S.wk.fan != null, cur: wkFocusCard() && byId(wkFocusCard()).t})); info.w3 = w3;
  ok.weekFindsInMergedBlock = w3.d === 2 && w3.fan && w3.cur === 'Physio';
  await K('Escape'); await W(100);
  ok.weekEscRestoresFromFan = (await wkState()) === w0;
  await K('/'); await T('dr'); await K('Enter'); await W(100);
  const seq = [await ev(() => byId(wkFocusCard()).t)];
  for(const k of ['n', 'n', 'n', 'N', 'N']){ await K(k); await W(60); seq.push(await ev(() => wkFocusCard() && byId(wkFocusCard()).t)); }
  info.seq = seq;
  ok.weekNextPrev = seq.join('|') === ['Quarterly plan draft', 'Pick up dry cleaning', 'Car service drop-off', 'Quarterly plan draft', 'Car service drop-off', 'Pick up dry cleaning'].join('|');
  ok.weekStillNoSel = await ev(() => S.sel === null && S.mode === 'week');
  await K('/'); await T('zqxw'); await K('Escape'); await W(100);
  ok.weekNoMatchStays = await ev(() => byId(wkFocusCard()).t === 'Pick up dry cleaning' && S.sel === null);

  // 5. / in a place with no selection (Tomorrow): a match then Esc leaves no stray selection
  await open(); await K('Space', '2'); await W(300);
  const t0 = await ev(() => S.sel); info.t0 = t0;
  await K('/'); await T('stand'); const t1 = await ev(() => S.sel); await K('Escape'); await W(100);
  const t2 = await ev(() => S.sel); info.boardSel = [t0, t1, t2];
  ok.boardEscNoStraySel = t0 === null && t1 != null && t2 === null;

  // 6. Find from Review, then CTRL-O, CTRL-I, CTRL-O: back in Review each time (Codex review on PR 130: CTRL-I read the board after leaving Review)
  await open(); await ev(() => { S.cards.filter(c => c.place === 'drawer' && c.plan == null).slice(0, 3).forEach(c => { c.later = true; }); });
  await K('Space', 'r'); await W(300); const rv0 = await ev(() => S.mode); info.rv0 = rv0;
  if(rv0 === 'review'){
    await K('f'); await W(150); await T('stand'); await W(150); await K('Enter'); await W(300); const rv1 = await ev(() => !!S.ed);
    await K('Control+o'); await W(300); const rv2 = await ev(() => !S.ed && S.mode === 'review');
    await K('Control+i'); await W(300); const rv3 = await ev(() => !!S.ed);
    await K('Control+o'); await W(300); const rv4 = await ev(() => !S.ed && S.mode === 'review'); info.rv = [rv1, rv2, rv3, rv4];
    ok.reviewFindBackForwardBack = rv1 && rv2 && rv3 && rv4;
  } else info.reviewSkipped = 'Review had nothing to show in this seed';
  return {ok, info, errors, pass: Object.values(ok).every(Boolean) && !errors.length};
}
