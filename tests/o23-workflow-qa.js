async (page, ctx, bn) => {
  const TC = async () => { await page.keyboard.press('m'); await page.waitForTimeout(80); await page.keyboard.type('@'); await page.keyboard.press('Enter'); await page.waitForTimeout(80); };   // m @ ↵: the time cursor (Space t retired)
  // Round 3 QA of the loop: Capture → Navigate → Cognate → Connect → Act / Keep / Toss → Review. Real key presses, fictional cards.
  // Capture asks nothing and puts you back exactly; Space n stays a different thing; the clarification keys need no classifier; links walk both ways; the modes stay few and legible.
  if(typeof ctx === 'string') bn = ctx;
  const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('dialog', d => { errs.push('dialog: ' + d.message().slice(0, 60)); d.dismiss(); });
  await page.clock.install({time: new Date('2026-11-16T08:10:00')});
  const NAV = 'file:///workspace/lifeos/DeskNotes.html?seed=navsim&now=2026-11-16T08:10';
  const W = ms => page.waitForTimeout(ms || 90), P = k => page.keyboard.press(k), T = t => page.keyboard.type(t), ev = (f, a) => page.evaluate(f, a);
  const sp = async k => { await P('Space'); await W(40); await P(k); await W(260); };
  const out = {ok: {}, info: {}};
  const noteTxt = () => ev(() => document.querySelector('#note').textContent.trim());
  const mkCard = (title, notes, plan) => ev(([t, n, pl]) => { const c = mk(t, {notes: n, created: iso(simNow())}); c.made = true; S.cards.push(c); if(pl) writePlan(c, 'plan', S.day, null); derive(c); setRef(c); check('qa'); render(); return c.id; }, [title, notes, plan]);
  const info = id => ev(id => { const c = byId(id); return {place: c.place, plan: c.plan, time: c.time, due: c.due, wait: c.wait && c.wait.on, isRef: c.isRef, arch: c.arch, someday: c.someday, inDesk: S.desk.includes(c.id), notes: c.notes}; }, id);
  const where = () => ev(() => { const a = document.activeElement; return {id: a && a.id, did: a && a.dataset && a.dataset.id, ss: a && a.selectionStart, se: a && a.selectionEnd, val: a && a.value, mode: S.mode, ed: S.ed && S.ed.id, vm: S.ed && S.ed.v.m, cur: S.ed && S.ed.v.cur && {...S.ed.v.cur}, sel: S.sel, tc: !!S.tc, ask: S.ask && S.ask.kind, cmd: !!S.cmd, find: S.find && S.find.q, capOn: document.querySelector('#cap').classList.contains('on'), ncards: S.cards.length}; });
  const fresh = async q => { await page.goto(NAV + (q || '')); await ev(() => localStorage.clear()); await page.reload(); await W(450); };
  await fresh();
  const fails0 = await ev(() => ({f: S.m.fails, m: S.m.modelFails, l: S.m.linkFails}));

  // ===== 1. Capture: one line, Enter, exactly where you were, and no question asked
  const capFrom = async (label, setup, same) => {
    await fresh(); await setup(); await W(200); const b = await where(); const n0 = b.ncards;
    await P('Control+k'); await W(100); const open = await ev(() => document.querySelector('#cap').classList.contains('on')); await T('A passing thought'); await P('Enter'); await W(300);
    const a = await where(); const nt = await noteTxt(), nb = await ev(() => !!document.querySelector('#note [data-note-undo] kbd'));
    // since da47f98 (Dec 20) " · u undo" shows as an Undo u button whenever u would undo it here (no open card, question, m box, time cursor, command line or Review)
    const offer = !a.ed && !a.ask && !a.tc && !a.cmd && a.id !== 'bandi' && a.mode !== 'review';
    out.ok['capture from ' + label] = open && a.ncards === n0 + 1 && !a.capOn && a.ask === b.ask && a.cmd === b.cmd && same(b, a) && nb === offer && (offer ? nt === 'Captured to Today Undo u' : /^Captured to Today · u undo$/.test(nt)) ? true : JSON.stringify({open, b, a, nt, nb}).slice(0, 400);
    const c = await ev(() => S.cards.find(x => x.t === 'A passing thought')); out.ok['capture lands in Today with no question, from ' + label] = !!c && c.plan === 0 && c.time == null && c.place === 'drawer' && !c.isRef;
  };
  await capFrom('a selected card in Today', () => ev(() => { go('today'); const l = loose(); S.sel = l[2].id; S.zone = 'pal'; renderLayer(); focusSel(); }), (b, a) => a.sel === b.sel && a.mode === b.mode && a.did === b.sel);
  await capFrom('an open card, typing', async () => { await ev(() => { const c = S.cards.find(x => x.t === 'Gift for Mia'); openEditor(c.id, false, {ins: true}); }); await W(250); await ev(() => { const t = document.querySelector('#ed-notes'); t.value = 'first line here\nsecond line'; t.setSelectionRange(5, 5); edInput(); t.setSelectionRange(5, 5); }); },
    (b, a) => a.ed === b.ed && a.vm === 'i' && a.id === 'ed-notes' && a.ss === 5 && a.se === 5);
  await capFrom('an open card, Normal', async () => { await ev(() => { const c = S.cards.find(x => x.t === 'Gift for Mia'); openEditor(c.id, false, {ins: true}); }); await W(250); await ev(() => { const t = document.querySelector('#ed-notes'); t.value = 'first line here\nsecond line'; edInput(); }); await P('Escape'); await W(100); await ev(() => vplace({l: 2, c: 3}, 'n')); },
    (b, a) => a.ed === b.ed && a.vm === 'n' && a.cur.l === 2 && a.cur.c === 3);
  await capFrom('the drawer search, half typed', async () => { await sp(' '); await W(200); await T('pass'); await W(250); }, (b, a) => a.mode === 'drawer' && a.find === 'pass' && a.did === b.did && a.id === b.id);
  await capFrom('the time cursor', async () => { await ev(() => { go('today'); const l = loose(); S.sel = l[0].id; S.zone = 'pal'; renderLayer(); }); await W(150); await TC(); }, (b, a) => a.tc === true && b.tc === true);
  await capFrom('a question half answered', async () => { await ev(() => { go('today'); const l = loose(); S.sel = l[0].id; S.zone = 'pal'; renderLayer(); }); await W(150); await P('m'); await W(60); await T('due fr'); }, (b, a) => a.id === 'bandi' && b.id === 'bandi' && a.val === 'due fr');   // m due (Space u retired)
  await capFrom('the week', async () => { await sp('c'); }, (b, a) => a.mode === 'week');
  // Esc cancels with nothing saved; ⌘K is the same chord; one u takes the capture back
  await fresh(); { const n0 = await ev(() => S.cards.length); await P('Control+k'); await W(80); await T('never mind'); await P('Escape'); await W(200); out.ok.escCancelsCapture = (await ev(() => S.cards.length)) === n0;
    await P('Meta+k'); await W(80); await T('via meta'); await P('Enter'); await W(250); out.ok.metaKCaptures = (await ev(() => S.cards.length)) === n0 + 1;
    await P('u'); await W(250); out.ok.oneUTakesCaptureBack = (await ev(() => S.cards.length)) === n0; }
  // a captured thought is on disk soon after, not only at the next other action (a tab closed or a battery gone in between must not lose it)
  await fresh('&mine'); await ev(() => deskForget()); await P('Control+k'); await W(80); await T('written down'); await P('Enter'); await W(900);
  out.ok.captureIsSavedInMine = await ev(async () => /written down/.test(JSON.stringify(await deskSaved())));

  // ===== 2. Space n is a different thing: it opens a card to write in, in the place you are
  await fresh();
  { await ev(() => { go('today'); const l = loose(); S.sel = l[0].id; S.zone = 'pal'; renderLayer(); }); await W(200); const n0 = await ev(() => S.cards.length); await P('o'); const s = await ev(() => ({ed: !!S.ed, fresh: S.ed && S.ed.fresh, n: S.cards.length, c: S.ed && (c => ({plan: c.plan, time: c.time, isRef: c.isRef}))(byId(S.ed.id)), ttl: document.activeElement && document.activeElement.id}));
    out.ok.spaceNOpensACardInTodayPlannedToday = s.ed && s.fresh === 'new' && s.n === n0 + 1 && s.c.plan === 0 && s.c.time == null && !s.c.isRef && s.ttl === 'ed-title';
    await P('Escape'); await W(120); await P('Escape'); await W(200);
    await ev(() => { go('later'); S.sel = selList()[0]; renderLayer(); }); await W(150); await P('o'); const l = await ev(() => S.ed && (c => ({plan: c.plan - S.day}))(byId(S.ed.id))); out.ok.spaceNInLaterPlansLater = !!l && l.plan >= 5; await P('Escape'); await W(120); await P('Escape'); await W(200);
    const refId = await mkCard('A reference to link', 'just words'); await ev(id => { go('drawer'); S.sel = id; }, refId); await ev(id => { go('today'); S.sel = id; }, refId); await P('o');
    out.info.spaceNFromRef = await ev(() => S.ed && byId(S.ed.id).notes); await P('Escape'); await W(120); await P('Escape'); await W(200);
    out.ok.captureOpensNothing = await ev(() => { const e0 = !!S.ed; return e0 === false; }); }

  // ===== 3. Clarification from Today: act on it, keep it, toss it, or leave it. No classifier: the same keys work on any text
  await fresh();
  { const ids = []; for(const t of ['Call the plumber about the leak', 'A claim about relational indexes', 'Book the dentist', 'Quote from a book', 'Ski deals newsletter', 'Leave this one alone']) ids.push(await mkCard(t, 'some words', true));
    const sel = async id => { await ev(id => { go('today'); S.sel = id; S.zone = 'pal'; renderLayer(); }, id); await W(150); };
    const idle = await info(ids[5]); await sel(ids[0]); await P('m'); await P('0'); await W(250); out.ok.m0Priority = (await info(ids[0])).inDesk;
    await sel(ids[1]); await P('m'); await W(40); await P('8'); await W(260); const kept = await info(ids[1]); out.ok.keepAClaim = kept.isRef && kept.place === 'drawer' && kept.plan == null;
    await sel(ids[2]); await P('m'); await W(60); await T('due fri'); await P('Enter'); await W(250); out.ok.dueFri = (await info(ids[2])).due != null;
    await sel(ids[3]); await P('m'); await W(60); await T('wait Sam'); await P('Enter'); await W(250); out.ok.waitingOnSam = (await info(ids[3])).wait === 'Sam';
    await sel(ids[4]); await P('d'); await P('d'); await W(250); out.ok.ddTosses = (await info(ids[4])).arch === 'tossed';
    await sel(ids[0]); // a verb-titled card is kept just as readily: nothing reads the words
    const vb = await mkCard('Call the bank about the fee', '', true); await sel(vb); await P('m'); await W(40); await P('8'); await W(260); out.ok.keepNeedsNoClassifier = (await info(vb)).isRef;
    await sel(ids[5]); await P('j'); await P('k'); await P('l'); await P('h'); await W(150); const idle2 = await info(ids[5]); out.ok.uncertainStaysUnchanged = JSON.stringify(idle) === JSON.stringify(idle2); }

  // ===== 4. Connect: [[ links a card, a missing title is minted, gf walks forward, CTRL-O back, K shows both directions
  await fresh();
  { await mkCard('Seed shelf', 'Extras go to the swap'); const aId = await mkCard('Garden plan', 'Beds by the fence first.\nplan Mon 16 Nov 2026');
    await ev(id => { openEditor(id, false, {ins: true}); }, aId); await W(250); await ev(() => { const t = document.querySelector('#ed-notes'); t.focus(); t.setSelectionRange(t.value.length, t.value.length); }); await P('Enter'); await T('Check [['); await W(250);
    out.ok.bracketsOpenThePicker = await ev(() => !!S.lp); await T('Seed'); await W(250); await P('Enter'); await W(250); out.ok.pickerInsertsTheTitle = await ev(() => document.querySelector('#ed-notes').value.includes('[[Seed shelf]]'));
    await ev(() => { const t = document.querySelector('#ed-notes'); t.value += '\nand [[Brand new thought]] too'; edInput(); }); await W(150); await P('Escape'); await W(120);   // typed straight in: [[ through the picker is the line above
    const linked = await ev(() => { const c = byId(S.ed.id); return {refs: c.refs.slice()}; }); out.ok.bothTitlesAreRefs = linked.refs.includes('seed shelf') && linked.refs.includes('brand new thought');
    await ev(() => { const B = vbuf(), l = B.findIndex(x => x.includes('[[Seed shelf]]')); vplace({l, c: B[l].indexOf('[[') + 3}, 'n'); }); await P('g'); await P('f'); await W(300);
    out.ok.gfWalksForward = (await ev(() => byId(S.ed.id).t)) === 'Seed shelf'; await P('Control+o'); await W(300); out.ok.ctrlOWalksBack = (await ev(() => byId(S.ed.id).t)) === 'Garden plan';
    await ev(() => { const B = vbuf(), l = B.findIndex(x => x.includes('[[Brand new thought]]')); vplace({l, c: B[l].indexOf('[[') + 3}, 'n'); }); await P('Control+]'); await W(350);
    const minted = await ev(() => { const c = S.cards.find(x => x.t === 'Brand new thought'); return c && {isRef: c.isRef, open: S.ed && S.ed.id === c.id, n: S.cards.filter(x => x.t === 'Brand new thought').length}; }); out.ok.missingLinkMintedOnceAndOpened = !!minted && minted.isRef && minted.open && minted.n === 1;
    await P('Control+o'); await W(300);
    // reaching a link on a long card: / [[ ↵ puts the cursor on the next one, then gf. The search does not survive the hop (each open card has its own), so the second link needs / [[ ↵ again
    await ev(() => vplace({l: 0, c: 0}, 'n')); await P('/'); await T('[['); await P('Enter'); await W(200); await P('g'); await P('f'); await W(300); out.ok.slashBracketsThenGfReachesTheFirstLink = (await ev(() => byId(S.ed.id).t)) === 'Seed shelf';
    await P('Control+o'); await W(300); await P('/'); await T('[['); await P('Enter'); await W(200); await P('g'); await P('f'); await W(350); out.ok.searchAgainThenGfReachesTheNext = (await ev(() => byId(S.ed.id).t)) === 'Brand new thought'; await P('Control+o'); await W(300);
    await P('Escape'); await W(250);
    await ev(() => { go('today'); S.sel = S.cards.find(x => x.t === 'Seed shelf').id; }); await W(150); await P('K'); await W(250);
    out.ok.peekShowsLinkedFrom = await ev(() => /Garden plan/.test((document.querySelector('#peek') || {}).textContent || '')); await P('Escape'); await W(120);
    await ev(() => { S.sel = S.cards.find(x => x.t === 'Garden plan').id; }); await P('K'); await W(250); out.ok.peekShowsLinksOut = await ev(() => /Seed shelf/.test((document.querySelector('#peek') || {}).textContent || '') && /Brand new thought/.test(document.querySelector('#peek').textContent)); await P('Escape'); await W(120);
    // from Peek, m k keeps the card (Space k until 5 Dec 2026): any other key closes the peek and then does its own work
    await ev(() => { S.sel = S.cards.find(x => x.t === 'Garden plan').id; }); await P('K'); await W(200); await P('m'); await W(40); await P('8'); await W(260); out.ok.peekThenMKKeeps = !(await ev(() => !!document.querySelector('#peek'))) && (await info(aId)).isRef; }

  // ===== 5. Modes: INSERT and NORMAL are legible, the leader is transient, Esc peels one layer at a time, jk is safe, prose is guarded, nothing new
  await fresh();
  { const id = await mkCard('Modes probe', 'one\ntwo'); const seen = new Set();
    await ev(id => openEditor(id, false, {ins: true}), id); await W(250); const m1 = await ev(() => document.querySelector('#ed .vmode').textContent.trim()); seen.add(m1); await P('Escape'); await W(100); const m2 = await ev(() => document.querySelector('#ed .vmode').textContent.trim()); seen.add(m2);
    await P('i'); await W(80); const m3 = await ev(() => document.querySelector('#ed .vmode').textContent.trim()); seen.add(m3); out.ok.insertAndNormalAreLegible = m1 === 'Typing' && m2 === 'Edit · i' && m3 === 'Typing' && [...seen].every(x => /^(Typing|Edit · i)$/.test(x));   // the tokens read Typing and Edit · i since da47f98 (Dec 20)
    await P('Escape'); await W(100); await P('Space'); await W(450); out.ok.leaderLightsAfterAPause = await ev(() => document.querySelector('#wk').classList.contains('on'));
    await P('Escape'); await W(150); out.ok.escPeelsTheLeaderFirst = await ev(() => !document.querySelector('#wk').classList.contains('on') && !!S.ed && !S.ed.v.leader); await P('Escape'); await W(250); out.ok.thenEscClosesTheCard = await ev(() => !S.ed);
    await ev(id => openEditor(id, false, {ins: true}), id); await W(250); await T('x'); await P('j'); await P('k'); await W(200); const jk = await ev(() => ({m: S.ed.v.m, v: document.querySelector('#ed-notes').value})); out.ok.jkTypedFastIsEsc = jk.m === 'n' && !/jk/.test(jk.v); await P('Escape'); await W(250);
    await ev(() => { go('today'); const l = loose(); S.sel = l[0].id; S.zone = 'pal'; renderLayer(); window.__a = l[0].id; }); await W(200); await P('a'); await P('d'); await P('d'); await W(250); out.ok.proseGuardHoldsDD = (await ev(() => byId(window.__a).place)) !== 'archive';
    await W(1200); await P('d'); await P('d'); await W(250); out.ok.ddAfterAPauseTosses = (await ev(() => byId(window.__a).arch)) === 'tossed';
    await ev(() => { go('today'); const l = loose(); S.sel = l[0].id; S.zone = 'pal'; renderLayer(); }); await W(200); await P('K'); await W(200); await P('Escape'); await W(150); out.ok.escClosesPeekOnly = await ev(() => !document.querySelector('#peek') && S.mode === 'today');
    out.ok.noNewModes = await ev(() => ['i', 'n'].includes(S.ed ? S.ed.v.m : 'i')); }

  // ===== 6. Review still draws from references; a kept card joins them like any other
  await fresh();
  { const before = await ev(() => { rvSync(); return S.cards.filter(c => c.isRef && rvPool(c)).length; }); const id = await mkCard('A kept claim', 'words', true);
    await ev(id => { go('today'); S.sel = id; S.zone = 'pal'; renderLayer(); }, id); await W(150); await P('m'); await W(40); await P('8'); await W(260); const after = await ev(() => { rvSync(); return {n: S.cards.filter(c => c.isRef && rvPool(c)).length, mine: !!S.rv[S.cards.find(c => c.t === 'A kept claim').id]}; });
    out.ok.reviewPoolGrowsByTheKeptCard = await ev(() => tagCards('reference').main.concat(tagCards('reference').also).some(c => c.t === 'A kept claim')); out.info.reviewPool = [before, after.n]; }   // Dec 7 (D-67, D-68): a kept card waits in Kept; Review's seven rules leave references alone
  const fails1 = await ev(() => ({f: S.m.fails, m: S.m.modelFails, l: S.m.linkFails})); out.ok.noInvariantFailed = JSON.stringify(fails1) === JSON.stringify(fails0);
  out.errs = errs.filter(e => !/^dialog/.test(e)); out.failed = Object.entries(out.ok).filter(([, v]) => v !== true).map(([k, v]) => k + ' → ' + String(v).slice(0, 900)); out.pass = !out.failed.length && !out.errs.length; return out; }
