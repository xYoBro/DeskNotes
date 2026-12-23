async (page, ctx, bn) => {
  // Nov 28 (the owner): in ⌘K, Shift-↵ adds a line under the
  // title. The first line is the card's title, the lines after it its notes; ↵ saves the lot, one undo. A plain ↵ is the one-line capture it always was. Fictional cards only.
  const URL = 'file:///workspace/lifeos/DeskNotes.html?demo&now=2026-11-16T08:10&cixcheck', out = {ok: {}, info: {}}, errs = [], W = ms => page.waitForTimeout(ms || 150), ev = (f, a) => page.evaluate(f, a), K = async (...ks) => { for(const k of ks){ await page.keyboard.press(k); await W(60); } };
  page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if(/cix stale/.test(m.text())) errs.push(m.text().slice(0, 160)); });
  await page.clock.install({time: new Date('2026-11-16T08:10:00')});
  await page.goto(URL); await ev(() => localStorage.clear()); await page.reload(); await W(400);
  await ev(() => { const mkN = (t, notes) => { const c = mk(t, {raw: true, place: 'drawer', created: iso(simNow()), notes}); derive(c); setRef(c); S.cards.push(c); return c; };
    const k = mkN('Fictional Kai', 'A ranger.'); const r = mkN('Fictional Ferry road', 'The ford is high.'); window.__ids = {k: k.id, r: r.id}; render(); });
  const own = n => (n || '').split('\n').filter(l => !/^plan /.test(l)).join('\n');
  const typeLines = async ls => { for(let j = 0; j < ls.length; j++){ if(j) await K('Shift+Enter'); await page.keyboard.type(ls[j], {delay: 8}); } };
  // ===== 1. from an open card, mid-typing: ⌘K, three lines, ↵. The card underneath stays open where it was
  await ev(() => openEditor(__ids.r)); await W(300); await K('G', 'A'); await page.keyboard.type(' Kai waits', {delay: 8});
  const before = await ev(() => ({id: S.ed && S.ed.id, n: S.cards.length, u: S.undo.length, h: document.querySelector('#capi').offsetHeight}));
  await K('Meta+k'); await typeLines(['Call Elena', 'ask about the ferry times', 'she knows [[Fictional Ferryman]]']);
  out.info.grown = await ev(() => ({h: document.querySelector('#capi').offsetHeight, ml: document.querySelector('#cap').classList.contains('ml'), v: document.querySelector('#capi').value, hint: getComputedStyle(document.querySelector('#cap i em')).display !== 'none'}));
  out.ok.boxGrows = out.info.grown.ml && out.info.grown.v.split('\n').length === 3;
  out.ok.hintLeavesOnSecondLine = out.info.grown.hint === false;   // the faint Shift-↵ hint goes once there is a second line
  await K('Enter'); await W(250);
  out.info.c = await ev(() => { const c = S.cards.find(x => x.t === 'Call Elena'); return c && {notes: c.notes, plan: c.plan, refs: c.refs}; }); if(out.info.c) out.info.c.own = own(out.info.c.notes);
  out.ok.titleIsFirstLine = !!out.info.c;
  out.ok.restAreNotes = !!out.info.c && out.info.c.own === 'ask about the ferry times\nshe knows [[Fictional Ferryman]]';
  out.ok.inToday = !!out.info.c && out.info.c.plan === await ev(() => S.day);
  out.ok.linkMadeRef = await ev(() => S.cards.some(x => x.t === 'Fictional Ferryman' && x.isRef));
  out.ok.oneUndo = await ev(u => S.undo.length === u + 1, before.u);
  out.ok.stayedPut = await ev(id => !!S.ed && S.ed.id === id && !document.querySelector('#cap').classList.contains('on'), before.id);
  out.ok.underneathKept = await ev(() => vbuf().join('\n').includes('Kai waits'));
  out.info.note = await ev(() => document.querySelector('#note, .note')?.textContent || '');
  await K('Escape', 'Escape'); await W(250);
  // ===== 2. one line and ↵ is what it was: a title, no notes; the box opens one line high again
  await K('Meta+k'); out.ok.hintShowsOnOneLine = await ev(() => { const s = getComputedStyle(document.querySelector('#cap i em')); return s.display !== 'none' && (+s.opacity < 1 || s.color === 'rgb(97, 88, 78)'); });   // faint: Dec 20 (9607e3c) gave the hint a quieter ink, #61584e, at full opacity for contrast, in place of opacity .6
  out.ok.reopensOneLine = await ev(() => document.querySelector('#capi').value === '' && !document.querySelector('#cap').classList.contains('ml'));
  await page.keyboard.type('Buy rope', {delay: 8}); await K('Enter'); await W(200);
  out.ok.oneLineSame = await ev(() => { const c = S.cards.find(x => x.t === 'Buy rope'); return c && c.notes; }).then(n => n != null && own(n) === '');
  // ===== 3. a time in the title still plans it; the notes do not change the title
  await K('Meta+k'); await typeLines(['Ferry @930 30m', 'bring the map']); await K('Enter'); await W(200);
  out.info.ferry = await ev(() => { const c = S.cards.find(x => x.t === 'Ferry'); return c && {notes: c.notes, s: c.s ?? (c.slot && c.slot.s) ?? null}; });
  out.ok.timeStillPlans = !!out.info.ferry && own(out.info.ferry.notes) === 'bring the map' && /9:30|930|09:30/.test(out.info.ferry.notes);
  // ===== 4. a pasted block: the first line is the title, the rest its notes
  await K('Meta+k'); await page.keyboard.insertText('Map the ford\n\nshallow at the bend\n'); await K('Enter'); await W(200);
  out.info.paste = await ev(() => { const c = S.cards.find(x => x.t === 'Map the ford'); return c && c.notes; });
  out.ok.pasteSplits = own(out.info.paste) === 'shallow at the bend';
  // ===== 5. a value line with lines after it: all go into the same log, each with its time; no card in Today
  const n5 = await ev(() => S.cards.length);
  await K('Meta+k'); await typeLines(['[[Fictional Kai#Health]]:: 2', 'fell at the ford']); await K('Enter'); await W(250);
  out.info.log = await ev(() => { const L = S.cards.filter(x => x.logBy).find(x => x.notes.includes('Health]]:: 2')); return L && {t: L.t, notes: L.notes, st: L.stamps}; });
  out.ok.valueAndLineInLog = !!out.info.log && /Health\]\]:: 2\nfell at the ford$/.test(out.info.log.notes) && !!out.info.log.st.at(-1) && !!out.info.log.st.at(-2);
  out.ok.noCardForValue = await ev(n => !S.cards.some(x => x.t.startsWith('[[Fictional Kai')) && S.cards.filter(x => !x.logBy && !x.occOf).length <= n, n5);
  // ===== 6. the next line asked when you leave a band stays one line: Shift-↵ adds nothing there
  await ev(() => { S.capNext = __ids.r; capOpen(); }); await page.keyboard.type('cross at dawn', {delay: 8}); await K('Shift+Enter');
  out.ok.nextStaysOneLine = await ev(() => !document.querySelector('#capi').value.includes('\n'));
  await K('Escape'); await W(150); out.ok.escCancels = await ev(() => !document.querySelector('#cap').classList.contains('on') && !S.capNext);
  out.ok.hintSays = await ev(() => /Shift-↵ a line/.test(document.querySelector('#cap i').textContent) && !!document.querySelector('#cap i em'));   // capReset puts the faint part back after the next-line box
  // ===== 7. a relative due in the notes becomes a date, as when a card closes, so it does not move on a later day
  await K('Meta+k'); await typeLines(['Pack for the hike', 'due +3']); await K('Enter'); await W(200);
  out.info.due = await ev(() => { const c = S.cards.find(x => x.t === 'Pack for the hike'); return c && c.notes; });
  out.ok.dueMadeDate = !!out.info.due && /^due \S/m.test(out.info.due) && !/\+3/.test(out.info.due);
  // ===== 8. a second value after the first: the state note takes the newer one at once
  await K('Meta+k'); await typeLines(['[[Fictional Kai#Health]]:: 4', '[[Fictional Kai#Health]]:: 5']); await K('Enter'); await W(250);
  out.info.kaiHealth = await ev(() => { const k = byId(__ids.k); return {v: fieldVal(k, 'health'), notes: k.notes}; });
  out.ok.laterValueSetsState = /^5$/.test(String(out.info.kaiHealth.v));
  // ===== 9. the next line stays one line even when a block is pasted in: it joins into it
  await ev(() => { S.capNext = __ids.r; capOpen(); }); await page.keyboard.insertText('cross at dawn\nbring rope'); await K('Enter'); await W(250);
  out.info.next = await ev(() => S.cards.filter(x => x.logBy).map(x => x.notes).find(n => n.includes('next: cross at dawn')) || '');
  out.ok.nextPasteJoins = /next: cross at dawn bring rope$/.test(out.info.next) && !/\nbring rope/.test(out.info.next);
  out.ok.noErrors = !errs.length; out.info.errs = errs;
  return out; }
