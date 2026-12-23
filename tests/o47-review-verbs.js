async (page, ctx, bn) => {
  // Nov 23 (design page, PR 5): Review uses the verbs. j later; m digits file; Space e done; dd toss; K peek; ↵ NORMAL, i typing. h and l retire; one key line replaces the buttons.
  const URL = 'file:///workspace/lifeos/DeskNotes.html?seed=navsim&now=2026-11-16T08:10', out = {ok: {}, info: {}}, errs = [], W = ms => page.waitForTimeout(ms || 150), ev = (f, a) => page.evaluate(f, a), K = async (...ks) => { for(const k of ks){ await page.keyboard.press(k); await W(70); } };
  page.on('pageerror', e => errs.push(e.message));
  await page.goto(URL); await ev(() => localStorage.clear()); await page.reload(); await W(400);
  // five cards due, so every verb gets a card
  await ev(() => { rvSync(); Object.keys(S.rv).slice(0, 8).forEach(id => { S.rv[id].due = S.day; }); RVGEN++; render(); });
  const cur = () => ev(() => ({mode: S.mode, i: S.rvi, id: S.rvq && S.rvq[S.rvi], t: S.rvq && S.rvq[S.rvi] && O.byId(S.rvq[S.rvi]).t, n: S.rvq && S.rvq.length}));
  await K('Space', 'r'); await W(300); const r0 = await cur(); out.info.r0 = r0; out.ok.reviewOpens = r0.mode === 'review' && r0.n >= 5;
  // the key line, shows at once on the first card. Dec 20 (da47f98, keyboard recovery): each verb on it is a button that names its key, and j's label says what j does to this card
  // (next week for Later, next month for Someday, file in Later for a capture, not now for a rule; docs/KEYS.md Space r). The card has no other button.
  const look = await ev(() => { const c = document.querySelector('#layer .rvcard'), k = c && c.querySelector('.rvk'); return {buttons: c ? c.querySelectorAll('button').length : -1, keyButtons: k ? [...k.children].filter(b => b.tagName === 'BUTTON' && b.dataset.rv && b.querySelector('b')).length : -1, items: k ? k.children.length : -1, receipt: c ? c.querySelectorAll('.rvReceipt button').length : -1, line: k && k.innerText, late: k && k.classList.contains('late'), op: k && getComputedStyle(k).opacity}; });
  out.info.look = look; out.ok.noButtons = look.buttons === look.keyButtons + look.receipt && look.keyButtons === look.items && look.items >= 6;
  out.ok.keyLine = /^j (next week|next month|file in Later|not now)/.test(look.line || '') && /dd toss/.test(look.line || '') && !look.late && look.op === '1';
  // h, k and l do nothing
  await K('h', 'l', 'k'); const r1 = await cur(); out.ok.hklDoNothing = r1.mode === 'review' && r1.i === 0 && r1.id === r0.id;
  // j: later, interval grows, next card
  const ivl0 = await ev(id => S.rv[id].ivl, r0.id); await K('j'); const r2 = await cur(); const ivl1 = await ev(id => S.rv[id] && S.rv[id].ivl, r0.id), due1 = await ev(id => S.rv[id] && S.rv[id].due - S.day, r0.id), seen = await ev(id => S.rvSeen[id] === S.day, r0.id);
  out.info.j = {ivl0, ivl1, due1, seen}; out.ok.jIsLater = r2.i === 1 && (due1 === ivl1 && ivl1 >= 7 || seen);   // Dec 7 (D-68, rule 6): j puts a Later card a week off and a Someday card a month off, fixed; a card shown for another rule is only seen
  // the second card's key line: since Dec 20 (da47f98) the buttons show at once on every card, no 2 s wait (the .late class is gone)
  const late = await ev(() => { const k = document.querySelector('#layer .rvcard .rvk'); return {late: k.classList.contains('late'), op: +getComputedStyle(k).opacity}; }); out.ok.laterLinesWait = !late.late && late.op === 1;
  await W(2400); out.ok.lineShowsAfterAPause = await ev(() => +getComputedStyle(document.querySelector('#layer .rvcard .rvk')).opacity === 1);
  // K peeks at the review card, Esc closes the peek and stays in review
  await K('K'); const pk = await ev(() => S.peek != null); await K('Escape'); const r3 = await cur(); out.info.peek = {pk, r3}; out.ok.kPeeks = pk && r3.mode === 'review' && r3.i === 1;
  // m2: Tomorrow
  const id2 = r3.id; await K('m', '2'); const r4 = await cur(); out.ok.m2Tomorrow = r4.i === 2 && await ev(id => group(O.byId(id)) === 'd1', id2);
  // x: done (Space e until Dec 7)
  const id3 = r4.id; await K('x'); await W(200); const r5 = await cur(); out.info.e = {r5, place: await ev(id => [O.byId(id).place, O.byId(id).arch], id3)};
  out.ok.xDone = r5.i === 3 && await ev(id => O.byId(id).arch === 'done', id3);
  // ↵ NORMAL, Esc back; i typing
  await K('Enter'); const o1 = await ev(() => S.ed && S.ed.v.m); await K('Escape'); const back = await cur(); await K('i'); const o2 = await ev(() => S.ed && S.ed.v.m); await K('Escape', 'Escape');
  out.ok.enterNormalITyping = o1 === 'n' && back.mode === 'review' && o2 === 'i';
  // dd: toss
  const r6 = await cur(), id4 = r6.id; await K('d', 'd'); await W(200); out.ok.ddTosses = await ev(id => O.byId(id).arch === 'tossed' || !O.byId(id), id4);
  out.errs = errs; out.failed = Object.entries(out.ok).filter(([, v]) => v !== true).map(([k]) => k); out.pass = !out.failed.length && !errs.length; return out; }
