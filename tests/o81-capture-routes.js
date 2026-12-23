async (page, ctx, bn) => {
  // ⌘K routes by the words you would type anyway (the speed review, 5 Dec 2026): a trailing #tag is the card's tag line, a trailing due fri its due line,
  // a leading [[Band]] makes the rest a line in that band's log (as Space o), and [[ completes with Tab. The hint names the destination before ↵. Fictional cards only.
  if(typeof ctx === 'string') bn = ctx;
  const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('dialog', d => { errs.push('dialog: ' + d.message().slice(0, 60)); d.dismiss(); });
  await page.clock.install({time: new Date('2026-11-16T08:10:00')});
  const NAV = 'file:///workspace/lifeos/DeskNotes.html?seed=navsim&now=2026-11-16T08:10';
  const W = ms => page.waitForTimeout(ms || 90), P = k => page.keyboard.press(k), T = t => page.keyboard.type(t), ev = (f, a) => page.evaluate(f, a);
  const out = {ok: {}, info: {}};
  await page.goto(NAV); await ev(() => localStorage.clear()); await page.reload(); await W(500);
  const hint = () => ev(() => document.querySelector('#cap i').textContent);
  const noteTxt = () => ev(() => document.querySelector('#note').textContent.trim());
  const card = t => ev(t => { const c = S.cards.find(x => x.t === t && !x.occOf); return c ? {notes: c.notes, tags: c.tags, due: c.due, place: c.place, plan: c.plan} : null; }, t);
  // a band to log into, with a note in it
  await ev(() => { const n = mk('Fictional hinge', {notes: 'the shed door', created: iso(simNow())}); n.made = true; S.cards.push(n); derive(n); setRef(n);
    const b = mk('Fictional shed', {notes: '- [[Fictional hinge]]', created: iso(simNow())}); b.made = true; S.cards.push(b); derive(b); setRef(b); check('test'); render(); }); await W(150);

  // 1. #tag and due at the end route; the hint says so before ↵
  await P('Control+k'); await W(100); await T('Return the fictional drill due fri #home'); await W(120); const h1 = await hint(); out.info.h1 = h1;
  out.ok.hintNamesDueAndTag = /↵ to Today/.test(h1) && /due Fri 20 Nov/.test(h1) && /#home/.test(h1);
  await P('Enter'); await W(250); let c = await card('Return the fictional drill'); out.info.c1 = c;
  out.ok.titleIsClean = !!c; out.ok.tagRouted = !!c && c.tags.includes('home') && /^#home$/m.test(c.notes); out.ok.dueRouted = !!c && c.due != null && /^due \S/m.test(c.notes) && !/due fri$/m.test(c.notes);
  out.info.n1 = await noteTxt(); out.ok.noteSaysWhere = /Captured to Today · due Fri 20 Nov · #home/.test(out.info.n1);
  // 1b. the other order: #tag then due (Dec 5, the guidebook's full read): the tag leaves the title too
  await P('Control+k'); await W(100); await T('Oil the fictional hinge #home due fri'); await W(120); await P('Enter'); await W(250); c = await card('Oil the fictional hinge'); out.info.c1b = c;
  out.ok.tagBeforeDue = !!c && c.tags.includes('home') && c.due != null && !/#home/.test(c.t);
  // 2. a title that only ends in a tag keeps its words; one that is only a tag stays a title
  await P('Control+k'); await W(100); await T('#justatag'); await P('Enter'); await W(250); out.ok.aloneTagStaysTitle = !!(await card('#justatag'));
  // 3. [[Band]] text: a line in that band's log, not a card; the hint names the log
  const n0 = await ev(() => S.cards.filter(c => !c.logBy).length);
  await P('Control+k'); await W(100); await T('[[Fictional shed]] oiled the hinge'); await W(120); const h3 = await hint(); out.info.h3 = h3; out.ok.hintNamesLog = /↵ to Fictional shed’s log/.test(h3);
  await P('Enter'); await W(300); const lg = await ev(() => { const b = S.cards.find(x => x.t === 'Fictional shed'), m = bandLogs().get(b) || []; return m.map(x => x.notes).join('\n'); });
  out.info.log = lg; out.ok.lineInBandLog = /^oiled the hinge$/m.test(lg) && !/\[\[Fictional shed\]\] oiled/.test(lg);   // the log's own first line links its band out.ok.noNewCard = (await ev(() => S.cards.filter(c => !c.logBy).length)) === n0;
  out.ok.noteSaysLogged = /Logged in Fictional shed/.test(await noteTxt());
  await P('u'); await W(250); const lg2 = await ev(() => { const b = S.cards.find(x => x.t === 'Fictional shed'), m = bandLogs().get(b) || []; return m.map(x => x.notes).join('\n'); }); out.ok.undoTakesTheLineBack = !/oiled the hinge/.test(lg2);
  // 4. a note in a band: the line goes to that band's log and keeps the link, so it shows on the note too
  await P('Control+k'); await W(100); await T('[[Fictional hinge]] squeaks again'); await P('Enter'); await W(300);
  const lg3 = await ev(() => { const b = S.cards.find(x => x.t === 'Fictional shed'), m = bandLogs().get(b) || []; return m.map(x => x.notes).join('\n'); }); out.ok.noteLineKeepsLink = /\[\[Fictional hinge\]\] squeaks again/.test(lg3);
  // 5. [[ completes with Tab
  await P('Control+k'); await W(100); await T('[[Fictional sh'); await W(150); const h5 = await hint(); out.info.h5 = h5; out.ok.hintOffersCompletion = /Tab → \[\[Fictional shed\]\]/.test(h5);
  await P('Tab'); await W(100); const v5 = await ev(() => document.querySelector('#capi').value); out.ok.tabCompletes = v5 === '[[Fictional shed]] '; await P('Escape'); await W(150);
  // 6. a name that matches nothing is captured to Today as before
  await P('Control+k'); await W(100); await T('[[No such fictional thing]] a stray idea'); await P('Enter'); await W(250); out.ok.unknownLinkCapturesAsCard = !!(await card('[[No such fictional thing]] a stray idea'));
  out.errs = errs; out.failed = Object.entries(out.ok).filter(([, v]) => v !== true).map(([k]) => k); out.pass = !out.failed.length && !errs.length;
  return out;
}
