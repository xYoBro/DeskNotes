async (page, ctx, bn) => {
  // Nov 28 (the owner): stamps keep the real clock to the second; u after CTRL-A in a state note takes the log
  // line back; a bare value from ⌘K finds the newest band whose state note has it; the next: box lets / ' : through; Space b never bands into a to-do that only starts
  // with the title; writing in a state note is a stop in its band; Esc after a value line in a log counts it. Fictional cards only.
  const URL = 'file:///workspace/lifeos/DeskNotes.html?mine&now=2026-11-16T08:10:35', out = {ok: {}, info: {}}, errs = [], W = ms => page.waitForTimeout(ms || 150), ev = (f, a) => page.evaluate(f, a), K = async (...ks) => { for(const k of ks){ await page.keyboard.press(k); await W(60); } };
  page.on('pageerror', e => errs.push(e.message));
  await page.goto(URL); await ev(() => { deskForget(); localStorage.clear(); }); await page.reload(); await W(500);
  await ev(() => { const mkN = (t, notes) => { const c = mk(t, {raw: true, place: 'drawer', created: iso(simNow()), notes}); derive(c); setRef(c); S.cards.push(c); touch(c); return c; };
    mkN('Fictional Kai', 'A ranger.\nHealth:: 4/5'); mkN('Fictional Ironsworn', 'state: [[Fictional Kai]]\n- [[Fictional Kai]]');
    mkN('Fictional Fern', 'A note.'); mkN('Fictional Moss', 'A note.'); mkN('Fictional Reading notes', '- [[Fictional Fern]]\n- [[Fictional Moss]]');
    mkN('Fictional Reading group: pick a book', ''); mkN('Fictional Rhea', 'Supply:: 3/5'); mkN('Fictional Starfall', 'state: [[Fictional Rhea]]\n- [[Fictional Fern]]'); render(); mineSave(); });
  const kai = () => ev(() => S.cards.find(c => c.t === 'Fictional Kai').notes);
  const logOf = t => ev(t => { const b = S.cards.find(c => c.t === t), L = S.cards.find(c => c.logBy && logBandOf(c) === b); return L ? L.notes : ''; }, t);
  const openT = async t => { await K('Escape', 'Escape', 'Space', 'Space'); await W(120); await page.keyboard.type(t, {delay: 15}); await K('Enter'); await W(120);
    for(let i = 0; i < 6; i++){ if(await ev(t => S.sel && byId(S.sel) && byId(S.sel).t === t, t)) break; await K('j'); } await K('Enter'); await W(250); return ev(t => !!S.ed && byId(S.ed.id).t === t, t); };
  // ===== 1. the clock: a stamp is the clock to the second, starting from the seconds the page opened at
  out.info.s = await ev(() => nowS()); out.ok.secondsReal = /^2026-11-16 08:1[01]:(3[5-9]|[4-5]\d)$/.test(out.info.s) || /^2026-11-16 08:11:/.test(out.info.s);
  // ===== 2. CTRL-A on Kai's Health: the log gets Health:: 5; u takes it back out, CTRL-R puts it back; closing after u logs nothing more
  out.ok.ironOpens = await openT('Fictional Ironsworn'); await K('Space', 'o'); await W(200); await page.keyboard.type('Kai sets out.'); await K('Escape', 'Escape'); await W(250); await page.keyboard.type('find the ford'); await K('Enter'); await W(200);
  out.ok.kaiOpens = await openT('Fictional Kai'); out.info.cur0 = await ev(() => ({cur: S.ed.v.cur, B: vbuf(), m: S.ed.v.m})); await K('k', '0'); out.info.cur1 = await ev(() => S.ed.v.cur); await K('Control+a'); await W(200); out.info.kaiAfter = await ev(() => vbuf());
  out.info.l1 = await logOf('Fictional Ironsworn'); out.ok.stepLogs = /Health:: 5$/.test(out.info.l1.trim());
  await K('u'); await W(200); out.info.l2 = await logOf('Fictional Ironsworn'); out.ok.undoTakesLine = !/Health:: 5$/.test(out.info.l2.trim());
  await K('Control+r'); await W(200); out.ok.redoPutsBack = /Health:: 5$/.test((await logOf('Fictional Ironsworn')).trim());
  await K('u'); await W(150); await K('Escape', 'Escape'); await W(300);
  out.info.l3 = await logOf('Fictional Ironsworn'); out.info.k3 = await kai(); out.ok.closeAddsNothing = !/Health:: [45]$/.test(out.info.l3.trim()) && /Health:: 4\/5/.test(out.info.k3);
  // ===== 3. a bare value from ⌘K after being in a band with no state: the newest band whose state note has Health
  out.ok.readOpens = await openT('Fictional Reading notes'); await K('Space', 'o'); await W(200); await page.keyboard.type('Fern is about tides.'); await K('Escape', 'Escape'); await W(250); await page.keyboard.type('read Moss'); await K('Enter'); await W(200);
  out.info.where = await ev(() => WHERE.band && WHERE.band.t);
  await K('Escape', 'Escape'); await K('Meta+k'); await page.keyboard.type('Health:: 2', {delay: 5}); await W(100);
  out.info.hint = await ev(() => document.querySelector('#cap i').textContent); out.ok.hintFindsKai = /↵ sets Fictional Kai’s Health/.test(out.info.hint);
  await K('Enter'); await W(250); out.ok.valueSetsKai = /^Health:: 2\/5$/m.test(await kai()) && !(await ev(() => S.cards.some(c => c.t === 'Health:: 2')));
  await K('Meta+k'); await page.keyboard.type('Mana:: 2', {delay: 5}); await W(100); out.info.hint2 = await ev(() => document.querySelector('#cap i').textContent);
  out.ok.hintSaysNone = /no band you were in has Mana/.test(out.info.hint2); await K('Escape'); await ev(() => { CAPDRAFT = ''; });
  // ===== 4. the next: box lets Space Space through: the finder opens and no next: line is written
  out.ok.readOpens2 = await openT('Fictional Reading notes'); await K('Space', 'o'); await W(200); await page.keyboard.type('Moss is about bogs.'); await K('Escape', 'Escape'); await W(250);
  out.ok.asks = await ev(() => !!S.capNext); await K('Space', 'Space'); await W(250);   // Space Space, the finder, passes the empty next: box
  out.ok.slashPasses = await ev(() => !S.capNext && !!S.find && S.find.on); await K('Escape', 'Escape');
  out.ok.noSlashNext = !/next: \//.test(await logOf('Fictional Reading notes'));
  // ===== 5. Space b with a title that only starts a to-do: ↵ makes a new band; a band that matches still comes first
  out.info.res = await ev(() => { S.band = {ids: [], res: [], i: 0, q: null}; document.querySelector('#bandi').value = 'Fictional Reading group'; bandFind(); const a = S.band.res.map(r => r.nu ? 'new:' + r.nu : byId(r.id).t);
    document.querySelector('#bandi').value = 'Fictional Read'; bandFind(); const b = S.band.res.map(r => r.nu ? 'new:' + r.nu : byId(r.id).t); S.band = null; return {a, b}; });
  out.ok.newBeforeTodo = out.info.res.a[0] === 'new:Fictional Reading group'; out.ok.bandBeforeNew = out.info.res.b[0] === 'Fictional Reading notes';
  // ===== 6. writing in Kai, the state note, is a stop in Ironsworn, not a stop of its own
  out.ok.kaiOpens2 = await openT('Fictional Kai'); await K('G', 'o'); await page.keyboard.type('Scar on the left hand.'); await K('Escape', 'Escape'); await W(300);
  out.ok.starOpens = await openT('Fictional Starfall'); await K('Space', 'o'); await W(200); await page.keyboard.type('We dock at Vela.'); await K('Escape', 'Escape'); await W(250); await page.keyboard.type('refuel'); await K('Enter'); await W(200);
  out.ok.rheaOpens = await openT('Fictional Rhea'); await K('G', 'o'); await page.keyboard.type('Hull patched.'); await K('Escape', 'Escape'); await W(300);
  out.info.stops = await ev(() => trailStops().map(s => s.c.t)); out.ok.stateIsBandStop = !out.info.stops.includes('Fictional Kai') && out.info.stops.includes('Fictional Ironsworn') && !out.info.stops.includes('Fictional Rhea') && out.info.stops[0] === 'Fictional Starfall';
  // ===== 7. Esc after a value line in a log: Kai follows at once, before the card closes
  out.ok.ironOpens2 = await openT('Fictional Ironsworn'); await K('Space', 'o'); await W(200); await page.keyboard.type('Health:: 1'); await K('Escape'); await W(250);
  out.ok.escCounts = /^Health:: 1\/5$/m.test(await kai()) && await ev(() => !!S.ed);
  await K('Escape'); await W(200);
  await ev(() => { deskForget(); localStorage.clear(); });
  out.ok.noErrors = !errs.length; out.info.errs = errs;
  return out; }
