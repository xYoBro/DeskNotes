async (page, ctx, bn) => {
  // t93u: Space v turns any day place (Today, Tomorrow, the three day tiles) between the dial and the timeline. Each day keeps its choice (also across a reload).
  // Per day: the dial shows exactly the day's cards (blocks = the timeline's timed rows = the week's column; palette = the no-time rows), the now mark only on Today,
  // the same positions on every day, Space t / drag / undo on a later day, Esc one layer at a time, sizes at 1024/1440/1512/2560, and the switch time at ?stress
  if(typeof ctx === 'string') bn = ctx;
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.clock.install({time: new Date('2026-11-16T08:10:00')});
  const BASE = 'file:///workspace/lifeos/DeskNotes.html', NAV = BASE + '?seed=navsim&now=2026-11-16T08:10';
  const W = ms => page.waitForTimeout(ms || 90), P = k => page.keyboard.press(k), T = t => page.keyboard.type(t), ev = (f, a) => page.evaluate(f, a);
  const open = async (u, keep) => { await page.goto(u || NAV); if(!keep){ await ev(() => localStorage.clear()); await page.reload(); } await W(500); };
  const sp = async k => { await P('Space'); await W(40); await P(k); await W(160); };
  const vt = async () => { await P('v'); await W(160); };   /* Dec 7: v alone turns a day (Space v retired) */
  const st = () => ev(() => ({mode: O.S.mode, dd: O.S.dd, here: O.here(), on: document.querySelector('#layer .dview button.on')?.dataset.dview || null, lit: [...document.querySelectorAll('#bar .pile.here')].map(e => e.dataset.g), tc: !!O.S.tc, spread: O.S.spread, ed: !!O.S.ed}));
  const card = t => ev(t => { const c = O.S.cards.find(c => c.t === t); return c && {id: c.id, plan: c.plan, time: c.time, end: c.end, place: c.place}; }, t);
  const out = {ok: {}, info: {}}, DAYS = [['1', 'today', 0], ['2', 'd1', 1], ['3', 'd2', 2], ['4', 'd3', 3], ['5', 'd4', 4]];
  await open();

  // 1 · the toggle on each day; defaults: Today dial, the others timeline; the place, the lit tile and the control follow
  const tg = [];
  for(const [k, g, o] of DAYS){ await sp(k); const a = await st(); await vt(); const b = await st(); await vt(); const c = await st();
    const want0 = o ? 'list' : 'dial', ok = (a.on === want0) && (b.on !== want0) && (c.on === want0) && [a, b, c].every(s => s.here === g && s.lit.includes(g)) && (b.on === 'dial' ? b.mode === 'today' && b.dd === o : b.mode === 'pile');
    tg.push({g, a: a.on, b: b.on, c: c.on, ok}); }
  out.info.toggle = tg; out.ok.toggleEachDay = tg.every(x => x.ok);
  // the control is clickable too, and Space v elsewhere changes nothing
  await sp('2'); await page.click('#layer .dview button[data-dview="dial"]'); await W(150); const ck1 = await st(); await page.click('#layer .dview button[data-dview="list"]'); await W(150); const ck2 = await st();
  out.ok.clickToggles = ck1.mode === 'today' && ck1.dd === 1 && ck2.mode === 'pile';
  const nd = []; for(const k of ['0', '6', '7']){ await sp(k); const a = await st(); await vt(); const b = await st(); nd.push(a.mode === b.mode && a.here === b.here); }
  out.ok.vOnlyOnDays = nd.every(Boolean);

  // 2 · memory: each day keeps its own choice, through other places, the week and a reload
  await sp('2'); await vt(); await sp('4'); await vt(); await sp('1'); await vt();   // Tomorrow dial, Thu dial, Today timeline
  const mem = async () => { const r = {}; for(const [k, g] of DAYS){ await sp(k); r[g] = (await st()).on; } return r; };
  const want = {today: 'list', d1: 'dial', d2: 'list', d3: 'dial', d4: 'list'};
  await sp('0'); await sp('c'); await P('Escape'); await W(200); const m1 = await mem();
  await open(NAV, true); const m2 = await mem();
  out.info.memory = {m1, m2}; out.ok.memory = JSON.stringify(m1) === JSON.stringify(want) && JSON.stringify(m2) === JSON.stringify(want);
  await open();

  // 3 · per day, the dial holds exactly what the timeline and the week hold; the now mark is on Today only; nothing moves between days
  const inv = []; let geo0 = null, geoSame = true;
  for(const [k, g, o] of DAYS){ await sp(k); if((await st()).on !== 'dial') await vt();
    const d = await ev(([g, o]) => { const S = O.S, ids = a => a.map(c => c.id).sort().join(' '), bl = O.blocks(), lo = O.loose();
      const marks = [...document.querySelectorAll('#layer .bmark[data-mk^="b:"]')].map(e => e.dataset.mk), inView = bl.filter(b => { const x = 720 + (b.t - S.view0 - 180) / 60 * 200; return x >= 60 && x <= 1360; }).length;
      const palN = document.querySelectorAll('#layer .pal .cc').length, palNone = !!document.querySelector('#layer .palnone');
      const R = e => e && e.getBoundingClientRect(), r = e => e ? [R(e).left, R(e).top, R(e).width].map(v => Math.round(v)).join(',') : null;
      const geo = {head: r(document.querySelector('#layer .dayhead')) && Math.round(R(document.querySelector('#layer .dayhead')).top), pal: Math.round(R(document.querySelector('#layer .pal, #layer .palnone')).top), arc: document.querySelector('#dial path.arc')?.getAttribute('d'), ctl: r(document.querySelector('#layer .dview'))};
      const now = !!document.querySelector('#dial .now');
      // the week's column for this day: its drawer cards in this day's place
      const wk = O.wkBlocks()[o].flatMap(b => b.cards).filter(c => c.place === 'drawer' && O.here && c.plan === S.day + o), wkHere = wk.filter(c => bl.some(b => b.cards.includes(c)) || true);
      const grp = S.cards.filter(c => c.place === 'drawer' && wk.includes(c));
      return {g, blocks: bl.length, marks: marks.length, inView, blockIds: ids(bl.flatMap(b => b.cards)), looseIds: ids(lo), palN, palNone, loose: lo.length, now, geo, wkIds: ids(grp.filter(c => O.timeOn(c, o) != null)), wkAll: grp.length, headTxt: document.querySelector('#layer .dayhead').firstChild.textContent}; }, [g, o]);
    await vt();   // the timeline of the same day
    const tl = await ev(() => { const rows = [...document.querySelectorAll('#layer .vrow')], tm = rows.filter(e => e.querySelector('.vd.on') && e.querySelector('.vt').textContent && e.querySelector('.vt').textContent !== 'No time');
      return {all: rows.map(e => e.dataset.id).sort().join(' '), timed: tm.map(e => e.dataset.id).sort().join(' '), n: rows.length}; });
    await vt();
    const all = [d.blockIds, d.looseIds].filter(Boolean).join(' ').split(' ').filter(Boolean).sort().join(' ');
    const ok = d.marks === d.inView && d.blockIds === tl.timed && all === tl.all && d.blockIds === d.wkIds && (d.loose ? d.palN === Math.min(d.loose, 8) && !d.palNone : d.palNone) && d.now === (o === 0);
    if(!geo0) geo0 = d.geo; else if(d.geo.head !== geo0.head || d.geo.pal !== geo0.pal || d.geo.arc !== geo0.arc || d.geo.ctl !== geo0.ctl) geoSame = false;
    inv.push({g, ok, blocks: d.blocks, marks: d.marks, inView: d.inView, loose: d.loose, tl: tl.n, now: d.now, wkAll: d.wkAll, head: d.headTxt}); }
  out.info.invariants = inv; out.ok.dialMatchesTimelineAndWeek = inv.every(x => x.ok); out.ok.nowOnlyToday = inv.every(x => x.now === (x.g === 'today'));
  out.ok.samePositions = geoSame; out.info.geo0 = geo0;
  // the control sits in the same spot in both views
  const ctl = []; for(const v of [0, 1]){ await sp('2'); if(v) await vt(); ctl.push(await ev(() => { const r = document.querySelector('#layer .dview').getBoundingClientRect(); return Math.round(r.right) + ',' + Math.round(r.top); })); if(v) await vt(); }
  out.ok.controlStill = ctl[0] === ctl[1]; out.info.ctl = ctl;

  // 4 · the dial keys on a later day: Space n, Space t (930 60 ↵: one phrase, one ↵), a drag onto the arc, a block end with +, u undoes; Space t from a timeline opens that day's dial and keeps the choice
  await open(); await sp('3'); await vt();   // Wed dial
  await P('o'); await W(250); await T('Ring the garage');   /* Dec 7: o makes a card */ await P('Escape'); await W(150); await P('Escape'); await W(250);
  const n0 = await card('Ring the garage'), s0 = await st(); out.info.newOnDay = {n0, s0};
  out.ok.newLandsOnDay = !!n0 && n0.plan === 2 && n0.time == null && s0.dd === 2 && s0.mode === 'today';
  await ev(id => { O.S.sel = id; O.S.zone = 'pal'; }, n0.id); await P('m'); await W(60); await T('@930 60m'); await P('Enter'); await W(250);   // Dec 7: m @, the start, a space, the length: 9:30–10:30
  const n1 = await card('Ring the garage'), s1 = await st(); out.info.spaceT = {n1, s1};
  out.ok.spaceTOnDay = n1.plan === 2 && n1.time === 570 && n1.end === 630 && s1.dd === 2 && !s1.tc;
  await P('u'); await W(150); const n2 = await card('Ring the garage'); out.ok.undoOnDay = n2.time == null && n2.plan === 2;
  // a drag from the palette to the arc at 10:00 on this day
  const drop = await ev(() => { const S = O.S, st = document.querySelector('#stage').getBoundingClientRect(), x = 720 + (600 - S.view0 - 180) / 60 * 200, el = document.querySelector('#layer .pal .cc'), r = el.getBoundingClientRect();
    return {from: [r.left + r.width / 2, r.top + r.height / 2], to: [st.left + x * S.s, st.top + 560 * S.s], v0: S.view0}; });
  await page.mouse.move(...drop.from); await page.mouse.down(); await page.mouse.move(drop.from[0], drop.from[1] + 14, {steps: 3}); await page.mouse.move(...drop.to, {steps: 8}); await page.mouse.up(); await W(250);
  if(await ev(() => !!O.S.ask)){ await P('Enter'); await W(150); }
  const n3 = await card('Ring the garage'); out.info.drag = {n3, drop}; out.ok.dragOnDay = n3.plan === 2 && n3.time != null && Math.abs(n3.time - 600) <= 15;
  // Space t from Thursday's timeline: Thursday's dial for this card; Thursday stays a timeline next time
  await sp('4'); const th = await ev(() => O.S.cards.find(c => O.timeOn(c, 3) != null || (c.place === 'drawer' && c.plan === O.S.day + 3))?.t); await P('j'); await W(100);
  const thSel = await ev(() => O.current()); await P('m'); await W(60); await T('@'); await P('Enter'); await W(200); const s4 = await st(); await P('Escape'); await W(150); await sp('1'); await sp('4'); const s5 = await st();
  out.info.timelineT = {th, thSel, s4, s5}; out.ok.spaceTFromTimeline = !!thSel && s4.mode === 'today' && s4.dd === 3 && s4.tc && s5.on === 'list';
  // Space T on a later day's dial gives times to that day's cards only
  out.ok.modelHeld = await ev(() => !(O.S.m.modelFails > 0));

  // 5 · Esc one layer at a time on a later day's dial: the time cursor, then a fan, then back to where you came from
  await open(); await sp('6'); await sp('2'); await vt();
  const e = []; await P('l'); await P('Enter'); await W(150); e.push(await st()); await P('Escape'); await W(150); e.push(await st());
  await ev(() => { const c = O.blocks()[0].cards[0]; O.tcOpen(c.id); }); await W(150); e.push(await st()); await P('Escape'); await W(150); e.push(await st()); await P('Escape'); await W(200); e.push(await st());
  out.info.esc = e; out.ok.escLayers = e[0].spread != null && e[1].spread == null && e[1].here === 'd1' && e[2].tc && !e[3].tc && e[3].here === 'd1' && e[4].here === 'later';

  // 6 · sizes at four widths: text ≥ 11 px, targets ≥ 24 px, the control on screen and clear of ?, the arc and its marks inside the stage, in both views
  out.info.sizes = {}; let sizeOk = true;
  for(const [w, h] of [[1024, 768], [1440, 900], [1512, 982], [2560, 1440]]){ await page.setViewportSize({width: w, height: h}); await open(); const all = [];
    for(const [k, v] of [['2', 1], ['2', 0], ['1', 0], ['3', 1]]){ await sp(k); if(v) await vt();
      all.push(...await ev(() => { const bad = [], R = e => e.getBoundingClientRect(), hb = R(document.querySelector('#helpbtn')), bar = R(document.querySelector('#bar')).top;
        document.querySelectorAll('#layer .dview button, #layer .dview .kk, #layer .palnone, #layer .dayhead, #layer .dayhead span, #layer .bmark, #layer .vrow .vt').forEach(e => { const fs = parseFloat(getComputedStyle(e).fontSize) * O.S.s; if(fs < 10.95) bad.push('text ' + e.className + ' ' + fs.toFixed(1)); });
        document.querySelectorAll('#layer .dview button').forEach(e => { const r = R(e); if(r.height < 23.95 || r.width < 23.95) bad.push('target ' + e.textContent + ' ' + r.width.toFixed(1) + 'x' + r.height.toFixed(1)); });
        const c = R(document.querySelector('#layer .dview')); if(c.right > innerWidth || c.top < 0 || (c.right > hb.left - 4 && c.top < hb.bottom + 4)) bad.push('control ' + [c.left, c.top, c.right].map(Math.round));
        const arc = document.querySelector('#dial path.arc'); if(arc && O.S.mode === 'today'){ const a = R(arc); if(a.left < 0 || a.right > innerWidth || a.bottom > bar) bad.push('arc ' + [a.left, a.right, a.bottom].map(Math.round)); }
        document.querySelectorAll('#layer .bmark').forEach(e => { const r = R(e); if(r.left < 0 || r.right > innerWidth || r.bottom > bar) bad.push('mark off ' + e.textContent.slice(0, 20)); });
        return bad.map(b => O.here() + ':' + O.S.mode + ' ' + b); })); if(v) await vt(); }
    out.info.sizes[w] = all; if(all.length) sizeOk = false; }
  out.ok.sizes = sizeOk; await page.setViewportSize({width: 1512, height: 982});

  // 7 · ?stress: v (keydown to layout) on Tomorrow, median of 6, both ways
  await page.goto(BASE + '?stress&now=2026-11-16T08:10'); await ev(() => localStorage.clear()); await page.reload(); await W(800);
  await ev(() => { window.__T = []; addEventListener('keydown', e => { window.__t0 = performance.now(); }, true); addEventListener('keydown', e => { document.body.offsetHeight; window.__T.push([e.key, +(performance.now() - window.__t0).toFixed(2)]); }); });
  const last = () => ev(() => window.__T.at(-1)[1]), med = a => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
  await sp('2'); const tv = [], go = [];
  for(let i = 0; i < 7; i++){ await P('v'); tv.push(await last()); await W(150); }
  for(let i = 0; i < 5; i++){ await P('Space'); await W(50); await P(String(1 + i % 5)); go.push(await last()); await W(150); }
  out.info.stress = {cards: await ev(() => O.S.cards.length), toggle: tv, toggleMedian: med(tv.slice(1)), go, goMedian: med(go)};
  out.ok.stressToggleFast = med(tv.slice(1)) < 16;
  // the dial's craft (straight rail), the same on every day: hour gridlines and half-hour ticks, a rail, every tick and gridline vertical, numerals and gap text ≥ 12 px at ≥ 4.5:1 on the paper, blocks as filled bands, now as a dot on Today only
  await open(); const craft = [];
  for(const [k, g] of [['1', 'today'], ['2', 'd1']]){ await sp(k); if((await st()).on !== 'dial') await vt(); await W(150);
    craft.push(await ev(g => { const D = document.querySelector('#dial'), L = c => { const m = c.match(/[\d.]+/g).map(Number); const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(m[0]) + .7152 * f(m[1]) + .0722 * f(m[2]); };
      const paper = L('rgb(239,233,221)'), hr = [...D.querySelectorAll('text.hr')], cr = e => { const l = L(getComputedStyle(e).fill); return (Math.max(l, paper) + .05) / (Math.min(l, paper) + .05); };
      const blk = D.querySelector('.blk'), tilt = [...D.querySelectorAll('.grid,.tick')].map(t => Math.abs(+t.getAttribute('x2') - +t.getAttribute('x1'))), gp = [...D.querySelectorAll('text.gap')];
      return {g, h: D.querySelectorAll('.grid').length, m: D.querySelectorAll('.tick').length, rail: !!D.querySelector('.rail'), tilted: tilt.some(v => v > .3),
        fs: Math.min(...hr.map(e => parseFloat(getComputedStyle(e).fontSize) * O.S.s), ...gp.map(e => parseFloat(getComputedStyle(e).fontSize) * O.S.s)), cr: Math.min(...hr.map(cr), ...gp.map(cr)), nowCr: D.querySelector('.nowlab') ? cr(D.querySelector('.nowlab')) : null,
        solid: blk ? getComputedStyle(blk).fill !== 'none' && parseFloat(blk.getAttribute('height')) >= 18 : null, dot: !!D.querySelector('.nowdot')}; }, g)); }
out.info.craft = craft;
  out.ok.dialCraft = craft.every(c => c.h >= 4 && c.m >= 4 && c.rail && !c.tilted && c.fs >= 11.95 && c.cr >= 4.5 && c.solid !== false) && craft[0].dot && craft[0].nowCr >= 4.5 && !craft[1].dot;
  // you can tell you are on the dial: after j from the cards the rail is ringed and says so; k or Esc to the cards removes it; the cards zone never shows it
  await open(); await sp('1'); const on0 = await ev(() => !!document.querySelector('#dial .rail.on')); await P('j'); await W(150);
  const on1 = await ev(() => ({ring: !!document.querySelector('#dial .rail.on'), pill: document.querySelector('#dial .onlab')?.textContent, w: parseFloat(getComputedStyle(document.querySelector('#dial .rail.on')).strokeWidth)}));
  await P('k'); await W(150); const on2 = await ev(() => !!document.querySelector('#dial .rail.on, #dial .onpill'));
  out.info.onDial = {on0, on1, on2}; out.ok.onDialIndicator = !on0 && on1.ring && on1.pill === 'On the dial' && on1.w >= 2 && !on2;
  out.errs = errs; out.failed = Object.entries(out.ok).filter(([, v]) => v !== true).map(([k]) => k); out.pass = !out.failed.length && !errs.length; return out; }
