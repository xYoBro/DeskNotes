async (page, ctx, bn) => {
  // Nov 28 (Core and Rings, step 3): a band keeps a log per desk and month, "Band 2026-11", whose first line links the band and whose lines keep their time to the second.
  // Space o writes a line in it from the band, its log, a note in it or a selected card; nothing written leaves no log. The trail, "Trail 2026-11", keeps one timed link per stop,
  // and a ⌘K card in Today says which band you were in. Fictional cards only.
  const URL = 'file:///workspace/lifeos/DeskNotes.html?demo&now=2026-11-16T08:10&cixcheck', out = {ok: {}, info: {}}, errs = [], W = ms => page.waitForTimeout(ms || 150), ev = (f, a) => page.evaluate(f, a), K = async (...ks) => { for(const k of ks){ await page.keyboard.press(k); await W(70); } };
  page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if(/cix stale/.test(m.text())) errs.push(m.text().slice(0, 160)); });
  await page.clock.install({time: new Date('2026-11-16T08:10:00')});
  await page.goto(URL); await ev(() => localStorage.clear()); await page.reload(); await W(400);
  const T = await ev(() => { const L = S.cards.filter(c => c.place !== 'archive' && !c.occOf && !c.isRef && !c.cal).slice(0, 4).map(c => c.t);
    const mkN = (t, notes) => { const c = mk(t, {raw: true, place: 'drawer', created: iso(simNow()), notes}); derive(c); setRef(c); S.cards.push(c); return c; };
    mkN('Fictional Ironsworn', `- [[${L[0]}]]\n- [[${L[1]}]]`); mkN('Fictional Quarry', `- [[${L[2]}]]`); mkN('Fictional loose note', 'nothing links here'); render(); return L; });
  out.info.members = T;
  const openT = async t => { await K('Escape', 'Escape', 'Space', 'Space'); await W(120); await page.keyboard.type(t, {delay: 15}); await K('Enter'); await W(120);
    for(let i = 0; i < 6; i++){ if(await ev(t => S.sel && byId(S.sel) && byId(S.sel).t === t, t)) break; await K('j'); } await K('Enter'); await W(250); return ev(t => !!S.ed && byId(S.ed.id).t === t, t); };
  const log = (t) => ev(t => { const c = S.cards.find(x => x.t === t); return c && {notes: c.notes, stamps: c.stamps, logBy: c.logBy, me: deskMe().id, ref: c.isRef, grp: group(c), id: c.id}; }, t);
  // ===== 1. Space o in a band opens its log typing; two lines land in order, each with its time to the second
  out.ok.bandOpens = await openT('Fictional Ironsworn');
  out.ok.logButtonShown = await ev(() => { const b = document.querySelector('#ed .tools [data-ea="log"]'); return !!b && !b.hidden && /Log/.test(b.textContent); });
  await K('Space', 'o'); await W(250);
  out.ok.logOpensTyping = await ev(() => !!S.ed && byId(S.ed.id).t === 'Fictional Ironsworn 2026-11' && S.ed.v.m === 'i');
  await page.keyboard.type('Kai reaches the ford.'); await K('Enter'); await page.clock.runFor(3000); await page.keyboard.type('Face Danger: weak hit.'); await K('Escape', 'Escape'); await W(250);
  const L1 = await log('Fictional Ironsworn 2026-11'); out.info.L1 = L1;
  out.ok.logLines = !!L1 && L1.notes === '[[Fictional Ironsworn]]\nKai reaches the ford.\nFace Danger: weak hit.';
  out.ok.toTheSecond = !!L1 && L1.stamps.slice(1).every(s => /^2026-11-16 \d\d:\d\d:\d\d$/.test(s || '')) && L1.stamps[1] < L1.stamps[2];
  out.ok.oneWriter = !!L1 && L1.logBy === L1.me;
  out.ok.logInDrawer = !!L1 && L1.ref && L1.grp === 'ref';
  out.ok.notInReview = await ev(id => { rvSync(); return !S.rv[id]; }, L1 && L1.id);
  // ===== 2. from a note in the band, Space o goes to the same log, at its end
  out.ok.memberOpens = await openT(T[0]);
  await K('Space', 'o'); await W(250); await page.keyboard.type('A hooded figure, no torch.'); await K('Escape', 'Escape'); await W(250);
  const L2 = await log('Fictional Ironsworn 2026-11'); out.ok.memberSameLog = !!L2 && L2.notes.split('\n').at(-1) === 'A hooded figure, no torch.' && L2.notes.split('\n').length === 4;
  out.ok.oneLogOnly = await ev(() => S.cards.filter(c => /^Fictional Ironsworn 2026-11/.test(c.t)).length === 1);
  // ===== 3. nothing written leaves no log
  await openT('Fictional Quarry'); await K('Space', 'o'); await W(200); await K('Escape', 'Escape'); await W(200);
  out.ok.emptyLeavesNone = await ev(() => !S.cards.some(c => /^Fictional Quarry 2026-11/.test(c.t)));
  // ===== 4. a ⌘K line written in a band says so in Today; one from nowhere does not
  await openT('Fictional Ironsworn'); await K('Space', 'o'); await W(200); await K('Escape');
  await page.keyboard.press('Control+k'); await W(200); await page.keyboard.type('Fictional call the smith'); await K('Enter'); await W(300); await K('Escape', 'Escape'); await W(200);
  await page.keyboard.press('Control+k'); await W(200); await page.keyboard.type('Fictional buy rope'); await K('Enter'); await W(300);
  const cap = await ev(() => { const a = S.cards.find(c => c.t === 'Fictional call the smith'), b = S.cards.find(c => c.t === 'Fictional buy rope'); return {a: a && faceLine(faceStatus(a)), b: b && faceLine(faceStatus(b)), pk: a && whyHere(a).join(' · '), inToday: !!a && group(a) === 'today'}; });
  out.info.cap = cap;
  out.ok.capInToday = cap.inToday;
  out.ok.capSaysBand = /while in Fictional Ironsworn/.test(cap.a || '') && /while in Fictional Ironsworn/.test(cap.pk || '');
  out.ok.capNowhere = !/while in/.test(cap.b || '');
  // ===== 5. the trail: one timed link per stop, kept out of finds, links and Recent
  const tr = await ev(() => { const t = S.cards.find(c => c.trail); return t && {t: t.t, notes: t.notes, stamps: t.stamps}; }); out.info.trail = tr;
  out.ok.trailNamed = !!tr && tr.t === 'Trail 2026-11';
  out.ok.trailStops = !!tr && /^\[\[Fictional Ironsworn\]\]$/m.test(tr.notes) && tr.notes.split('\n').every(l => /^\[\[[^\]]+\]\]( captured \[\[[^\]]+\]\])?$/.test(l)) && /^\[\[Fictional Ironsworn\]\] captured \[\[Fictional call the smith\]\]$/m.test(tr.notes) && tr.stamps.every(s => /:\d\d:\d\d$/.test(s || ''));
  out.ok.trailKeptOut = await ev(() => { const b = S.cards.find(c => c.t === 'Fictional Ironsworn'), t = S.cards.find(c => c.trail); return !linksIn(b).some(l => l.c === t) && !drawerFind('ironsworn').some(r => r.id === t.id) && !recentCards().includes(t) && !partOf(b).length; });
  out.ok.logLinksBand = await ev(() => { const b = S.cards.find(c => c.t === 'Fictional Ironsworn'); return linksIn(b).some(l => l.c.t === 'Fictional Ironsworn 2026-11'); });
  // a minute in a note is a stop
  await openT('Fictional loose note'); await page.clock.runFor(61000); await W(100);
  out.ok.logButtonHiddenOutside = await ev(() => document.querySelector('#ed .tools [data-ea="log"]').hidden);
  out.ok.stayIsStop = await ev(() => S.cards.find(c => c.trail).notes.split('\n').at(-1) === '[[Fictional loose note]]'); await K('Escape', 'Escape');
  // ===== 6. another desk's log of the same band and month: this desk's adds its name
  await ev(() => { const q = mk('Fictional Quarry 2026-11', {raw: true, place: 'drawer', created: iso(simNow()), notes: '[[Fictional Quarry]]\nfrom the other desk'}); q.logBy = 'otherdesk0001'; derive(q); setRef(q); S.cards.push(q); render(); });
  await openT('Fictional Quarry'); await K('Space', 'o'); await W(200); await page.keyboard.type('Fictional cut stone'); await K('Escape', 'Escape'); await W(200);
  out.ok.secondDeskName = await ev(() => { const n = deskMe().name, c = S.cards.find(x => x.t === 'Fictional Quarry 2026-11 ' + n); return !!c && c.logBy === deskMe().id && /Fictional cut stone$/.test(c.notes); });
  // ===== 7. plain text: the file keeps the writer and every time; a reload keeps it all
  out.ok.mdRound = await ev(() => { const c = S.cards.find(x => x.t === 'Fictional Ironsworn 2026-11'), md = mdOf(c), o = mdParse(md, 'x.md'); return /\nwriter: /.test(md) && /Kai reaches the ford\.  \{2026-11-16 \d\d:\d\d:\d\d\}/.test(md) && o.logBy === c.logBy && o.stamps[1] === c.stamps[1]; });
  out.ok.trailMdRound = await ev(() => { const t = S.cards.find(x => x.trail), o = mdParse(mdOf(t), 't.md'); return o.trail === 1 && o.logBy === t.logBy; });
  // ===== 8. on your own desk, a reload keeps the log, its writer, the trail and where a capture was written
  await page.goto('file:///workspace/lifeos/DeskNotes.html?mine&now=2026-11-16T08:10'); await ev(() => { deskForget(); localStorage.clear(); }); await page.reload(); await W(500);
  await ev(() => { const mkN = (t, notes) => { const c = mk(t, {raw: true, place: 'drawer', created: iso(simNow()), notes}); derive(c); setRef(c); S.cards.push(c); touch(c); return c; };
    mkN('Fictional Fen', 'the marsh road'); mkN('Fictional Ironsworn', '- [[Fictional Fen]]'); render(); });
  await openT('Fictional Ironsworn'); await K('Space', 'o'); await W(200); await page.keyboard.type('Kai crosses the fen.'); await K('Escape');
  await page.keyboard.press('Control+k'); await W(200); await page.keyboard.type('Fictional call the smith'); await K('Enter'); await W(300); await K('Escape', 'Escape'); await W(900);
  out.info.preReload = await ev(() => { const t = S.cards.find(x => x.trail); return t && t.notes; });
  await page.reload(); await W(700);
  out.info.reload = await ev(() => { const c = S.cards.find(x => x.t === 'Fictional Ironsworn 2026-11'), t = S.cards.find(x => x.trail), s = S.cards.find(x => x.t === 'Fictional call the smith');
    return {mine: MINE, log: c && {notes: c.notes, logBy: c.logBy, isLog: isLog(c), st: c.stamps}, trail: t && {notes: t.notes, isTrail: isTrail(t)}, face: s && faceLine(faceStatus(s))}; });
  { const r = out.info.reload; out.ok.afterReload = r.mine && !!r.log && r.log.isLog && r.log.notes === '[[Fictional Ironsworn]]\nKai crosses the fen.' && /:\d\d:\d\d$/.test(r.log.st[1] || '') && !!r.trail && r.trail.isTrail && /while in Fictional Ironsworn/.test(r.face || ''); }
  await ev(() => { deskForget(); localStorage.clear(); });
  out.errs = errs; out.ok.noErrors = !errs.length;
  out.pass = Object.values(out.ok).every(Boolean);
  return out;
}
