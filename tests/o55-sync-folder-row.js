async (page, ctx, bn) => {
  // Nov 23 (the owner's screenshot): the Sync panel's Folder row, which says to press f, was hidden by the screen-reader class .sr. It shows now.
  const out = {ok: {}, info: {}}, errs = [], W = ms => page.waitForTimeout(ms || 150);
  page.on('pageerror', e => errs.push(e.message));
  await page.goto('file:///workspace/lifeos/DeskNotes.html'); await page.evaluate(() => localStorage.clear()); await page.reload(); await W(500);
  await page.keyboard.press(' '); await W(80); await page.keyboard.press('s'); await W(400);
  const r = await page.evaluate(() => [...document.querySelectorAll('#syncp .srow')].map(e => ({t: e.textContent, h: e.getBoundingClientRect().height})));
  await page.screenshot({path: '/workspace/review-scratch/o55-sync.png'});
  out.info.rows = r; out.ok.folderRowShows = r.length >= 1 && /^Folder/.test(r[0].t) && /f chooses one|f reconnects|reads a folder/.test(r[0].t) && r[0].h > 12;
  out.errs = errs; out.failed = Object.entries(out.ok).filter(([, v]) => v !== true).map(([k]) => k); out.pass = !out.failed.length && !errs.length; return out;
}
