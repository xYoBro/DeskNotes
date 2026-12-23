async (page, ctx, bn) => {
  // Nov 28 (after the outside review): a band starts with room to say what its notes show; a waiting on line is a band's turn like a next line, the newer wins and a
  // struck one is closed; a log line that starts with a clock time takes that time; a line typed in another editor keeps no time of its own and shows ~. Fictional cards only.
  const URL = 'file:///workspace/lifeos/DeskNotes.html?demo&now=2026-11-16T08:10&cixcheck', out = {ok: {}, info: {}}, errs = [], W = ms => page.waitForTimeout(ms || 150), ev = (f, a) => page.evaluate(f, a), K = async (...ks) => { for(const k of ks){ await page.keyboard.press(k); await W(60); } };
  page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if(/cix stale/.test(m.text())) errs.push(m.text().slice(0, 160)); });
  await page.clock.install({time: new Date('2026-11-16T08:10:00')});
  await page.goto(URL); await ev(() => localStorage.clear()); await page.reload(); await W(400);
  await ev(() => { const mkN = (t, notes, o) => { const c = mk(t, {raw: true, place: 'drawer', created: iso(simNow()), notes, ...(o || {})}); derive(c); setRef(c); S.cards.push(c); return c; };
    mkN('Fictional Kai', 'A ranger.'); mkN('Fictional Elena', 'Asks about the ford.');
    const b = mkN('Fictional Ironsworn', '[[Fictional Kai]]\n[[Fictional Elena]]');
    const L = mkN('Fictional Ironsworn 2026-11', '[[Fictional Ironsworn]]\nKai reaches the ford.\nnext: when the ferryman answers, cross\nwaiting on the ferryman\'s answer'); L.logBy = deskMe().id; L.stamps = [null, '2026-11-16 07:19:00', '2026-11-16 07:20:00', '2026-11-16 07:21:00']; derive(L);
    const G = mkN('Fictional Marsh', '\n[[Fictional Kai]]\n[[Fictional Elena]]'); window.__ids = {b: b.id, L: L.id, G: G.id}; render(); });
  // ===== 1. waiting on is the turn when it is the newest move; a newer next replaces it; a struck move is closed
  out.info.t1 = await ev(() => { const t = turnOf(byId(__ids.b)); return t.next && {kind: t.next.kind, t: t.next.t, owed: t.owed}; });
  out.ok.waitIsTurn = !!out.info.t1 && out.info.t1.kind === 'waiting on' && out.info.t1.t === 'the ferryman\'s answer' && !out.info.t1.owed;
  out.ok.trailShowsWait = await ev(() => /<i>waiting on<\/i> the ferryman/.test(trailRowHTML(byId(__ids.b), 0, false)));
  await ev(() => { const L = byId(__ids.L); setNotes(L, L.notes + '\nnext: cross at dawn'); L.stamps = [...L.stamps, '2026-11-16 07:40:00']; derive(L); });
  out.ok.newerNextWins = await ev(() => { const t = turnOf(byId(__ids.b)); return t.next.kind === 'next' && t.next.t === 'cross at dawn'; });
  await ev(() => { const L = byId(__ids.L), ls = L.notes.split('\n'); ls[ls.length - 1] = '~~next: cross at dawn~~'; setNotes(L, ls.join('\n')); derive(L); });
  out.ok.struckCloses = await ev(() => { const t = turnOf(byId(__ids.b)); return t.next.kind === 'waiting on'; });
  // ===== 2. lines from another editor: a clock time at the start is its time; one without keeps none and shows ~
  await ev(() => { const L = byId(__ids.L); setNotes(L, L.notes + '\n19:05 Face Danger: weak hit.\nA hooded figure, no torch.\n7:30pm Same hood at the mill.'); derive(L); });
  await ev(() => openEditor(__ids.L)); await W(300);
  out.info.ap = await ev(() => [...document.querySelectorAll('#ed-times time.ap')].length);
  out.ok.tildeShown = out.info.ap >= 1;
  await K('Escape', 'Escape'); await W(250);
  out.info.st = await ev(() => { const L = byId(__ids.L), ls = L.notes.split('\n'); return ls.map((l, i) => [l, L.stamps[i] || null]).slice(-3); });
  out.ok.clockTaken = !!out.info.st[0] && out.info.st[0][1] === '2026-11-16 19:05:00' && out.info.st[2][1] === '2026-11-16 19:30:00';
  out.ok.otherKeepsNone = !!out.info.st[1] && out.info.st[1][1] == null;
  // a line added in the app in this sitting still gets its time
  await ev(() => openEditor(__ids.L)); await W(250); await K('G', 'o'); await page.keyboard.type('Kai crosses.', {delay: 10}); await K('Escape', 'Escape'); await W(250);
  out.ok.typedStamped = await ev(() => { const L = byId(__ids.L), ls = L.notes.split('\n'), i = ls.indexOf('Kai crosses.'); return i > 0 && !!L.stamps[i]; });
  // a new line that repeats an old one word for word is still new: it gets its time
  await ev(() => openEditor(__ids.L)); await W(250); await K('G', 'o'); await page.keyboard.type('Kai reaches the ford.', {delay: 10}); await K('Escape', 'Escape'); await W(250);
  out.info.dup = await ev(() => { const L = byId(__ids.L), ls = L.notes.split('\n'); return ls.map((l, i) => [l, L.stamps[i] || null]).filter(x => x[0] === 'Kai reaches the ford.'); });
  out.ok.dupStamped = out.info.dup.length === 2 && out.info.dup[0][1] === '2026-11-16 07:19:00' && !!out.info.dup[1][1] && out.info.dup[1][1] !== '2026-11-16 07:19:00';
  // an offered band opened and closed without typing keeps its empty first line, and the room to fill it
  await ev(() => openEditor(__ids.G)); await W(250); await K('Escape', 'Escape'); await W(250);
  out.ok.blankKeptOnClose = await ev(() => byId(__ids.G).notes.startsWith('\n[[Fictional Kai]]'));
  // ===== 3. a band's empty first line shows room to say what its notes show; typing there fills it
  await ev(() => openEditor(__ids.G)); await W(300);
  out.info.gh = await ev(() => { const el = document.querySelector('#ed-hl .ln.gh'); return el ? getComputedStyle(el, '::before').content : null; });
  out.ok.ghostShown = !!out.info.gh && /what these show/.test(out.info.gh);
  out.ok.ghostNotStored = await ev(() => !byId(__ids.G).notes.includes('what these show'));
  out.info.openCur = await ev(() => S.ed.v.cur); await K('g', 'g', 'j', 'i'); await page.keyboard.type('Where Kai and Elena meet.', {delay: 10}); await W(150);
  out.info.afterType = await ev(() => ({B: vbuf().slice(0, 3), cur: S.ed.v.cur, t: byId(__ids.G).t, n: byId(__ids.G).notes.slice(0, 60)})); out.ok.ghostGoesWhenTyped = await ev(() => !document.querySelector('#ed-hl .ln.gh:empty'));
  await K('Escape', 'Escape'); await W(250);
  out.ok.lineKept = await ev(() => byId(__ids.G).notes.split('\n')[0] === 'Where Kai and Elena meet.');
  out.ok.noErrors = !errs.length; out.info.errs = errs;
  return out; }
