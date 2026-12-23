async (page, ctx, bn) => {
  // Nov 28 (Core and Rings, step 2): / finds the words in a card's notes too. Title matches come first; a card found by its notes shows the line that matched.
  // [[ and the link picker still find titles only. Past 20,000 cards, titles are found through the word index, and an edit, a new card or a removed card shows in the next find.
  // Fictional cards only.
  const URL = 'file:///workspace/lifeos/DeskNotes.html?demo&now=2026-11-16T08:10&cixcheck', out = {ok: {}, info: {}}, errs = [], W = ms => page.waitForTimeout(ms || 150), ev = (f, a) => page.evaluate(f, a), K = async (...ks) => { for(const k of ks){ await page.keyboard.press(k); await W(60); } };
  page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if(/cix stale/.test(m.text())) errs.push(m.text().slice(0, 160)); });
  await page.goto(URL); await W(400);
  // ===== 1. a word only in the notes finds the card, below every title match, with its line
  await ev(() => { const a = S.cards.find(c => c.place !== 'archive' && !c.occOf && !c.isRef); a.notes = 'Fictional: rang the quarrystone office\nThe quarrystone ledger is due in March'; derive(a); wixDirty(a);
    const b = S.cards.find(c => c !== a && c.place !== 'archive' && !c.occOf && !c.isRef); b.t = 'Quarrystone visit plan'; derive(b); wixDirty(b); window.__ab = [a.id, b.id]; render(); });
  await K('Escape', 'Space', 'Space'); await W(150); await page.keyboard.type('quarrystone', {delay: 25}); await W(300);
  const r1 = await ev(() => ({res: S.find.res.map(r => ({id: r.id, note: !!r.note})), rows: [...document.querySelectorAll('#layer .drow')].map(e => e.textContent.replace(/\s+/g, ' ').trim())}));
  out.info.r1 = r1;
  const [aid, bid] = await ev(() => window.__ab);
  out.ok.titleFirst = r1.res[0] && r1.res[0].id === bid && !r1.res[0].note;
  out.ok.noteFound = r1.res.some(r => r.id === aid && r.note);
  out.ok.noteLineShown = r1.rows.some(t => /quarrystone office/i.test(t));
  // two words, one in the title, one in the notes
  await K('Escape', 'Space', 'Space'); await W(100); await page.keyboard.type('quarrystone ledger', {delay: 20}); await W(250);
  out.ok.twoWords = await ev(i => S.find.res.length >= 1 && S.find.res.some(r => r.id === i), aid);
  // a common word ("the") alone finds nothing in the notes, and short words do not search the notes
  out.ok.stopWord = await ev(() => drawerFind('the').every(r => !r.note));
  // ===== 2. [[ and the link picker find titles only
  out.ok.linksTitlesOnly = await ev(() => drawerFind('ledger', true).every(r => !r.note) && drawerFind('ledger').some(r => r.note));
  await K('Escape', 'Escape');
  // ===== 3. past 20,000 cards: find through the word index stays fast and current
  const big = await ev(() => { const W0 = 'alpha beta gamma ferry mill ford north road vendor contract launch budget river stone wolf plate buffer assay draft claim'.split(' '); let s = 11; const rnd = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
    for(let i = 0; i < 30000; i++){ const w = []; for(let k = 0; k < 12; k++) w.push(W0[Math.floor(rnd() * W0.length)] + (k % 3 ? '' : Math.floor(rnd() * 300)));
      const c = mk('Fictional ' + i + ' ' + w[0] + ' ' + w[1], {raw: true}); Object.assign(c, {notes: w.slice(2).join(' '), place: 'drawer', created: '2026-10-01 10:00', changed: '2026-10-' + String(1 + i % 28).padStart(2, '0') + ' 10:00', uid: 'fz' + i}); c.stamps = [null]; derive(c); S.cards.push(c); }
    render(); WIX.mem = -1; const t0 = performance.now(); drawerFind('x'); const build = performance.now() - t0;
    const tm = q => { const t = performance.now(); const r = drawerFind(q); return {ms: performance.now() - t, r}; };
    const a = tm('vendor'), b = tm('ferry mill'), c = tm('quarrystone'), d = tm('fictional 2999');
    // an edit, a new card and a removed card show in the next find
    const e = S.cards.find(x => x.uid === 'fz5'); e.t = 'Fictional windlass repair'; derive(e); wixDirty(e);
    const n = mk('Fictional capstan order', {raw: true}); Object.assign(n, {notes: 'brass sheave', place: 'drawer', created: '2026-11-16 08:00', changed: '2026-11-16 08:00', uid: 'fzn'}); n.stamps = [null]; derive(n); S.cards.push(n);
    const g = S.cards.find(x => x.uid === 'fz7'), gt = g.t; S.cards.splice(S.cards.indexOf(g), 1);
    const has = (q, t) => drawerFind(q).some(r => r.kind === 'card' && byId(r.id) && byId(r.id).t === t);
    return {n: S.cards.length, build, a: a.ms, b: b.ms, c: c.ms, d: d.ms, cFound: c.r.some(r => r.note), dHas: d.r.some(r => r.kind === 'card' && /^Fictional 2999 /.test(byId(r.id).t)),
      edited: has('windlass', 'Fictional windlass repair'), added: has('capstan', 'Fictional capstan order'), addedNote: drawerFind('sheave').some(r => r.note && byId(r.id).uid === 'fzn'), removed: !drawerFind(gt).some(r => r.kind === 'card' && byId(r.id) && byId(r.id).uid === 'fz7'),
      inside: drawerFind('indlass').some(r => r.kind === 'card' && byId(r.id).uid === 'fz5') }; });
  out.info.big = big;
  out.ok.bigFast = Math.max(big.a, big.b, big.c, big.d) < 60;   // the 1M check (under 16 ms) runs outside the suite; this guards against a slide back to reading every card
  out.ok.bigNotes = big.cFound;
  out.ok.bigTitle = big.dHas;
  out.ok.bigEdited = big.edited; out.ok.bigAdded = big.added && big.addedNote; out.ok.bigRemoved = big.removed; out.ok.bigInsideWord = big.inside;
  // the drawer still opens and finds at this size with real keys
  await K('Escape', 'Space', 'Space'); await W(200); await page.keyboard.type('capstan', {delay: 20}); await W(300);
  out.ok.bigKeys = await ev(() => S.find.res.some(r => r.kind === 'card' && byId(r.id).t === 'Fictional capstan order'));
  await K('Escape', 'Escape');
  out.errs = errs; out.ok.noErrors = !errs.length;
  out.pass = Object.values(out.ok).every(Boolean);
  return out;
}
