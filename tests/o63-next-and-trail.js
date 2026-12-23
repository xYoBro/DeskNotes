async (page, ctx, bn) => {
  // Nov 28 (Core and Rings, step 5): the next line first, and the trail. Opening a band shows its next line and its last line above the card. Leaving a band you wrote in,
  // when its newest line is not a next:, asks once (Esc skips). CTRL-O and CTRL-I walk along what was opened and never ask (Dec 7); Space Space opens the trail, which takes Recent's seat,
  // each stop with its last and next line; a digit opens one. All of it reads from plain notes, so a reload and another desk's notes show the same. Fictional cards only.
  const URL = 'file:///workspace/lifeos/DeskNotes.html?demo&now=2026-11-16T08:10&cixcheck', out = {ok: {}, info: {}}, errs = [], W = ms => page.waitForTimeout(ms || 150), ev = (f, a) => page.evaluate(f, a), K = async (...ks) => { for(const k of ks){ await page.keyboard.press(k); await W(70); } };
  page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if(/cix stale/.test(m.text())) errs.push(m.text().slice(0, 160)); });
  await page.clock.install({time: new Date('2026-11-16T08:10:00')});
  await page.goto(URL); await ev(() => localStorage.clear()); await page.reload(); await W(400);
  out.ok.recentSeatFirst = await ev(() => { const it = overItems(); return it[0] && it[0].tag === '_recent'; });   // no trail yet: Recent keeps its seat
  const T = await ev(() => { const L = S.cards.filter(c => c.place !== 'archive' && !c.occOf && !c.isRef && !c.cal).slice(0, 4).map(c => c.t);
    const mkN = (t, notes) => { const c = mk(t, {raw: true, place: 'drawer', created: iso(simNow()), notes}); derive(c); setRef(c); S.cards.push(c); return c; };
    mkN('Fictional Ironsworn', `- [[${L[0]}]]\n- [[${L[1]}]]`); mkN('Fictional Quarry', `- [[${L[2]}]]`); mkN('Fictional loose note', 'nothing links here'); render(); return L; });
  const openT = async t => { await K('Escape', 'Escape', 'Space', 'Space'); await W(120); await page.keyboard.type(t, {delay: 15}); await K('Enter'); await W(120);
    for(let i = 0; i < 6; i++){ if(await ev(t => S.sel && byId(S.sel) && byId(S.sel).t === t, t)) break; await K('j'); } await K('Enter'); await W(250); return ev(t => !!S.ed && byId(S.ed.id).t === t, t); };
  const asking = () => ev(() => { const c = document.querySelector('#cap'); return c.classList.contains('on') && c.classList.contains('nx') ? document.querySelector('#cap i').textContent : null; });
  const logOf = t => ev(t => { const c = S.cards.find(x => x.t === t); return c ? c.notes : null; }, t);
  const turn = () => ev(() => { const el = document.querySelector('#ed .turn'), r = el.getBoundingClientRect(), e = document.querySelector('#ed').getBoundingClientRect(); return {on: el.classList.contains('on'), text: el.innerText, above: r.height === 0 && e.height === 0 ? true /* no layout (jsdom) */ : r.bottom <= e.top + 1 && r.height > 0, next: (el.querySelector('p.next .tx') || {}).textContent || null, last: (el.querySelector('p.last .tx') || {}).textContent || null}; });
  // ===== 1. write in a band, leave: it asks once for the next line; ↵ writes it in the log
  await openT('Fictional Ironsworn'); out.ok.noTurnYet = !(await turn()).on;
  await K('Space', 'o'); await W(200); await page.keyboard.type('Kai reaches the ford.'); await K('Enter'); await page.clock.runFor(2000); await page.keyboard.type('Face Danger: weak hit.'); await K('Escape', 'Escape'); await W(250);
  out.info.ask1 = await asking(); out.ok.asksOnLeave = /Fictional Ironsworn/.test(out.info.ask1 || '');
  await page.clock.runFor(2000); await page.keyboard.type('at dawn, ask Elena'); await K('Enter'); await W(200);
  const L1 = await logOf('Fictional Ironsworn 2026-11'); out.info.L1 = L1;
  out.ok.nextInLog = L1 === '[[Fictional Ironsworn]]\nKai reaches the ford.\nFace Danger: weak hit.\nnext: at dawn, ask Elena';
  out.ok.askClosed = !(await asking());
  // u undoes the next line, CTRL-R puts it back
  await K('u'); await W(150); out.ok.undoNext = !/next:/.test(await logOf('Fictional Ironsworn 2026-11')); await K('Control+r'); await W(150); out.ok.redoNext = /next: at dawn, ask Elena$/.test(await logOf('Fictional Ironsworn 2026-11'));
  // ===== 2. coming back shows the next move first, above the card, then the last line
  await openT('Fictional Ironsworn'); const t1 = await turn(); out.info.t1 = t1;
  out.ok.turnShown = t1.on && t1.above && t1.next === 'at dawn, ask Elena' && t1.last === 'Face Danger: weak hit.' && t1.text.indexOf('at dawn') < t1.text.indexOf('Face Danger');
  out.ok.memberNoTurn = (await openT(T[0])) && !(await turn()).on;   // a note in the band is not the band
  // ===== 3. Esc skips, and it asks only once; leaving after only reading does not ask
  await openT('Fictional Ironsworn'); await K('Space', 'o'); await W(200); await page.keyboard.type('A hooded figure, no torch.'); await K('Escape', 'Escape'); await W(250);
  out.ok.asksAgainAfterWriting = !!(await asking()); await K('Escape'); await W(150); out.ok.escSkips = !(await asking()) && !/hooded figure, no torch\.\nnext/.test(await logOf('Fictional Ironsworn 2026-11'));
  await openT('Fictional loose note'); await K('Escape', 'Escape'); await W(200); out.ok.asksOnce = !(await asking());
  await openT('Fictional Ironsworn'); await K('Escape', 'Escape'); await W(200); out.ok.readingNeverAsks = !(await asking());
  const t2 = await (async () => { await openT('Fictional Ironsworn'); const r = await turn(); await K('Escape'); return r; })(); out.ok.lastFollows = t2.last === 'A hooded figure, no torch.' && t2.next === 'at dawn, ask Elena';
  // ===== 4. CTRL-O walks back along what was opened and never asks; CTRL-I goes forward; leaving for good does ask
  await openT('Fictional Quarry'); await K('Space', 'o'); await W(200); await page.keyboard.type('Fictional cut stone'); await K('Escape'); await W(150);
  const start = await ev(() => S.ed && byId(S.ed.id).t);   // Space o leaves you in the band's log, Fictional Quarry 2026-11
  const seen = []; let asked = false;
  for(let n = 0; n < 4; n++){ await K('Control+o'); await W(300); seen.push(await ev(() => S.ed && byId(S.ed.id).t)); if(await asking()) asked = await asking(); if(seen[seen.length - 1] === 'Fictional Ironsworn') break; }
  out.info.back = seen; out.ok.flipToLast = seen[seen.length - 1] === 'Fictional Ironsworn' && !asked && new Set(seen).size === seen.length;
  out.info.asked = asked;
  // Dec 20 (da47f98, jlPush/jlMove): the walk is vim's: each card once, so Ctrl-O from the log goes Quarry, Ironsworn (it used to pass the log again on the way),
  // and as many Ctrl-I come back to where the walk started, the log. One short of that is the band, which shows its turn
  for(let n = 0; n < seen.length - 1; n++){ await K('Control+i'); await W(300); }
  out.info.flip1 = await ev(() => S.ed && byId(S.ed.id).t); out.ok.flipShowsTurn = out.info.flip1 === 'Fictional Quarry' && (await turn()).last === 'Fictional cut stone';
  await K('Control+i'); await W(300);
  out.info.flip2 = await ev(() => S.ed && byId(S.ed.id).t); out.ok.flipBack = out.info.flip2 === start && start === 'Fictional Quarry 2026-11' && !(await asking());
  await K('Escape'); await W(250); out.info.ask4 = await asking(); out.ok.leaveAfterFlipAsks = /Fictional Quarry/.test(out.info.ask4 || ''); await K('Escape'); await W(150);
  // CTRL-O from the board reopens the card just left: the log, where the walk ended
  await K('Escape', 'Escape'); await K('Control+o'); await W(300); out.info.fb = await ev(() => S.ed && byId(S.ed.id).t);
  out.ok.flipFromBoard = await ev(t => !!S.ed && byId(S.ed.id).t === t, start); await K('Escape'); await W(150);
  // ===== 5. Space Space: the trail, newest first, a row per band with its last and next line; a digit opens a stop
  await K('Escape', 'Escape', 'Space', 'Space'); await W(300);
  const rows = await ev(() => ({mode: S.mode, tag: S.dv && S.dv.tag, rows: [...document.querySelectorAll('#layer .drow.tr')].map(r => r.innerText.replace(/\s+/g, ' ').trim())})); out.info.rows = rows;
  out.ok.trailOpens = rows.mode === 'drawer' && rows.tag === '_trail' && /^1\s*Fictional Quarry.*last\s*Fictional cut stone/.test(rows.rows[0] || '');
  out.ok.trailByBand = rows.rows.filter(r => /Fictional Ironsworn/.test(r)).length === 1 && /Fictional Ironsworn\s*last\s*A hooded figure, no torch\.\s*next\s*at dawn, ask Elena/.test(rows.rows.join('\n'));
  const iron = rows.rows.findIndex(r => /Fictional Ironsworn/.test(r)) + 1; await page.keyboard.press(String(iron)); await W(300);
  out.ok.digitOpens = await ev(() => !!S.ed && byId(S.ed.id).t === 'Fictional Ironsworn'); await K('Escape'); await W(150);
  out.ok.trailSeat = await ev(() => { const it = overItems(); return it[0].tag === '_trail' && it[0].name === 'Trail' && /Fictional/.test(it[0].sub); });
  // ===== 6. the band note's own next: counts by its time
  await ev(() => { const b = S.cards.find(c => c.t === 'Fictional Quarry'); b.notes += '\nnext: Fictional ask the mason'; b.stamps = b.stamps.slice(0, b.notes.split('\n').length - 1).concat(nowS()); derive(b); render(); });
  await openT('Fictional Quarry'); out.ok.noteNextCounts = (await turn()).next === 'Fictional ask the mason'; await K('Escape'); await W(150);
  // ===== 7. another desk: its trail and log lines are read too, by time
  await ev(() => { const mkN = (t, notes, st, by, tr) => { const c = mk(t, {raw: true, place: 'drawer', created: '2026-11-16 08:30', notes}); c.logBy = by; if(tr) c.trail = 1; c.stamps = st; derive(c); setRef(c); S.cards.push(c); return c; };
    mkN('Fictional Ironsworn 2026-11 Laptop', '[[Fictional Ironsworn]]\nVes waits at the mill.\nnext: Fictional bargain with Ves', [null, '2026-11-16 09:00:05', '2026-11-16 09:00:09'], 'otherdesk0001');
    mkN('Trail 2026-11 Laptop', '[[Fictional Ironsworn]]', ['2026-11-16 09:00:01'], 'otherdesk0001', true); render(); });
  await page.clock.runFor(3600000); await W(100);
  out.ok.otherDeskFirst = await ev(() => { const s = trailStops(), t = stopTurn(s[0].c); return s[0].c.t === 'Fictional Ironsworn' && t.next.t === 'Fictional bargain with Ves' && t.last.t === 'Ves waits at the mill.'; });
  // ===== 8. on your own desk, a reload keeps the trail and the turns; Space Space and a digit opens a stop
  await page.goto('file:///workspace/lifeos/DeskNotes.html?mine&now=2026-11-16T08:10'); await ev(() => { deskForget(); localStorage.clear(); }); await page.reload(); await W(500);
  await ev(() => { const mkN = (t, notes) => { const c = mk(t, {raw: true, place: 'drawer', created: iso(simNow()), notes}); derive(c); setRef(c); S.cards.push(c); touch(c); return c; };
    mkN('Fictional Fen', 'the marsh road'); mkN('Fictional Ironsworn', '- [[Fictional Fen]]'); mkN('Fictional Quarry', '- [[Fictional Fen]]'); render(); });
  await openT('Fictional Ironsworn'); await K('Space', 'o'); await W(200); await page.keyboard.type('Kai crosses the fen.'); await K('Escape', 'Escape'); await W(250); await page.keyboard.type('Fictional find the hut'); await K('Enter'); await W(200);
  await page.clock.runFor(2000); await openT('Fictional Quarry'); await K('Space', 'o'); await W(200); await page.keyboard.type('Fictional cut stone'); await K('Escape', 'Escape'); await W(250); await K('Escape'); await W(900);
  const before = await ev(() => trailStops().map(s => s.c.t + '|' + JSON.stringify(stopTurn(s.c).next && stopTurn(s.c).next.t)));
  await page.reload(); await W(800);
  const after = await ev(() => trailStops().map(s => s.c.t + '|' + JSON.stringify(stopTurn(s.c).next && stopTurn(s.c).next.t))); out.info.reload = {before, after};
  out.ok.afterReload = before.length === 2 && JSON.stringify(before) === JSON.stringify(after) && after[0].startsWith('Fictional Quarry|null') && after[1] === 'Fictional Ironsworn|"Fictional find the hut"';
  await K('Space', 'Space'); await W(300); await page.keyboard.press('1'); await W(300); out.ok.flipAfterReload = await ev(() => !!S.ed && byId(S.ed.id).t === 'Fictional Quarry');
  await K('Escape'); await W(200); await K('Escape'); await W(150); await K('Escape', 'Escape', 'Space', 'Space'); await W(300); await page.keyboard.press('2'); await W(300); out.ok.flipAfterReload2 = await ev(() => !!S.ed && byId(S.ed.id).t === 'Fictional Ironsworn') && (await turn()).next === 'Fictional find the hut';
  await K('Escape'); await ev(() => { deskForget(); localStorage.clear(); });
  out.errs = errs; out.ok.noErrors = !errs.length;
  out.pass = Object.values(out.ok).every(Boolean);
  return out;
}
