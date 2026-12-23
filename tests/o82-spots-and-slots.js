async (page, ctx, bn) => {
  // Exact-spot returns and fixed pin slots (the speed review, 5 Dec 2026). A card opens in NORMAL where its cursor was when it closed, from a pin, '' or ↵;
  // i still types at the end and a log still opens at its end. A pin keeps its slot: unpinning 2 leaves ' 3 where it was, and Space p fills the lowest hole. Fictional cards only.
  if(typeof ctx === 'string') bn = ctx;
  const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('dialog', d => { errs.push('dialog: ' + d.message().slice(0, 60)); d.dismiss(); });
  await page.clock.install({time: new Date('2026-11-16T08:10:00')});
  const NAV = 'file:///workspace/lifeos/DeskNotes.html?seed=navsim&now=2026-11-16T08:10';
  const W = ms => page.waitForTimeout(ms || 90), P = k => page.keyboard.press(k), T = t => page.keyboard.type(t), ev = (f, a) => page.evaluate(f, a);
  const sp = async k => { await P('Space'); await W(40); await P(k); await W(260); };
  const out = {ok: {}, info: {}};
  await page.goto(NAV); await ev(() => localStorage.clear()); await page.reload(); await W(500);
  const mkCards = names => ev(names => names.map(t => { const c = mk(t, {notes: ['first line', 'second line', 'third line', 'fourth line', 'plan Mon 16 Nov 2026'].join('\n'), created: iso(simNow())}); c.made = true; S.cards.push(c); derive(c); setRef(c); check('test'); render(); return c.id; }), names);
  const pick = async id => { await ev(id => { go('today'); S.sel = id; S.zone = 'pal'; renderLayer(); }, id); await W(150); };
  const cur = () => ev(() => S.ed && S.ed.v.cur ? S.ed.v.cur.l : null);
  const ids = await mkCards(['Spot alpha', 'Spot beta', 'Spot gamma', 'Spot delta']);

  // 1. open, move to the second line, close; ↵ brings it back there; i types at the end
  await pick(ids[0]); await P('Enter'); await W(250); const l0 = await cur(); await P('g'); await P('g'); await P('j'); await W(80); const l1 = await cur(); await P('Escape'); await W(250);
  await pick(ids[0]); await P('Enter'); await W(250); const l2 = await cur(); out.info.lines = [l0, l1, l2]; out.ok.enterReturnsToTheSpot = l1 === 1 && l2 === 1 && l0 !== 1; await P('Escape'); await W(250);
  await pick(ids[3]); await P('Enter'); await W(200); await P('g'); await P('g'); await P('Escape'); await W(250); await pick(ids[3]); await P('i'); await W(250); out.ok.iStillTypesAtTheEnd = await ev(() => { const t = document.querySelector('#ed-notes'); return t.selectionStart === t.value.length; }); await P('Escape'); await W(100); await P('Escape'); await W(250);

  // 2. pins keep their slots
  for(const id of ids.slice(0, 3)){ await pick(id); await sp('p'); }
  out.ok.threePinned = JSON.stringify(await ev(() => S.pins)) === JSON.stringify(ids.slice(0, 3));
  await pick(ids[1]); await sp('p'); out.info.afterUnpin = await ev(() => S.pins); out.ok.unpinLeavesAHole = (await ev(() => S.pins[2])) === ids[2] && (await ev(() => S.pins[1])) == null;
  out.ok.pinsShowTheirOwnNumbers = await ev(() => [...document.querySelectorAll('#pins .pin[data-pin]')].map(b => b.dataset.pin).join()) === '1,3';
  await P("'"); await W(40); await P('3'); await W(250); out.ok.quote3StillOpensTheSame = (await ev(() => S.ed && S.ed.id)) === ids[2]; await P('Escape'); await W(250);
  await pick(ids[3]); await sp('p'); out.ok.spacePFillsTheLowestHole = (await ev(() => S.pins[1])) === ids[3];
  out.ok.slotsAreSaved = JSON.stringify(await ev(() => JSON.parse(localStorage.getItem(PIN_KEY)))) === JSON.stringify([ids[0], ids[3], ids[2]]);   // the sample desk's cards are not saved, so no reload here

  // 3. ' 1 opens pin 1 at its spot
  await P("'"); await W(40); await P('1'); await W(250); out.info.pin1 = [await ev(() => S.ed && S.ed.id), await cur(), await ev(() => SPOT)]; out.ok.pinOpensAtTheSpot = (await ev(() => S.ed && S.ed.id)) === ids[0] && (await cur()) === 1; await P('Escape'); await W(250);
  out.errs = errs; out.failed = Object.entries(out.ok).filter(([, v]) => v !== true).map(([k]) => k); out.pass = !out.failed.length && !errs.length;
  return out;
}
