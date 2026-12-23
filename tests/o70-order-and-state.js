async (page, ctx, bn) => {
  // Nov 28 (two model changes weighed after the third review). Values stay newest by time (weighed and kept); a line with no time is read as just after the line above, for the turn too.
  // A note that becomes a band's state note leaves Today for the drawer, once; one with a date or p1 stays; u puts it back. Fictional cards only.
  const URL = 'file:///workspace/lifeos/DeskNotes.html?mine&now=2026-11-16T08:10:35', out = {ok: {}, info: {}}, errs = [], W = ms => page.waitForTimeout(ms || 150), ev = (f, a) => page.evaluate(f, a), K = async (...ks) => { for(const k of ks){ await page.keyboard.press(k); await W(60); } };
  page.on('pageerror', e => errs.push(e.message));
  await page.goto(URL); await ev(() => { deskForget(); localStorage.clear(); }); await page.reload(); await W(500);
  // ===== 1. newest by time, inside a log and between logs; an untimed line counts as just after the line above
  out.info.b1 = await ev(() => { const me = deskMe(), mkN = (t, notes, o) => { const c = mk(t, {raw: true, place: 'drawer', created: '2026-11-01 09:00', notes, ...(o || {})}); derive(c); setRef(c); S.cards.push(c); touch(c); return c; };
    const kai = mkN('Fictional Kai', 'Health:: 5/5'), band = mkN('Fictional Ironsworn', 'state: [[Fictional Kai]]');
    const L = mkN('Fictional Ironsworn 2026-11', '[[Fictional Ironsworn]]\nHealth:: 4\nnext: ford the river\nKai sleeps.\nHealth:: 1\nKai rests.'); L.logBy = me.id; L.stamps = [null, '2026-11-15 17:31:05', '2026-11-15 17:31:20', null, '2026-11-15 16:02:00', null]; derive(L); touch(L);
    stateSyncAll(); const a = fieldVal(kai, 'health'), t = turn0(band);
    const M = mkN('Fictional Ironsworn 2026-11 Sam', '[[Fictional Ironsworn]]\nHealth:: 3', {created: '2026-11-02 09:00'}); M.logBy = 'other-desk'; M.stamps = [null, '2026-11-15 17:40:00']; derive(M); touch(M); stateSyncAll(); const b = fieldVal(kai, 'health');
    const N = mkN('Fictional Ironsworn 2026-11 Ana', '[[Fictional Ironsworn]]\nHealth:: 2', {created: '2026-11-03 09:00'}); N.logBy = 'third-desk'; N.stamps = [null, '2026-11-15 17:20:00']; derive(N); touch(N); stateSyncAll(); const c = fieldVal(kai, 'health');
    return {a, b, c, last: t.last && t.last.t, lastAt: t.last && t.last.at, next: t.next && t.next.t}; });
  out.ok.timeWinsInLog = out.info.b1.a === '4/5';
  out.ok.laterTimeAcrossLogs = out.info.b1.b === '3/5';
  out.ok.olderOtherLogLoses = out.info.b1.c === '3/5';
  out.ok.untimedLastIsAfter = out.info.b1.last === 'Kai sleeps.' && out.info.b1.next === 'ford the river';
  // ===== 2. a ⌘K capture that becomes a state note leaves Today; u puts it back; m1 keeps it there
  const noteTxt = () => ev(() => (document.querySelector('#note') || {}).textContent || '');
  const openT = async t => { await K('Escape', 'Escape', 'Space', 'Space'); await W(120); await page.keyboard.type(t, {delay: 15}); await K('Enter'); await W(120);
    for(let i = 0; i < 6; i++){ if(await ev(t => S.sel && byId(S.sel) && byId(S.sel).t === t, t)) break; await K('j'); } await K('Enter'); await W(250); return ev(t => !!S.ed && byId(S.ed.id).t === t, t); };
  const where = t => ev(t => { const c = S.cards.find(x => x.t === t); return c ? group(c) : null; }, t);
  await K('Escape', 'Escape'); await K('Meta+k'); await page.keyboard.type('Fictional Rhea', {delay: 5}); await K('Enter'); await W(200);
  await K('Meta+k'); await page.keyboard.type('Fictional Starfall', {delay: 5}); await K('Enter'); await W(200);
  await K('Meta+k'); await page.keyboard.type('Fictional Brann', {delay: 5}); await K('Shift+Enter'); await page.keyboard.type('p1', {delay: 5}); await K('Enter'); await W(200);
  out.info.w0 = [await where('Fictional Rhea'), await where('Fictional Starfall')]; out.ok.startInToday = out.info.w0[0] === 'today' && out.info.w0[1] === 'today';
  out.ok.rheaOpens = await openT('Fictional Rhea'); await K('G', 'o'); await page.keyboard.type('Supply:: 3/5'); await K('Escape', 'Escape'); await W(250);
  out.ok.rheaStays = (await where('Fictional Rhea')) === 'today';   // fields alone don't make it a state note
  out.ok.starOpens = await openT('Fictional Starfall'); await K('G', 'o'); await page.keyboard.insertText('state: [[Fictional Rhea]]'); await W(100); await K('Escape', 'Escape'); await W(300);
  out.info.n1 = await noteTxt(); out.info.w1 = [await where('Fictional Rhea'), await where('Fictional Starfall')];
  out.ok.rheaToDrawer = out.info.w1[0] === 'ref' && /Fictional Rhea holds Fictional Starfall’s state, so it moved to the drawer · u puts it back/.test(out.info.n1);
  out.ok.bandStays = out.info.w1[1] === 'today';
  await K('Escape'); await K('u'); await W(250); out.info.w2 = [await where('Fictional Rhea'), await ev(() => S.cards.find(x => x.t === 'Fictional Starfall').notes)];
  out.ok.uPutsBack = out.info.w2[0] === 'today' && /state: \[\[Fictional Rhea\]\]/.test(out.info.w2[1]);
  out.ok.starOpens2 = await openT('Fictional Starfall'); await K('G', 'o'); await page.keyboard.type('We dock at Vela.'); await K('Escape', 'Escape'); await W(300); await K('Escape');
  out.ok.noSecondMove = (await where('Fictional Rhea')) === 'today';   // once only: brought back, it stays
  // ===== 3. one with p1 stays
  out.info.brann = await ev(() => { const c = S.cards.find(x => /Fictional Brann/.test(x.t)); return c && c.t; });
  await K('Escape', 'Escape'); await K('Meta+k'); await page.keyboard.type('Fictional Hollow', {delay: 5}); await K('Enter'); await W(200);
  out.ok.brannOpens = await openT('Fictional Hollow'); await K('G', 'o'); await page.keyboard.insertText('state: [[' + out.info.brann + ']]'); await W(100); await K('Escape', 'Escape'); await W(300); await K('Escape');
  out.info.hollow = await ev(() => { const b = S.cards.find(x => x.t === 'Fictional Hollow'); return stateOfBand(b) && stateOfBand(b).t; });
  out.ok.p1Stays = out.info.hollow === out.info.brann && (await where(out.info.brann)) === 'today';
  await ev(() => { deskForget(); localStorage.clear(); });
  out.ok.noErrors = !errs.length; out.info.errs = errs;
  return out; }
