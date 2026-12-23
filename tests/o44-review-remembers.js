async (page, ctx, bn) => {
  // Nov 23 (design page, PR 2): review remembers its spacing. Before, mineSave never wrote S.rv, S.rvMem or S.rvDone, so every reload re-seeded review.
  const BASE = 'file:///workspace/lifeos/DeskNotes.html', out = {ok: {}, info: {}}, errs = [], W = ms => page.waitForTimeout(ms || 300), ev = (f, a) => page.evaluate(f, a);
  page.on('pageerror', e => errs.push(e.message));
  await page.goto(BASE + '?demo'); await ev(() => localStorage.clear());
  await page.goto(BASE + '?mine&now=2026-11-20T09:00'); await W();
  for(const t of ['Fictional someday kite', 'Fictional someday pond', 'Fictional later shelf']){ await page.keyboard.press('Control+k'); await W(100); await page.keyboard.type(t); await page.keyboard.press('Enter'); await W(400); }
  const before = await ev(() => { S.cards.forEach(c => act(c.id, /someday/.test(c.t) ? 'someday' : 'later', 'test', {quiet: true}));
    rvSync(); const ids = S.cards.map(c => c.id); ids.forEach(id => { S.rv[id].due = S.day; }); RVGEN++;
    const k = S.cards.find(c => /kite/.test(c.t)), p = S.cards.find(c => /shelf/.test(c.t)); reviewAct(k.id, 'keep'); reviewAct(p.id, 'plan'); mineSave();
    const pond = S.cards.find(c => /pond/.test(c.t));
    return {kite: {...S.rv[k.id]}, pond: {...S.rv[pond.id]}, shelfMem: S.rvMem[p.id], done: S.rvDone[S.day], day: S.day, groups: S.cards.map(c => c.t + ':' + group(c))}; });
  out.info.before = before;
  // ===== 1. a reload the same day: same spacing, same count done today
  await page.reload(); await W();
  const same = await ev(() => { const g = t => S.cards.find(c => c.t === t); return {kite: S.rv[g('Fictional someday kite').id], pond: S.rv[g('Fictional someday pond').id], shelfMem: S.rvMem[g('Fictional later shelf').id], done: S.rvDone[S.day], left: reviewDue().length}; });
  out.info.same = same;
  out.ok.keptCardKeepsItsSpacing = !!same.kite && same.kite.due === before.kite.due && same.kite.ivl === before.kite.ivl && Math.abs(same.kite.ease - before.kite.ease) < 1e-3 && same.kite.n === 1;
  out.ok.unseenCardStaysDue = !!same.pond && same.pond.due === before.pond.due;
  out.ok.plannedCardKeepsItsEase = typeof same.shelfMem === 'number' && Math.abs(same.shelfMem - before.shelfMem) < 1e-3;
  out.ok.todaysCountSurvives = same.done === 2;
  // ===== 2. three days later: the kept card is due on the same calendar day, not re-seeded
  await page.goto(BASE + '?mine&now=2026-11-23T09:00'); await W();
  const later = await ev(() => { const k = S.cards.find(c => c.t === 'Fictional someday kite'); return {due: S.rv[k.id] && S.rv[k.id].due, day: S.day}; });
  out.info.later = later;
  out.ok.dueDayHoldsAcrossDays = later.due - later.day === before.kite.due - before.day - 3;
  out.ok.yesterdaysCountDoesNotLimitToday = await ev(() => !S.rvDone[S.day]);
  out.errs = errs; out.failed = Object.entries(out.ok).filter(([, v]) => v !== true).map(([k]) => k); out.pass = !out.failed.length && !errs.length; return out; }
