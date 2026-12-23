async (page, bn) => {
  const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if(m.type() === 'error') errs.push('console: ' + m.text()); });
  await page.goto('file:///workspace/lifeos/DeskNotes.html?seed=navsim&now=2026-11-16T08:10'); await page.waitForTimeout(400);
  const r = await page.evaluate(() => { const M = window.O, S = M.S; return {desk: S.desk.map(id => M.byId(id).t), loose: M.loose().map(c => c.t), blocks: M.blocks().map(b => b.t), fails: S.m.fails, model: S.m.modelFails, mode: S.mode, rv: M.reviewDue().map(c => c.t), garden: M.tagCards ? 0 : 0}; });
  await page.keyboard.press(' '); await page.keyboard.press('1'); await page.waitForTimeout(100);
  const t = await page.evaluate(() => ({mode: O.S.mode, zone: O.S.zone, sel: O.S.sel && O.byId(O.S.sel).t}));
  const ok = {deskAndDayFill: r.desk.length > 0 && r.loose.length > 0 && r.blocks.length > 0, modelHolds: !r.fails && !r.modelFails, spaceOneOpensToday: t.mode === 'today' && !!t.sel}; return {errs, ok, r, t, pass: Object.values(ok).every(Boolean) && !errs.length};
}
