async (page, ctx, bn) => {
  // Nov 28 (the owner; fixes from a reviewer who used the app cold). Esc in ⌘K keeps the thought for the next ⌘K; a reload with a card open does what
  // closing it does; Health:: 1 from ⌘K sets the last band's state when its note has Health, and says so; a value line alone owes no next line; Space in the empty next: box
  // skips it and runs as the command. Fictional cards only.
  const URL = 'file:///workspace/lifeos/DeskNotes.html?mine&now=2026-11-16T08:10', out = {ok: {}, info: {}}, errs = [], W = ms => page.waitForTimeout(ms || 150), ev = (f, a) => page.evaluate(f, a), K = async (...ks) => { for(const k of ks){ await page.keyboard.press(k); await W(60); } };
  page.on('pageerror', e => errs.push(e.message));
  await page.goto(URL); await ev(() => { deskForget(); localStorage.clear(); }); await page.reload(); await W(500);
  await ev(() => { const mkN = (t, notes) => { const c = mk(t, {raw: true, place: 'drawer', created: iso(simNow()), notes}); derive(c); setRef(c); S.cards.push(c); touch(c); return c; };
    mkN('Fictional Kai', 'A ranger.\nHealth:: 5/5'); mkN('Fictional Ironsworn', 'state: [[Fictional Kai]]\n- [[Fictional Kai]]'); render(); mineSave(); });
  const noteTxt = () => ev(() => (document.querySelector('#note') || {}).textContent || '');
  const kai = () => ev(() => S.cards.find(c => c.t === 'Fictional Kai').notes);
  const openT = async t => { await K('Escape', 'Escape', 'Space', 'Space'); await W(120); await page.keyboard.type(t, {delay: 15}); await K('Enter'); await W(120);
    for(let i = 0; i < 6; i++){ if(await ev(t => S.sel && byId(S.sel) && byId(S.sel).t === t, t)) break; await K('j'); } await K('Enter'); await W(250); return ev(t => !!S.ed && byId(S.ed.id).t === t, t); };
  // ===== 1. Esc in ⌘K: the thought waits; the next ⌘K brings it back selected; ↵ saves it; typing over it starts afresh
  await K('Escape', 'Escape'); await K('Meta+k'); await page.keyboard.type('A tide clock for the porch', {delay: 5}); await K('Escape'); await W(150);
  out.info.n1 = await noteTxt(); out.ok.escSays = /Not saved · ⌘K brings it back/.test(out.info.n1);
  out.ok.nothingMade = await ev(() => !S.cards.some(c => c.t === 'A tide clock for the porch'));
  await K('Meta+k'); out.info.back = await ev(() => { const i = document.querySelector('#capi'); return {v: i.value, sel: i.selectionEnd - i.selectionStart}; });
  out.ok.draftBack = out.info.back.v === 'A tide clock for the porch' && out.info.back.sel === out.info.back.v.length;
  await K('Enter'); await W(200); out.ok.draftSaves = await ev(() => S.cards.some(c => c.t === 'A tide clock for the porch'));
  await K('Meta+k'); out.ok.emptyAfterSave = await ev(() => document.querySelector('#capi').value === '');
  await page.keyboard.type('Old thought', {delay: 5}); await K('Escape'); await K('Meta+k'); await page.keyboard.type('New thought', {delay: 5}); await K('Enter'); await W(200);
  out.ok.typingReplaces = await ev(() => S.cards.some(c => c.t === 'New thought') && !S.cards.some(c => /Old thought/.test(c.t)));
  // ===== 2. Health:: 1 from ⌘K, after being in the band: Kai's Health, said as such, not "Captured to Today"
  out.ok.bandOpens = await openT('Fictional Ironsworn'); await K('Space', 'o'); await W(200); await page.keyboard.type('Kai rests.'); await K('Escape', 'Escape'); await W(250); await page.keyboard.type('rest at dawn'); await K('Enter'); await W(200);
  out.info.where = await ev(() => { const b = WHERE.band; return b && {t: b.t, same: byId(b.id) === b, stT: b.stT, st: stateOfBand(b) && stateOfBand(b).t, isBand: isBand(b)}; });
  await K('Meta+k'); await page.keyboard.type('Health:: 3', {delay: 5}); await W(100);
  out.info.hint = await ev(() => document.querySelector('#cap i').textContent); out.ok.hintSaysWhose = /↵ sets Fictional Kai’s Health/.test(out.info.hint);
  await K('Enter'); await W(250); out.info.k2 = await kai(); out.info.n2 = await noteTxt();
  out.ok.bareValueSets = /^Health:: 3\/5$/m.test(out.info.k2) && !(await ev(() => S.cards.some(c => c.t === 'Health:: 3')));
  out.ok.toastNamesIt = /Fictional Kai · Health 3\/5/.test(out.info.n2) && !/Captured/.test(out.info.n2);
  await K('Meta+k'); out.ok.hintBack = await ev(() => /Shift-↵ a line/.test(document.querySelector('#cap i').textContent)); await page.keyboard.type('Mana:: 2', {delay: 5}); await K('Enter'); await W(200);
  out.info.n3 = await noteTxt(); out.ok.unknownFieldIsCard = await ev(() => S.cards.some(c => c.t === 'Mana:: 2')) && /\[\[name#Mana\]\]:: sets a value/.test(out.info.n3);
  // ===== 3. a value line alone in the log owes no next line; a plain line does, and Space in the empty next: box skips it and opens the Space menu
  out.ok.bandOpens2 = await openT('Fictional Ironsworn'); await K('Space', 'o'); await W(200); await page.keyboard.type('Health:: 2'); await K('Escape', 'Escape'); await W(250);
  out.ok.noAskAfterValue = await ev(() => !document.querySelector('#cap').classList.contains('on'));
  await K('Escape'); out.ok.bandOpens3 = await openT('Fictional Ironsworn'); await K('Space', 'o'); await W(200); await page.keyboard.type('Kai reaches the ford.'); await K('Escape', 'Escape'); await W(250);
  out.ok.asksAfterLine = await ev(() => document.querySelector('#cap').classList.contains('on') && !!S.capNext);
  await K('Space'); await W(200);
  out.info.after = await ev(() => ({cap: document.querySelector('#cap').classList.contains('on'), lead: document.body.classList.contains('lead'), v: document.querySelector('#capi').value}));
  out.ok.spaceSkips = !out.info.after.cap && out.info.after.lead; await K('Escape');
  out.ok.noNextLogged = await ev(() => !S.cards.some(c => c.logBy && /next: $|next:\s*$/m.test(c.notes)));
  // ===== 4. reload with a log open: the new line gets its time, as when the card closes
  out.ok.bandOpens4 = await openT('Fictional Ironsworn'); await K('Space', 'o'); await W(200); await page.keyboard.type('Bought joist hangers.'); await K('Escape'); await W(3200);
  await page.reload(); await W(700);
  out.info.st = await ev(() => { const L = S.cards.find(c => c.logBy && c.notes.includes('Bought joist hangers.')); if(!L) return null; const ls = L.notes.split('\n'), i = ls.indexOf('Bought joist hangers.'); return {i, at: L.stamps[i] || null}; });
  out.ok.reloadStamps = !!out.info.st && !!out.info.st.at;
  // a new card made and titled, then a reload: its name is on the trail, not New card
  await K('Escape', 'Escape'); await K('o'); await W(250); await page.keyboard.type('Fictional Ashfall', {delay: 5}); await K('Enter'); await page.keyboard.type('A ruined keep.', {delay: 5}); await K('Escape'); await W(3200);
  await page.reload(); await W(700);
  // Dec 6 (76d8d24): a new card is o on the board; Space n retired (it now says "o makes a new card")
  out.info.trail = await ev(() => S.cards.filter(c => isTrail(c)).map(c => c.notes).join('\n'));
  out.ok.trailNamed = /\[\[Fictional Ashfall\]\]/.test(out.info.trail) && !/\[\[New card\]\]/.test(out.info.trail);
  // ===== 5. small ones: the newest next: line is the one shaded; Related skips the words the app reads (next:); / starts a new search
  out.ok.newestNextShaded = await ev(() => parseNotes('[[X]]\nnext: old step\nA line.\nnext: new step', S.day).next === 'new step');
  out.ok.relSkipsNext = await ev(() => !relWords('next: forge the blade').includes('next') && relWords('next: forge the blade').includes('forge'));
  await K('Escape', 'Escape', 'Space', 'Space'); await W(120); await page.keyboard.type('Ashfall', {delay: 10}); await W(150); await K('Escape', 'Space', 'Space'); await W(150);
  out.ok.slashFresh = await ev(() => !!S.find && S.find.on && S.find.q === '');
  await ev(() => { deskForget(); localStorage.clear(); });
  out.ok.noErrors = !errs.length; out.info.errs = errs;
  return out; }
