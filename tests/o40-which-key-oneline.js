async (page, ctx, bn) => {
  // the one-line which-key (the owner, 22 Nov 2026), one level since the cuts (design page §7, PR 8: no +card). Fictional data only.
  const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if(m.type() === 'error') errs.push('console: ' + m.text()); });
  await page.clock.install({time: new Date('2026-11-16T08:10:00')});
  await page.goto('file:///workspace/lifeos/DeskNotes.html?seed=navsim&now=2026-11-16T08:10'); await page.evaluate(() => localStorage.clear()); await page.reload(); await page.waitForTimeout(400);
  const ev = (f, a) => page.evaluate(f, a), P = k => page.keyboard.press(k), T = t => page.keyboard.type(t), W = ms => page.waitForTimeout(ms || 40);
  const out = {ok: {}, info: {}};
  // what the line shows: one entry per slot, '' for a held (empty) slot, plus where each slot sits
  const line = () => ev(() => { const e = document.querySelector('#wk'); return {on: e.classList.contains('on'), level: e.dataset.level, keys: [...e.children].map(x => x.dataset.wk || ''), text: e.textContent,
    x: [...e.children].map(x => Math.round(x.getBoundingClientRect().left)), r: (b => [b.left, b.top, b.right, b.bottom].map(Math.round))(e.getBoundingClientRect())}; });
  const esc = async (n = 5) => { for(let i = 0; i < n; i++){ await P('Escape'); await W(30); } };
  const pickToday = async () => { await ev(() => { O.go('today'); const l = O.loose(); O.S.sel = l[0].id; O.S.zone = 'pal'; O.renderLayer(); }); await W(150); };
  // a flash watcher: did #wk ever turn on since the last reset?
  await ev(() => { window.__flash = false; new MutationObserver(() => { if(document.querySelector('#wk').classList.contains('on')) window.__flash = true; }).observe(document.querySelector('#wk'), {attributes: true, attributeFilter: ['class']}); });
  const flashReset = () => ev(() => { window.__flash = false; }), flashed = () => ev(() => window.__flash);

  // 1. a pause shows one line; a closed card gets o log · p pin · s sync (Dec 7: the Space letters left are o p c s; in a day, View lights c in place)
  await pickToday(); await P('Space'); await W(120); const early = await line(); await W(380); const l1 = await line();
  out.info.closed = l1; out.ok.pauseShowsLine = !early.on && l1.on && l1.level === '1';
  const noLayout = await ev(() => !document.body.getClientRects().length), cDay = noLayout ? 'c' : '';   // under jsdom nothing has a box, so View's c can't be seen as on screen; in Chrome it holds the slot
  out.ok.closedCardLine = l1.keys.join() === `o,p,${cDay},s` && !/\+card/.test(l1.text);
  out.ok.atMostFour = l1.keys.length <= 4;
  out.ok.noOnScreenKeysRepeated = !/view|time|done|someday|places|review|help|hints|capture|peek|\bdd\b/.test(l1.text) && (noLayout || !/week/.test(l1.text));
  out.ok.neverCalledAct = !/\bact\b/i.test(l1.text);
  // things already on screen light in place while Space waits: the places, View's v and c, the ? button
  out.info.lit = await ev(() => { const bg = s => { const e = document.querySelector(s); return e ? getComputedStyle(e).backgroundColor : null; }; return {lead: document.body.classList.contains('lead'), bar: document.querySelector('#bar').classList.contains('lead'), v: bg('.dview .kk.ld'), c: bg('.dview .wki'), help: getComputedStyle(document.querySelector('#helpbtn')).outlineStyle}; });
  out.ok.lightsInPlace = out.info.lit.lead && out.info.lit.bar && out.info.lit.v === out.info.lit.c && !/0, 0, 0, 0|transparent/.test(out.info.lit.v) && out.info.lit.help === 'solid';
  // 2. one level: Esc dismisses the line; Backspace too
  await P('Escape'); await W(60); const back0 = await line();
  out.ok.escDismisses = !back0.on && (await ev(() => O.S.pk.p)) === '';
  await P('Space'); await W(450); await P('Backspace'); await W(60); const bs0 = await line();
  out.ok.backspaceDismisses = !bs0.on;
  // 3. Space p pins the card (slowly, with the line showing)
  await pickToday(); const did = await ev(() => O.S.sel); await P('Space'); await W(450); await T('p'); await W(150);
  out.ok.spacePPins = await ev(id => O.S.pins.includes(id), did); await T(' p'); await W(150);
  // 4. fast paths typed with no pause never flash the line: Space p, Space o, Space c, Space s
  await esc(); await pickToday(); await flashReset(); await P('Space'); await T('p'); await W(450); out.ok.fastSpacePNoFlash = !(await flashed()); await P('Space'); await T('p'); await W(150); await esc();
  await pickToday(); await flashReset(); await P('Space'); await T('s'); await W(450); out.ok.fastSpaceSNoFlash = !(await flashed()); await esc();
  await pickToday(); await flashReset(); await P('Space'); await T('c'); await W(450); out.ok.fastSpaceCNoFlash = !(await flashed()) && (await ev(() => O.S.mode)) === 'week'; await esc();
  await pickToday(); await flashReset(); await P('Space'); await T('o'); await W(450); out.ok.fastSpaceONoFlash = !(await flashed()) && (await ev(() => !!O.S.ed)); await esc(6);
  // 5. INSERT has no leader: Space types a space and never opens the line
  await pickToday(); await T('i'); await W(200); await flashReset(); await T('fictional'); await P('Space'); await W(450);
  const ins = await ev(() => ({m: O.S.ed && O.S.ed.v.m, notes: document.querySelector('#ed-notes').value, lead: !!(O.S.ed && O.S.ed.v.leader)}));
  out.ok.insertSpaceTypes = ins.m === 'i' && /fictional $/.test(ins.notes) && !ins.lead && !(await flashed()); out.info.insert = ins;
  // 6. an open card in NORMAL: since 20 Dec (da47f98, WK_LAYOUTS.open) Space p pins and Space c opens the week from an open card too, so the line is o p c s, every key in its closed-card slot
  await P('Escape'); await W(60); await P('Space'); await W(450); const lo = await line(); out.info.open = lo;
  out.ok.openCardOmitsToolbarKeys = lo.on && lo.keys.join() === 'o,p,c,s' && !/\+card|links|due|waiting|keep|toss/.test(lo.text);
  out.ok.openCardHoldsSlots = [0, 3].every(i => Math.abs(lo.x[i] - l1.x[i]) <= 1) && Math.abs(lo.r[0] - l1.r[0]) <= 1; await esc(6);
  // 7. nothing selected in the drawer: no p; o logs in the band you were last in, and the drawer has no View, so c shows
  await ev(() => { O.go('drawer'); O.S.sel = null; O.renderLayer(); }); await W(200); await P('Space'); await W(450); const ln = await line(); out.info.nothing = ln;
  const dnewBare = await ev(() => { const b = document.querySelector('#layer .dnew'); return !!b && !b.querySelector('i.ld'); });   // New card is o, a bare key: it never lights on Space
  out.ok.nothingSelected = dnewBare && ln.keys.join() === 'o,,c,s' && ln.keys.length === 4 && [2, 3].every(i => Math.abs(ln.x[i] - l1.x[i]) <= 1) && Math.abs(ln.r[0] - l1.r[0]) <= 1; await esc(6);
  // 8. a reference in the drawer: the same line as any selected card there
  const refId = await ev(() => { const c = O.makeRef('Fictional reference', null, 'test'); O.render(); return c.id; }); await ev(id => { O.go('drawer'); O.S.sel = id; O.renderLayer(); }, refId); await W(200);
  await P('Space'); await W(450); const lr = await line(); out.info.reference = lr; out.ok.referenceLine = lr.keys.join() === 'o,p,c,s'; await esc(6);
  // 9. a V range: no o and no p; in a day, View lights c
  await pickToday(); await P('V'); await P('l'); await W(100); await P('Space'); await W(450); const lv = await line();
  out.info.range = lv; out.ok.rangeLine = lv.keys.join() === `,,${cDay},s`; await esc(6);
  // 10. the week: never on the line, and the line clears the grid
  await P('Space'); await T('c'); await W(300); await P('Space'); await W(450); const lw = await line();
  const grid = await ev(() => (b => [b.left, b.top, b.right, b.bottom].map(Math.round))(document.querySelector('.wkgrid').getBoundingClientRect()));
  out.info.week = {lw, grid}; out.ok.weekBlockLine = lw.keys.join() === 'o,p,,s' && !/week/.test(lw.text); out.ok.weekLineClearsGrid = lw.r[1] >= grid[3];
  await esc(1); await ev(() => { O.S.wk.i = null; O.renderLayer(); }); await W(100); await P('Space'); await W(450); const lw0 = await line();
  out.ok.weekNoBlockLine = lw0.keys.join() === 'o,,,s' && lw0.r[1] >= grid[3]; await esc(6);
  // 11. help and keymap agree: the line's verbs are rows of KEYMAP, and no +card is left anywhere
  const km = await ev(() => O.KEYMAP.filter(r => r.ld).map(r => [r.k.replace(/^Space /, ''), r.sl || ''])), kmk = Object.fromEntries(km);
  const shown = [...new Set([l1, lo, ln, lr, lv, lw, lw0].flatMap(x => x.keys).filter(Boolean))];
  out.ok.lineKeysAreKeymapRows = shown.every(k => kmk[k]) && (await ev(() => !O.KEYMAP.some(r => r.ld && r.k === 'Space a' && r.c !== 'attach'))); out.info.shown = shown;
  await T('?'); await W(200); const help = await ev(() => document.querySelector('#help').textContent); await P('Escape'); await W(60);
  out.ok.helpHasNoCard = !/\+card/.test(help) && !/act on this card/i.test(help);
  out.errs = errs; out.failed = Object.entries(out.ok).filter(([, v]) => v !== true).map(([k]) => k); out.pass = !out.failed.length && !errs.length; return out; }
