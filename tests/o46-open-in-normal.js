async (page, ctx, bn) => {
  // Nov 23 (design page, PR 4): ↵ opens a card in NORMAL; i opens it typing; a new card opens typing. Before, every card opened in INSERT.
  const URL = 'file:///workspace/lifeos/DeskNotes.html?seed=navsim&now=2026-11-16T08:10', out = {ok: {}, info: {}}, errs = [], W = ms => page.waitForTimeout(ms || 150), ev = (f, a) => page.evaluate(f, a), K = async (...ks) => { for(const k of ks){ await page.keyboard.press(k); await W(60); } };
  page.on('pageerror', e => errs.push(e.message));
  await page.goto(URL); await ev(() => localStorage.clear()); await page.reload(); await W(400);
  const st = () => ev(() => ({open: !!S.ed, m: S.ed && S.ed.v && S.ed.v.m, mode: S.mode, id: S.ed && S.ed.id}));
  // ===== 1. a place: ↵ opens in NORMAL, Esc closes; i opens typing
  await K('Space', '6'); await W(); await K('j'); const sel = await ev(() => S.sel);
  await K('Enter'); const a = await st(); out.info.a = a; out.ok.enterOpensInNormal = a.open && a.m === 'n';
  await K('Escape'); const a2 = await st(); out.ok.escInNormalCloses = !a2.open;
  await K('i'); const b = await st(); out.info.b = b; out.ok.iOpensTyping = b.open && b.m === 'i';
  await page.keyboard.type('fictional typed line'); await W(); await K('Escape'); const b2 = await st(); out.ok.escFromTypingGoesToNormal = b2.open && b2.m === 'n';
  await K('Escape'); out.ok.typedTextKept = await ev(id => /fictional typed line/.test(O.byId(id).notes), b.id);
  // ===== 2. a new card opens typing
  await K('o'); await W(300); const c = await st(); out.info.c = c; out.ok.newCardOpensTyping = c.open && c.m === 'i';   // o, as vim's new line (Space n retired Dec 7)
  await K('Escape', 'Escape', 'Escape'); await W();
  // ===== 3. the drawer's find: ↵ selects, ↵ again opens in NORMAL; i opens typing
  await K('Space', 'Space'); await page.keyboard.type('Boiler'); await W(); await K('Enter'); await W(); await K('Enter'); const d = await st(); out.info.d = d; out.ok.findOpensInNormal = d.open && d.m === 'n';
  await K('Escape'); await W(); for(let i = 0; i < 3; i++) await K('Escape');
  // ===== 4. review: ↵ opens in NORMAL and Esc comes back to the same review card; i opens typing
  await K('Space', 'r'); await W(300); const r0 = await ev(() => ({mode: S.mode, id: S.rvq && S.rvq[S.rvi]})); out.info.r0 = r0;
  if(r0.mode === 'review'){
    await K('Enter'); const r1 = await st(); out.ok.reviewEnterOpensInNormal = r1.open && r1.m === 'n' && r1.id === r0.id;
    await K('Escape'); await W(); const r2 = await ev(() => ({mode: S.mode, open: !!S.ed, id: S.rvq && S.rvq[S.rvi]})); out.info.r2 = r2; out.ok.escBackToTheReviewCard = !r2.open && r2.mode === 'review' && r2.id === r0.id;
    await K('i'); const r3 = await st(); out.ok.reviewIOpensTyping = r3.open && r3.m === 'i';
    await K('Escape', 'Escape'); await W();
  } else out.ok.reviewHasCards = false;
  for(let i = 0; i < 3; i++) await K('Escape');
  // ===== 5. I is retired (Dec 7): ↵ opens the card, its title is the first line, and vim's cc renames it
  await K('Space', '6'); await W(); await K('j'); await K('Enter'); await W(200); await K('g', 'g', 'c', 'c'); await page.keyboard.type('Fictional renamed'); await K('Escape', 'Escape'); await W();
  out.ok.capitalIRenames = await ev(() => S.cards.some(c => c.t === 'Fictional renamed'));
  out.errs = errs; out.failed = Object.entries(out.ok).filter(([, v]) => v !== true).map(([k]) => k); out.pass = !out.failed.length && !errs.length; return out; }
