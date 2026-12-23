async (page, ctx, bn) => {
  // The notes folder (INTENT D-53/D-54), fictional data only. Chromium: two folder desks (Mac, Win) share one folder through a mock of the File System Access API whose contents the test copies
  // between desks like iCloud does (so it can make conflict copies and missing files on purpose), plus a zip-only desk (Lin). WebKit (Safari path): no folder writing; zips, the Sync panel, and reading a real folder through the picker.
  const fs = require('fs'), os = require('os'), path = require('path');
  const URL = 'file:///workspace/lifeos/DeskNotes.html?mine&now=2026-11-17T09:00';
  const browser = ctx.browser(), errs = [], out = {ok: {}, info: {}}, W = (p, ms) => p.waitForTimeout(ms || 60);
  const MOCK = () => { // an in-memory folder: path -> {d: text | {b: base64}, m: lastModified}
    const st = window.__fsStore = {f: {}, dirs: new Set(['']), m: 1};
    const join = (a, b) => a ? a + '/' + b : b, nf = () => Object.assign(new Error('not found'), {name: 'NotFoundError'});
    class F { constructor(p, n){ this.kind = 'file'; this.name = n; this.p = p; } async getFile(){ const e = st.f[this.p]; if(!e) throw nf(); const d = typeof e.d === 'string' ? e.d : Uint8Array.from(atob(e.d.b), c => c.charCodeAt(0)); return new File([d], this.name, {lastModified: e.m}); }
      async createWritable(){ let buf = ''; const p = this.p; return {write: async x => { buf = x; }, close: async () => { let d = buf; if(typeof d !== 'string'){ const u = new Uint8Array(d.buffer ? d.buffer : d); let s = ''; u.forEach(c => s += String.fromCharCode(c)); d = {b: btoa(s)}; } st.f[p] = {d, m: ++st.m}; }}; } }
    class D { constructor(p, n){ this.kind = 'directory'; this.name = n; this.p = p; }
      async getDirectoryHandle(n, o){ const p = join(this.p, n); if(!st.dirs.has(p)){ if(!(o && o.create)) throw nf(); st.dirs.add(p); } return new D(p, n); }
      async getFileHandle(n, o){ const p = join(this.p, n); if(!st.f[p]){ if(!(o && o.create)) throw nf(); st.f[p] = {d: '', m: ++st.m}; } return new F(p, n); }
      async removeEntry(n){ const p = join(this.p, n); if(!st.f[p]) throw nf(); delete st.f[p]; }
      async *entries(){ const pre = this.p ? this.p + '/' : '', seen = new Set(); for(const k of Object.keys(st.f)) if(k.startsWith(pre)){ const r = k.slice(pre.length); if(!r.includes('/')) yield [r, new F(k, r)]; else { const dn = r.split('/')[0]; if(!seen.has(dn)){ seen.add(dn); yield [dn, new D(pre + dn, dn)]; } } }
        for(const dd of st.dirs) if(dd.startsWith(pre) && dd !== this.p && !dd.slice(pre.length).includes('/') && !seen.has(dd.slice(pre.length))){ seen.add(dd.slice(pre.length)); yield [dd.slice(pre.length), new D(dd, dd.slice(pre.length))]; } }
      async queryPermission(){ return 'granted'; } async requestPermission(){ return 'granted'; } }
    window.showDirectoryPicker = async () => new D('', 'DeskNotes');
    window.__fsDump = () => ({f: st.f, dirs: [...st.dirs]}); window.__fsLoad = x => { st.f = JSON.parse(JSON.stringify(x.f)); st.dirs = new Set(x.dirs); st.m = Math.max(st.m, ...Object.values(st.f).map(e => e.m), 1) + 1; }; };
  const open = async (name, mock) => { const c = await browser.newContext({viewport: {width: 1512, height: 982}, acceptDownloads: true}); if(mock) await c.addInitScript(MOCK); const p = await c.newPage(); p.on('pageerror', e => errs.push(name + ': ' + e.message)); p.on('dialog', d => d.dismiss());
    await p.goto(URL); await p.evaluate(() => localStorage.clear()); await p.reload(); await W(p, 400); await p.evaluate(n => { const me = deskMe(); me.name = n; localStorage.setItem(MEKEY, JSON.stringify(me)); }, name); return {name, c, p}; };
  const add = (d, t, n) => d.p.evaluate(([t, n]) => { const c = mk(t, {notes: n, created: iso(simNow())}); c.made = true; S.cards.push(c); derive(c); touch(c); mineSave(); }, [t, n]);
  const edit = (d, t, n, st) => d.p.evaluate(([t, n, st]) => { const c = S.cards.find(x => x.t === t); setNotes(c, n); derive(c); touch(c); if(st) c.changed = st; mineSave(); }, [t, n, st]);
  const card = (d, t) => d.p.evaluate(t => S.cards.filter(x => x.t === t && !x.occOf && !x.virt).map(c => ({n: c.notes.trim(), hist: (c.hist || []).map(h => String(h.notes).trim())})), t);
  const snap = d => d.p.evaluate(() => liveCards().map(c => c.uid + '|' + c.t + '|' + c.notes.trim()).sort());
  const send = (d, full) => d.p.evaluate(async full => { const m = syncMake(full), u = new Uint8Array(await zipMake(m.files).arrayBuffer()); let s = ''; u.forEach(x => s += String.fromCharCode(x)); return {b64: btoa(s), n: m.cs.length, names: m.files.map(f => f.name)}; }, !!full);
  const recv = (d, m) => d.p.evaluate(async b64 => { const u = Uint8Array.from(atob(b64), c => c.charCodeAt(0)); await ownImport(u.buffer); return document.querySelector('#note').textContent; }, m.b64);
  const sync = async d => { await d.p.evaluate(() => fsSync('test')); await W(d.p, 30); };
  const files = d => d.p.evaluate(() => Object.keys(window.__fsStore.f).sort());
  const icloud = async (from, to, tweak) => { let x = await from.p.evaluate(() => window.__fsDump()); if(tweak) x = tweak(x); await to.p.evaluate(x => window.__fsLoad(x), x); };
  const T = {};
  if(bn === 'chromium'){
    const Mac = await open('Mac', true), Win = await open('Win', true), Lin = await open('Lin', false);
    await Mac.p.evaluate(() => fsPick()); await W(Mac.p, 100);
    for(let i = 1; i <= 10; i++) await add(Mac, 'Note ' + i, 'v1 of note ' + i);
    await sync(Mac); let fl = await files(Mac);
    out.ok.folderHoldsEveryNote = fl.filter(f => /^notes\/\d{4}-\d{2}\/[^/]+-note-\d+\.md$/.test(f)).length === 10 && fl.some(f => /^ledger\/.+\.txt$/.test(f)) && fl.includes('inbox/done') === false;
    // a fresh device catches up from the folder
    await icloud(Mac, Win); await Win.p.evaluate(() => fsPick()); await W(Win.p, 150);
    out.ok.freshDeviceFromFolder = JSON.stringify(await snap(Win)) === JSON.stringify(await snap(Mac));
    out.ok.winLearnsMacFromLedger = await Win.p.evaluate(() => Object.values(deskPeers()).some(p => p.name === 'Mac'));
    // an edit travels through the folder
    await edit(Win, 'Note 1', 'Win wrote this'); await sync(Win); await icloud(Win, Mac); await sync(Mac);
    out.ok.editTravelsByFolder = (await card(Mac, 'Note 1'))[0].n === 'Win wrote this';
    // iCloud conflict copy: both edit Note 2; iCloud keeps Mac's file and adds Win's as "… 2.md"
    await edit(Mac, 'Note 2', 'Mac at 09:40', '2026-11-17 09:40'); await edit(Win, 'Note 2', 'Win at 09:45', '2026-11-17 09:45'); await sync(Mac); await sync(Win);
    const wdump = await Win.p.evaluate(() => window.__fsDump()); const wname = Object.keys(wdump.f).find(k => /note-2\.md$/.test(k));
    await icloud(Mac, Mac, x => { x.f[wname.replace(/\.md$/, ' 2.md')] = {d: wdump.f[wname].d, m: 9e6}; return x; });
    await sync(Mac); const n2 = (await card(Mac, 'Note 2'))[0]; fl = await files(Mac);
    out.ok.conflictCopyMerged = n2.n === 'Win at 09:45' && n2.hist.includes('Mac at 09:40'); out.ok.conflictCopyRemoved = !fl.some(f => / 2\.md$/.test(f)); out.info.n2 = n2;
    await icloud(Mac, Win); await sync(Win); out.ok.bothAgreeAfterConflict = (await card(Win, 'Note 2'))[0].n === 'Win at 09:45';
    // a missing file is not a deletion: the note stays and its file comes back
    const n3 = fl.find(f => /note-3\.md$/.test(f)); await icloud(Mac, Mac, x => { delete x.f[n3]; return x; }); await sync(Mac);
    out.ok.missingFileNotADeletion = (await card(Mac, 'Note 3')).length === 1 && (await files(Mac)).includes(n3);
    // a zip-only desk: fresh from a full zip
    const full = await send(Mac, true); await recv(Lin, full);
    out.ok.freshDeviceFromFullZip = (await snap(Lin)).length === 10;
    out.ok.zipCarriesHeardLedgers = full.names.some(n => /^ledger-.+\.txt$/.test(n)); out.ok.linLearnsWinThroughMac = await Lin.p.evaluate(() => Object.values(deskPeers()).some(p => p.name === 'Win'));
    // Lin's change zip lands in inbox/ (Safari's download folder): imported once, then moved to inbox/done
    await edit(Lin, 'Note 4', 'Lin wrote this'); const lz = await send(Lin);
    await icloud(Mac, Mac, x => { x.f['inbox/lin.zip'] = {d: {b: lz.b64}, m: 9e6 + 1}; x.dirs.push('inbox'); return x; }); await sync(Mac); fl = await files(Mac);
    out.ok.inboxZipImported = (await card(Mac, 'Note 4'))[0].n === 'Lin wrote this'; out.ok.inboxZipMovedToDone = fl.includes('inbox/done/lin.zip') && !fl.includes('inbox/lin.zip');
    const u0 = await Mac.p.evaluate(() => S.undo.length); await sync(Mac); out.ok.inboxNotImportedTwice = (await Mac.p.evaluate(() => S.undo.length)) === u0;
    // skipped, doubled, out-of-order zips Mac -> Lin
    await edit(Mac, 'Note 5', 'v2', '2026-11-17 10:00'); const X = await send(Mac); await edit(Mac, 'Note 5', 'v3', '2026-11-17 10:10'); const Y = await send(Mac);
    await recv(Lin, Y); await recv(Lin, X); out.ok.outOfOrderKeepsNewest = (await card(Lin, 'Note 5'))[0].n === 'v3';
    const dn = await recv(Lin, Y); out.ok.doubledSkipped = /0 added · 0 updated/.test(dn) || /nothing new/.test(dn);
    await edit(Mac, 'Note 6', 'lost zip edit', '2026-11-17 10:20'); await send(Mac); await edit(Mac, 'Note 7', 'next zip edit', '2026-11-17 10:21'); const nx = await send(Mac); await recv(Lin, nx);
    out.ok.skippedZipHealed = (await card(Lin, 'Note 6'))[0].n === 'lost zip edit' && (await card(Lin, 'Note 7'))[0].n === 'next zip edit';
    // settle: folder Mac<->Win, zips Mac<->Lin
    for(let r = 0; r < 3; r++){ await sync(Mac); await icloud(Mac, Win); await sync(Win); await icloud(Win, Mac); await sync(Mac); await recv(Lin, await send(Mac)); await recv(Mac, await send(Lin)); }
    const a = await snap(Mac), b = await snap(Win), c = await snap(Lin); out.ok.allThreeAgree = JSON.stringify(a) === JSON.stringify(b) && JSON.stringify(b) === JSON.stringify(c); out.info.counts = [a.length, b.length, c.length];
    // the Sync panel
    await Mac.p.evaluate(() => { go('today'); S.sel = null; }); await Mac.p.keyboard.press('Space'); await W(Mac.p, 40); await Mac.p.keyboard.press('s'); await W(Mac.p, 80);
    const pt = await Mac.p.evaluate(() => document.querySelector('#syncp')?.innerText || ''); out.info.panel = pt;
    out.ok.panelShowsFolderAndDesks = /Folder/.test(pt) && /DeskNotes · saved/.test(pt) && /Win/.test(pt) && /Lin/.test(pt) && /send changes/.test(pt) && /:sendall/.test(pt);
    await Mac.p.keyboard.press('Escape'); out.ok.escClosesPanel = !(await Mac.p.evaluate(() => !!document.querySelector('#syncp')));
    // before a reload (a new day, #38): wait out a write in progress, then write the last edit at once, not 2 s later
    await edit(Mac, 'Note 1', 'typed just before midnight');
    const br = await Mac.p.evaluate(async () => { fsSoon(); FS.busy = true; let done = false; const pr = fsBeforeReload().then(() => { done = true; }); await new Promise(r => setTimeout(r, 300)); const early = done; FS.busy = false; await pr; return {early, done, busy: FS.busy}; });
    out.info.beforeReload = br; await icloud(Mac, Win); await sync(Win);
    out.ok.reloadWaitsForTheFolderWrite = br.early === false && br.done === true && br.busy === false && (await card(Win, 'Note 1'))[0].n === 'typed just before midnight';
    // a stalled write cannot hold the reload: a write that never finishes still lets fsBeforeReload return by its deadline
    const stall = await Mac.p.evaluate(async () => { const real = fsSync; window.fsSync = () => new Promise(() => {}); const t0 = Date.now(); await fsBeforeReload(600); const ms = Date.now() - t0; window.fsSync = real; return ms; });
    out.info.stallMs = stall; out.ok.aStalledWriteHasADeadline = stall >= 500 && stall < 1500;
    for(const d of [Mac, Win, Lin]) await d.c.close();
  } else {
    // Safari path: no folder writing in this browser
    const A = await open('Safari'), B = await open('Laptop');
    out.ok.noFolderWriting = await A.p.evaluate(() => !FSOK);
    for(let i = 1; i <= 6; i++) await add(A, 'Note ' + i, 'v1 of note ' + i);
    await A.p.evaluate(() => { go('today'); S.sel = null; }); await A.p.keyboard.press('Space'); await W(A.p, 40); await A.p.keyboard.press('s'); await W(A.p, 80);
    const pt = await A.p.evaluate(() => document.querySelector('#syncp')?.innerText || ''); out.info.panel = pt; out.ok.panelSaysReadOnly = /cannot write one/.test(pt);
    const [dl] = await Promise.all([A.p.waitForEvent('download'), A.p.keyboard.press('s')]); out.ok.sDownloadsZip = /^desknotes-desk-safari-.*\.zip$/.test(dl.suggestedFilename());
    const zb = fs.readFileSync(await dl.path()).toString('base64'); await recv(B, {b64: zb}); out.ok.freshDeviceFromZip = (await snap(B)).length === 6;
    await edit(A, 'Note 1', 'v2', '2026-11-17 10:00'); const X = await send(A); await edit(A, 'Note 1', 'v3', '2026-11-17 10:10'); const Y = await send(A); await recv(B, Y); await recv(B, X);
    out.ok.outOfOrderKeepsNewest = (await card(B, 'Note 1'))[0].n === 'v3';
    // reading a real folder through the picker (what f does in Safari), with a conflict copy and a ledger
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'desknotes-o36-')), root = path.join(dir, 'DeskNotes'); fs.mkdirSync(path.join(root, 'notes'), {recursive: true}); fs.mkdirSync(path.join(root, 'ledger'));
    const C = await open('Reader'); const mds = await A.p.evaluate(() => liveCards().map(c => ({name: `${c.uid}-${slug(c.t).slice(0, 40)}.md`, text: mdOf(c)})));
    mds.forEach(f => fs.writeFileSync(path.join(root, 'notes', f.name), f.text)); const m2 = mds.find(f => /note-2\.md$/.test(f.name));
    fs.writeFileSync(path.join(root, 'notes', m2.name.replace(/\.md$/, ' 2.md')), m2.text.replace('changed: ', 'changed: 2026-11-17 11:00\nx: ').replace('v1 of note 2', 'copy from another Mac'));
    fs.writeFileSync(path.join(root, 'ledger', 'zzfictional.txt'), 'LifeOS ledger 1\nfrom: zzfictional\nname: Work PC\nmade: 2026-11-17 08:00\nseq: 3\nall: 0\n');
    await C.p.evaluate(() => { go('today'); S.sel = null; }); await C.p.keyboard.press('Space'); await W(C.p, 40); await C.p.keyboard.press('s'); await W(C.p, 60);
    const [fc] = await Promise.all([C.p.waitForEvent('filechooser'), C.p.keyboard.press('f')]); await fc.setFiles(root); await W(C.p, 600);
    out.ok.folderReadInSafari = (await snap(C)).length === 6; const c2 = await card(C, 'Note 2'); out.info.c2 = c2;
    out.ok.conflictCopyReadAsVersion = c2.length === 1 && [c2[0].n, ...c2[0].hist].includes('copy from another Mac') && [c2[0].n, ...c2[0].hist].includes('v1 of note 2');
    out.ok.ledgerReadInSafari = await C.p.evaluate(() => Object.values(deskPeers()).some(p => p.name === 'Work PC'));
    fs.rmSync(dir, {recursive: true, force: true}); for(const d of [A, B, C]) await d.c.close();
  }
  out.errs = errs; out.failed = Object.entries(out.ok).filter(([, v]) => v !== true).map(([k]) => k); out.pass = !out.failed.length && !errs.length; return out;
}
