async (page, ctx, bn) => {
  const TC = async () => { await page.keyboard.press('m'); await page.waitForTimeout(80); await page.keyboard.type('@'); await page.keyboard.press('Enter'); await page.waitForTimeout(80); };   // m @ ↵: the time cursor (Space t retired)
  // t98u, the gemini four: (1) bare u is undo everywhere, the card's action row included, Due on Space u only; (2) visual mode, V: a range of cards, one action and one undo for all;
  // (3) the card's first line is its title, a 32 px field stacked over the notes, one editing flow (t99u); (4) an empty Today: a calm finish, p pulls the top Priority card in. Sizes at four widths
  if(typeof ctx === 'string') bn = ctx;
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.clock.install({time: new Date('2026-11-16T08:10:00')});
  const BASE = 'file:///workspace/lifeos/DeskNotes.html', NAV = BASE + '?seed=navsim&now=2026-11-16T08:10';
  const W = ms => page.waitForTimeout(ms || 90), P = k => page.keyboard.press(k), T = t => page.keyboard.type(t), ev = (f, a) => page.evaluate(f, a);
  const open = async () => { await page.goto(NAV); await ev(() => localStorage.clear()); await page.reload(); await W(500); };
  const sp = async k => { await P('Space'); await W(40); await P(k); await W(180); };
  const cards = ids => ev(ids => ids.map(id => { const c = O.S.cards.find(c => c.id === id); return c && {id, place: c.place, arch: c.arch, someday: c.someday, plan: c.plan, time: c.time, end: c.end, due: c.due, g: O.group ? O.group(c) : null}; }), ids);
  const st = () => ev(() => ({mode: O.S.mode, here: O.here(), sel: O.S.sel, vis: O.visIds(), badge: document.querySelector('#vl .pend')?.textContent || '', marked: document.querySelectorAll('#layer .vsel').length, ed: !!O.S.ed, ask: !!O.S.ask, tc: !!O.S.tc}));
  const out = {ok: {}, info: {}};

  // 1 · u is undo: in a place, the week and the drawer; the card's row has Undo u and Due keeps a Space cap; in the card, u undoes its text
  await open(); await sp('6'); await P('j'); await W(); const id1 = (await st()).sel; await P('m'); await P('7'); await W(150); const u0 = (await cards([id1]))[0]; await P('u'); await W(150); const u1 = (await cards([id1]))[0];
  await sp('1'); await sp('c'); await P('Escape'); await W(150);
  const row = await ev(() => { const b = [...document.querySelectorAll('#ed .tools [data-ea]')].map(b => [b.dataset.ea, b.querySelector('i')?.textContent, b.querySelector('i')?.classList.contains('ld')]); return b; });
  await sp('6'); await P('j'); await T('i'); await W(300); const m0 = await ev(() => O.S.ed && O.S.ed.v.m); if(m0 !== 'i'){ await P('o'); await W(80); }
  await T('a new line'); await P('Escape'); await W(80); const tx1 = await ev(() => O.vbuf().join('\n')); await P('u'); await W(120); const tx2 = await ev(() => O.vbuf().join('\n'));
  await P('o'); await T('again'); await P('Escape'); await W(80); await page.click('#ed .tools [data-ea="undo"]'); await W(120); const tx3 = await ev(() => O.vbuf().join('\n')); const help = await ev(() => { const r = O.KEYMAP.find(r => r.k === 'u · CTRL-R'); return r.d + ' ' + (r.x || ''); });   // a row's main line and its detail (x)
  await P('Escape'); await W(250);
  out.info.undo = {u0, u1, row, tx1: tx1.slice(-30), tx2: tx2.slice(-30), tx3: tx3.slice(-30), help};
  out.ok.uUndoesInPlace = u0.someday === true && u1.someday === false;
  { const un = row.find(r => r[0] === 'undo') || []; out.ok.cardRowUndo = row[0][0] === 'move' && un[1] === '⌘z' && !un[2] && row.find(r => r[0] === 'due')[1] === 'm due … ↵'; }   // Dec 7: Due is m due; since da47f98 (Dec 20) the row starts with Move…, its Undo shows ⌘z and Due shows m due … ↵
  out.ok.uUndoesCardText = /a new line/.test(tx1) && !/a new line/.test(tx2) && !/again/.test(tx3);
  out.ok.helpSaysDueIsSpaceU = /undo/.test(help) && await ev(() => O.KEYMAP.some(r => r.k === 'due fri'));   // due is a word after m (Dec 7)

  // 2 · visual mode
  await open(); await sp('6'); await P('j'); await P('V'); await P('j'); await P('j'); await W(150); const v1 = await st();
  out.ok.visualMarks = v1.vis.length === 3 && v1.marked === 3 && /VISUAL 3/.test(v1.badge);
  await P('x'); await W(200); const v2 = await cards(v1.vis); await P('u'); await W(200); const v3 = await cards(v1.vis);
  out.ok.visualDoneOneUndo = v2.every(c => c.arch === 'done') && v3.every(c => c.place !== 'archive');
  await P('V'); await P('j'); await W(100); const v4 = await st(); await P('d'); await P('d'); await W(200); const v5 = await cards(v4.vis), sel5 = await st(); await P('u'); await W(200); const v6 = await cards(v4.vis);
  out.ok.visualTossOneUndo = v4.vis.length === 2 && v5.every(c => c.arch === 'tossed') && v6.every(c => c.place !== 'archive') && !sel5.vis.length && (await cards([sel5.sel]))[0]?.arch == null;
  await P('V'); await P('j'); await W(100); const v7 = await st(); await P('m'); await P('7'); await W(200); const v8 = await cards(v7.vis); await P('u'); await W(200); const v9 = await cards(v7.vis);
  out.ok.visualMoveOneUndo = v8.every(c => c.someday) && v9.every(c => !c.someday);
  await P('V'); await P('j'); await W(100); const vt = await st(); await TC(); await W(150); const tco = await st(); await T('930 60'); await P('Enter'); await W(250); const vt1 = await cards(vt.vis); await P('u'); await W(200); const vt2 = await cards(vt.vis);
  out.ok.visualTimeAll = tco.tc && vt1.every(c => c.time === 570 && c.end === 630) && vt2.every(c => c.time == null);
  await sp('6'); await P('j'); await P('V'); await P('j'); await W(100); const vu = await st(); await P('m'); await W(150); await page.keyboard.type('due fri'); await P('Enter'); await W(200); const vu1 = await cards(vu.vis); await P('u'); await W(200); const vu2 = await cards(vu.vis);
  out.ok.visualDueAll = vu1.every(c => c.due != null) && vu2.every((c, i) => c.due === null || c.due === undefined || c.due !== vu1[i].due);
  await P('V'); await P('j'); await W(100); await P('Escape'); await W(120); const ve = await st(); out.ok.visualEscClears = !ve.vis.length && !ve.marked && !/VISUAL/.test(ve.badge) && ve.here === 'later';
  await sp(' '); await W(200); await P('Escape'); await W(150); await ev(() => O.openTag('home')); await W(200); await P('j'); await P('V'); await P('j'); await W(120); const vd = await st(); await P('Escape'); await W(120);
  await sp('1'); await sp('c'); await P('V'); await W(120); const vw = await st(); await P('Escape'); await W(150); const vw2 = await st();
  out.info.visual = {v1, v4: v4.vis, vt1, vu1, vd, vw, vw2}; out.ok.visualDrawerAndWeek = vd.vis.length === 2 && vd.marked >= 2 && vw.vis.length >= 1 && vw.marked >= 1 && !vw2.vis.length && vw2.mode === 'week';

  // 3 · the card editor (t98u, t99u): the title is the buffer's first line, in its own 32 px field over the notes; one flow across them; plan lines hidden; open and close leave the data as it was
  await open(); const before = await ev(() => O.S.cards.map(c => [c.id, c.t, c.notes, (c.stamps || []).join('|')].join('\u0002')).join('\u0001'));
  await sp('6'); await P('j'); await T('i'); await W(300);
  const ed1 = await ev(() => { const c = O.byId(O.S.ed.id), ti = document.querySelector('#ed-title'), n = document.querySelector('#ed-notes'), tr = ti.getBoundingClientRect(), nr = n.getBoundingClientRect();
    return {t: c.t, notes: c.notes, title: ti.value, v: n.value, B0: O.vbuf()[0], tfs: parseFloat(getComputedStyle(ti).fontSize), nfs: parseFloat(getComputedStyle(n).fontSize), above: tr.bottom <= nr.top + 1, left: Math.abs(tr.left - nr.left)}; });
  await P('Escape'); await P('Escape'); await W(250); const after = await ev(() => O.S.cards.map(c => [c.id, c.t, c.notes, (c.stamps || []).join('|')].join('\u0002')).join('\u0001'));
  await T('i'); await W(300); await P('Escape'); await P('g'); await P('g'); await P('A'); await T(' trip'); await P('Escape'); await P('j'); await P('o'); await T('pack the tent'); await P('Escape'); await W(150);
  const ed2 = await ev(() => { const c = O.byId(O.S.ed.id); return {t: c.t, notes: c.notes}; });
  await P('g'); await P('g'); await P('A'); await P('Enter'); await W(80); const ed3 = await ev(() => ({cur: O.vcur(), a: document.activeElement.id, t: O.byId(O.S.ed.id).t})); await T('x'); await W(60);
  await P('Home'); await W(40); await P('Backspace'); await W(80); const ed3b = await ev(() => ({cur: O.vcur(), a: document.activeElement.id, title: document.querySelector('#ed-title').value, B1: O.vbuf()[1]}));
  await P('Escape'); await W(60); await P('u'); await W(120); const ed3c = await ev(() => ({title: document.querySelector('#ed-title').value, B: O.vbuf().slice(0, 3)}));
  await P('g'); await P('g'); await P('j'); await W(60); const jk1 = await ev(() => ({cur: O.vcur(), a: document.activeElement.id})); await P('k'); await W(60); const jk2 = await ev(() => ({cur: O.vcur(), a: document.activeElement.id}));
  await P('w'); await W(60); const jk3 = await ev(() => O.vcur()); await P('A'); await P('ArrowDown'); await W(60); const ar1 = await ev(() => ({cur: O.vcur(), a: document.activeElement.id})); await P('ArrowUp'); await W(60); const ar2 = await ev(() => ({cur: O.vcur(), a: document.activeElement.id}));
  await P('Escape'); await P('Escape'); await W(250);
  await P('o'); await W(300); const ed4 = await ev(() => { const n = document.querySelector('#ed-title'); return {a: document.activeElement.id, s: n.selectionStart, e: n.selectionEnd, len: n.value.length}; }); await T('Call the vet'); await P('Enter'); await T('ask about Friday'); await W(200);
  const ed5 = await ev(() => { const c = O.byId(O.S.ed.id); return {t: c.t, notes: c.notes}; }); await P('Escape'); await P('Escape'); await W(250);
  out.info.editor = {ed1, same: before === after, ed2, ed3, ed3b, ed3c, jk1, jk2, jk3, ar1, ar2, ed4, ed5};
  out.ok.titleIsBig = ed1.tfs >= 30 && ed1.tfs > ed1.nfs * 1.5 && ed1.above && ed1.left < 2 && ed1.title === ed1.t && ed1.B0 === ed1.t;
  out.ok.planLinesHidden = !/^\s*plan\b/im.test(ed1.v) && /plan/.test(ed1.notes);
  out.ok.dataMapsCleanly = before === after;
  out.ok.firstLineIsTitle = /trip$/.test(ed2.t) && /pack the tent/.test(ed2.notes) && !/trip/.test(ed2.notes) && /^\s*plan /m.test(ed2.notes);
  out.ok.enterLeavesTitle = ed3.cur.l === 1 && ed3.cur.c === 0 && ed3.a === 'ed-notes';
  out.ok.backspaceJoinsUp = ed3b.a === 'ed-title' && ed3b.cur.l === 0 && /trip ?x$/.test(ed3b.title);
  out.ok.undoAcrossTheJoin = ed3c.title === 'Book club trip' && !/x/.test(ed3c.B.join('|'));
  out.ok.jkCross = jk1.cur.l === 1 && jk1.a === 'ed-notes' && jk2.cur.l === 0 && jk2.a === 'ed-title' && jk3.l === 0 && jk3.c > 0;
  out.ok.arrowsCross = ar1.cur.l === 1 && ar1.a === 'ed-notes' && ar2.cur.l === 0 && ar2.a === 'ed-title';
  out.ok.newCardTitleSelected = ed4.a === 'ed-title' && ed4.s === 0 && ed4.e === ed4.len && ed4.len > 0 && ed5.t === 'Call the vet' && /^ask about Friday/.test(ed5.notes);
  // 1024: the action row wraps; the big title moves down with its rule, never under the row
  await page.setViewportSize({width: 1024, height: 768}); await open(); await sp('6'); await P('j'); await T('i'); await W(300);
  const wr = await ev(() => { const R = e => e.getBoundingClientRect(), tb = R(document.querySelector('#ed .tools')), ti = R(document.querySelector('#ed-title')), n = R(document.querySelector('#ed-notes')), h = R(document.querySelector('#ed .hdr')); return {tw: document.querySelector('#ed').classList.contains('tw'), toolsBottom: Math.round(tb.bottom), titleTop: Math.round(ti.top), titleBottom: Math.round(ti.bottom), rule: Math.round(h.top), notesTop: Math.round(n.top)}; });
  await P('Escape'); await P('Escape'); await page.setViewportSize({width: 1512, height: 982}); out.info.editor.wrap1024 = wr;
  out.ok.wrapKeepsTitleClear = wr.tw && wr.titleTop >= wr.toolsBottom - 1 && wr.titleBottom <= wr.rule + 1 && wr.notesTop >= wr.rule;

  // 4 · an empty Today
  await open(); await ev(() => O.inGroup('today').forEach(c => O.act(c.id, 'done', 'key', {quiet: true}))); await sp('1'); await W(150);
  const e1 = await ev(() => ({clear: document.querySelector('#layer .tclear b')?.textContent, sub: document.querySelector('#layer .tclear span')?.textContent, btn: document.querySelector('#layer .pullp')?.textContent, top: O.S.desk[0], head: getComputedStyle(document.querySelector('#layer .dayhead span')).display === 'none'}));
  await P('p'); await W(200); const e2 = await ev(id => ({inToday: O.inGroup('today').some(c => c.id === id), clear: !!document.querySelector('#layer .tclear')}), e1.top);   // bare p pulls nothing since the cuts: Space 0 then m1 does it
  await P('v'); await W(150); const e4 = await ev(() => !!document.querySelector('#layer .tclear') && !document.querySelector('#layer .pullp')); await P('v');
  await ev(() => { O.S.desk.slice().forEach(id => O.act(id, 'someday', 'key', {quiet: true})); O.render(); }); await W(150); const e6 = await ev(() => ({empty: document.querySelector('#layer .tclear em')?.textContent}));
  out.info.empty = {e1, e2, e4, e6};
  out.ok.clearState = e1.clear === 'Today is clear' && /done today/.test(e1.sub) && !e1.btn && e1.head === true;
  out.ok.pPullsNothing = !e2.inToday && e2.clear; out.ok.clearOnTimeline = e4; out.ok.priorityEmpty = /Priority is empty too/.test(e6.empty || '');

  // sizes at four widths: the finish (text ≥ 11 px) and the range marks
  out.info.sizes = {}; let sizeOk = true;
  for(const [w, h] of [[1024, 768], [1440, 900], [1512, 982], [2560, 1440]]){ await page.setViewportSize({width: w, height: h}); await open(); await ev(() => O.inGroup('today').forEach(c => O.act(c.id, 'done', 'key', {quiet: true}))); await sp('1'); await W(150);
    const bad = await ev(() => { const b = [], R = e => e.getBoundingClientRect(); document.querySelectorAll('#layer .tclear b, #layer .tclear span').forEach(e => { const fs = parseFloat(getComputedStyle(e).fontSize) * O.S.s; if(fs < 10.95) b.push('text ' + e.className + ' ' + fs.toFixed(1)); }); return b; });
    await sp('6'); await P('j'); await P('V'); await P('j'); await W(120); const vm = await ev(() => document.querySelectorAll('#layer .vsel').length); if(vm !== 2) bad.push('marks ' + vm); await P('Escape');
    out.info.sizes[w] = bad; if(bad.length) sizeOk = false; }
  out.ok.sizes = sizeOk; await page.setViewportSize({width: 1512, height: 982});
  out.errs = errs; out.failed = Object.entries(out.ok).filter(([, v]) => v !== true).map(([k]) => k); out.pass = !out.failed.length && !errs.length; return out; }
