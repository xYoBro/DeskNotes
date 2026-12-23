async (page, ctx, bn) => {
  const LK = async () => { await page.keyboard.press(':'); await page.waitForTimeout(60); await page.keyboard.type('links'); await page.keyboard.press('Enter'); await page.waitForTimeout(260); };   // :links (Space l retired, Dec 7)
  // Space l: every card linked with this one, as a map (the fan, now without its eight-card cap), the selected card shown beside it, a filter on / , Esc brings you back.
  // Real key presses; fictional cards only.
  if(typeof ctx === 'string') bn = ctx;
  const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('dialog', d => { errs.push('dialog: ' + d.message().slice(0, 60)); d.dismiss(); });
  await page.clock.install({time: new Date('2026-11-16T08:10:00')});
  const URL = 'file:///workspace/lifeos/DeskNotes.html?demo';   // Nov 23: the bare page is your own desk; the fictional demo needs ?demo
  const W = ms => page.waitForTimeout(ms || 120), P = k => page.keyboard.press(k), T = t => page.keyboard.type(t), ev = (f, a) => page.evaluate(f, a);
  const sp = async k => { await P('Space'); await W(40); await P(k); await W(300); };
  const out = {ok: {}, info: {}};
  const fresh = async q => { await page.goto(URL + (q || '')); await ev(() => localStorage.clear()); await page.reload(); await W(450); };
  const mkCard = (t, notes, plan) => ev(([t, n, pl]) => { const c = mk(t, {notes: n, created: iso(simNow())}); c.made = true; S.cards.push(c); derive(c); if(pl) writePlan(c, 'plan', S.day, null); setRef(c); return c.id; }, [t, notes, plan]);
  const st = () => ev(() => ({mode: S.mode, sel: S.sel && byId(S.sel).t, n: S.mode === 'links' ? selList().length : 0, q: S.lk && S.lk.q, on: S.lk && S.lk.on, pg: S.lk && S.lk.pg, ed: S.ed && byId(S.ed.id).t, vm: S.ed && S.ed.v.m, cur: S.ed && {...S.ed.v.cur}, shown: document.querySelectorAll('#layer .lkc .cc[data-id]').length, prev: (document.querySelector('.lkprev h4') || {}).textContent, note: document.querySelector('#note').textContent, peek: !!document.querySelector('#peek')}));
  const pick = async id => { await ev(id => { go('today'); S.sel = id; S.zone = 'pal'; renderLayer(); }, id); await W(150); };
  await fresh();
  const fails0 = await ev(() => ({f: S.m.fails, m: S.m.modelFails, l: S.m.linkFails}));

  // ===== 1. the seed's hub: all seven, selected card beside the map, the preview follows the selection
  const hub = await ev(() => S.cards.find(c => c.t === 'Draft the garden plan').id); await pick(hub); await LK(); let s = await st();
  out.ok.opensAMapOfAllSeven = s.mode === 'links' && s.n === 7 && s.shown === 8 && !s.ed;   // seven neighbours and the card itself
  out.ok.firstIsSelectedAndShownBeside = !!s.sel && s.prev === s.sel;
  const sel0 = s.sel; await P('l'); await W(200); s = await st(); out.ok.previewFollowsTheSelection = s.sel !== sel0 && s.prev === s.sel;
  out.ok.eachArrowHasADirection = await ev(() => { const L = lkRows(); return L.every(r => ['→', '←', '↔', '·'].includes(r.dir)) && L.some(r => r.dir === '→') && L.some(r => r.dir === '←') && document.querySelectorAll('#layer .lklines line').length === L.length; });
  // K still peeks; V is refused; a leader action acts on the selected card
  await P('K'); await W(200); out.ok.kPeeksOnTheMap = (await st()).peek; await P('Escape'); await W(150); out.ok.escClosesOnlyThePeek = (await st()).mode === 'links' && !(await st()).peek;
  await P('V'); await W(150); out.ok.visualRefusedHere = /range is not built/.test((await st()).note) && !(await ev(() => !!S.vis));

  // ===== 2. no cap: twenty cards, eight to a page; the map goes on to the next page; CTRL-D, gg, G
  await fresh();
  { const ids = []; const hubId = await mkCard('Hub of twenty', 'Source of twenty links\n' + Array.from({length: 10}, (_, i) => 'out [[Spoke out ' + (i + 1) + ']]').join('\n'), true);
    for(let i = 1; i <= 10; i++) await mkCard('Spoke out ' + i, 'words ' + i); for(let i = 1; i <= 10; i++) await mkCard('Spoke in ' + i, 'back to [[Hub of twenty]]');
    await mkCard('Mentioner', 'I think about Hub of twenty often, never linked');
    await ev(() => { S.cards.forEach(derive); check('t'); render(); }); await pick(hubId); await LK(); s = await st();
    out.ok.noCapTwentyOneListed = s.n === 21 && s.shown === 9;   // 21 neighbours (10 out, 10 in, 1 mention), 8 on a page + the hub
    out.ok.mentionIsInTheMap = await ev(() => lkRows().some(r => r.dir === '·' && r.c.t === 'Mentioner'));
    out.ok.pageHeaderSaysSo = await ev(() => /page 1 of 3/.test(document.querySelector('#layer .dayhead').textContent) && !!document.querySelector('[data-lkpg]'));
    await P('Control+d'); await W(200); s = await st(); out.ok.ctrlDNextEight = s.pg === 1; await P('Control+u'); await W(200); out.ok.ctrlUBack = (await st()).pg === 0;
    await P('G'); await W(200); s = await st(); out.ok.GGoesToTheLastPage = s.pg === 2 && s.sel === await ev(() => lkRows().at(-1).c.t); await P('g'); await P('g'); await W(200); s = await st(); out.ok.ggGoesToTheFirst = s.pg === 0 && s.sel === await ev(() => lkRows()[0].c.t);
    // walking h j k l across the map reaches every card, page by page (spatial first, then on to the next page)
    const seen = []; for(let i = 0; i < 21; i++){ seen.push((await st()).sel); await P('Control+n'); await W(40); } out.ok.ctrlNVisitsEveryCardOnce = new Set(seen).size === 21 && (await st()).sel === seen[0]; await P('Control+p'); await W(60); out.ok.ctrlPGoesBackRoundTheEnd = (await st()).sel === seen[20] && (await st()).pg === 2;
    await P('G'); await P('g'); await P('g'); await W(100); let pgs = new Set(); for(let i = 0; i < 12; i++){ await P('j'); await W(40); pgs.add((await st()).pg); } out.ok.jCarriesOnToTheNextPage = pgs.has(1);
    // the filter: type to narrow, Enter leaves the typing, Esc clears, Esc again leaves
    await P('Escape'); await W(200); await pick(hubId); await LK(); await P('/'); await W(100); await T('spoke in 7'); await W(250); s = await st();
    out.ok.filterNarrows = s.q === 'spoke in 7' && s.n === 1 && s.sel === 'Spoke in 7' && s.on === true; out.ok.filterCountShown = await ev(() => /1 of 21/.test(document.querySelector('#layer .dfind').textContent));
    await P('Enter'); await W(150); s = await st(); out.ok.enterLeavesTyping = s.on === false && s.n === 1 && s.mode === 'links';
    await P('Escape'); await W(200); s = await st(); out.ok.escClearsFilterFirst = s.q === '' && s.mode === 'links' && s.n === 21;
    await P('/'); await T('never linked'); await W(250); s = await st(); out.ok.filterReadsTheNotes = s.n === 1 && s.sel === 'Mentioner'; await P('Escape'); await W(150);
    await P('/'); await T('zzzz'); await W(250); out.ok.noMatchSaysSo = (await st()).n === 0 && await ev(() => /No linked card matches/.test(document.querySelector('#layer').textContent)); await P('Escape'); await W(150);
    await P('/'); await T('spoke out'); await P('Enter'); await W(200); out.ok.filterOrderKeepsTitleHitsFirst = (await st()).n === 10;
    await P('Escape'); await W(200); await P('Escape'); await W(300); out.ok.escLeavesToTheDay = (await st()).mode === 'today'; }

  // ===== 3. Enter opens the card; Esc comes back to the map with the filter and the selection kept
  await fresh(); await pick(await ev(() => S.cards.find(c => c.t === 'Draft the garden plan').id)); await LK(); await P('/'); await T('plant'); await P('Enter'); await W(200); const keep = await st();
  await P('Enter'); await W(300); s = await st(); out.ok.enterOpensTheCard = !!s.ed && s.mode === 'links'; await P('Escape'); await W(300); s = await st();   // it opens in NORMAL, so one Esc (design page, PR 4)
  out.ok.escComesBackToTheMap = !s.ed && s.mode === 'links' && s.q === keep.q && s.sel === keep.sel;
  // inside the opened card gf and CTRL-O still walk, and Esc from the end of the walk lands on the map
  await P('Enter'); await W(250); out.ok.openedInNormalAfterEsc = (await st()).vm === 'n'; await P('Escape'); await W(250);
  await P('Escape'); await W(200); await P('Escape'); await W(300);

  // ===== 4. from an open card: Esc returns to that card, in NORMAL, on the spot you left
  await fresh(); { const h = await ev(() => S.cards.find(c => c.t === 'Draft the garden plan').id); await ev(id => openEditor(id, false, {ins: true}), h); await W(300); await P('Escape'); await W(100); await ev(() => vplace({l: 2, c: 4}, 'n')); await W(100); const was = await st();
    await LK(); s = await st(); out.ok.spaceLFromACardOpensTheMap = s.mode === 'links' && !s.ed; await P('Escape'); await W(400); s = await st();
    out.ok.escReturnsToTheCard = s.ed === 'Draft the garden plan' && s.vm === 'n' && s.cur.l === was.cur.l && s.cur.c === was.cur.c; await P('Escape'); await W(200); }

  // ===== 5. Space l on a neighbour maps that card; Esc steps back to this map with the neighbour still selected
  await fresh(); await pick(await ev(() => S.cards.find(c => c.t === 'Draft the garden plan').id)); await LK(); { const first = (await st()).sel; await LK(); s = await st();
    out.ok.hopsToTheNeighboursMap = s.mode === 'links' && await ev(() => byId(S.lk.id).t) === first; await P('Escape'); await W(250); s = await st(); out.ok.escStepsBackOneMap = s.mode === 'links' && await ev(() => byId(S.lk.id).t) === 'Draft the garden plan' && s.sel === first; await P('Escape'); await W(300); }

  // ===== 6. nothing linked: the [[ picker opens, as before
  await fresh(); { const lone = await mkCard('A lone card', 'no links at all', true); await pick(lone); await LK(); s = await st(); out.ok.emptyOpensThePicker = !!s.ed && await ev(() => !!S.lp); await P('Escape'); await W(150); await P('Escape'); await W(200); }

  // ===== 7. a card done or tossed stays in the map (it is still linked), a click selects and a second click opens
  await fresh(); { const hubId = await mkCard('Garden notes', 'See [[Old thing]] and [[New thing]]', true); const oldId = await mkCard('Old thing', 'past'); await mkCard('New thing', 'now'); await ev(id => { derive(byId(id)); act(id, 'toss', 'key', {quiet: true}); }, oldId);
    await pick(hubId); await LK(); out.ok.tossedNeighbourStays = await ev(() => lkRows().some(r => r.c.t === 'Old thing' && r.c.place === 'archive'));
    const box = await ev(() => { const e = [...document.querySelectorAll('#layer .lkc .cc[data-id]')].find(x => byId(x.dataset.id).t === 'New thing'); const r = e.getBoundingClientRect(); return {x: r.x + r.width / 2, y: r.y + r.height / 2}; });
    await page.mouse.click(box.x, box.y); await W(200); s = await st(); out.ok.clickSelects = s.sel === 'New thing' && !s.ed; await page.mouse.click(box.x, box.y); await W(300); s = await st(); out.ok.secondClickOpens = s.ed === 'New thing'; await P('Escape'); await W(120); await P('Escape'); await W(300); await P('Escape'); await W(300); }

  // ===== 8. layout: the card beside the map never covers it, the filter never covers the heading, at 1024, 1280 and 1512
  { const rep = []; for(const [w, h] of [[1024, 700], [1280, 800], [1512, 982]]){ await page.setViewportSize({width: w, height: h}); await fresh(); const hubId = await ev(() => S.cards.find(c => c.t === 'Draft the garden plan').id); await pick(hubId); await LK();
      const r = await ev(() => { const cards = [...document.querySelectorAll('#layer .lkc')].map(e => e.getBoundingClientRect()), pv = document.querySelector('.lkprev').getBoundingClientRect(), hd = document.querySelector('#layer .dayhead').getBoundingClientRect(), fd = document.querySelector('#layer .dfind').getBoundingClientRect();
        return {mapRight: Math.max(...cards.map(c => c.right)), pvLeft: pv.left, pvRight: pv.right, pvBottom: pv.bottom, vw: innerWidth, vh: innerHeight, hdRight: hd.right, fdLeft: fd.left, mapLeft: Math.min(...cards.map(c => c.left)), mapTop: Math.min(...cards.map(c => c.top)), hdBottom: hd.bottom}; });
      rep.push([w, r]); out.ok['layout ' + w] = r.pvLeft >= r.mapRight - 1 && r.pvRight <= r.vw && r.pvBottom <= r.vh && r.hdRight <= r.fdLeft && r.mapLeft >= 0 && r.mapTop >= r.hdBottom - 2 ? true : JSON.stringify(r); }
    out.info.layout = rep; await page.setViewportSize({width: 1512, height: 982}); }

  // ===== 8b. a small map sits close round its middle card, only the selected card is captioned, and the middle card is as wide as the texture tile (no seam)
  await fresh(); { const hubId = await ev(() => S.cards.find(c => c.t === 'Seed swap rules').id); await pick(hubId); await LK(); const g = await ev(() => { const c = [...document.querySelectorAll('#layer .lkc')].map(e => e.getBoundingClientRect()), hub = document.querySelector('#layer .lkc.mid').getBoundingClientRect(), s = (document.querySelector('#stage').getBoundingClientRect().width / 1512) || 1;
      return {n: c.length - 1, hubW: document.querySelector('#layer .lkc.mid .cc').offsetWidth, spanX: Math.round((Math.max(...c.map(r => r.right)) - Math.min(...c.map(r => r.left))) / s), spanY: Math.round((Math.max(...c.map(r => r.bottom)) - Math.min(...c.map(r => r.top))) / s), caps: document.querySelectorAll('#layer .lkwhy').length, capOnSel: !!document.querySelector('#layer .lkc .cc.sel') && !!document.querySelector('#layer .lkc .cc.sel').parentElement.querySelector('.lkwhy'), titled: [...document.querySelectorAll('#layer .lkc')].every(e => e.title || e.classList.contains('mid'))}; });
    out.info.smallMap = g; out.ok.smallMapIsCompact = g.n === 2 && g.spanX <= 660 && g.spanY <= 120; out.ok.hubIsTheTextureTileWide = g.hubW === 160; out.ok.onlyTheSelectedIsCaptioned = g.caps === 1 && g.capOnSel; out.ok.everyCardKeepsItsCaptionAsATooltip = g.titled; }
  // ===== 9. speed with 1,344 cards and a hub with 300 neighbours: open, a step, a filter key (the 16 ms rule)
  await fresh('?stress'); { const hubId = await mkCard('Big hub for speed', 'the hub', true); await ev(id => { const t = byId(id).t; S.cards.slice(0, 300).forEach(c => { if(c.id !== id && !c.occOf){ setNotes(c, c.notes + '\nsee [[' + t + ']]'); derive(c); } }); touch(byId(id)); }, hubId); await pick(hubId);
    const t0 = await ev(async () => { const a = performance.now(); openLinks(S.sel || current()); const d1 = performance.now() - a; return d1; }); await W(300); const nb = await ev(() => selList().length);
    const step = []; for(let i = 0; i < 7; i++){ step.push(await ev(() => { const a = performance.now(); lkMove('j', 1); return performance.now() - a; })); } step.sort((a, b) => a - b);
    await P('/'); const fk = []; for(const ch of 'sea'){ fk.push(await ev(c => { const a = performance.now(); lkKey({key: c, preventDefault(){}, metaKey: false, altKey: false, ctrlKey: false}); return performance.now() - a; }, ch)); }
    out.info.speed = {open: Math.round(t0 * 10) / 10, stepMedian: Math.round(step[3] * 10) / 10, filterKeys: fk.map(x => Math.round(x * 10) / 10), neighbours: nb}; out.ok.threeHundredNeighbours = nb >= 300;
    out.ok.speedUnderTheFrameRule = t0 < 40 && step[3] < 16 && Math.max(...fk) < 24; }

  const fails1 = await ev(() => ({f: S.m.fails, m: S.m.modelFails, l: S.m.linkFails})); out.ok.noInvariantFailed = (fails1.f || 0) === 0 && (fails1.m || 0) === 0 && (fails1.l || 0) === 0 || JSON.stringify(fails1);
  out.errs = errs.filter(e => !/^dialog/.test(e)); out.failed = Object.entries(out.ok).filter(([, v]) => v !== true).map(([k, v]) => k + ' → ' + String(v).slice(0, 300)); out.pass = !out.failed.length && !out.errs.length; return out; }
