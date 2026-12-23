async (page, ctx, bn) => {
  // Nov 24 (the owner: link a note to saved files, a PDF or a .docx): a file dropped on an open card, or picked with :attach, is kept (the DeskNotes folder's files/, or this browser without a folder)
  // and the card links it in plain Markdown, [name](files/name). gf or a click opens it; a file dropped on the desk gets a reference card; a backup zip carries the files its cards link; a desk message (Space s s) carries notes only. Fictional files only.
  const URL = 'file:///workspace/lifeos/DeskNotes.html?demo&now=2026-11-16T08:10', out = {ok: {}, info: {}}, errs = [], W = ms => page.waitForTimeout(ms || 150), ev = (f, a) => page.evaluate(f, a), K = async (...ks) => { for(const k of ks){ await page.keyboard.press(k); await W(70); } };
  const noteTx = () => ev(() => (document.querySelector('#note') || {}).textContent || '');
  page.on('pageerror', e => errs.push(e.message));
  const drop = (name, type, body) => ev(([n, t, b]) => { const dt = new DataTransfer(); dt.items.add(new File([b], n, {type: t})); document.body.dispatchEvent(new DragEvent('drop', {dataTransfer: dt, bubbles: true, cancelable: true})); }, [name, type, body]);
  const PDF = '%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj 2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj 3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n';
  await page.goto(URL); await ev(() => localStorage.clear()); await ev(() => new Promise(r => { const q = indexedDB.deleteDatabase('lifeos-folder'); q.onsuccess = q.onerror = q.onblocked = () => r(); })); await page.reload(); await W(400);
  const cid = await ev(() => { const c = O.S.cards.find(x => x.t === 'Draft the garden plan'); O.openEditor(c.id); return c.id; }); await W(300);
  await drop('Fictional lease.pdf', 'application/pdf', PDF); await W(700);
  const c1 = await ev(i => ({notes: O.byId(i).notes, open: !!O.S.ed && O.S.ed.id === i}), cid);
  out.info.notes = c1.notes;
  out.ok.linkWritten = c1.notes.includes('[Fictional lease.pdf](files/Fictional%20lease.pdf)');
  out.ok.aboveTags = /files\/Fictional%20lease\.pdf\)\n#garden$/.test(c1.notes.trim());
  out.ok.stillOpen = c1.open;
  out.ok.chipShows = await ev(() => [...document.querySelectorAll('#ed .chip.file')].some(x => /PDF/.test(x.textContent) && /Fictional lease/.test(x.textContent)));
  out.ok.kept = await ev(async () => { const f = await O.fileGet('Fictional lease.pdf'); return !!f && f.type === 'application/pdf' && f.size > 100; });
  out.ok.noteSaysWhere = /kept with “Draft the garden plan” · in this browser until you choose a folder/.test(await noteTx());
  // the same file again is not linked twice; a different file with that name gets its own
  await drop('Fictional lease.pdf', 'application/pdf', PDF); await W(600);
  out.ok.notTwice = /Already on/.test(await noteTx()) && await ev(i => (O.byId(i).notes.match(/Fictional%20lease\.pdf/g) || []).length === 1, cid);
  await drop('Fictional lease.pdf', 'application/pdf', PDF + '% another\n'); await W(600);
  out.ok.secondName = await ev(i => O.byId(i).notes.includes('[Fictional lease 2.pdf](files/Fictional%20lease%202.pdf)'), cid);
  // gf on the link opens the PDF in a new tab
  const ln = await ev(i => O.byId(i).notes.split('\n').findIndex(l => l.startsWith('[Fictional lease.pdf]')) + 1, cid);
  await K('Escape'); await W(100);
  if(!(await ev(() => !!O.S.ed))) await ev(i => O.openEditor(i), cid);
  await ev(l => { vplace({l, c: 2}, 'n'); }, ln); await W(100);
  // the tab is given the file's own address. Chrome then shows a PDF; a Chrome with no window has no PDF viewer and saves it from that address, which counts the same
  const went = {}; page.context().on('page', p => { p.on('download', d => { went.url = d.url(); }); }); const gotFile = t => !!t && (/^blob:/.test(t.url()) || /^blob:/.test(went.url || ''));
  let tab = null; const tp = page.context().waitForEvent('page', {timeout: 4000}).then(p => tab = p).catch(() => null);
  await K('g', 'f'); await tp; await W(600);
  out.info.tabUrl = tab ? tab.url() : null;
  out.ok.gfOpensTab = gotFile(tab); went.url = '';
  if(tab) await tab.close();
  // a click on the chip opens it too
  if(!(await ev(() => !!O.S.ed))) await ev(i => O.openEditor(i), cid); await W(200);
  let tab2 = null; const tp2 = page.context().waitForEvent('page', {timeout: 4000}).then(p => tab2 = p).catch(() => null);
  await page.click('#ed .chip.file'); await tp2; await W(400);
  out.ok.clickOpensTab = gotFile(tab2); if(tab2) await tab2.close();
  await K('Escape'); await W(150); if(await ev(() => !!O.S.ed)){ await K('Escape'); await W(300); }
  // a file dropped on the desk gets a reference card of its own
  await drop('Fictional meeting notes.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'PK fictional docx'); await W(700);
  const c2 = await ev(() => { const c = O.S.cards.find(x => x.t === 'Fictional meeting notes'); return c && {notes: c.notes, ref: c.isRef, open: !!O.S.ed && O.S.ed.id === c.id, id: c.id}; });
  out.info.c2 = c2;
  out.ok.deskDropMakesCard = !!c2 && c2.notes.trim() === '[Fictional meeting notes.docx](files/Fictional%20meeting%20notes.docx)' && c2.ref === true && c2.open;
  // gf on a .docx saves a copy to Downloads
  await ev(() => vplace({l: 1, c: 2}, 'n')); await W(100);
  let dl = null; const dp = page.waitForEvent('download', {timeout: 4000}).then(d => dl = d).catch(() => null);
  await K('g', 'f'); await dp; await W(300);
  out.ok.docxDownloads = !!dl && dl.suggestedFilename() === 'Fictional meeting notes.docx' && /a copy is in Downloads/.test(await noteTx());
  await K('Escape'); await W(300);
  // u undoes the card
  await K('u'); await W(300);
  out.ok.undoAttach = await ev(() => !O.S.cards.some(x => x.t === 'Fictional meeting notes' && x.place !== 'archive'));
  // Space a on a selected card picks files
  await K('Space', '1'); await W(300);
  const sid = await ev(() => { const i = O.selList()[0]; O.S.sel = i; O.renderLayer(); return i; });
  let fc = null; const fp = page.waitForEvent('filechooser', {timeout: 4000}).then(f => fc = f).catch(() => null);
  await page.keyboard.type(':attach'); await K('Enter'); await fp;
  out.ok.attachCommandPicks = !!fc;
  if(fc){ await fc.setFiles({name: 'Fictional receipt.png', mimeType: 'image/png', buffer: Buffer.from('fictional png')}); await W(700); }
  out.ok.attachCommandAttaches = await ev(i => O.byId(i).notes.includes('[Fictional receipt.png](files/Fictional%20receipt.png)'), sid);
  // a zip carries the linked files, and a desk that lacks them gets them
  let dz = null; const dzp = page.waitForEvent('download', {timeout: 5000}).then(d => dz = d).catch(() => null);
  const names = await ev(async () => { const b = await O.ownExport('all'); return O.zipRead(await b.arrayBuffer()).map(f => f.name); }); await dzp;
  out.info.zipHas = names.filter(n => !/\.md$/.test(n));
  out.ok.zipCarriesFiles = ['Fictional lease.pdf', 'Fictional lease 2.pdf', 'Fictional receipt.png'].every(n => names.includes(n));
  out.ok.zipImportKeepsFiles = await ev(async () => { const b = await O.ownExport('all'); const buf = await b.arrayBuffer();
    await new Promise(r => { const q = indexedDB.deleteDatabase('lifeos-folder'); q.onsuccess = q.onerror = q.onblocked = () => r(); });
    const gone = !(await O.fileGet('Fictional lease.pdf')); await O.ownImport(buf); const back = await O.fileGet('Fictional lease.pdf'); return gone && !!back && back.type === 'application/pdf'; });
  // Nov 24 (the owner: files need not cross between networks): the desk message, Space s s, carries the notes and their links but no files
  const [dm] = await Promise.all([page.waitForEvent('download', {timeout: 5000}), (async () => { await ev(() => { O.S.sel = null; document.activeElement?.blur?.(); }); await K('Space', 's'); await W(150); await K('s'); })()]).catch(() => [null]);
  if(dm){ const buf = require('fs').readFileSync(await dm.path()); const got = await ev(async b => { const fs = O.zipRead(new Uint8Array(b).buffer); return {names: fs.map(f => f.name), md: fs.filter(f => /\.md$/.test(f.name)).map(f => f.text || '').join('\n')}; }, [...buf]);
    out.info.deskZip = got.names; out.ok.deskZipNoFiles = !got.names.some(n => /^Fictional /.test(n)) && got.names.some(n => /\.md$/.test(n)) && /\]\(files\/Fictional%20lease\.pdf\)/.test(got.md); } else out.ok.deskZipNoFiles = false;
  // a link to a file this desk lacks says so
  await ev(async () => { await new Promise(r => { const q = indexedDB.deleteDatabase('lifeos-folder'); q.onsuccess = q.onerror = q.onblocked = () => r(); }); }); await W(100);
  await ev(() => O.fileOpen('files/Fictional%20receipt.png')); await W(300);
  out.ok.missingSaysSo = /is not on this desk · it opens on the desk it was added on/.test(await noteTx());
  // Nov 24 (the owner): dragging a file over the page shows what a drop does, and it goes when the drag stops
  await ev(() => { const dt = new DataTransfer(); dt.items.add(new File(['x'], 'Fictional.pdf')); document.body.dispatchEvent(new DragEvent('dragover', {dataTransfer: dt, bubbles: true, cancelable: true})); }); await W(80);
  out.ok.dropZoneShows = await ev(() => { const z = document.querySelector('#dropz'), r = z.getBoundingClientRect(); return z.classList.contains('on') && /Drop to bring it in/.test(z.textContent) && r.width > innerWidth - 40 && r.height > innerHeight - 40; });
  await W(500); out.ok.dropZoneGoes = await ev(() => !document.querySelector('#dropz').classList.contains('on'));
  // an event card's calendar line is one line in the card's foot, with the card's own day and time beside it, not a second copy
  const evc = await ev(() => { O.icsImport(['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Fictional//EN','X-WR-CALNAME:Family','BEGIN:VEVENT','UID:fict-1','DTSTART:20261122T064500','DTEND:20261122T081500','SUMMARY:Fictional swim','LOCATION:Fictional Aquatic Center\\, 100 Sample Ave\\, Springfield\\, a long address that runs past the card','END:VEVENT','END:VCALENDAR'].join('\r\n'), 'Family.ics'); return document.querySelector('#note').textContent; });
  out.info.icsNote = evc; out.ok.icsSaysWhere = /1 coming up is a card on its day/.test(evc);
  await page.setViewportSize({width: 1024, height: 700}); await W(200);
  await ev(() => O.openEditor(O.S.cards.find(x => x.t === 'Fictional swim').id)); await W(400);
  out.ok.calLineOneLine = await ev(() => { const f = document.querySelector('#ed-from'); if(!f) return false; const a = f.getBoundingClientRect(); return a.height < 26 && !document.querySelector('#ed .foot .chip.where') && /^Sun 22 Nov · 6:45–8:15 · Fictional Aquatic Center$/.test(f.textContent) && /100 Sample Ave/.test(f.title) && !document.querySelector('#ed .foot .hint'); });   // Nov 30: the day and time lead the one line, the place by name; the whole place is in its tooltip
  await K('Escape'); await W(200); await page.setViewportSize({width: 1280, height: 800}); await W(200);
  // help
  await K('?'); await W(200); await K('2'); await W(200);
  out.ok.helpHowTo = await ev(() => /Keep a PDF or document with a note/.test(document.querySelector('#help').textContent));
  await K('3'); await W(200);
  out.ok.helpKeys = await ev(() => /:attach/.test(document.querySelector('#help').textContent));
  await K('Escape');
  out.errs = errs; out.ok.noErrors = !errs.length;
  out.pass = Object.values(out.ok).every(Boolean);
  return out;
}
