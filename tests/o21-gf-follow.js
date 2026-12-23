async (page, ctx, bn) => {
  // gf and CTRL-] follow the [[link]] under the cursor on an open card, in NORMAL only; CTRL-O comes back along the same trail, to the same spot.
  // Real key presses. A link to nothing becomes a reference card first (as it always has on close); no link under the cursor changes nothing.
  if(typeof ctx === 'string') bn = ctx;
  const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('dialog', d => { errs.push('dialog: ' + d.message().slice(0, 60)); d.dismiss(); });
  await page.clock.install({time: new Date('2026-11-16T08:10:00')});
  const NAV = 'file:///workspace/lifeos/DeskNotes.html?seed=navsim&now=2026-11-16T08:10';
  const W = ms => page.waitForTimeout(ms || 90), P = k => page.keyboard.press(k), T = t => page.keyboard.type(t), ev = (f, a) => page.evaluate(f, a);
  const out = {ok: {}, info: {}};
  await page.goto(NAV); await ev(() => localStorage.clear()); await page.reload(); await W(500);
  const open = async title => { await ev(t => { const c = S.cards.find(x => x.t === t); openEditor(c.id, false, {ins: true}); }, title); await W(250); await P('Escape'); await W(120); };   // open (INSERT), then Esc: NORMAL
  const at = async text => ev(t => { const B = vbuf(), l = B.findIndex((x, i) => i > 0 && x.includes(t)); const c = B[l].indexOf(t); vplace({l, c}, 'n'); return {l, c}; }, text);   // cursor on the first char of `text`
  const st = () => ev(() => ({id: S.ed && S.ed.id, t: S.ed && byId(S.ed.id).t, m: S.ed && S.ed.v.m, cur: S.ed && {...S.ed.v.cur}, trail: S.trail.map(e => e.id), note: document.querySelector('#note').textContent, ncards: S.cards.length, undo: S.undo.length}));
  const idOf = t => ev(t => S.cards.find(x => x.t === t).id, t);

  const A = 'Garden plan', B = 'Seed shelf', C = 'Swap rules';
  // the navsim seed has no [[links]], so the test makes three fictional cards: A links to B, B links to C
  await ev(() => { const add = (t, notes, plan) => { const c = mk(t, {notes, created: iso(simNow())}); c.made = true; derive(c); S.cards.push(c); if(plan) writePlan(c, 'plan', S.day, null); return c; };
    add('Swap rules', 'Sign up by Friday'); add('Seed shelf', 'Extras go to [[Swap rules]]\n#garden'); add('Garden plan', 'Beds by the fence first.\nCheck [[Seed shelf]] for what we have', true); check('test'); render(); });
  const aId = await idOf(A), bId = await idOf(B);
  out.info.hasChain = await ev(([b, c]) => ({bLinksC: byId(S.cards.find(x => x.t === b).id).refs.includes(c.toLowerCase()), cExists: titleMap().has(c.toLowerCase())}), [B, C]);

  // 1. gf follows; the target opens in NORMAL; the origin is on the trail with its cursor
  await open(A); const cur0 = await at('[[Seed shelf]]'); const notes0 = await ev(() => byId(S.ed.id).notes);
  await P('g'); await P('f'); await W(300); let s = await st();
  out.ok.gfFollows = s.t === B; out.ok.targetOpensInNormal = s.m === 'n'; out.ok.trailHasOrigin = s.trail.length === 1 && s.trail[0] === aId;
  // 2. CTRL-O returns to the origin, NORMAL, same spot, text unchanged
  await P('Control+o'); await W(300); s = await st();
  out.ok.ctrlOReturns = s.t === A; out.ok.returnsInNormal = s.m === 'n'; out.ok.returnsToSameSpot = s.cur.l === cur0.l && s.cur.c === cur0.c; out.ok.trailEmptyAfter = s.trail.length === 0;
  out.ok.originTextUnchanged = (await ev(() => byId(S.ed.id).notes)) === notes0;
  // 3. CTRL-] is the same follow
  await at('[[Seed shelf]]'); await P('Control+]'); await W(300); s = await st(); out.ok.ctrlBracketFollows = s.t === B && s.trail.length === 1;
  await P('Control+o'); await W(300);
  // 4. a count is ignored; the link can be followed from its first bracket, its middle and its last bracket, not from one char before or after
  const L = '[[Seed shelf]]'; const hit = async dc => { const p = await ev(t => { const B = vbuf(), l = B.findIndex((x, i) => i > 0 && x.includes(t)); return {l, c: B[l].indexOf(t)}; }, L); await ev(q => vplace(q, 'n'), {l: p.l, c: p.c + dc}); const n0 = (await st()).id; await P('g'); await P('f'); await W(250); const s1 = await st(); const followed = s1.id !== n0; if(followed){ await P('Control+o'); await W(250); } return followed; };
  out.ok.firstBracketFollows = await hit(0); out.ok.middleFollows = await hit(8); out.ok.lastBracketFollows = await hit(L.length - 1);
  out.ok.beforeLinkDoesNot = !(await hit(-1)); out.ok.afterLinkDoesNot = !(await hit(L.length));
  await at(L); await P('3'); await P('g'); await P('f'); await W(300); s = await st(); out.ok.countIgnored = s.t === B && s.trail.length === 1; await P('Control+o'); await W(300);

  // 5. no link under the cursor: nothing changes (text, cursor, card, trail, undo stack) and a quiet note says so
  const plain = await at('Beds by the fence'); const before = await st(); const nb = await ev(() => byId(S.ed.id).notes);
  await P('g'); await P('f'); await W(200); let after = await st();
  out.ok.noLinkNote = /No link under cursor/.test(after.note); out.ok.noLinkSameCard = after.id === before.id && after.trail.length === 0;
  out.ok.noLinkSameCursor = after.cur.l === before.cur.l && after.cur.c === before.cur.c && after.m === 'n'; out.ok.noLinkSameText = (await ev(() => byId(S.ed.id).notes)) === nb; out.ok.noLinkUndoUntouched = after.undo === before.undo;
  await P('Control+]'); await W(200); after = await st(); out.ok.ctrlBracketNoLinkSame = after.id === before.id && after.cur.c === before.cur.c && after.trail.length === 0;
  await ev(() => vplace({l: 0, c: 2}, 'n')); await P('g'); await P('f'); await W(150); after = await st(); out.ok.titleLineNoLink = after.id === before.id && /No link under cursor/.test(after.note);

  // 6. a link inside a line of prose; a link to this very card; an external URL
  await ev(() => { const t = $('#ed-notes'), c = byId(S.ed.id); t.value += '\nsee https://example.org/a/page and [[' + c.t + ']]'; edInput(); });
  await ev(() => { const B = vbuf(); const l = B.findIndex(x => x.includes('https://example.org')); vplace({l, c: B[l].indexOf('https') + 3}, 'n'); }); const u0 = await st();
  await P('g'); await P('f'); await W(200); after = await st(); out.ok.urlNotFollowed = after.id === u0.id && after.trail.length === 0 && /No link under cursor/.test(after.note);
  await at('[[' + A + ']]'); await P('g'); await P('f'); await W(200); after = await st(); out.ok.selfLinkStays = after.id === u0.id && after.trail.length === 0 && /this card/.test(after.note);

  // 7. operators and INSERT: d then gf follows nothing; in INSERT, g f are text
  await at(L); const t0 = await ev(() => byId(S.ed.id).notes); await P('d'); await P('g'); await P('f'); await W(200); after = await st();
  out.ok.operatorGfDoesNothing = after.id === u0.id && after.trail.length === 0 && (await ev(() => byId(S.ed.id).notes)) === t0;
  await ev(() => vplace({l: 1, c: 0}, 'n')); await P('A'); await W(80); await T('gf'); await W(150); const ins = await ev(() => ({m: S.ed.v.m, v: vbuf()[1]}));
  out.ok.insertTypesGf = ins.m === 'i' && /gf$/.test(ins.v); await P('Escape'); await W(100); await P('u'); await W(100);

  // 8. vim text commands still work (gg, f and ; , x and u, / and n, Esc closes)
  await ev(() => vplace({l: 1, c: 0}, 'n')); await P('g'); await P('g'); await W(80); out.ok.ggStillWorks = (await st()).cur.l === 0;
  await ev(() => vplace({l: 1, c: 0}, 'n')); const f0 = await ev(() => vbuf()[1]); const o1 = f0.indexOf('e', 1); await P('f'); await P('e'); await W(80); const fc = (await st()).cur.c; out.ok.fStillFinds = fc === o1; await P(';'); await W(80); out.ok.semicolonRepeats = (await st()).cur.c === f0.indexOf('e', o1 + 1);
  await P(','); await W(80); out.ok.commaReverses = (await st()).cur.c === o1;
  await ev(() => vplace({l: 1, c: 0}, 'n')); const x0 = await ev(() => vbuf()[1]); await P('x'); await W(80); const x1 = await ev(() => vbuf()[1]); await P('u'); await W(80); const x2 = await ev(() => vbuf()[1]); out.ok.xThenUWork = x1 === x0.slice(1) && x2 === x0;
  await P('/'); await T('fence'); await P('Enter'); await W(150); out.ok.slashSearchWorks = (await st()).cur.c === f0.indexOf('fence');
  await P('Escape'); await W(300); out.ok.escClosesCard = (await ev(() => !S.ed)) && (await ev(() => S.trail.length === 0));

  // 9. a link to nothing: closing mints a reference card (as before), then it opens; CTRL-O returns
  await open(A); await ev(() => { const t = $('#ed-notes'); t.value += '\nthink about [[Brand new idea]] later'; edInput(); }); await W(100);
  const n0 = await ev(() => S.cards.length); const none0 = await ev(() => !titleMap().has('brand new idea')); await at('[[Brand new idea]]'); await ev(() => { const c = S.ed.v.cur; vplace({l: c.l, c: c.c + 4}, 'n'); });
  await P('g'); await P('f'); await W(350); s = await st(); const made = await ev(() => { const c = S.cards.find(x => x.t === 'Brand new idea'); return c && {isRef: c.isRef, place: c.place, plan: c.plan, notes: c.notes, n: S.cards.filter(x => x.t.toLowerCase() === 'brand new idea').length}; });
  out.ok.missingWasMissing = none0; out.ok.missingMintedOnce = !!made && made.n === 1 && s.ncards === n0 + 1; out.ok.missingIsReference = !!made && made.isRef && made.place === 'drawer' && made.plan == null;
  out.ok.missingOpens = s.t === 'Brand new idea' && s.m === 'n'; out.ok.missingTrail = s.trail.length === 1 && s.trail[0] === aId; out.info.mintedNote = made && made.notes;
  await P('Control+o'); await W(300); s = await st(); out.ok.missingReturns = s.t === A && s.m === 'n' && s.trail.length === 0;
  await P('u'); await W(100);

  // 10. a chain: A to B to C and back with CTRL-O twice, no Esc between (the return lands in NORMAL)
  await P('Escape'); await W(200); await open(A); await at('[[Seed shelf]]'); await P('g'); await P('f'); await W(300); s = await st(); const mid = s.t;
  await at('[[Swap rules]]'); await P('g'); await P('f'); await W(300); s = await st(); out.ok.chainSecondHop = mid === B && s.t === C && s.trail.length === 2;
  await P('Control+o'); await W(300); s = await st(); const back1 = s.t; await P('Control+o'); await W(300); s = await st(); out.ok.chainBackTwice = back1 === B && s.t === A && s.trail.length === 0;
  await P('Control+o'); await W(200); s = await st(); out.ok.ctrlOWithEmptyTrailSays = (s.t !== A && !!s.t) || /where you started/.test(s.note);   // Dec 7 (D-66): past the gf hops, CTRL-O walks back along every card opened, as vim's jumplist

  // 11. the click-through trail is unchanged: a Connected-sheet click is a hop with no cursor; CTRL-O from it opens the origin, in NORMAL like any card (design page, PR 4)
  await ev(() => { document.querySelector('#conn [data-go]').click(); }); await W(300); s = await st(); const hop = s.trail.slice();
  await P('Control+o'); await W(300); s = await st(); out.ok.clickTrailOld = hop.length === 1 && s.id === hop[0] && s.m === 'n';
  await P('Escape'); await W(100); await P('Escape'); await W(200);
  out.errs = errs.filter(e => !/^dialog/.test(e)); out.failed = Object.entries(out.ok).filter(([, v]) => v !== true).map(([k]) => k); out.pass = !out.failed.length && !out.errs.length; return out; }
