async (page, ctx, bn) => {
  // Queue item 2 (Nov 18): a zip is never rejected whole. Import reads any ordinary .zip: compressed entries (the browser's own DecompressionStream), a data descriptor after each entry, files inside a folder,
  // Finder's __MACOSX and .DS_Store extras, a cut-off file. An entry it cannot read is named and skipped; the rest imports. Zips here are built by hand with Node's zlib, and by the real `ditto` (Finder's Compress) when it exists.
  if(typeof ctx === 'string') bn = ctx;
  const fs = require('fs'), zlib = require('zlib'), os = require('os'), path = require('path'), cp = require('child_process');
  const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('dialog', d => { errs.push('dialog: ' + d.message().slice(0, 60)); d.dismiss(); });
  const URL = 'file:///workspace/lifeos/DeskNotes.html?mine&now=2026-11-17T09:00';
  const browser = ctx.browser(), out = {ok: {}, info: {}};
  const W = ms => page.waitForTimeout(ms || 100);
  const open = async () => { const c = await browser.newContext({viewport: {width: 1512, height: 982}}), p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => { errs.push('dialog: ' + d.message().slice(0, 60)); d.dismiss(); }); await p.goto(URL); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(400); return {c, p}; };
  const crcT = (() => { const t = []; for(let n = 0; n < 256; n++){ let c = n; for(let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc = b => { let x = -1; for(const v of b) x = crcT[(x ^ v) & 255] ^ (x >>> 8); return (x ^ -1) >>> 0; };
  // a zip writer with the options real tools use: method 0 or 8, a data descriptor (flag 8) with zeros in the local header, directory entries, any name
  const zipOf = (es, o = {}) => { const parts = [], cen = []; let off = 0;
    for(const e of es){ const nm = Buffer.from(e.name), raw = Buffer.from(e.data), m = e.method == null ? 8 : e.method, body = e.rawBody || (m === 8 ? zlib.deflateRawSync(raw) : raw), cr = e.crc != null ? e.crc : crc(raw), dd = !!(e.descriptor != null ? e.descriptor : o.descriptor), fl = 0x0800 | (dd ? 8 : 0);
      const h = Buffer.alloc(30); h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(fl, 6); h.writeUInt16LE(m, 8); h.writeUInt16LE(0, 10); h.writeUInt16LE(0x4a21, 12); h.writeUInt32LE(dd ? 0 : cr, 14); h.writeUInt32LE(dd ? 0 : body.length, 18); h.writeUInt32LE(dd ? 0 : raw.length, 22); h.writeUInt16LE(nm.length, 26); h.writeUInt16LE(0, 28);
      const ds = dd ? (() => { const d = Buffer.alloc(16); d.writeUInt32LE(0x08074b50, 0); d.writeUInt32LE(cr, 4); d.writeUInt32LE(body.length, 8); d.writeUInt32LE(raw.length, 12); return d; })() : Buffer.alloc(0);
      const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(fl, 8); c.writeUInt16LE(m, 10); c.writeUInt16LE(0, 12); c.writeUInt16LE(0x4a21, 14); c.writeUInt32LE(cr, 16); c.writeUInt32LE(body.length, 20); c.writeUInt32LE(raw.length, 24); c.writeUInt16LE(nm.length, 28); c.writeUInt32LE(off, 42);
      parts.push(h, nm, body, ds); cen.push(c, nm); off += 30 + nm.length + body.length + ds.length; }
    const cs = cen.reduce((a, x) => a + x.length, 0), eo = Buffer.alloc(22); eo.writeUInt32LE(0x06054b50, 0); eo.writeUInt16LE(es.length, 8); eo.writeUInt16LE(es.length, 10); eo.writeUInt32LE(cs, 12); eo.writeUInt32LE(off, 16);
    return Buffer.concat([...parts, ...cen, eo]); };
  const A = await open(); let B = await open();
  // desk A holds three notes (one with an earlier version) and makes a message; its files are what the zips below carry
  await A.p.evaluate(() => { for(const [t, n] of [['Roof quote', 'three quotes, take the middle one'], ['Passport', 'renew before March'], ['Garden', 'beans by May']]){ const c = mk(t, {notes: n, created: iso(simNow())}); c.made = true; S.cards.push(c); derive(c); touch(c); } const c = S.cards.find(x => x.t === 'Garden'); setNotes(c, 'beans by May, tomatoes after'); derive(c); touch(c); c.hist = [{at: '2026-11-16 08:00', t: 'Garden', notes: 'beans'}]; });
  const files = await A.p.evaluate(() => syncMake().files.map(f => ({name: f.name, text: f.text})));
  out.info.files = files.length; const hasMsg = files.some(f => f.name === 'desk-message.txt');
  const entries = (prefix = '', o = {}) => files.map(f => ({name: prefix + f.name, data: f.text, ...o}));
  const imp = async (zip, d) => (d || B).p.evaluate(async b64 => { const u = Uint8Array.from(atob(b64), c => c.charCodeAt(0)); const r = await ownImport(u.buffer); return {r: r ? {added: r.added, updated: r.updated, skipped: r.skipped} : r, note: document.querySelector('#note').textContent, cards: liveCards().map(c => c.t).sort().join(), peers: Object.keys(deskPeers()).length}; }, zip.toString('base64'));
  const fresh = async () => { await B.c.close(); B = await open(); };   // a new desk: the old page would save its cards back on the way out
  const can = await B.p.evaluate(() => typeof DecompressionStream === 'function'); out.info.decompressionStream = can;

  // ===== 1. a compressed zip with data descriptors, files at the top (what a mail gateway or Compress-to-zip tools write)
  const r1 = await imp(zipOf(entries(), {descriptor: true}));
  out.ok.compressedZipImports = !!r1.r && r1.r.added === 3 && r1.cards === 'Garden,Passport,Roof quote'; out.info.compressed = r1.note;
  out.ok.andTheSenderIsLearned = r1.peers === 1 && /has everything you have|lacks/.test(r1.note);
  out.ok.theEarlierVersionCameToo = await B.p.evaluate(() => (S.cards.find(c => c.t === 'Garden').hist || []).some(v => v.notes === 'beans'));
  // the same file again: nothing changes
  const r1b = await imp(zipOf(entries(), {descriptor: true})); out.ok.theSameZipAgainChangesNothing = r1b.r.added === 0 && r1b.r.updated === 0;
  // a compressed zip with sizes in the local header (no descriptor) and stored entries mixed in
  await fresh(); const r1c = await imp(zipOf(entries().map((e, i) => ({...e, method: i % 2 ? 0 : 8})), {descriptor: false})); out.ok.mixedStoredAndCompressed = r1c.r.added === 3;

  // ===== 2. inside a folder, with Finder's extras
  await fresh();
  const finder = [{name: '__MACOSX/', data: ''}, ...entries('Desk messages/'), {name: 'Desk messages/', data: ''}, {name: '__MACOSX/Desk messages/._inventory.txt', data: 'AppleDouble junk \u0000\u0005\u0016\u0007'}, {name: 'Desk messages/.DS_Store', data: 'junk'}, {name: '__MACOSX/Desk messages/._' + files.find(f => /\.md$/.test(f.name)).name, data: '\u0000\u0005\u0016\u0007 not a card'}];
  const r2 = await imp(zipOf(finder, {descriptor: true}));
  out.ok.filesInsideAFolderImport = r2.r.added === 3 && r2.cards === 'Garden,Passport,Roof quote'; out.ok.theSenderIsLearnedFromInsideTheFolder = r2.peers === 1; out.ok.theJunkIsIgnored = !/could not read/.test(r2.note); out.info.folder = r2.note;

  // ===== 3. an entry that cannot be read is named and skipped; the others import
  await fresh();
  const mds = files.filter(f => /\.md$/.test(f.name) && !/history/.test(f.name)); const bad = zipOf([...entries().filter(e => e.name !== mds[0].name), {name: mds[0].name, data: mds[0].text, rawBody: Buffer.from([0x4b, 0xff, 0xff, 0x03, 0x00]), crc: 12345}, {name: 'odd.md', data: 'x', method: 14, rawBody: Buffer.from('xx')}], {descriptor: true});
  const r3 = await imp(bad); out.ok.theGoodEntriesImport = r3.r && r3.r.added === 2; out.ok.theBadOnesAreNamed = /could not read .*odd\.md \(unknown compression\)/.test(r3.note) && /\(damaged\)|\(this browser cannot read it\)/.test(r3.note); out.info.bad = r3.note;
  // a CRC that does not match on a stored entry: skipped, named
  await fresh(); const r3b = await imp(zipOf([...entries(), {name: 'ff-broken.md', data: '---\nid: ff1\n---\n# Broken\n', method: 0, crc: 1}], {descriptor: false})); out.ok.aWrongCrcIsDamaged = r3b.r.added === 3 && /ff-broken\.md \(damaged\)/.test(r3b.note);

  // ===== 4. a zip cut off at the end (no directory): entries that say their size up front still read
  await fresh(); const whole = zipOf(entries(), {descriptor: false}), cut = whole.subarray(0, whole.length - 60);
  const r4 = await imp(cut); out.ok.aCutOffZipDoesNotThrow = !!r4.r && r4.r.added >= 1; out.info.cut = r4.note;
  // something that is not a zip at all
  await fresh(); const r5 = await imp(Buffer.from('this is not a zip file at all')); out.ok.notAZipSaysSo = r5.r === false && /not a \.zip/.test(r5.note);

  // ===== 5. the real Finder: `ditto -c -k --keepParent` (compressed, descriptors, __MACOSX) of a folder holding the message's files
  const dittoOk = fs.existsSync('/usr/bin/ditto');
  out.info.ditto = dittoOk;
  if(dittoOk){ const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'desknotes-zip-')), inner = path.join(dir, 'Desk message'); fs.mkdirSync(inner); for(const f of files) fs.writeFileSync(path.join(inner, f.name), f.text);
    const z = path.join(dir, 'Desk message.zip'); const rc = cp.spawnSync('ditto', ['-c', '-k', '--sequesterRsrc', '--keepParent', inner, z], {encoding: 'utf8'}); out.info.dittoStatus = rc.status;
    const buf = fs.readFileSync(z); await fresh(); const r6 = await imp(buf);
    out.ok.aRealFinderZipImports = rc.status === 0 && r6.r && r6.r.added === 3 && r6.peers === 1; out.info.finder = r6.note;
    const zi = path.join(dir, 'Info-ZIP.zip'); if(fs.existsSync('/usr/bin/zip')){ cp.spawnSync('zip', ['-r', '-q', zi, 'Desk message'], {cwd: dir}); await fresh(); const r7 = await imp(fs.readFileSync(zi)); out.ok.aRealZipCommandZipImports = r7.r && r7.r.added === 3 && r7.peers === 1; }
    fs.rmSync(dir, {recursive: true, force: true}); }

  // ===== 6. O's own stored zip still reads, in both the quick (stored only) and the full reader
  await fresh();
  const own = await A.p.evaluate(async () => { const b = zipMake(syncMake().files), u = new Uint8Array(await b.arrayBuffer()); let s = ''; u.forEach(x => s += String.fromCharCode(x)); return btoa(s); });
  const r8 = await imp(Buffer.from(own, 'base64')); out.ok.oOwnZipStillImports = r8.r.added === 3 && r8.peers === 1;
  out.ok.theQuickReaderNamesWhatItCannotRead = await B.p.evaluate(zip => { const u = Uint8Array.from(atob(zip), c => c.charCodeAt(0)); const r = zipRead(u.buffer); return Array.isArray(r.skipped) && r.skipped.length === 0 && r.length > 3; }, own);

  await A.c.close(); await B.c.close();
  out.errs = errs.filter(e => !/^dialog/.test(e)); out.failed = Object.entries(out.ok).filter(([, v]) => v !== true).map(([k, v]) => k + ' → ' + String(v).slice(0, 300)); out.pass = !out.failed.length && !out.errs.length && !errs.some(e => /^dialog/.test(e)); return out; }
