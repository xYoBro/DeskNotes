async (page, ctx, bn) => {
  // Nov 28: the desk lives in the browser's bigger store, so the old limit of browser storage (about 5 million characters, ~7,000 cards) is gone: 3,000, 5,000 and 9,000 cards
  // all save in full with no line at the top right. A 5,000-card backup restores into an empty desk, in full, and saves. Real key presses for the backup.
  if(typeof ctx === 'string') bn = ctx;
  const fs = require('fs'); const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('dialog', d => { errs.push('dialog'); d.dismiss(); });
  const MINE = 'file:///workspace/lifeos/DeskNotes.html?mine&now=2026-11-17T09:00';
  const W = ms => page.waitForTimeout(ms || 120), P = k => page.keyboard.press(k), ev = (f, a) => page.evaluate(f, a);
  const out = {ok: {}, info: {}};
  await page.goto(MINE); await ev(() => localStorage.clear()); await page.reload(); await W(500);
  const fill = n => ev(n => { const w = 'garden plan call plumber report budget invoice school trip visit repair taxes insurance renew passport photo meeting agenda draft review'.split(' ');
    for(let i = S.cards.filter(c => !c.occOf && !c.virt).length; i < n; i++){ const x = j => w[(i * 7 + j * 13) % w.length]; const c = mk(x(0) + ' ' + x(1) + ' ' + i, {notes: 'line one about ' + x(2) + '\nsecond line ' + x(3) + ' and more text to look like a real note, a sentence or two long.\n#' + x(4), created: iso(simNow())}); c.made = true; S.cards.push(c); derive(c); if(i % 4 === 0) c.someday = true; }
    mineSave(); return deskSaved().then(d => { const el = document.querySelector('#bk'); return {n: S.cards.filter(c => !c.occOf && !c.virt).length, saved: (d || {cards: []}).cards.length, hidden: el.hidden, text: el.textContent, store: STORE}; }); }, n);
  const a = await fill(3000); out.ok.threeThousandSaveQuietly = a.saved === 3000 && a.hidden;
  const b = await fill(5000); out.ok.fiveThousandSaveQuietly = b.saved === 5000 && b.hidden;
  // back up 5,000 and restore into an empty desk
  await ev(() => { go('today'); renderLayer(); }); const [dl] = await Promise.all([page.waitForEvent('download'), (async () => { await P('Space'); await W(40); await P('s'); await W(200); await P('x'); })()]); const buf = fs.readFileSync(await dl.path());
  out.ok.backupOfFiveThousandIsAZip = buf.slice(0, 2).toString() === 'PK'; out.info.zipMB = +(buf.length / 1048576).toFixed(2);
  await page.goto(MINE); await ev(() => localStorage.clear()); await page.reload(); await W(500); await ev(() => { S.cards = []; S.desk = []; });
  const r = await ev(b64 => { const u = Uint8Array.from(atob(b64), c => c.charCodeAt(0)); ownImportFiles(zipRead(u.buffer), true); render(); mineSave(); return deskSaved().then(d => ({n: S.cards.filter(c => !c.occOf && !c.virt).length, saved: (d || {cards: []}).cards.length})); }, buf.toString('base64'));
  out.ok.restoreBringsBackFiveThousand = r.n === 5000 || JSON.stringify(r); out.ok.restoredDeskSaves = r.saved === 5000 || JSON.stringify(r);
  // the old limit is gone: 9,000 cards save in full, quietly, and come back on a reload
  const c = await fill(9000); out.info.nine = c; out.ok.nineThousandSaveQuietly = (c.saved === 9000 && c.hidden && c.store === 'idb') || JSON.stringify(c);
  await page.reload(); await W(800); out.ok.nineThousandComeBack = await ev(() => S.cards.filter(c => !c.occOf && !c.virt).length) === 9000;
  out.errs = errs.filter(e => e !== 'dialog'); out.failed = Object.entries(out.ok).filter(([, v]) => v !== true).map(([k, v]) => k + ' → ' + String(v).slice(0, 300)); out.pass = !out.failed.length && !out.errs.length; return out; }
