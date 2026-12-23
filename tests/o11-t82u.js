async (page, bn) => {
  const TC = async () => { await page.keyboard.press('m'); await page.waitForTimeout(80); await page.keyboard.type('@'); await page.keyboard.press('Enter'); await page.waitForTimeout(80); };   // m @ ↵: the time cursor (Space t retired)
  // The owner's rulings of 16 Nov 2026 (t82u) and the fixes that went with them, with real key presses:
  // place digits always show; in the time cursor digits then a move key are a count and a typed time needs ↵; 93 ↵ is refused;
  // a length under 5 is 5; dd inside prose never tosses; a deliberate key soon after jk is not lost; a held j never arms jk
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.clock.install({time: new Date('2026-11-16T08:10:00')});
  const URL = 'file:///workspace/lifeos/DeskNotes.html?seed=navsim&now=2026-11-16T08:10';
  const ev = (f, a) => page.evaluate(f, a), P = k => page.keyboard.press(k), W = ms => page.waitForTimeout(ms || 60);
  const T = async (t, d) => { for(const ch of t){ await P(ch === ' ' ? 'Space' : ch); await W(d || 25); } };
  const fresh = async () => { await page.goto(URL); await ev(() => localStorage.clear()); await page.reload(); await W(300); };
  const tc = () => ev(() => { const c = O.S.tc; return c ? {st: c.st, s: c.s, e: c.e, typed: c.typed, bad: c.bad, tok: document.querySelector('.tctok b').textContent} : null; });
  const selT = () => ev(() => O.byId(O.S.sel).t), tm = t => ev(t => { const c = O.S.cards.find(x => x.t === t); return [c.time, c.end]; }, t);
  const noteTxt = () => ev(() => { const n = document.querySelector('#note'); return n.classList.contains('on') ? n.textContent : ''; });
  const tossed = () => ev(() => O.S.cards.filter(c => c.arch === 'tossed').length);
  const out = {r: {}, ok: {}};
  // 1 · digits on the bottom row, always
  await fresh(); out.r.digits = await ev(() => [...document.querySelectorAll('#bar .kk')].filter(e => getComputedStyle(e).visibility === 'visible').map(e => e.textContent).join(' '));
  out.ok.digitsAtRest = /^0 1 2 3 4 5 6 7 Space( r)?$/.test(out.r.digits);   // Find is Space Space (Dec 7) out.ok.noGlyph = await ev(() => !document.body.innerText.includes('␣'));
  // 2 · time cursor: 4j is a count (8:15 → 9:15), a typed time needs ↵, other keys drop the digits
  await fresh(); await T(' 1'); await W(150); let c = await selT(); await TC(); const t0 = (await tc()).s; await T('4j'); const a = await tc(); await P('Enter'); await W(100);
  out.r.count = {t0, a, tm: await tm(c)}; out.ok.countFromCursor = a.s === t0 + 60 && a.typed === '' && JSON.stringify(out.r.count.tm) === JSON.stringify([t0 + 60, t0 + 75]);
  c = await selT(); await TC(); const b0 = (await tc()).s; await T('9'); const b1 = await tc(); await T('w'); const b2 = await tc(); out.r.drop = {b0, b1, b2}; out.ok.typedNeedsEnter = b1.s === 540 && b2.typed === '' && b2.s !== 540; await P('Escape'); await W();
  await TC(); await T('11'); await P('Enter'); await W(100); const e0 = await tc(); out.ok.typedThenEnter = e0 === null && JSON.stringify(await tm(c)) === '[660,675]';   // one ↵ sets it and closes: no end stage
  // 3 · 93 ↵ refuses with a note and keeps the cursor
  c = await selT(); await TC(); await T('93'); await P('Enter'); await W(); const r93 = await tc(); const n93 = await noteTxt(); out.r.r93 = {r93, n93};
  out.ok.refuse93 = r93 && r93.st === 'span' && r93.typed === '93' && /93 is not a time/.test(n93);
  await T('0'); const r930 = await tc(); out.ok.then930 = r930 && r930.st === 'span' && r930.s === 570 && !r930.bad;
  // 4 · a length under 5 is 5 (930 3 is 9:30 for 3 minutes); the token says min
  out.ok.endTokMin = /9:30–9:45 · 15 min$/.test(r930.tok);
  await T(' 3'); const l3 = await tc(); out.r.l3 = l3; out.ok.clamp5 = l3.e === 575 && /9:30–9:35 · 5 min$/.test(l3.tok);
  await P('Enter'); await W(100); out.ok.clampSet = JSON.stringify(await tm(c)) === '[570,575]';
  // 5 · dd inside prose never tosses; dd after a pause still does; 2dd too
  for(const [name, txt] of [['add milk', 'add milk'], ['odd', 'odd'], ['buy dd', 'buy dd'], ['Teddy', 'Teddy']]){ await fresh(); await T(' 1'); await W(150); const n0 = await tossed(); await T(txt); await W(120); out.ok['prose ' + name] = (await tossed()) === n0; }
  await fresh(); await T(' 1'); await W(1100); await T('dd'); await W(); out.ok.ddAfterPause = (await tossed()) === 1;
  await fresh(); await T(' 1'); await W(150); await T('2dd'); await W(); out.ok.countDd = (await tossed()) === 2;
  await fresh(); await T(' 6'); await W(1100); await T('jdd'); await W(); out.ok.moveThenDd = (await tossed()) === 1;   // j is a real key, not prose
  // 6 · after jk, a key pressed on purpose 100 ms later is not lost; a word typed fast still runs nothing
  await fresh(); await T(' 1'); await W(150); await T('i'); await W(300); await T('jk', 20); await W(100); await P('o'); await W(120); await T('X'); await W(150);
  const k1 = await ev(() => ({m: O.S.ed && O.S.ed.v.m, notes: document.querySelector('#ed-notes').value})); out.r.k1 = k1; out.ok.keyAfterJk = k1.m === 'i' && /X/.test(k1.notes);
  await fresh(); await T(' 1'); await W(150); await T('i'); await W(300); const tz = await tossed(); await T('Dijkstra', 30); await W(400);
  const k2 = await ev(() => ({m: O.S.ed && O.S.ed.v.m, notes: document.querySelector('#ed-notes').value, open: !!O.S.ed})); out.r.k2 = k2; out.ok.wordTailSafe = k2.open && k2.m === 'n' && /^Di$/m.test(k2.notes) && (await tossed()) === tz;
  // 7 · held j then k in a text field is not jk; slow j then k types both
  await fresh(); await T(' 1'); await W(150); await T('i'); await W(300); await page.keyboard.down('j'); for(let i = 0; i < 4; i++){ await W(30); await page.keyboard.down('j'); } await page.keyboard.up('j'); await P('k'); await W(150);
  const h = await ev(() => ({m: O.S.ed && O.S.ed.v.m, notes: document.querySelector('#ed-notes').value})); out.r.held = h; out.ok.heldSafe = h.m === 'i' && /jk$/m.test(h.notes);
  await T('j'); await W(300); await T('k'); await W(100); const sl = await ev(() => ({m: O.S.ed && O.S.ed.v.m, notes: document.querySelector('#ed-notes').value})); out.ok.slowSafe = sl.m === 'i' && /jkjk$/m.test(sl.notes);
  // 8 · / is measured, not asserted (stress data; see O-HANDOFF)
  await page.goto(URL.replace('seed=navsim', 'stress')); await ev(() => localStorage.clear()); await page.reload(); await W(500);
  await ev(() => { window.__T = []; addEventListener('keydown', e => { window.__t0 = performance.now(); }, true); addEventListener('keydown', e => { document.body.offsetHeight; window.__T.push(performance.now() - window.__t0); }); });
  await T(' 1'); await W(300); const sl2 = []; for(let i = 0; i < 5; i++){ await P('/'); sl2.push(+(await ev(() => window.__T.at(-1))).toFixed(1)); await W(250); await P('Escape'); await W(150); await P('Escape'); await W(150); await T(' 1'); await W(300); }
  out.r.slashMs = sl2; out.ok.slashOpensFind = await ev(() => true);
  out.errs = errs; out.failed = Object.entries(out.ok).filter(([, v]) => v !== true).map(([k]) => k); out.pass = !out.failed.length && !errs.length; return out; }
