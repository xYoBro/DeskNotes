async (main, ctx) => {
  // m0–m7 move (Space m 0–7 retired 5 Dec 2026: m is the one key for where a card goes) the selected card from every place, the drawer, Review and an open card in NORMAL; a full Priority asks which card to swap, in Review too
  // four windows, each with a store of its own, share the 160 runs: one after another they took longer than any test may
  const errs = [], out = {ok: {}, bad: []}; let runs = 0, WANT;
  const URL = 'file:///workspace/lifeos/DeskNotes.html?seed=navsim&now=2026-11-16T08:10';
  const hands = page => { page.on('pageerror', e => errs.push(e.message));
  const ev = (f, a) => page.evaluate(f, a), P = k => page.keyboard.press(k), W = ms => page.waitForTimeout(ms || 80);
  const fresh = async (full) => { await page.goto(URL); await ev(() => localStorage.clear()); await page.reload(); await W(250);
    await ev(full => { const free = () => O.S.cards.find(c => c.place !== 'desk' && c.place !== 'archive' && !c.occOf && !O.S.desk.includes(c.id));
      if(!full) while(O.S.desk.length > 1) O.act(O.S.desk[0], 'later', 'key', {}); else while(O.S.desk.length < 3) O.act(free().id, 'desk', 'key', {}); O.render(); }, full); await W(60); };
  const plant = p => ev(p => { const c = O.S.cards.find(c => c.place !== 'desk' && c.place !== 'archive' && !c.occOf && !c.rep && !O.S.desk.includes(c.id) && !(O.S.rv && O.S.rv[c.id])); O.fileKey(p, c.id); return c.id; }, p);
  const st = id => ev(id => ({g: O.group(O.byId(id)), onDesk: O.S.desk.includes(id), ask: O.S.ask && O.S.ask.kind, ed: !!O.S.ed, n: O.S.desk.length, note: document.querySelector('#note').textContent}), id);
  return {ev, P, W, fresh, plant, st}; };
  const {ev, P, W, fresh, plant} = hands(main);
  // what each digit means: file a scratch card with fileKey and read its group
  await fresh(false); out.WANT = WANT = await ev(() => { const r = {}; for(let n = 1; n < 8; n++){ const c = O.S.cards.find(c => c.place !== 'desk' && c.place !== 'archive' && !c.occOf && !c.rep); O.fileKey(n, c.id); r[n] = O.group(c); } r[0] = 'desk'; return r; });
  const places = [1, 2, 3, 4, 5, 6, 7];
  const lane = async (page, turns) => { const {ev, P, W, fresh, plant, st} = hands(page);
  const press = async (lead, n) => { if(lead){ await P('Space'); await W(40); } await P('m'); await W(40); await P(String(n)); await W(220); };
  const finish = async (id, n, full, label, before) => { let a = await st(id), asked = 0;
    if(a.ask === 'swap'){ asked = 1; await P('Enter'); await W(220); a = await st(id); }
    const okMove = n === 0 ? a.onDesk : a.g === WANT[n] && !a.onDesk, okAsk = n === 0 && full && !before ? asked === 1 && a.n === 3 : asked === 0;
    runs++; if(!(okMove && okAsk && !a.ask && !a.ed)) out.bad.push({label, n, ...a, asked}); };
  const lead = false; for(const [full, n] of turns){
    for(const p of places){ await fresh(full); const id = await plant(p); await P('Space'); await W(40); await P(String(p)); await W(220); await ev(id => { O.S.sel = id; O.render(); }, id); await W(60);
      await press(lead, n); await finish(id, n, full, `${lead ? 'Space ' : ''}m${n} ${full ? 'full' : 'room'} place ${p}`, false); }
    // the drawer: Recent, first card
    await fresh(full); await P('Space'); await W(40); await P('Space'); await W(220); await P('Escape'); await W(120); await P('Enter'); await W(220); await P('j'); await W(220);
    let id = await ev(() => O.S.sel); const was = await ev(id => O.S.desk.includes(id), id); await press(lead, n); await finish(id, n, full, `${lead ? 'Space ' : ''}m${n} ${full ? 'full' : 'room'} drawer`, was);
    // an open card, in NORMAL
    await fresh(full); id = await plant(3); await P('Space'); await W(40); await P('3'); await W(220); await ev(id => { O.S.sel = id; O.render(); }, id); await P('Enter'); await W(260); await P('Escape'); await W(120);
    await press(lead, n); await finish(id, n, full, `${lead ? 'Space ' : ''}m${n} ${full ? 'full' : 'room'} open card`, false);
    // Review
    await fresh(full); await P('Space'); await W(40); await P('r'); await W(260); id = await ev(() => O.S.rvq && O.S.rvq[O.S.rvi]);
    if(id){ await press(lead, n); const a = await st(id); let asked = 0, b = a; if(a.ask === 'swap'){ asked = 1; await P('Enter'); await W(220); b = await st(id); }
      const want = n === 0 ? b.onDesk : n === 1 ? !b.onDesk : b.g === WANT[n] || (n === 2 && b.g === 'd1'); runs++;
      if(!(want && !b.ask && (n === 0 && full ? asked : !asked))) out.bad.push({label: `${lead ? 'Space ' : ''}m${n} ${full ? 'full' : 'room'} review`, n, ...b, asked}); }
  } };
  const turns = [false, true].flatMap(full => [0, 1, 2, 3, 4, 5, 6, 7].map(n => [full, n])), LANES = 4;
  await Promise.all(Array.from({length: LANES}, async (_, i) => { const c = await ctx.browser().newContext({viewport: {width: 1512, height: 982}}); await lane(await c.newPage(), turns.filter((_, j) => j % LANES === i)); await c.close(); }));
  out.runs = runs; out.ok.moves = !out.bad.length && runs === 2 * 8 * (places.length + 3);   // every run: room and full, m0–m7, from 7 places, the drawer, an open card and Review (Space m retired 5 Dec, 179c3a9, so no second lead pass: 160 runs, was 320)
  // INSERT: m0 types; the row says Esc first
  await fresh(false); let id = await plant(3); await P('Space'); await P('3'); await W(220); await ev(id => { O.S.sel = id; O.render(); }, id); await P('Enter'); await W(260); out.openNor = await ev(() => !document.querySelector('#ed').classList.contains('vins')); await P('i'); await W(160);
  out.ins = await ev(() => ({vins: document.querySelector('#ed').classList.contains('vins'), eh: getComputedStyle(document.querySelector('#ed .eh')).display, ehT: document.querySelector('#ed .eh').textContent}));
  await P('Escape'); await W(120); out.nor = await ev(() => getComputedStyle(document.querySelector('#ed .eh')).display);
  out.ok.insertHint = out.openNor && out.ins.vins && out.ins.eh !== 'none' && out.nor === 'none';
  await P('Space'); await W(400); out.wk = await ev(() => document.querySelector('#wk').textContent); await P('Escape'); out.ok.wkShowsM = !/move|toss|\+card/.test(out.wk) && /log/.test(out.wk);   /* Dec 7: o makes a card now, so an open card's one line is o log and s sync */   // an open card: m0, m7 and toss are on its toolbar and light there, so the one line leaves them (and +card) off
  out.ok.help = await ev(() => /0–8\s*a place, at once \(after m only\)/.test(document.querySelector('#help').textContent)) && !(await ev(() => document.querySelector('#help').textContent.includes('Space m 0')));
  out.errs = errs; out.failed = Object.entries(out.ok).filter(([, v]) => v !== true).map(([k]) => k); out.pass = !out.failed.length && !errs.length;
  return out;
}
