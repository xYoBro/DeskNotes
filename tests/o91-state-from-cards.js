async (page, ctx, bn) => {
  // Dec 7 (the owner on a band, then "kai: 5/5" on a card in that band, and the state stayed 4/5). A value written on the band note or any card in the band now counts,
  // by when its line was written, as a log line does; one colon counts when the state note already has the field and the value is a number. A band with values and no state: line
  // keeps its own. Prose with a colon, and a field the state note does not have, change nothing. Fictional cards only.
  const URL = 'file:///workspace/lifeos/DeskNotes.html?demo&now=2026-11-16T08:10&cixcheck', out = {ok: {}, info: {}}, errs = [], W = ms => page.waitForTimeout(ms || 150), ev = (f, a) => page.evaluate(f, a), K = async (...ks) => { for(const k of ks){ await page.keyboard.press(k); await W(70); } };
  page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if(/cix stale/.test(m.text())) errs.push(m.text().slice(0, 160)); });
  await page.clock.install({time: new Date('2026-11-16T08:10:00')});
  await page.goto(URL); await ev(() => localStorage.clear()); await page.reload(); await W(400);
  await ev(() => { const mkN = (t, notes) => { const c = mk(t, {raw: true, place: 'drawer', created: iso(simNow()), notes}); derive(c); setRef(c); S.cards.push(c); return c; };
    mkN('Fictional Kai', 'a ranger'); mkN('Fictional Ves', 'a smuggler'); mkN('Fictional Camp', '- [[Fictional Kai]]\n- [[Fictional Ves]]\nKai:: 4/5');
    mkN('Fictional Sheet', 'Health:: 4/5\nSpirit:: 3'); mkN('Fictional Rook', 'a scout'); mkN('Fictional Ironsworn', 'state: [[Fictional Sheet]]\n- [[Fictional Rook]]'); render(); });
  const notesOf = t => ev(t => (S.cards.find(c => c.t === t) || {}).notes, t);
  const write = async (t, ...lines) => { await ev(t => openEditor(S.cards.find(c => c.t === t).id), t); await W(250); await K('G');
    for(const l of lines){ await K('o'); await page.keyboard.type(l); await K('Escape'); await W(80); } await page.clock.fastForward('00:02'); await K('Escape'); await W(300); };
  // ===== 1. The owner's case: the band keeps Kai:: 4/5 itself; Kai: 5/5 written on a card in the band sets it
  await write('Fictional Ves', 'Kai: 5/5');
  out.info.camp = await notesOf('Fictional Camp');
  out.ok.bandKeepsItsOwnState = /^Kai:: 5\/5$/m.test(out.info.camp);
  // ===== 2. a band with state: [[Fictional Sheet]]: Health:: 3 on a card in it sets the sheet, and keeps its /5
  await write('Fictional Rook', 'Health:: 3');
  out.info.s2 = await notesOf('Fictional Sheet');
  out.ok.cardSetsStateNote = /^Health:: 3\/5$/m.test(out.info.s2) && /^Spirit:: 3$/m.test(out.info.s2);
  // ===== 3. prose with a colon, and a field the sheet does not have, change nothing
  await write('Fictional Rook', 'Health: feeling fine', 'Gold: 10');
  out.info.s3 = await notesOf('Fictional Sheet');
  out.ok.proseAndNewNamesLeftAlone = /^Health:: 3\/5$/m.test(out.info.s3) && !/Gold/.test(out.info.s3) && out.info.s3.split('\n').length === 2;
  // ===== 4. one colon in the band's log counts too, when the sheet has the field
  await ev(() => openEditor(S.cards.find(c => c.t === 'Fictional Ironsworn').id)); await W(250);
  await K('Space', 'o'); await W(250); await page.keyboard.type('Health: 2'); await K('Escape'); await page.clock.fastForward('00:02'); await K('Escape'); await W(300); await K('Escape'); await W(200);
  out.info.s4 = await notesOf('Fictional Sheet'); out.info.log4 = await notesOf('Fictional Ironsworn 2026-11');
  out.ok.logOneColon = /^Health:: 2\/5$/m.test(out.info.s4);
  // ===== 5. the newest line wins: a card written after the log sets it again
  await write('Fictional Rook', 'Health: 4');
  out.info.s5 = await notesOf('Fictional Sheet'); out.info.rook = await ev(() => { const c = S.cards.find(c => c.t === 'Fictional Rook'); return {n: c.notes, s: c.stamps}; });
  out.ok.newestWins = /^Health:: 4\/5$/m.test(out.info.s5);
  // ===== 6. a state note edited by hand keeps the edit
  await ev(() => { const c = S.cards.find(c => c.t === 'Fictional Kai'); openEditor(c.id); }); await W(200); await K('Escape'); await W(200);
  out.ok.stillThere = /^Kai:: 5\/5$/m.test(await notesOf('Fictional Camp'));
  out.errs = errs; out.ok.noErrors = errs.length === 0;
  out.pass = Object.values(out.ok).every(Boolean); return out;
}
