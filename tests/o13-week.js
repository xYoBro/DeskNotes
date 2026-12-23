async (page, ctx, bn) => {
  const TC = async () => { await page.keyboard.press('m'); await page.waitForTimeout(80); await page.keyboard.type('@'); await page.keyboard.press('Enter'); await page.waitForTimeout(80); };   // m @ ↵: the time cursor (Space t retired)
  // t85u: the week (Space c). Every timed card in the seven days shows once, in its day's column and at its time; a drop (keys or mouse) sets the time and the date;
  // u undoes it; the keys (h l j k gg G ↵ Space t m c), every way out of the week (Space 0–7, a tile click, Esc, Space c, /, Space r), Esc one layer at a time, the c cap in the View control, sizes at 1024/1440/1512/2560, the live now line, and the open time at ?stress
  if(typeof ctx === 'string') bn = ctx;
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.clock.install({time: new Date('2026-11-16T08:10:00')});
  const BASE = 'file:///workspace/lifeos/DeskNotes.html', NAV = BASE + '?seed=navsim&now=2026-11-16T08:10';
  const W = ms => page.waitForTimeout(ms || 90), P = k => page.keyboard.press(k), T = t => page.keyboard.type(t), ev = (f, a) => page.evaluate(f, a);
  const open = async (u) => { await page.goto(u || NAV); await ev(() => localStorage.clear()); await page.reload(); await W(500); };
  const sp = async k => { await P('Space'); await W(40); await P(k); await W(160); };
  const st = () => ev(() => ({mode: O.S.mode, here: O.here(), wk: O.S.wk && {...O.S.wk}, tc: O.S.tc && {wk: O.S.tc.wk, day: O.S.tc.day, st: O.S.tc.st, t: O.S.tc.t, s: O.S.tc.s, e: O.S.tc.e}, cur: O.current(), lit: [...document.querySelectorAll('#bar .pile.here')].map(e => e.dataset.g)}));
  const card = t => ev(t => { const c = O.S.cards.find(c => c.t === t); return c && {id: c.id, plan: c.plan, time: c.time, end: c.end, place: c.place}; }, t);
  const out = {ok: {}, info: {}};
  // every timed card in the window: once, right column, right time (independent of the week's own list: from the cards)
  const placed = () => ev(() => { const S = O.S, a = S.day, want = S.cards.filter(c => (c.place === 'drawer' || c.place === 'desk') && !c.isRef && c.arch == null && c.plan != null && c.time != null && c.plan >= a && c.plan <= a + 6);
    const els = [...document.querySelectorAll('#layer .wb')], R = O.wkRange(O.wkBlocks()), bad = [];
    const off = [...document.querySelectorAll('#layer .wkoff')].reduce((n, e) => n + +(/\d+/.exec(e.textContent)[0]), 0); let hidden = 0;
    want.forEach(c => { const hits = els.filter(e => e.dataset.ids.split(' ').includes(c.id)), e0 = c.end != null ? c.end : c.time + 15;
      if(!hits.length){ if(e0 <= R[0] || c.time >= R[1]) { hidden++; return; } bad.push(c.t + ': missing'); return; }
      if(hits.length > 1){ bad.push(c.t + ': shown ' + hits.length + ' times'); return; }
      const e = hits[0]; if(+e.dataset.wd !== c.plan - a) bad.push(c.t + ': column ' + e.dataset.wd);
      if(+e.dataset.t > c.time || +e.dataset.e < e0) bad.push(c.t + ': block ' + e.dataset.t + '–' + e.dataset.e + ' vs ' + c.time + '–' + e0);
      const y = O.wkY(Math.max(+e.dataset.t, R[0]), R), top = parseFloat(e.style.top), x = O.wkX(c.plan - a), left = parseFloat(e.style.left);
      if(top < y - 1 || top > y + 40) bad.push(c.t + ': drawn at ' + top + ' not ' + y.toFixed(1)); if(Math.abs(left - x - 4) > 1) bad.push(c.t + ': x ' + left); });
    const extra = els.filter(e => e.dataset.ids.split(' ').some(id => !want.find(c => c.id === id))).length;
    const refs = els.filter(e => e.dataset.ids.split(' ').some(id => O.S.cards.find(c => c.id === id).isRef)).length;
    const blocksHidden = O.wkBlocks().flat().filter(b => b.end <= R[0] || b.t >= R[1]).length;
    return {want: want.length, els: els.length, bad, extra, refs, hidden, off, offOk: off === blocksHidden, range: R}; });

  // 1 · open from the desk; the default view
  await open(); await sp('c');
  let s = await st(); out.info.open = s;
  out.ok.opens = s.mode === 'week' && s.here === 'week' && s.wk.d === 0 && s.lit.join() === 'today';
  let pl = await placed(); out.info.navsim = pl;
  out.ok.everyCardOnce = pl.want >= 9 && !pl.bad.length && !pl.extra && !pl.refs && pl.hidden === 0 && pl.offOk;
  out.ok.sevenDays = await ev(() => document.querySelectorAll('#layer .wkday').length === 7 && document.querySelectorAll('#layer .wkcol').length === 7);
  out.ok.fitsHours = pl.range[0] >= 7 * 60 && pl.range[1] <= 22 * 60 && pl.range[1] - pl.range[0] >= 8 * 60;   // fitted to the blocks, not a 24 h day
  out.ok.noList = await ev(() => !document.querySelector('#layer .row, #layer .dlrow, #layer li'));
  // now line, live
  const nowY = () => ev(() => { const e = document.querySelector('#layer .wknow'); return e && {top: parseFloat(e.style.top), left: parseFloat(e.style.left), want: O.wkY(O.nowMin(), O.wkRange(O.wkBlocks())), x0: O.wkX(0)}; });
  const n1 = await nowY(); await page.clock.runFor(31 * 60 * 1000); await W(200); const n2 = await nowY(); out.info.now = [n1, n2];
  out.ok.nowLine = !!n1 && Math.abs(n1.top - n1.want) < 1 && n1.left === n1.x0 && !!n2 && n2.top > n1.top + 10 && Math.abs(n2.top - n2.want) < 1;
  await page.screenshot({path: `/tmp/otests/res/o13-week-default-${bn}.png`});

  // 2 · keys: l h j k counts gg G, ↵ fans, l in the fan, Esc peels the fan, h l between columns, the bar lights the column's place
  await open(); await sp('c');
  await P('l'); s = await st(); const k1 = s.wk.d === 1 && s.cur === (await card('Quarterly plan draft')).id && s.lit.join() === 'd1';   // l keeps the nearest time: 12:00 → 14:00, not 9:30
  await P('k'); s = await st(); const k2 = s.cur === (await card('Team stand-up')).id;
  await P('j'); s = await st(); const k3 = s.cur === (await card('Quarterly plan draft')).id;
  await P('G'); s = await st(); const k4 = s.cur === (await card('Quarterly plan draft')).id; await P('g'); await P('g'); s = await st(); const k5 = s.cur === (await card('Team stand-up')).id;
  await P('3'); await P('l'); s = await st(); const k6 = s.wk.d === 4 && s.cur === (await card('Car service drop-off')).id && s.lit.join() === 'd4';
  await P('h'); await P('h'); s = await st(); const k7 = s.wk.d === 2 && s.cur === null;   // a two-card block: no single card until it fans
  await P('Enter'); await W(); s = await st(); const fanN = await ev(() => document.querySelectorAll('#layer .wfc').length);
  const k8 = s.wk.fan != null && fanN === 2 && s.cur === (await card('Pick up dry cleaning')).id;
  await P('l'); s = await st(); const k9 = s.cur === (await card('Physio')).id;
  await P('Escape'); await W(); s = await st(); const k10 = s.mode === 'week' && s.wk.fan == null;
  await P('2'); await P('l'); s = await st(); const k11 = s.mode === 'week' && s.wk.d === 4;
  await P('4'); await P('h'); s = await st(); const k12 = s.mode === 'week' && s.wk.d === 0 && s.cur === (await card('Lunch with Sam')).id;
  out.info.keys = [k1, k2, k3, k4, k5, k6, k7, k8, k9, k10, k11, k12];
  out.ok.keys = out.info.keys.every(Boolean);
  // ↵ on a fanned card opens it; Esc closes the card and stays in the week
  await P('l'); await P('Enter'); await W(); await P('Enter'); await W(250); const edOpen = await ev(() => !!O.S.ed); await P('Escape'); await W(250); s = await st();
  out.ok.fanOpensCard = edOpen && s.mode === 'week';

  // 2b · every way out of the week (the owner, t90u: Space 0–7 and a tile click always go to that place, from the week as from everywhere). Each from a week with the cursor on Wed and a block fanned
  const outs = {}; const PL = ['desk', 'today', 'd1', 'd2', 'd3', 'd4', 'later', 'someday'];
  const intoWeek = async (from) => { await open(); if(from) await sp(from); await sp('c'); await P('l'); await P('l'); await P('Enter'); await W(); };
  for(let n = 0; n <= 7; n++){ await intoWeek(); await sp(String(n)); s = await st(); outs['Space ' + n] = s.here === PL[n] && !s.tc && !s.wk; }
  for(const g of [...PL, 'drawer', 'review']){ await intoWeek(); const r = await ev(g => { const e = document.querySelector(`#bar .pile[data-g="${g}"] .dkt`) || document.querySelector(`#bar .pile[data-g="${g}"]`); if(!e) return null; const b = e.getBoundingClientRect(); return [b.left + Math.min(20, b.width / 2), b.top + b.height / 2]; }, g);
    if(!r){ outs['click ' + g] = 'no tile'; continue; } await page.mouse.click(...r); await W(300); s = await st(); outs['click ' + g] = s.here === (g === 'desk' ? 'desk' : g) && !s.wk; }
  await intoWeek('3'); await P('Escape'); await W(); await P('Escape'); await W(250); s = await st(); outs['Esc Esc (from Wed)'] = s.here === 'd2';
  await intoWeek('1'); await P('Escape'); await W(); await sp('c'); s = await st(); outs['Space c again'] = s.here === 'today';

  await intoWeek(); await sp(' '); await W(300); s = await st(); outs['Space Space'] = s.mode === 'drawer';
  await intoWeek('3'); await sp('r'); await W(200); s = await st(); const rv1 = s.mode === 'review' && !s.wk; await P('Escape'); await W(250); s = await st(); outs['Space r, then Esc back to the place under the week'] = rv1 && s.here === 'd2';
  await intoWeek(); await TC(); await sp('1'); s = await st(); outs['Space 1 from the week time cursor'] = s.here === 'today' && !s.tc;
  out.info.waysOut = outs; out.ok.waysOut = Object.values(outs).every(v => v === true);
  // 3 · Esc layers: time cursor → fan → the place you came from (Today)
  await open(); await sp('1'); await sp('c'); await P('l'); await P('l'); await P('Enter'); await W(); await TC(); s = await st();
  const e0 = s.tc && s.tc.wk; await P('Escape'); await W(); s = await st(); const e1 = !s.tc && s.mode === 'week' && s.wk.fan != null;
  await P('Escape'); await W(); s = await st(); const e2 = s.mode === 'week' && s.wk.fan == null;
  await P('Escape'); await W(250); s = await st(); const e3 = s.mode === 'today';
  out.info.esc = [e0, e1, e2, e3]; out.ok.escLayers = out.info.esc.every(Boolean);
  await sp('c'); await sp('0'); s = await st(); out.ok.leavesForAPlace = s.mode === 'rest';

  // 4 · Space t on the cursor: h l a day, typed time, ↵ keeps the length; the card moves day and time; u undoes
  await open(); await sp('c'); s = await st(); const lunch0 = await card('Lunch with Sam');
  await TC(); s = await st(); const t0 = s.tc && s.tc.wk && s.tc.day === 0 && s.tc.t === 720;
  await P('l'); await P('l'); await T('1600'); await P('Enter'); await W(); s = await st(); const t1 = s.tc && s.tc.st === 'end' && s.tc.s === 960 && s.tc.e === 1020 && s.tc.day === 2;
  await P('Enter'); await W(); let l1 = await card('Lunch with Sam'); s = await st();
  const t2 = !s.tc && l1.plan === 2 && l1.time === 960 && l1.end === 1020 && s.wk.d === 2 && s.cur === l1.id;   // 16:00–17:00 ends where the 17:00 block starts: its own block, and the cursor is on it
  const ldrawn = (await placed()); 
  await P('u'); await W(); let l2 = await card('Lunch with Sam');
  s = await st(); const t3 = l2.plan === 0 && l2.time === 720 && l2.end === 780 && s.mode === 'week' && s.wk.d === 0 && s.cur === l2.id;   // the cursor follows it back
  // j k in the cursor are 15 min; a typed length
  await TC(); await P('j'); await P('j'); await P('Enter'); await T('45'); await P('Enter'); await W(); let l3 = await card('Lunch with Sam');
  const t4 = l3.plan === 0 && l3.time === 750 && l3.end === 795;
  out.info.slotKeys = {t0, t1, t2, t3, t4, l1, l2, l3, afterDropOk: !ldrawn.bad.length};
  out.ok.slotByKeys = t0 && t1 && t2 && t3 && t4 && !ldrawn.bad.length;

  // ⌫ in the week's cursor clears the time and keeps the day; Esc at the end stage steps back to the start
  await open(); await sp('c'); await P('l'); await TC(); await P('Enter'); await W(); s = await st(); const bs0 = s.tc && s.tc.st === 'end'; await P('Escape'); await W(); s = await st(); const bs1 = s.tc && s.tc.st === 'start';
  await P('Backspace'); await W(); const q0 = await card('Quarterly plan draft'); s = await st(); await P('u'); await W(); const q1 = await card('Quarterly plan draft');
  out.info.bs = {bs0, bs1, q0, q1}; out.ok.backspaceKeepsDay = bs0 && bs1 && q0.plan === 1 && q0.time == null && s.mode === 'week' && !s.tc && q1.time === 840;
  // m @1100 from Priority: the card takes a time and leaves Priority, as Space t on Today does; u puts it back
  await open(); const tax0 = await card('Tax form'); await P('m'); await W(); await page.keyboard.type('@1100'); await P('Enter'); await W(); const tax1 = await card('Tax form');
  await P('u'); await W(); const tax2 = await card('Tax form'); out.info.tax = {tax0, tax1, tax2};
  out.ok.mcFromPriority = tax0.place === 'desk' && tax1.place === 'drawer' && tax1.plan === 0 && tax1.time === 660 && tax1.end === 675 && tax2.place === 'desk' && tax2.time == null;
  // 5 · m +3 @1030: pick a card in a place, put it on the week (Thursday 10:30 for 15 min)
  await open(); await sp('1'); await W(200);
  const pickId = await ev(() => O.current()); const pick0 = await ev(id => { const c = O.S.cards.find(c => c.id === id); return {t: c.t, plan: c.plan, time: c.time}; }, pickId);
  await P('m'); await W(); await page.keyboard.type('+3 @1030'); await P('Enter'); await W(); const m0 = true;   /* m +3 @1030 (m c retired): Thursday 10:30 */ const pick1 = await ev(id => { const c = O.S.cards.find(c => c.id === id); return {plan: c.plan, time: c.time, end: c.end}; }, pickId);
  out.info.mc = {pick0, pick1, m0}; out.ok.mcPicks = m0 && pick1.plan === 3 && pick1.time === 630 && pick1.end === 645;
  await P('u'); await W(); const pick2 = await ev(id => { const c = O.S.cards.find(c => c.id === id); return {plan: c.plan, time: c.time}; }, pickId);
  out.ok.mcUndo = pick2.plan === pick0.plan && pick2.time === pick0.time;

  // 6 · mouse: drag Farmers market (Sun 10:00–11:00) onto Sat 14:00; the length stays; u undoes. A drop on the same day keeps the date
  await open(); await sp('c');
  const fm0 = await card('Farmers market');
  const pt = (d, t) => ev(([d, t]) => { const R = O.wkRange(O.wkBlocks()), st = document.querySelector('#stage').getBoundingClientRect(), s = O.S.s, G = O.WK(); return [st.left + (O.wkX(d) + G.CW / 2) * s, st.top + (O.wkY(t, R) + 6) * s]; }, [d, t]);
  const from = await pt(6, 600), to = await pt(5, 840);   // held 6 px into the block's top: the block keeps that hold, so it lands at 14:00
  await page.mouse.move(...from); await page.mouse.down(); await page.mouse.move(from[0], from[1] + 12, {steps: 3}); await page.mouse.move(...to, {steps: 8}); await W(60);
  const ghost = await ev(() => { const g = document.querySelector('#layer .wkghost'); return g && g.textContent; });
  await page.mouse.up(); await W(150);
  const fm1 = await card('Farmers market'); pl = await placed();
  await page.screenshot({path: `/tmp/otests/res/o13-week-drop-${bn}.png`});
  out.info.drag = {fm0, fm1, ghost, bad: pl.bad};
  out.ok.dragSetsDateTime = fm1.plan === 5 && fm1.time === 840 && fm1.end === 900 && ghost === '14:00–15:00' && !pl.bad.length;
  await P('u'); await W(); const fm2 = await card('Farmers market'); out.ok.dragUndo = fm2.plan === 6 && fm2.time === 600 && fm2.end === 660;
  const a = await pt(6, 600), b = await pt(6, 720); await page.mouse.move(...a); await page.mouse.down(); await page.mouse.move(a[0], a[1] + 12, {steps: 3}); await page.mouse.move(...b, {steps: 6}); await page.mouse.up(); await W(150);
  const fm3 = await card('Farmers market'); out.ok.dragSameDay = fm3.plan === 6 && fm3.time === 720 && fm3.end === 780;
  // a click focuses a block; a second click fans it
  await P('u'); await W(); const c2 = await pt(2, 1030); await page.mouse.click(...c2); await W(); s = await st(); const cl1 = s.wk.d === 2 && s.wk.fan == null; await page.mouse.click(...c2); await W(); s = await st();
  out.ok.clickFocusThenFan = cl1 && s.wk.fan != null;

  // 7 · m0–7 still moves the focused card from the week
  await open(); await sp('c'); await P('l'); await T('m6'); await W(); const su = await card('Quarterly plan draft'); out.info.m6 = su;
  out.ok.mMoves = su.plan === 7 && su.time == null && (await st()).mode === 'week';   // Later (the day after the week), and out of the week
  await P('u'); await W(); const su2 = await card('Quarterly plan draft'); s = await st(); out.ok.mUndo = su2.plan === 1 && su2.time === 840 && s.cur === su2.id;

  // 7b · CTRL-A lengthens the cursor block; Space n lands a new card on the cursor's day, after its block, so it shows in the week (never a reference)
  await open(); await sp('c'); await P('l'); await P('Control+a'); await W(); const qa = await card('Quarterly plan draft'); await P('u'); await W(); const qb = await card('Quarterly plan draft');
  out.ok.ctrlA = qa.end === 915 && qb.end === 900;
  await P('o'); await W(200); const nc = await ev(() => { const c = O.S.cards.find(c => c.id === O.S.ed?.id); return c && {plan: c.plan, time: c.time, end: c.end, isRef: c.isRef}; }); out.info.newCard = nc;
  out.ok.newCardOnWeek = !!nc && nc.plan === 1 && nc.time === 900 && nc.end === 915 && !nc.isRef;
  await P('Escape'); await W(250); out.ok.newCardShows = await ev(() => O.S.mode === 'week' && [...document.querySelectorAll('#layer .wb')].some(e => e.dataset.ids.split(' ').includes(O.S.wk.last)));
  // 8 · the week's key in the View control (the owner, 22 Nov 2026): Dial · Timeline · Week c at the top right of a day. c is a letter-only key that lights while Space waits;
  // Week is a 24 px target that opens the week; the Today tile keeps one cap, its 1, and no longer carries the week
  await open(); await ev(() => { O.go('today'); O.render(); }); await W(300); const cap = await ev(() => { const v = document.querySelector('#layer .dview'), w = v && v.querySelector('[data-dview="week"]'), c = v && v.querySelector('.kk.wki'), t = document.querySelector('#bar .dk-today'), R = e => e.getBoundingClientRect(); if(!w || !c) return null;
    const a = R(w); return {label: w.textContent, text: c.textContent, keyLead: c.classList.contains('ld'), target: [a.width, a.height], rect: [a.left, a.top, a.width, a.height], tile: t.querySelector('.dks').textContent, tileCaps: [...t.querySelectorAll('.kk')].map(e => e.textContent).join(' ')}; });
  out.info.cap = cap; out.ok.cCap = !!cap && cap.label === 'Week' && cap.text === 'c' && cap.keyLead && cap.target[1] >= 23.95 && cap.target[0] >= 23.95 && !/Week/.test(cap.tile) && cap.tileCaps === '1';
  await P('Space'); await W(450); { const lt = await ev(() => { const c = document.querySelector('#layer .dview .kk.wki'), v = document.querySelector('#layer .dview .kk:not(.wki)'), one = document.querySelector('#bar .dk-today .dkc > .kk'); if(!c || !v) return {missing: [!!c, !!v], html: (document.querySelector('#layer .dview') || {}).outerHTML || 'no dview', mode: O.S.mode}; return {vQuiet: getComputedStyle(v).backgroundColor !== getComputedStyle(one).backgroundColor, lit: getComputedStyle(c).backgroundColor === getComputedStyle(one).backgroundColor, lead: document.querySelector('#bar').classList.contains('lead')}; }); out.info.lights = lt; out.ok.cLightsWithSpace = !!lt.lit && lt.vQuiet && lt.lead;   /* v works without Space, so it stays quiet */ } await P('Escape'); await W(200);
  await page.mouse.click(cap.rect[0] + cap.rect[2] / 2, cap.rect[1] + cap.rect[3] / 2); await W(250); const cp1 = (await st()).mode; await P('Escape'); await W(250); const cp2 = (await st()).mode;
  out.ok.cCapPress = cp1 === 'week' && cp2 !== 'week'; out.info.cCapPress = [cp1, cp2];
  out.ok.helpLists = await ev(() => O.KEYMAP.some(r => r.ld && r.k === 'Space c') && O.KEYMAP.some(r => r.k === 'fri · +3 · dec 20'));   // Space c, and m's words for a day

  // 9 · sizes: text ≥ 11 px and targets ≥ 24 px as drawn, the grid clear of the bar and on screen, at four widths
  out.info.sizes = {}; let sizeOk = true;
  for(const [w, h] of [[1024, 768], [1440, 900], [1512, 982], [2560, 1440]]){ await page.setViewportSize({width: w, height: h}); await open(); await sp('c'); await P('l'); await P('l'); await P('Enter'); await W(150);
    const r = await ev(() => { const bad = [], R = e => e.getBoundingClientRect(), bar = R(document.querySelector('#bar')).top;
      document.querySelectorAll('#layer .wb .wbt, #layer .wb .wbn, #layer .wkday, #layer .wkhl, #layer .wkhead span, #layer .wfc .wbt, #layer .wfc .wbn, #layer .wkoff').forEach(e => { const fs = parseFloat(getComputedStyle(e).fontSize) * O.S.s; if(fs < 10.95) bad.push('text ' + e.className + ' ' + fs.toFixed(1)); });
      document.querySelectorAll('#layer .wb, #layer .wkday, #layer .wfc').forEach(e => { const r = R(e); if(r.height < 23.95 || r.width < 23.95) bad.push('target ' + e.className + ' ' + r.width.toFixed(1) + 'x' + r.height.toFixed(1)); });
      document.querySelectorAll('#layer .wb, #layer .wkday, #layer .wfc, #layer .wkhl').forEach(e => { const r = R(e); if(r.bottom > bar - 2 || r.left < 0 || r.right > innerWidth || r.top < 0) bad.push('off ' + e.className + ' ' + e.textContent.slice(0, 20)); });
      return {bad, s: O.S.s}; });
    out.info.sizes[w] = r; if(r.bad.length) sizeOk = false; }
  out.ok.sizes = sizeOk; await page.setViewportSize({width: 1512, height: 982});

  // 9b · t91u: a card opened from the week never shows its plan line in the body; its day and time show in its field. Every timed card in the window, after a drop, after Space t and on a new card
  await open(); await sp('c'); await P('l'); await TC(); await P('l'); await T('1100'); await P('Enter'); await P('Enter'); await W();   // Space t: Quarterly plan draft to Wed 11:00
  await P('o'); await W(250); await T('Ring the garage'); await P('Escape'); await W(150); await P('Escape'); await W(250);   // a new card on the week
  const fm = await pt(6, 600), fmTo = await pt(4, 900); await page.mouse.move(...fm); await page.mouse.down(); await page.mouse.move(fm[0], fm[1] + 12, {steps: 3}); await page.mouse.move(...fmTo, {steps: 6}); await page.mouse.up(); await W(200);   // a drop
  const bodies = await ev(async () => { const a = O.S.day, ids = O.S.cards.filter(c => (c.place === 'drawer' || c.place === 'desk') && !c.isRef && c.arch == null && c.plan != null && c.time != null && c.plan >= a && c.plan <= a + 6).map(c => c.id), bad = [];
    for(const id of ids){ O.openEditor(id, false, {ins: true}); await new Promise(r => setTimeout(r, 30)); const c = O.S.cards.find(x => x.id === id), body = document.querySelector('#ed-notes').value, field = document.querySelector('#ed .foot .where')?.textContent || '';
      const want = (Math.floor(c.time / 60)) + ':' + String(c.time % 60).padStart(2, '0');
      if(/^\s*(plan(ned)?|fixed|cal|appt)\s+\S+\s+\d/im.test(body)) bad.push(c.t + ': body ' + JSON.stringify(body)); if(!field.includes(want)) bad.push(c.t + ': field ' + field);
      document.querySelector('#ed-notes').value = body + 'x'; document.querySelector('#ed-notes').dispatchEvent(new Event('input', {bubbles: true}));   // typing keeps the plan
      const c2 = O.S.cards.find(x => x.id === id); if(c2.plan !== c.plan || c2.time !== c.time) bad.push(c.t + ': typing lost the plan');
      document.querySelector('#ed-notes').value = body; document.querySelector('#ed-notes').dispatchEvent(new Event('input', {bubbles: true})); O.closeEditor ? O.closeEditor() : null; await new Promise(r => setTimeout(r, 20));
      if(O.S.ed){ document.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true})); } }
    return {n: ids.length, bad}; });
  out.info.bodies = bodies; out.ok.bodyNeverShowsPlan = bodies.n >= 10 && !bodies.bad.length;
  // 10 · ?stress: the same invariant, and the open time (keydown to layout, median of 5) and a j inside
  await page.goto(BASE + '?stress&now=2026-11-16T08:10'); await W(800);
  await ev(() => { window.__T = []; addEventListener('keydown', e => { window.__t0 = performance.now(); }, true); addEventListener('keydown', e => { document.body.offsetHeight; window.__T.push([e.key, +(performance.now() - window.__t0).toFixed(2)]); }); });
  const last = () => ev(() => window.__T.at(-1)[1]), med = a => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
  const op = [], jj = [];
  for(let i = 0; i < 6; i++){ await P('Space'); await W(60); await P('c'); op.push(await last()); await W(200); await P('j'); jj.push(await last()); await W(120); await P('l'); jj.push(await last()); await W(120); await P('Escape'); await W(250); }
  await sp('c'); const ps = await placed();
  out.info.stress = {cards: await ev(() => O.S.cards.length), open: op, openMedian: med(op.slice(1)), openFirst: op[0], move: med(jj), want: ps.want, els: ps.els, hidden: ps.hidden, off: ps.off, bad: ps.bad.slice(0, 5)};
  out.ok.stressOnce = !ps.bad.length && !ps.extra && !ps.refs && ps.offOk;
  out.ok.stressMoveFast = med(jj) < 16;   // a step in the week under one frame
  out.errs = errs; out.failed = Object.entries(out.ok).filter(([, v]) => v !== true).map(([k]) => k); out.pass = !out.failed.length && !errs.length; return out; }
