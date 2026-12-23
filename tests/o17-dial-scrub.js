async (page, ctx, bn) => {
  // t101u: on a dial (every day), h and l move a time cursor 15 minutes a step, w and b jump block to block with an eased glide; the block under it is selected; arrows too; reduced motion jumps; a held key glides on; speed at ?stress
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.clock.install({time: new Date('2026-11-16T10:40:00')});
  const O_moved = sm => sm.moved !== 0;
  const BASE = 'file:///workspace/lifeos/DeskNotes.html', NAV = BASE + '?seed=navsim&now=2026-11-16T10:40';
  const W = ms => page.waitForTimeout(ms || 90), P = k => page.keyboard.press(k), ev = (f, a) => page.evaluate(f, a);
  const open = async u => { await page.goto(u || NAV); await ev(() => localStorage.clear()); await page.reload(); await W(500); };
  const sp = async k => { await P('Space'); await W(40); await P(k); await W(200); };
  const st = () => ev(() => ({scrub: O.S.scrub, mk: O.S.scrubMk, v0: O.S.view0, mkf: document.querySelector('#layer .bmark.mkf')?.dataset.mk || null, lab: document.querySelector('#dial .scrublab')?.textContent || null, line: !!document.querySelector('#dial .scrub'), foc: document.activeElement?.dataset?.mk || null, spread: O.S.spread, zone: O.S.zone}));
  const out = {ok: {}, info: {}};
  await open(); await sp('1'); await P('j'); await W(100);
  await P('l'); await W(250); const a1 = await st(); await P('l'); await W(250); const a2 = await st();
  out.ok.startsAtNowSteps15 = a1.scrub === 660 && a2.scrub === 675 && a1.lab === '11:00' && a2.lab === '11:15' && a1.line && !a1.mkf;
  for(let i = 0; i < 3; i++){ await P('l'); await W(60); } await W(250); const a3 = await st();
  out.ok.blockUnderCursorSelected = a3.scrub === 720 && a3.mk === 'b:720' && a3.mkf === 'b:720' && a3.foc === 'b:720' && !a3.lab;
  for(let i = 0; i < 4; i++){ await P('l'); await W(60); } await W(250); const a4 = await st();
  out.ok.pastTheBlockNone = a4.scrub === 780 && a4.mk === null && !a4.mkf && a4.lab === '13:00';
  await P('h'); await W(250); const a5 = await st(); out.ok.hBack = a5.scrub === 765 && a5.mkf === 'b:720';
  await P('ArrowRight'); await W(250); const a6 = await st(); await P('ArrowLeft'); await W(250); const a7 = await st(); out.ok.arrowsToo = a6.scrub === 780 && a7.scrub === 765;
  await P('Enter'); await W(250); const a8 = await st(); out.ok.enterOpensIt = a8.spread === 'b:720'; await P('Escape'); await W(200);
  await P('k'); await W(150); const z1 = await st(); await P('j'); await W(150); const z2 = await st(); out.ok.palAndBackKeepsCursor = z1.zone === 'pal' && !z1.line && z2.zone === 'dial' && z2.scrub === 765 && z2.line;
  out.info.steps = {a1, a2, a3, a4, a5, a6, a7, a8, z1, z2};
  // the glide: a step that pans eases over frames; a held key (fast repeats) keeps going
  const g0 = await st(); const gl = await ev(async () => { const v = []; for(let i = 0; i < 14; i++) document.dispatchEvent(new KeyboardEvent('keydown', {key: 'l', bubbles: true}));
    const t0 = performance.now(); await new Promise(r => { const f = () => { v.push(+O.S.view0.toFixed(1)); if(performance.now() - t0 < 400) requestAnimationFrame(f); else r(); }; requestAnimationFrame(f); }); return v; });
  const g1 = await st(); const mids = gl.filter(v => v > g0.v0 + .5 && v < g1.v0 - .5).length;
  out.info.glide = {g0: g0.v0, g1: g1.v0, scrub: g1.scrub, frames: gl.length, mids}; out.ok.glides = g1.scrub === Math.min(1380, g0.scrub + 14 * 15) && g1.v0 > g0.v0 && mids >= 2;
  const inView = await ev(() => { const x = 720 + (O.S.scrub - O.S.view0 - 180) / 60 * 200; return x >= 100 && x <= 1340; }); out.ok.cursorStaysInView = inView;
  // reduced motion: no glide, the view jumps at once
  await page.emulateMedia({reducedMotion: 'reduce'}); await open(); await sp('1'); await P('j'); await W(100);
  const r0 = await st(); const r1 = await ev(() => { for(let i = 0; i < 14; i++) document.dispatchEvent(new KeyboardEvent('keydown', {key: 'l', bubbles: true})); return O.S.view0; }); await W(300); const r2 = await st();
  out.info.reduce = {r0: r0.v0, r1, r2: r2.v0}; out.ok.reducedMotionJumps = r1 === r2.v0 && r2.v0 !== r0.v0; await page.emulateMedia({reducedMotion: 'no-preference'});
  // every day: a later day's dial opens with its blocks in view (DeskNotes: openPile0), so the first l lands on its first block; w/b walk the blocks and stop at the ends
  await open(); await sp('2'); const on = await ev(() => document.querySelector('#layer .dview button.on')?.dataset.dview); if(on !== 'dial') await P('v'); await P('j'); await W(100); await P('l'); await W(250); const t1 = await st();
  await P('w'); await W(250); const w1 = await st(); await P('w'); await W(250); const w2 = await st(); await P('b'); await W(250); const w3 = await st();
  out.info.wb = {w1, w2, w3}; out.ok.wbJumpBlocks = t1.mkf === 'b:570' && w1.scrub === 840 && w1.mkf === w1.mk && w1.mk != null && w2.scrub === 840 && w2.mk === w1.mk && w3.scrub === 570 && w3.mk !== w1.mk;
  out.ok.tomorrowToo = t1.zone === 'dial' && t1.mkf === 'b:570' && t1.v0 <= 570 - 15; out.info.tomorrow = t1;
  // speed at ?stress: one step, keydown to layout (the glide's frames are a layer redraw each)
  await open(BASE + '?stress&now=2026-11-16T10:40'); await sp('1'); await P('j'); await W(150);
  const sm = await ev(() => { const a = [], f = [], s0 = O.S.scrub; for(let i = 0; i < 9; i++){ const t0 = performance.now(); document.dispatchEvent(new KeyboardEvent('keydown', {key: i % 3 === 2 ? 'h' : 'l', bubbles: true})); document.body.offsetHeight; a.push(performance.now() - t0); }
    for(let i = 0; i < 7; i++){ const t0 = performance.now(); O.renderLayer(); document.body.offsetHeight; f.push(performance.now() - t0); } const med = x => x.sort((p, q) => p - q)[x.length >> 1]; return {step: +med(a).toFixed(1), frame: +med(f).toFixed(1), cards: O.S.cards.length, moved: (O.S.scrub ?? 0) - (s0 ?? Math.round(O.nowMin ? O.nowMin() / 15 : 0) * 15)}; });
  out.info.stress = sm; out.ok.stressFast = sm.step < 16 && sm.frame < 16 && O_moved(sm);
  out.errs = errs; out.failed = Object.entries(out.ok).filter(([, v]) => v !== true).map(([k]) => k); out.pass = !out.failed.length && !errs.length; return out; }
