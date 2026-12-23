async (page, ctx, bn) => {
  // Nov 23 (design page, PR 1): O opens your own desk with nothing after the address; the fictional demo needs ?demo.
  // The retired Try Today build kept its desk under try-today:; an empty desk takes its cards in once, without its five fictional ones.
  const BASE = 'file:///workspace/lifeos/DeskNotes.html', out = {ok: {}, info: {}}, errs = [], W = ms => page.waitForTimeout(ms || 300), ev = (f, a) => page.evaluate(f, a);
  page.on('pageerror', e => errs.push(e.message));
  // ===== 1. the bare address is your desk: empty, and a capture is saved
  await page.goto(BASE); await ev(() => localStorage.clear()); await page.reload(); await W();
  const bare = await ev(() => ({mine: MINE, n: S.cards.length})); out.info.bare = bare;
  out.ok.bareIsYourDesk = bare.mine === true && bare.n === 0;
  await page.keyboard.press('Control+k'); await W(100); await page.keyboard.type('Fictional first thought'); await page.keyboard.press('Enter'); await W(700);
  await page.reload(); await W();
  const kept = await ev(() => S.cards.map(c => c.t)); out.info.kept = kept;
  out.ok.captureIsSaved = kept.includes('Fictional first thought');
  // ===== 2. ?demo, ?seed=, ?stress and ?now= open the demo and never write your desk
  for(const q of ['?demo', '?seed=navsim', '?now=2026-11-16T08:10']){
    await page.goto(BASE + q); await W();
    const d = await ev(() => ({mine: MINE, n: S.cards.length})); out.info['demo' + q] = d;
    out.ok['demoAt' + q] = d.mine === false && d.n > 10;
  }
  await page.goto(BASE + '?mine'); await W(); out.ok.mineStillForcesYourDesk = await ev(() => MINE === true && S.cards.length === 1);
  const after = await ev(async () => (await deskSaved()).cards.map(c => c.t)); out.ok.demoLeavesYourDeskAlone = after.length === 1 && after[0] === 'Fictional first thought';   // read from your desk: a demo page never opens its store
  // ===== 3. Try Today's cards come over once into an empty desk, without the fictional ones
  const tt = {v: 1, base: '2027-06-15T04:00:00.000Z', desk: ['t1', 't6'], cards: [
    {id: 't1', uid: 'u1', t: 'Fictional stale alpha', notes: '', place: 'desk', created: '2027-06-01 10:00', changed: '2027-06-01 10:00'},
    {id: 't2', uid: 'u2', t: 'Fictional new gamma', notes: '', place: 'drawer', created: '2027-06-15 09:05', changed: '2027-06-15 09:05'},
    {id: 't6', uid: 'u6', t: 'Fictional real-use card', notes: 'kept text', place: 'desk', created: '2027-06-15 09:20', changed: '2027-06-15 09:20'}]};
  // its title starts with "Fictional " in this fixture, so the test renames it in storage to stand for a card the owner wrote
  tt.cards[2].t = 'Call the plumber';
  await page.goto(BASE + '?demo'); await W(150);   // a demo page never saves your desk, so nothing writes it back on the way out
  await ev(j => { localStorage.clear(); localStorage.setItem('try-today:desk.mine.v1', j); localStorage.setItem('try-today:desk.mine.cal.v1', '[]'); }, JSON.stringify(tt));
  await page.goto(BASE); await W();
  const moved = await ev(() => ({ts: S.cards.map(c => c.t), desk: S.desk.map(id => O.byId(id) && O.byId(id).t), notes: (S.cards.find(c => c.t === 'Call the plumber') || {}).notes}));
  out.info.moved = moved;
  out.ok.tryTodayCardsComeOver = moved.ts.length === 1 && moved.ts[0] === 'Call the plumber' && moved.notes === 'kept text' && moved.desk.includes('Call the plumber');
  out.ok.tryTodayStorageIsLeftAsItWas = await ev(() => localStorage.getItem('try-today:desk.mine.v1') != null);
  // ===== 4. a desk that already has cards is never overwritten by Try Today
  await ev(async () => { S.cards[0].t = 'Already mine'; O.derive(S.cards[0]); mineSave(); await deskSaved(); });   // the desk changes and is saved; Try Today's storage is still there on the reload
  await page.reload(); await W();
  out.ok.anExistingDeskWins = await ev(() => S.cards.length === 1 && S.cards[0].t === 'Already mine');
  // ===== 5. help says where the demo is, and no longer asks for ?mine
  await page.keyboard.press('Escape'); await page.keyboard.press('?'); await W(150); await page.keyboard.press('4'); await W(150);
  const help = await ev(() => document.body.innerText); out.ok.helpHasNoMineStep = !/\?mine/.test(help) && /Your own desk/.test(help);
  out.errs = errs; out.failed = Object.entries(out.ok).filter(([, v]) => v !== true).map(([k]) => k); out.pass = !out.failed.length && !errs.length; return out; }
