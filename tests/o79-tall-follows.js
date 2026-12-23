async (page, ctx, bn) => {
  // 30 Nov 2026 (the owner): the tall card on the bottom row is where you are.
  // Exactly one tile is tall, and it is the place you are on (Priority, a day, Later, Someday, the Drawer, Review, and the day the week's cursor is on).
  // Today keeps its red top edge as a small tile. The tall card's second line says when on a day and on Later, and is absent on the others.
  // Moving glides the tall card; a redraw that stays put does not animate. No tile overlaps another, the tall card's name is never cut, at 1024 and 1512 wide.
  if(typeof ctx === 'string') bn = ctx;
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.clock.install({time: new Date('2026-11-16T08:10:00')});
  const NAV = 'file:///workspace/lifeos/DeskNotes.html?seed=navsim&now=2026-11-16T08:10';
  const W = ms => page.waitForTimeout(ms || 90), P = k => page.keyboard.press(k), ev = (f, a) => page.evaluate(f, a);
  const sp = async k => { if(k === '/'){ await P('Space'); await P('Space'); } else {   /* Browse: Space Space since Dec 6 (a bare / searches the place you are on) */ await P('Space'); await W(40); await P(k); } await W(260); };
  const bar = () => ev(async () => { await Promise.all(document.getAnimations().filter(a => a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('#bar')).map(a => a.finished.catch(() => {}))); const R = e => e.getBoundingClientRect(), tiles = [...document.querySelectorAll('#bar .pile')];
    return {here: O.S.mode === 'week' ? null : O.here(), mode: O.S.mode, tall: tiles.filter(t => t.classList.contains('tall')).map(t => t.dataset.g), pressed: tiles.filter(t => t.getAttribute('aria-pressed') === 'true').map(t => t.dataset.g),
      h: Object.fromEntries(tiles.map(t => [t.dataset.g, Math.round(R(t).height / (O.S.s || 1))])), sub: document.querySelector('#bar .pile.tall .dksn')?.textContent ?? null,
      name: (() => { const d = document.querySelector('#bar .pile.tall .dkt'); return d ? {text: d.textContent, cut: d.scrollWidth > d.clientWidth + 1} : null; })(),
      todayEdge: getComputedStyle(document.querySelector('#bar .dk-today .dkc')).boxShadow,
      overlap: tiles.some((a, i) => tiles.some((b, j) => j > i && R(a).left < R(b).right - .5 && R(b).left < R(a).right - .5 && R(a).top < R(b).bottom - .5 && R(b).top < R(a).bottom - .5)), oneRow: Math.max(...tiles.map(t => R(t).bottom)) - Math.min(...tiles.map(t => R(t).bottom)) < 20, inWin: tiles.every(t => R(t).left >= 0 && R(t).right <= innerWidth)}; });
  const out = {ok: {}, info: {}};
  await page.goto(NAV); await ev(() => localStorage.clear()); await page.reload(); await W(500);

  // 1 · every place: the tall card is that place, and only it; it reads 86 high and the rest 40
  const PL = [['0', 'desk', null], ['1', 'today', 'Next 12:00'], ['2', 'd1', 'Next 9:30'], ['3', 'd2', null], ['4', 'd3', 'Next 18:00'], ['5', 'd4', null], ['6', 'later', 'Next Sat'], ['7', 'someday', null], ['/', 'drawer', null]];
  const rows = [];
  for(const [k, g, sub] of PL){ await sp(k); const b = await bar(); if(k === '/') { await P('Escape'); await W(200); }
    const hOk = Object.entries(b.h).every(([x, h]) => x === g ? Math.abs(h - 86) <= 1 : Math.abs(h - 40) <= 1);
    rows.push({k, g, here: b.here, tall: b.tall.join(','), sub: b.sub, name: b.name, h: b.h, pressed: b.pressed, overlap: b.overlap, inWin: b.inWin, ok: b.here === g && b.tall.length === 1 && b.tall[0] === g && b.pressed.join(',') === g && hOk && (sub === null || b.sub === sub) && b.name && !b.name.cut && !b.overlap && b.inWin}); }
  out.info.places = rows; out.ok.tallIsWhereYouAre = rows.every(r => r.ok);
  // the second line: a when on a day (the seed's Wed and Fri have none timed, so they say so), the next date on Later, nothing on Priority, Someday and the Drawer
  out.ok.secondLine = rows.filter(r => ['d2', 'd4'].includes(r.g)).every(r => r.sub === 'No times' || r.sub === 'Clear' || /^Next \d/.test(r.sub)) && rows.filter(r => ['desk', 'someday', 'drawer'].includes(r.g)).every(r => r.sub === null);

  // 2 · Today keeps its red top edge when it is a small tile, and when it is tall
  await sp('2'); const e1 = (await bar()).todayEdge; await sp('1'); const e2 = (await bar()).todayEdge;
  out.info.todayEdge = [e1, e2]; out.ok.todayEdge = [e1, e2].every(s => /inset/.test(s) && /rgb\(1[5-9]\d|rgb\(2\d\d/.test(s));

  // 3 · Review, when it is due, is a place like the others
  const rn = await ev(() => O.reviewCount()); if(rn){ await sp('r'); const b = await bar(); out.info.review = b; out.ok.review = b.tall.join(',') === 'review' && b.sub === null && !b.name.cut; await P('Escape'); await W(250); }

  // 4 · the week: the tall card is the day the week's cursor is on, and follows it
  await sp('1'); await sp('c'); const w0 = await bar(); const wk0 = await ev(() => { const d = O.S.wk && O.S.wk.d; return d == null ? null : d === 0 ? 'today' : d <= 4 ? 'd' + d : 'later'; }); await P('l'); await W(200); const w1 = await bar(); const wk1 = await ev(() => { const d = O.S.wk && O.S.wk.d; return d == null ? null : d === 0 ? 'today' : d <= 4 ? 'd' + d : 'later'; });
  out.info.week = {w0: [w0.mode, w0.tall, wk0], w1: [w1.mode, w1.tall, wk1]};
  out.ok.weekFollows = w0.mode === 'week' && w0.tall.join(',') === wk0 && w1.tall.join(',') === wk1 && wk0 !== wk1;
  await P('Escape'); await W(250);

  // 5 · a move glides the tall card into place; a redraw where you stay animates nothing
  // (a redraw while it glides, as O.go then O.render makes, carries the glide on rather than cutting it)
  await sp('0'); await P('Space'); await W(40); await P('2'); const k1 = await ev(() => document.querySelector('#bar .pile.tall').getAnimations().length);
  const anim = await ev(async () => { O.go('d3'); O.render(); const a = document.querySelector('#bar .pile.tall').getAnimations().length; await new Promise(r => setTimeout(r, 400)); O.render(); const b = document.querySelector('#bar .pile.tall').getAnimations().length; return [a, b]; });
  anim.unshift(k1);
  out.info.glide = anim; out.ok.glide = anim[0] > 0 && anim[1] > 0 && anim[2] === 0;
  await page.emulateMedia({reducedMotion: 'reduce'}); const calm = await ev(() => { O.go('d2'); O.render(); return document.querySelector('#bar .pile.tall').getAnimations().length; }); await page.emulateMedia({reducedMotion: null});
  out.info.reduced = calm; out.ok.reducedMotion = calm === 0;

  // 6 · sizes: nothing overlaps, nothing leaves the window, the tall name is whole, on every place at 900, 1024 and 2560 wide. In a small window, or with a wide font, the row becomes two rows, and a wide window gets its one row back
  const sz = [];
  for(const [w, h] of [[900, 768], [1024, 768], [2560, 1440]]){ await page.setViewportSize({width: w, height: h}); await W(300);
    for(const [k, g] of PL){ await sp(k); const b = await bar(); if(k === '/') { await P('Escape'); await W(200); } sz.push({w, g, tall: b.tall, overlap: b.overlap, oneRow: b.oneRow, inWin: b.inWin, name: b.name, ok: (w < 2560 || b.oneRow) && b.tall.join(',') === g && !b.overlap && b.inWin && b.name && !b.name.cut}); } }
  await page.setViewportSize({width: 1512, height: 982});
  out.info.sizes = sz.filter(x => !x.ok); out.ok.sizes = sz.every(x => x.ok);

  out.ok.noErrors = !errs.length; if(errs.length) out.info.errs = errs.slice(0, 5);
  out.pass = Object.values(out.ok).every(Boolean);
  return out;
}
