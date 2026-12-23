async (page, ctx, bn) => {
  // Nov 23 (design page, PR 3): any Markdown comes in. Before, mdParse needed O's front matter, so a plain .md imported nothing.
  const BASE = 'file:///workspace/lifeos/DeskNotes.html', out = {ok: {}, info: {}}, errs = [], W = ms => page.waitForTimeout(ms || 300), ev = (f, a) => page.evaluate(f, a);
  page.on('pageerror', e => errs.push(e.message));
  await page.goto(BASE + '?demo'); await ev(() => localStorage.clear());
  await page.goto(BASE + '?mine&now=2026-11-20T09:00'); await W();
  // ===== 1. a plain file through the import button: titled by its heading, the rest is its notes
  await page.keyboard.press('?'); await W(150); await page.keyboard.press('4'); await W(150);
  await page.setInputFiles('#ownfile', {name: 'groceries.md', mimeType: 'text/markdown', buffer: Buffer.from('# Fictional groceries\n\nmilk\neggs\n')}); await W(400);
  const one = await ev(() => S.cards.map(c => ({t: c.t, notes: c.notes, uid: c.uid}))); out.info.one = one;
  out.ok.plainFileBecomesACard = one.length === 1 && one[0].t === 'Fictional groceries' && one[0].notes === 'milk\neggs';
  // ===== 2. a file with no heading: its first line is the title
  await ev(() => ownImportFiles([{name: 'idea.md', text: 'Fictional idea about the porch\nmore words here'}], true)); await W(200);
  const two = await ev(() => S.cards.find(c => /porch/.test(c.t))); out.ok.firstLineIsTheTitle = !!two && two.t === 'Fictional idea about the porch' && two.notes === 'more words here';
  // ===== 3. the same file brought in again with new text updates that card; no second card
  await ev(() => ownImportFiles([{name: 'groceries.md', text: '# Fictional groceries\n\nmilk\neggs\nbread'}], true)); await W(200);
  const three = await ev(() => S.cards.filter(c => c.t === 'Fictional groceries').map(c => c.notes)); out.info.three = three;
  out.ok.sameFileUpdatesNotDuplicates = three.length === 1 && /bread/.test(three[0]);
  // ===== 4. inside a .zip too, beside O's own files; O's own format still round-trips
  const four = await ev(async () => { const own = ownFiles('all').fs.filter(f => /\.md$/.test(f.name)); const z = zipMake([...own, {name: 'notes/plain.md', text: 'Fictional zipped plain note'}]);
    const buf = z instanceof Blob ? await z.arrayBuffer() : z.buffer ? z.buffer : z; const before = S.cards.length; await ownImport(buf); return {before, after: S.cards.length, ts: S.cards.map(c => c.t)}; });
  out.info.four = four;
  out.ok.plainFileInAZip = four.after === four.before + 1 && four.ts.includes('Fictional zipped plain note');
  // ===== 5. it is kept: after a reload the cards are there
  await page.reload(); await W(); out.ok.keptAfterReload = await ev(() => S.cards.length === 3);
  // ===== 6. a broken front-matter file is still refused, not taken as plain text
  out.ok.brokenFrontMatterRefused = await ev(() => mdParse('---\nid: x\nno end') === null);
  out.errs = errs; out.failed = Object.entries(out.ok).filter(([, v]) => v !== true).map(([k]) => k); out.pass = !out.failed.length && !errs.length; return out; }
