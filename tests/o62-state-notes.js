async (page, ctx, bn) => {
  // Nov 28 (Core and Rings, step 4): state notes. A band names its state note with state: [[Kai]]. Health:: 2 written in the band's log sets Kai's Health (marked, u undoes);
  // one colon, or words about health, change nothing. A value changed outside DeskNotes is marked, y keeps it in the log, Esc drops it. A stale copy that comes in is put right quietly;
  // a pasted line with an older time does not win; two desks editing one note keep both edits; ⌘K [[Kai#Spirit]]:: 2 goes to the log; CTRL-A steps a value and logs it. Fictional cards only.
  const URL = 'file:///workspace/lifeos/DeskNotes.html?demo&now=2026-11-16T08:10&cixcheck', out = {ok: {}, info: {}}, errs = [], W = ms => page.waitForTimeout(ms || 150), ev = (f, a) => page.evaluate(f, a), K = async (...ks) => { for(const k of ks){ await page.keyboard.press(k); await W(70); } };
  page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if(/cix stale/.test(m.text())) errs.push(m.text().slice(0, 160)); });
  await page.clock.install({time: new Date('2026-11-16T08:10:00')});
  await page.goto(URL); await ev(() => localStorage.clear()); await page.reload(); await W(400);
  await ev(() => { const mkN = (t, notes) => { const c = mk(t, {raw: true, place: 'drawer', created: iso(simNow()), notes}); derive(c); setRef(c); S.cards.push(c); return c; };
    mkN('Fictional Kai', 'Kai, an Ironsworn\nHealth:: 5/5\nSpirit:: 3'); mkN('Fictional Ves', 'a smuggler'); mkN('Fictional Ironsworn', 'state: [[Fictional Kai]]\n- [[Fictional Kai]]\n- [[Fictional Ves]]'); mkN('Fictional Quarry', '- [[Fictional Ves]]'); render(); });
  const openT = async t => { await K('Escape', 'Escape', 'Space', 'Space'); await W(120); await page.keyboard.type(t, {delay: 15}); await K('Enter'); await W(120);
    for(let i = 0; i < 6; i++){ if(await ev(t => S.sel && byId(S.sel) && byId(S.sel).t === t, t)) break; await K('j'); } await K('Enter'); await W(250); return ev(t => !!S.ed && byId(S.ed.id).t === t, t); };
  const kai = () => ev(() => S.cards.find(c => c.t === 'Fictional Kai').notes);
  const logN = () => ev(() => { const c = S.cards.find(c => c.t === 'Fictional Ironsworn 2026-11'); return c ? c.notes : null; });
  const noteTxt = () => ev(() => (document.querySelector('#note') || {}).textContent || '');
  // ===== 1. Health:: 2 in the band's log sets Kai, the line is marked, u in the log takes it back
  out.ok.bandOpens = await openT('Fictional Ironsworn');
  await K('Space', 'o'); await W(200); await page.keyboard.type('Health:: 2'); await K('Enter'); await W(150);
  out.info.k1 = await kai(); out.info.n1 = await noteTxt();
  out.ok.setsState = /^Health:: 2\/5$/m.test(out.info.k1) && /^Spirit:: 3$/m.test(out.info.k1);
  out.ok.saysSo = /Fictional Kai · Health 2\/5 · u undoes/.test(out.info.n1);
  out.ok.lineMarked = await ev(() => !!document.querySelector('#ed-hl .ln.took'));
  await K('Escape', 'u'); await W(150);
  out.info.k1u = await kai(); out.ok.vimUndo = /^Health:: 5\/5$/m.test(out.info.k1u);
  // ===== 2. one colon and plain words change nothing
  await K('o'); await page.keyboard.type('Health:: 2'); await K('Enter'); await page.keyboard.type('Ves: pay up'); await K('Enter'); await page.keyboard.type('lost 2 health'); await K('Enter'); await W(100);
  await K('Escape', 'Escape'); await W(250);
  out.info.k2 = await kai(); out.info.L2 = await logN();
  out.ok.onlyValueLines = /^Health:: 2\/5$/m.test(out.info.k2) && /^Spirit:: 3$/m.test(out.info.k2) && out.info.k2.split('\n').length === 3 && /Ves: pay up/.test(out.info.L2 || '');
  // leaving the band asks for a next line (step 5): Esc skips it. u on the board undoes the whole sitting, Kai included
  out.ok.asksNext = await ev(() => document.querySelector('#cap').classList.contains('nx')); await K('Escape'); await W(100);
  await K('u'); await W(200);
  out.ok.boardUndo = /^Health:: 5\/5$/m.test(await kai());
  await K('Control+r'); await W(200);
  out.ok.redo = /^Health:: 2\/5$/m.test(await kai());
  // ===== 3. a new name goes at the bottom of Kai; u takes it back
  await openT('Fictional Ironsworn'); await K('Space', 'o'); await W(200); await page.keyboard.type('Momentum:: 2'); await K('Enter'); await W(100);
  out.ok.newName = /\nMomentum:: 2$/.test(await kai());
  await K('Escape', 'u'); await W(150); out.ok.newNameUndo = !/Momentum/.test(await kai());
  await K('Escape'); await W(250);
  // ===== 4. changed in another editor: marked; y keeps it in the log; Esc drops one
  await ev(() => { const k = S.cards.find(c => c.t === 'Fictional Kai'); k.notes = k.notes.replace('Health:: 2/5', 'Health:: 4/5'); derive(k); render(); });
  out.ok.kaiOpens = await openT('Fictional Kai');
  out.info.mk = await ev(() => ({mk: (S.ed.mk || []).map(m => m.f.name + '=' + m.f.v), dom: !!document.querySelector('#ed-hl .ln.mk')})); out.info.n4 = await noteTxt();
  out.ok.outsideMarked = out.info.mk.mk.join() === 'Health=4/5' && out.info.mk.dom && /changed outside DeskNotes · y keeps it in the log · Esc drops it/.test(out.info.n4);
  await K('y'); await W(150);
  out.ok.keepLogs = /\nHealth:: 4$/.test(await logN() || '') && /^Health:: 4\/5$/m.test(await kai()) && await ev(() => !S.ed.mk && !document.querySelector('#ed-hl .ln.mk'));
  await K('Escape'); await W(250);
  out.ok.keptStays = /^Health:: 4\/5$/m.test(await kai());
  await ev(() => { const k = S.cards.find(c => c.t === 'Fictional Kai'); k.notes = k.notes.replace('Health:: 4/5', 'Health:: 1/5'); derive(k); render(); });
  await openT('Fictional Kai'); await K('Escape'); await W(150);
  out.ok.dropBack = /^Health:: 4\/5$/m.test(await ev(() => vbuf().join('\n'))) && await ev(() => !!S.ed);
  await K('Escape'); await W(250); out.ok.dropSaved = /^Health:: 4\/5$/m.test(await kai()) && !/Health:: 1/.test(await logN());
  // ===== 5. a stale copy that comes in (a sync of Kai from before) is put right quietly
  const imp = await ev(() => { const k = S.cards.find(c => c.t === 'Fictional Kai'), text = mdOf(k).replace(/^---\n/, `---\nbase: ${hc(k)}\n`).replace('Health:: 4/5', 'Health:: 2/5').replace(/\nchanged: [^\n]*/, '\nchanged: 2026-11-16 08:30');
    const r = ownImportFiles([{name: `${k.uid}-kai.md`, text}], true); return {r: r && {u: r.updated, b: r.both}, notes: k.notes, open: !!S.ed}; });
  out.info.imp = imp;
  out.ok.staleQuiet = imp.r && imp.r.u === 1 && /^Health:: 4\/5$/m.test(imp.notes) && await ev(() => { const k = S.cards.find(c => c.t === 'Fictional Kai'); return !stateMarks(k).length; });
  // ===== 6. a pasted line with an older time does not win
  await openT('Fictional Ironsworn'); await K('Space', 'o'); await W(200); await page.keyboard.type('Health:: 1  {2026-11-01 09:00:00}'); await K('Escape', 'Escape'); await W(250);
  out.info.L6 = await ev(() => { const c = S.cards.find(c => c.t === 'Fictional Ironsworn 2026-11'), ls = c.notes.split('\n'); return {last: ls.at(-1), st: c.stamps[ls.length - 1]}; });
  out.ok.pastedOlder = out.info.L6.last === 'Health:: 1' && out.info.L6.st === '2026-11-01 09:00:00' && /^Health:: 4\/5$/m.test(await kai());
  // ===== 7. ⌘K [[Fictional Kai#Spirit]]:: 2 writes the log, not a card
  await K('Escape'); await page.keyboard.press('Control+k'); await W(200); await page.keyboard.type('[[Fictional Kai#Spirit]]:: 2'); await K('Enter'); await W(300);
  out.ok.capField = /^Spirit:: 2$/m.test(await kai()) && /\nSpirit:: 2$/.test(await logN()) && await ev(() => !S.cards.some(c => /Kai#Spirit/.test(c.t)));
  await K('Escape', 'Escape'); await W(150);
  // ===== 8. CTRL-A on Kai's Health steps it and writes the line in the log
  await openT('Fictional Kai'); await K('g', 'g', 'j', 'j'); await page.keyboard.press('Control+a'); await W(150);
  out.info.k8 = await ev(() => vbuf().join('\n'));
  out.ok.ctrlA = /^Health:: 5\/5$/m.test(out.info.k8) && /\nHealth:: 5$/.test(await logN());
  await K('Escape'); await W(250);
  out.ok.ctrlAStays = /^Health:: 5\/5$/m.test(await kai()) && await ev(() => { const k = S.cards.find(c => c.t === 'Fictional Kai'); return !stateMarks(k).length; });
  // a number on a plain line steps in place, as in vim
  await openT('Fictional Ves'); await ev(() => { const B = vbuf(); B[1] = 'owes 3 coins'; vwrite(B); vplace({l: 1, c: 0}, 'n'); }); await page.keyboard.press('Control+a'); await W(120);
  out.ok.ctrlAPlain = await ev(() => vbuf()[1] === 'owes 4 coins'); await K('Escape'); await W(200);
  // ===== 9. two desks change one band note: both edits are kept
  const mg = await ev(() => { const b = S.cards.find(c => c.t === 'Fictional Quarry'); b.notes = 'the stone road\n- [[Fictional Ves]]\nends at the mill'; b.stamps = [null, null, null]; derive(b); b.sync = hc(b); b.syncN = b.notes;
    const theirs = mdOf(b).replace('ends at the mill', 'ends at the mill\n- [[Fictional Kai]]').replace(/\nchanged: [^\n]*/, '\nchanged: 2026-11-16 08:40');
    b.notes = 'Fictional session 3 tonight\nthe stone road\n- [[Fictional Ves]]\nends at the mill'; b.stamps = [null, null, null, null]; derive(b); touch(b);
    const r = ownImportFiles([{name: `${b.uid}-quarry.md`, text: theirs}], true); return {both: r && r.both, notes: b.notes, n: (document.querySelector('#note') || {}).textContent}; });
  out.info.mg = mg;
  out.ok.bothKept = mg.both === 1 && mg.notes === 'Fictional session 3 tonight\nthe stone road\n- [[Fictional Ves]]\nends at the mill\n- [[Fictional Kai]]' && /both edits kept: Fictional Quarry/.test(mg.n || '');
  // the same line changed on both desks: both lines stay, the newer version's first on every desk, the other marked ⚑ in the text (Dec 7) and underlined when the note opens
  const cl = await ev(() => { const b = S.cards.find(c => c.t === 'Fictional Quarry'); b.notes = 'the stone road\nends at the mill'; b.stamps = [null, null]; derive(b); b.sync = hc(b); b.syncN = b.notes;
    const theirs = mdOf(b).replace('the stone road', 'the stone road north').replace(/\nchanged: [^\n]*/, '\nchanged: 2026-11-16 08:50');
    b.notes = 'the old stone road\nends at the mill'; derive(b); touch(b); ownImportFiles([{name: `${b.uid}-quarry.md`, text: theirs}], true); return {notes: b.notes, mg: b.mg}; });
  out.info.cl = cl;
  out.ok.clashBoth = cl.notes === 'the stone road north\n⚑ the old stone road\nends at the mill' && (cl.mg || []).join() === '⚑ the old stone road';
  await openT('Fictional Quarry'); out.ok.clashShown = await ev(() => document.querySelectorAll('#ed-hl .ln.mk').length === 1) && /the second marked ⚑/.test(await noteTxt());
  await K('Escape'); await W(200); out.ok.clashCleared = await ev(() => !S.cards.find(c => c.t === 'Fictional Quarry').mg);
  // ===== 10. plain text: next:: is a value, not the next line; a value line in a band with no state note stays in the log
  out.ok.nextField = await ev(() => parseNotes('next:: 3', S.day).next == null && parseNotes('next: call Sam', S.day).next === 'call Sam');
  await openT('Fictional Quarry'); await K('Space', 'o'); await W(200); await page.keyboard.type('Torch:: lit'); await K('Enter'); await W(120);
  out.info.n10 = await noteTxt(); out.ok.noStateNote = /Torch is kept in the log · a line state: \[\[name\]\] in Fictional Quarry picks the note it sets/.test(out.info.n10);
  await K('Escape', 'Escape'); await W(200);
  out.ok.mdRound = await ev(() => { const k = S.cards.find(c => c.t === 'Fictional Kai'), o = mdParse(mdOf(k), 'k.md'); return o.notes === k.notes; });
  out.errs = errs; out.ok.noErrors = !errs.length;
  out.pass = Object.values(out.ok).every(Boolean);
  return out;
}
