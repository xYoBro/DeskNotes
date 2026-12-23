async (page, ctx, bn) => {
  // Nov 24 ship review: a new user's own desk. Undo of a toss puts the card back in its place in the row and back in its pin; Esc from the links map keeps the card selected;
  // the link picker opens under the line being typed; an empty place shows no "0 cards"; an empty Priority says what it is for; the backup line clears the view switch.
  const out = {ok: {}, info: {}}, errs = [], W = ms => page.waitForTimeout(ms || 120), P = async (...ks) => { for(const k of ks){ await page.keyboard.press(k); await W(90); } }, T = t => page.keyboard.type(t, {delay: 15});
  page.on('pageerror', e => errs.push(e.message));
  await page.setViewportSize({width: 1512, height: 982});
  const BASE = 'file:///workspace/lifeos/DeskNotes.html?mine&now=';
  await page.goto(BASE + '2026-11-16T08:00'); await page.evaluate(() => localStorage.clear()); await page.reload(); await W(700);
  out.ok.emptyPriority = await page.evaluate(() => /Nothing in Priority/.test((document.querySelector('.hempty') || {}).textContent || ''));
  for(const t of ['Alpha card', 'Beta card', 'Gamma card']){ await P('Control+k'); await T(t); await P('Enter'); }
  await P('Space', '1'); await W(300);
  const row = () => page.evaluate(() => [...document.querySelectorAll('#layer .card, #layer [data-id]')].map(e => (e.querySelector('.ct, .t, b') || e).textContent.trim()).filter(Boolean));
  const sel = () => page.evaluate(() => { const e = document.querySelector('#layer .sel, #layer [aria-selected="true"], #layer .on[data-id]'); return e ? e.textContent.trim().slice(0, 20) : null; });
  await P('l'); const before = await row(), picked = await sel(); out.info.before = before; out.info.picked = picked;
  await P('Space', 'p'); const pinned = await page.evaluate(() => document.querySelectorAll('#pins .pin').length);
  await P('d', 'd'); await W(200); await P('u'); await W(300);
  const after = await row(), pinsAfter = await page.evaluate(() => document.querySelectorAll('#pins .pin').length); out.info.after = after;
  out.ok.undoKeepsOrder = JSON.stringify(before) === JSON.stringify(after); out.ok.undoKeepsPin = pinned === 1 && pinsAfter === 1;
  await P('Enter'); await P('i'); await T('with '); await T('[['); await T('Alpha'); await W(300); await P('Enter'); await P('Escape'); await P('Escape'); await W(300); const picked2 = await sel();
  await P(':'); await W(100); await T('links'); await P('Enter'); await W(300);   /* :links, the map (Space l retired Dec 7) */ out.info.map = await page.evaluate(() => (document.querySelector('#layer .dayhead') || {}).textContent || ''); await P('Escape'); await W(300); const back = await sel(); out.info.back = back;
  out.ok.linksEscKeepsCard = /Linked with/.test(out.info.map) && !!picked2 && back === picked2;
  await P('Enter'); await P('i'); await T('see '); await T('[['); await W(300);
  const geo = await page.evaluate(() => { const s = document.querySelector('#ed .slip.on'), ln = document.querySelectorAll('#ed-hl .ln')[0]; if(!s || !ln) return null; return {slipTop: s.getBoundingClientRect().top, lineBottom: ln.getBoundingClientRect().bottom}; });
  out.info.geo = geo; out.ok.pickerUnderLine = !!geo && geo.slipTop >= geo.lineBottom - 1;
  await P('Escape'); await P('Escape'); await P('Escape'); await P('Escape');
  await P('Space', '6'); await W(300);
  out.info.empty = await page.evaluate(() => [...document.querySelectorAll('#layer .dayhead, #layer .vempty')].map(e => e.textContent));
  out.ok.emptyPlaceNoZero = out.info.empty.some(t => /Empty/.test(t)) && !out.info.empty.some(t => /(^|\D)0 cards/.test(t));
  await page.goto(BASE + '2026-11-23T09:00'); await W(700); await P('Space', '1'); await W(300);
  const bk = await page.evaluate(() => { const b = document.querySelector('#bk'), v = document.querySelector('.dview'); if(!b || b.hidden || !v) return {shown: !!(b && !b.hidden)}; const r = b.getBoundingClientRect(), q = v.getBoundingClientRect(); return {shown: true, clear: r.bottom <= q.top || r.top >= q.bottom || r.right <= q.left || r.left >= q.right}; });
  out.info.bk = bk; out.ok.backupClearsSwitch = bk.shown && bk.clear;
  await page.screenshot({path: '/workspace/review-scratch/o56-backup.png'});
  out.errs = errs; out.failed = Object.entries(out.ok).filter(([, v]) => v !== true).map(([k]) => k); out.pass = !out.failed.length && !errs.length; return out;
}
