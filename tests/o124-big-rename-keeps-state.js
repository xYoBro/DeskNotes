// Dec 23: past 20,000 notes the band and state answers update only when a title changes. A rename that collides
// with a band's title ("Fictional Ironsworn" -> "Fictional Ironsworn 2") must count as a title change, or the
// state note of that band is set back to an old value when the editor closes. All data fictional.
async (page, ctx, browserName) => {
  const ok = {bigRenameCollisionKeepsState: false, bigRenameSheetAgrees: false}, info = {}, errs = [];
  page.on('pageerror', e => errs.push(e.message));
  const ev = (f, a) => page.evaluate(f, a), W = ms => page.waitForTimeout(ms || 60);
  await page.goto('file:///workspace/lifeos/DeskNotes.html?demo&now=2026-12-19T09:00'); await W(400);
  await ev(N => { const me = deskMe().id; const mkN = (t, notes, extra) => { const c = mk(t, {raw: true, place: 'drawer', created: '2026-12-10 09:00', notes}); Object.assign(c, extra || {}); derive(c); setRef(c); S.cards.push(c); return c; };
    for(let i = S.cards.length; i < N; i++) mkN('Fictional filler ' + i, 'line ' + i);
    mkN('Fictional Kai', 'Kai sheet\nHealth:: 4/5\nSpirit:: 2');
    mkN('Fictional Ironsworn', 'state: [[Fictional Kai]]\n- [[Fictional Kai]]\n- [[Fictional Sam]]');
    mkN('Fictional Sam', 'a ferryman');
    const L = mkN('Fictional Ironsworn 2026-12', '[[Fictional Ironsworn]]\nHealth:: 3\nmet [[Fictional Sam]]', {logBy: me, made: true}); L.stamps = [null, '2026-12-18 19:02:00', '2026-12-18 19:40:00']; derive(L);
    mkN('Fictional Draft', 'a draft');
    CXF++; CXM++; CXT++; render(); stateSyncAll(); }, 20050);
  const kai = () => ev(() => S.cards.find(x => x.t === 'Fictional Kai').notes);
  info.start = await kai();
  await ev(() => { const c = S.cards.find(x => x.t === 'Fictional Draft'); openEditor(c.id); const ti = $('#ed-title'); ti.value = 'Fictional Ironsworn'; ti.dispatchEvent(new InputEvent('input', {bubbles: true})); closeEditor(); });
  await W(100); info.after = await kai();
  info.renamed = await ev(() => S.cards.some(x => x.t === 'Fictional Ironsworn 2'));
  info.sheet = await ev(() => { const k = S.cards.find(x => x.t === 'Fictional Kai'); return stateVals().get(k)?.cur.get('health')?.v; });
  ok.bigRenameCollisionKeepsState = /Health:: 3\/5/.test(info.start) && /Health:: 3\/5/.test(info.after) && info.renamed;
  ok.bigRenameSheetAgrees = String(info.sheet).startsWith('3');
  return {ok, info, errs};
}
