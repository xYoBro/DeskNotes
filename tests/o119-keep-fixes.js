// o119 (Dec 23, the Dec 23 Keep sweep): nothing the owner wrote is lost, doubled or quietly changed on the way through a zip, a .md file or the notes folder.
// 1. a backup or :sendall past 65,535 files reads back whole (zip64), and a backup made before still gives every note back; 2. a .md with another app's front matter (Obsidian) comes in
// with that front matter kept, a file saved with a byte-order mark is the same note, a heading after a typed blank line still reads; 3. "Ask Sam  {about the deck}" stays text (only the app's
// own times are line times); 4. two README.md in two folders of one zip are two notes; 5. a first line's indent travels; 6. a capture or an import undone with u stays gone from the notes folder
// (after a restart and on the other computer), while a newer edit from the other computer is kept; 7. the phone's lines never take the ⌘K box from under typing; 8. ⌘K's words survive a reload;
// 9. a card tossed or done on an earlier day is not "done today", and :tossed lets it go after 30 days; 10. a folder sync takes no undo step: u and CTRL-R take back and redo this desk's own step,
// never another computer's note or edit, and a file this desk only read is never deleted by it; front matter that never closes is refused; same-named files keep their ids in any zip order;
// exactly 65,535 files is zip64; a thought left in ⌘K with Esc outlives a phone sync. Fictional data only. Runs in Chrome (node tests/run.js tests/o119-keep-fixes.js chromium).
async (page, ctx, browserName) => {
  const ok = {}, info = {}, errs = []; page.on('pageerror', e => errs.push(e.message));
  const W = (p, ms) => p.waitForTimeout(ms || 60), browser = ctx.browser();
  const BASE = 'file:///workspace/lifeos/DeskNotes.html';
  await page.goto(BASE + '?demo&now=2026-11-20T09:00'); await W(page, 400);
  const ev = (f, a) => page.evaluate(f, a);

  // 1. past 65,535 files: every entry is read back, from a new zip and from one made before zip64 (its count wrapped)
  const big = await ev(async () => { const N = 66000, fs = []; for(let i = 0; i < N; i++) fs.push({name: 'fictional-' + i + '.md', text: '# Fictional note ' + i + '\nline ' + i});
    const u = new Uint8Array(await zipMake(fs).arrayBuffer()), dv = new DataView(u.buffer), z64 = u.length >= 98 && dv.getUint32(u.length - 98, true) === 0x06064b50;
    const old = z64 ? new Uint8Array([...u.subarray(0, u.length - 98), ...u.subarray(u.length - 22)]) : u.slice(), od = new DataView(old.buffer); od.setUint16(old.length - 14, N & 0xFFFF, true); od.setUint16(old.length - 12, N & 0xFFFF, true);
    const all = await zipReadAll(u.buffer), allOld = await zipReadAll(old.buffer);
    return {z64, n: all.length, last: all.length ? all[all.length - 1].text : '', nOld: allOld.length}; });
  info.big = big;
  ok.bigZipReadsEveryNote = big.n === 66000 && /Fictional note 65999/.test(big.last);
  ok.bigZipSaysZip64 = big.z64 === true;
  ok.oldWrappedBackupReadsAll = big.nOld === 66000;
  ok.smallZipUnchanged = await ev(async () => { const u = new Uint8Array(await zipMake([{name: 'a.md', text: 'x'}]).arrayBuffer()), d = new DataView(u.buffer); return d.getUint32(u.length - 22, true) === 0x06054b50 && d.getUint16(u.length - 12, true) === 1 && (await zipReadAll(u.buffer)).length === 1; });

  // 2. front matter from another app, a byte-order mark, a heading after a blank line
  const yaml = await ev(() => { const n0 = S.cards.length; ownImportFiles([{name: 'fictional-seeds.md', text: '---\ntags: [garden]\naliases: seeds\n---\n\nFictional seed list\nbeans\npeas\n'}, {name: 'fictional-heading.md', text: '---\ntags: x\n---\n# Fictional heading note\nbody line\n'}], true);
    const got = S.cards.slice(n0).map(c => ({t: c.t, notes: c.notes})); return {got, note: document.querySelector('#note').textContent}; });
  info.yaml = yaml;
  ok.otherAppsFrontMatterComesIn = yaml.got.length === 2 && yaml.got.some(c => c.t === 'Fictional seed list') && yaml.got.some(c => c.t === 'Fictional heading note');
  ok.otherAppsFrontMatterKept = yaml.got.some(c => c.t === 'Fictional seed list' && c.notes === '---\ntags: [garden]\naliases: seeds\n---\nbeans\npeas');
  const md = await ev(() => { const c = mk('Fictional round trip', {notes: 'Ask Sam  {about the deck}\nplain line', created: iso(simNow())}); c.uid = 'fictional0001'; c.stamps = [null, '2026-11-20 08:15:02']; const txt = mdOf(c);
    const o = mdParse(txt), bom = mdParse('\uFEFF' + txt), blank = mdParse(txt.replace('\n# Fictional round trip', '\n\n# Fictional round trip')), ind = mk('Fictional indent', {notes: '    indented first line\nsecond', created: iso(simNow())}); ind.uid = 'fictional0002';
    return {notes: o.notes, stamps: o.stamps, bom: bom && {uid: bom.uid, t: bom.t, notes: bom.notes}, blank: blank && {uid: blank.uid, t: blank.t, notes: blank.notes}, indent: mdParse(mdOf(ind)).notes, broken: mdParse('---\nid: x\nno end') === null, brokenBase: mdParse('---\nbase: 1\nid: x\nno end') === null,
      unclosed: [mdParse('---\n', 'a.md'), mdParse('---\nfoo', 'a.md'), mdParse('\uFEFF---\nfoo bar\n', 'a.md'), mdParse('\n\n---\nfoo', 'a.md')].map(o => o && o.t), closedPlain: (mdParse('---\ntags: x\n---\nFictional closed\nbody', 'b.md') || {}).t}; });
  info.md = md;
  ok.bomFileIsTheSameNote = !!md.bom && md.bom.uid === 'fictional0001' && md.bom.t === 'Fictional round trip' && md.bom.notes === md.notes;
  ok.headingAfterBlankLineReads = !!md.blank && md.blank.uid === 'fictional0001' && md.blank.t === 'Fictional round trip' && md.blank.notes === md.notes;
  ok.brokenFrontMatterStillRefused = md.broken && md.brokenBase;
  // front matter that never closes (---, then no closing ---) is refused: read as a note titled ---, its file in notes/ could be renamed and the original deleted
  ok.unclosedFrontMatterRefused = md.unclosed.every(t => t == null) && md.closedPlain === 'Fictional closed';
  // 3. braces at the end of a line are text; the app's own time is still a time
  ok.bracesStayText = md.notes === 'Ask Sam  {about the deck}\nplain line';
  ok.realStampStillRead = md.stamps[1] === '2026-11-20 08:15:02';
  // 5. a first line's indent
  ok.firstLineIndentTravels = md.indent === '    indented first line\nsecond';
  // the day a note arrived reads back as that day, not the next weekday of its name
  const arr = await ev(() => { const c = mk('Fictional arrival', {notes: 'x', created: '2026-11-17 09:00'}); c.uid = 'fictional0003'; c.arrived = S.day; const o = mdParse(mdOf(c)), o2 = mdParse(mdOf(c).replace(/^arrived: (.*)$/m, 'arrived: $1 08:15')); return {want: S.day, got: o.arrived, withTime: o2.arrived}; }); info.arrival = arr;
  ok.arrivedDayReadsBack = arr.got === arr.want && arr.withTime === arr.want;

  // 4. two files of one name in two folders of a zip; the same zip again adds nothing
  const dup = await ev(async () => { const z = zipMake([{name: 'vault/a/README.md', text: '# Fictional A readme\none'}, {name: 'vault/b/README.md', text: '# Fictional B readme\ntwo'}]), buf = await z.arrayBuffer();
    const n0 = S.cards.length; await ownImport(buf.slice(0)); const n1 = S.cards.length; await ownImport(buf.slice(0)); return {first: S.cards.slice(n0, n1).map(c => c.t), again: S.cards.length - n1}; });
  info.dup = dup;
  ok.sameNameTwoFoldersTwoNotes = dup.first.length === 2 && dup.first.includes('Fictional A readme') && dup.first.includes('Fictional B readme');
  ok.sameZipAgainAddsNothing = dup.again === 0;
  // which of two same-named files keeps the plain name (and so the id it always had) does not hang on the order the zip lists them in
  const ord = await ev(async () => { const go = async fs => { const n0 = S.cards.length; await ownImport(await zipMake(fs).arrayBuffer()); const got = Object.fromEntries(S.cards.slice(n0).map(c => [c.t, c.uid])); undo(); return got; };
    const A = {name: 'vault/x/NOTES.md', text: '# Fictional order A\none'}, B = {name: 'vault/y/NOTES.md', text: '# Fictional order B\ntwo'}; return [await go([A, B]), await go([B, A])]; });
  info.order = ord;
  ok.sameNameIdNotOrderDependent = !!ord[0]['Fictional order A'] && !!ord[0]['Fictional order B'] && ord[0]['Fictional order A'] === ord[1]['Fictional order A'] && ord[0]['Fictional order B'] === ord[1]['Fictional order B'];
  // exactly 65,535 files: the end record's 0xFFFF means "see zip64", so the zip64 record is there
  ok.zip64AtExactly65535 = await ev(async () => { const N = 0xFFFF, fs = []; for(let i = 0; i < N; i++) fs.push({name: 'f' + i + '.md', text: 'x'}); const u = new Uint8Array(await zipMake(fs).arrayBuffer()), dv = new DataView(u.buffer); return dv.getUint32(u.length - 98, true) === 0x06064b50 && (await zipReadAll(u.buffer)).length === N; });

  // Review's five a day count rule 6's cards only: a capture to sort (rule 2) that has a schedule does not use one up, whether answered with j or filed
  const rc = await ev(() => { const one = (t, why) => { const c = mk(t, {notes: '', created: iso(simNow())}); c.made = true; derive(c); S.cards.push(c); S.rv[c.id] = {n: 0, ivl: 3, ease: 2.5, due: S.day}; RVWHY.set(c.id, why); return c.id; };
    const d = () => S.rvDone[S.day] || 0, d0 = d(); reviewAct(one('Fictional sorted capture', 'inbox'), 'keep'); const d1 = d(); reviewAct(one('Fictional rule six card', 'rv'), 'keep'); return {d0, d1, d2: d()}; }); info.reviewCount = rc;
  ok.reviewCountOnlyRuleSix = rc.d1 === rc.d0 && rc.d2 === rc.d0 + 1;

  // 6. the notes folder: two desks share one folder through a stand-in of the File System Access API (copied from o36)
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
  const URL = BASE + '?mine&now=2026-11-17T09:00';
  const open = async (name, mock) => { const c = await browser.newContext({viewport: {width: 1512, height: 982}, acceptDownloads: true}); if(mock) await c.addInitScript(MOCK); const p = await c.newPage(); p.on('pageerror', e => errs.push(name + ': ' + e.message)); p.on('dialog', d => d.dismiss());
    await p.goto(URL); await p.evaluate(() => localStorage.clear()); await p.reload(); await W(p, 400); await p.evaluate(n => { const me = deskMe(); me.name = n; localStorage.setItem(MEKEY, JSON.stringify(me)); }, name); return {name, c, p}; };
  const add = (d, t, n) => d.p.evaluate(([t, n]) => { const c = mk(t, {notes: n, created: iso(simNow())}); c.made = true; S.cards.push(c); derive(c); touch(c); mineSave(); }, [t, n]);
  const edit = (d, t, n) => d.p.evaluate(([t, n]) => { const c = S.cards.find(x => x.t === t); setNotes(c, n); derive(c); touch(c); c.changed = '2026-11-17 09:30'; mineSave(); }, [t, n]);
  const titles = d => d.p.evaluate(() => liveCards().map(c => c.t).sort());
  const sync = async (d, why) => { await d.p.evaluate(w => fsSync(w || 'test'), why); await W(d.p, 30); };
  const files = d => d.p.evaluate(() => Object.keys(window.__fsStore.f).sort());
  const icloud = async (from, to, tweak) => { let x = await from.p.evaluate(() => window.__fsDump()); if(tweak) x = tweak(x); await to.p.evaluate(x => window.__fsLoad(x), x); };
  const K = async (p, ...ks) => { for(const k of ks){ await p.keyboard.press(k); await W(p, 50); } }, T = async (p, s) => { for(const ch of s){ await p.keyboard.press(ch === ' ' ? 'Space' : ch); await W(p, 25); } };
  const Mac = await open('Mac', true), Win = await open('Win', true);
  await Mac.p.evaluate(() => fsPick()); await W(Mac.p, 100);
  await add(Mac, 'Fictional stays', 'kept'); await sync(Mac);
  // a capture typed in ⌘K, written to the folder, then u
  await K(Mac.p, 'Control+k'); await T(Mac.p, 'Fictional undone capture'); await K(Mac.p, 'Enter'); await W(Mac.p, 150); await Mac.p.evaluate(() => mineSave()); await sync(Mac);
  const fl0 = await files(Mac); ok.captureReachedTheFolder = fl0.some(f => /fictional-undone-capture\.md$/.test(f));
  await Mac.p.evaluate(() => { if(document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); }); await K(Mac.p, 'u'); await W(Mac.p, 150); await Mac.p.evaluate(() => mineSave()); await sync(Mac);
  // an import, written to the folder, then u
  await Mac.p.evaluate(async () => { const z = zipMake([{name: 'fictional-imported.md', text: '# Fictional undone import\nfrom a zip'}]); await ownImport(await z.arrayBuffer()); mineSave(); }); await sync(Mac);
  const fl1 = await files(Mac); ok.importReachedTheFolder = fl1.some(f => /fictional-undone-import\.md$/.test(f));
  await Mac.p.evaluate(() => { undo(); mineSave(); }); await sync(Mac);
  info.macNow = await titles(Mac);
  ok.undoneGoneHere = !info.macNow.some(t => /undone/.test(t)) && info.macNow.includes('Fictional stays');
  // Mac starts again: everything in the folder is read afresh
  await Mac.p.evaluate(() => { FS.seen = {}; FS.out = {}; FS.mark = new Map(); }); await sync(Mac);
  info.macRestart = await titles(Mac); info.folder = await files(Mac);
  ok.undoneStaysGoneAfterRestart = !info.macRestart.some(t => /undone/.test(t)) && info.macRestart.includes('Fictional stays');
  ok.undoneFilesLeftTheFolder = !info.folder.some(f => /undone/.test(f)) && info.folder.some(f => /fictional-stays\.md$/.test(f));
  await icloud(Mac, Win); await Win.p.evaluate(() => fsPick()); await W(Win.p, 150);
  info.win = await titles(Win);
  ok.undoneNotOnTheOtherComputer = !info.win.some(t => /undone/.test(t)) && info.win.includes('Fictional stays');
  // a newer edit from the other computer is never taken away by an undo here
  await K(Mac.p, 'Control+k'); await T(Mac.p, 'Fictional shared capture'); await K(Mac.p, 'Enter'); await W(Mac.p, 150); await Mac.p.evaluate(() => mineSave()); await sync(Mac);
  await icloud(Mac, Win); await sync(Win); await edit(Win, 'Fictional shared capture', 'Win added this'); await sync(Win); await icloud(Win, Mac);
  await Mac.p.evaluate(() => { undo(); mineSave(); }); await sync(Mac, 'save');
  ok.otherComputersEditStaysInTheFolder = (await files(Mac)).some(f => /fictional-shared-capture\.md$/.test(f));
  await sync(Mac); const sh = await Mac.p.evaluate(() => S.cards.filter(c => c.t === 'Fictional shared capture').map(c => c.notes.trim()));
  info.shared = sh; ok.otherComputersEditComesBack = sh.length === 1 && sh[0] === 'Win added this';

  // 7. the phone's lines wait while ⌘K is being typed in
  await icloud(Mac, Mac, x => { x.f['inbox/phone.txt'] = {d: 'Fictional line from the phone\n', m: 9e6}; x.dirs.push('inbox'); return x; });
  await K(Mac.p, 'Control+k'); await T(Mac.p, 'half typed'); await Mac.p.evaluate(() => fsSync('test')); await W(Mac.p, 60);
  const ph = await Mac.p.evaluate(() => ({on: $('#cap').classList.contains('on'), v: $('#capi').value, filed: S.cards.some(c => c.t === 'Fictional line from the phone')})); info.phone = ph;
  ok.phoneLeavesTypingAlone = ph.on && ph.v === 'half typed' && !ph.filed;
  await K(Mac.p, 'Escape'); await W(Mac.p, 60); await sync(Mac);
  ok.phoneLineFiledAfterwards = await Mac.p.evaluate(() => S.cards.filter(c => c.t === 'Fictional line from the phone').length === 1);
  // the thought left with Esc is still in ⌘K after the phone's line was filed
  await K(Mac.p, 'Control+k'); await W(Mac.p, 80); info.draftAfterPhone = await Mac.p.evaluate(() => $('#capi').value); await K(Mac.p, 'Escape'); await W(Mac.p, 60);
  ok.escDraftSurvivesPhoneSync = info.draftAfterPhone === 'half typed';

  // a folder sync takes no undo step: u takes back this desk's own last step (a toss), and another computer's new note, brought in between, stays here and in the folder
  await add(Mac, 'Fictional mac own', 'mine'); await sync(Mac); await icloud(Mac, Win); await sync(Win);
  await add(Win, 'Fictional win only note', 'typed on Win'); await sync(Win);
  await Mac.p.evaluate(() => { act(S.cards.find(x => x.t === 'Fictional mac own').id, 'toss', 'key', {}); mineSave(); }); const u0 = await Mac.p.evaluate(() => S.undo.length);
  await icloud(Win, Mac); await sync(Mac); const u1 = await Mac.p.evaluate(() => ({n: S.undo.length, has: liveCards().some(c => c.t === 'Fictional win only note')}));
  ok.syncTakesNoUndoStep = u1.has && u1.n === u0;
  await Mac.p.evaluate(() => { undo(); mineSave(); }); await sync(Mac, 'save');
  const au = await Mac.p.evaluate(() => ({win: liveCards().some(c => c.t === 'Fictional win only note'), own: (S.cards.find(c => c.t === 'Fictional mac own') || {}).arch || 'live'})); info.afterU = au;
  ok.uUndoesOwnStepNotTheSync = au.own === 'live' && au.win;
  ok.otherComputersNewNoteFileStays = (await files(Mac)).some(f => /fictional-win-only-note\.md$/.test(f));
  // CTRL-R after another note came in between: the toss comes back and both of the other computer's notes stay
  await icloud(Mac, Win); await sync(Win); await add(Win, 'Fictional win second note', 'also Win'); await sync(Win); await icloud(Win, Mac); await sync(Mac);
  await Mac.p.evaluate(() => { redo(); mineSave(); }); await sync(Mac, 'save');
  const ar = await Mac.p.evaluate(() => ({win: liveCards().some(c => c.t === 'Fictional win only note') && liveCards().some(c => c.t === 'Fictional win second note'), own: (S.cards.find(c => c.t === 'Fictional mac own') || {}).arch || 'live'})); info.afterRedo = ar;
  ok.redoKeepsTheSyncedNote = ar.own === 'tossed' && ar.win && (await files(Mac)).filter(f => /fictional-win-(only|second)-note\.md$/.test(f)).length === 2;
  // a note this desk only read from the folder (never wrote) is never deleted from it when it leaves this desk
  await Mac.p.evaluate(() => { S.cards = S.cards.filter(c => c.t !== 'Fictional win only note'); CXM++; CXT++; CXF++; mineSave(); }); await sync(Mac, 'save');
  ok.readOnlyFileNeverDeleted = (await files(Mac)).some(f => /fictional-win-only-note\.md$/.test(f));
  // an edit from the other computer that comes in after this desk's own step is not taken back by u, here or in the folder (u used to write the older text over it)
  await add(Mac, 'Fictional edit base', 'v1 from Mac'); await sync(Mac); await icloud(Mac, Win); await sync(Win);
  await Mac.p.evaluate(() => { act(S.cards.find(x => x.t === 'Fictional line from the phone').id, 'toss', 'key', {}); mineSave(); });
  await edit(Win, 'Fictional edit base', 'v2 from Win'); await sync(Win); await icloud(Win, Mac); await sync(Mac);
  await Mac.p.evaluate(() => { undo(); mineSave(); }); await sync(Mac, 'save');
  const ue = await Mac.p.evaluate(() => { const st = window.__fsStore.f, k = Object.keys(st).find(f => /fictional-edit-base\.md$/.test(f)); return {notes: (S.cards.find(c => c.t === 'Fictional edit base') || {}).notes, phone: (S.cards.find(c => c.t === 'Fictional line from the phone') || {}).arch || 'live', file: k ? String(st[k].d) : ''}; }); info.uAfterEdit = ue;
  ok.uKeepsOtherComputersEdit = ue.notes === 'v2 from Win' && ue.phone === 'live' && /v2 from Win/.test(ue.file) && !/v1 from Mac/.test(ue.file);
  for(const d of [Mac, Win]) await d.c.close();

  // 8 and 9: one desk across reloads and days. A tab keeps sessionStorage through a reload; the stand-in DOM starts it empty, so here it is kept the same way
  const C = await browser.newContext({viewport: {width: 1512, height: 982}});
  await C.addInitScript(() => { if(!/jsdom/i.test(navigator.userAgent)) return; const P = '__tab:'; Object.defineProperty(window, 'sessionStorage', {configurable: true, value: {getItem: k => localStorage.getItem(P + k), setItem: (k, v) => localStorage.setItem(P + k, String(v)), removeItem: k => localStorage.removeItem(P + k), clear(){}, key(){ return null; }, get length(){ return 0; }}}); });
  const p = await C.newPage(); p.on('pageerror', e => errs.push('day: ' + e.message)); const U = d => BASE + '?mine&now=' + d;
  await p.goto(U('2026-11-17T09:00')); await p.evaluate(() => localStorage.clear()); await p.reload(); await W(p, 500);
  await K(p, 'Control+k'); await T(p, 'Fictional thought mid reload'); await p.reload(); await W(p, 500);
  await K(p, 'Control+k'); await W(p, 100); const d1 = await p.evaluate(() => $('#capi').value); info.draftOpen = d1;
  ok.typedCaptureSurvivesReload = d1 === 'Fictional thought mid reload';
  await K(p, 'Escape'); await p.reload(); await W(p, 500); await K(p, 'Control+k'); await W(p, 100); const d2 = await p.evaluate(() => $('#capi').value); info.draftEsc = d2;
  ok.escDraftSurvivesReload = d2 === 'Fictional thought mid reload';
  if(!d2) await T(p, 'Fictional thought mid reload'); await K(p, 'Enter'); await W(p, 600); await p.reload(); await W(p, 500); await K(p, 'Control+k'); await W(p, 100);
  const d3 = await p.evaluate(() => ({v: $('#capi').value, n: S.cards.filter(c => c.t === 'Fictional thought mid reload').length, ts: S.cards.map(c => c.t)})); info.draftSaved = d3;
  ok.savedCaptureLeavesNoDraft = d3.v === '' && d3.n === 1;
  await K(p, 'Escape');
  await p.evaluate(() => { ['Fictional tossed early', 'Fictional tossed second'].forEach(t => { const c = mk(t, {notes: '', created: iso(simNow())}); c.made = true; S.cards.push(c); derive(c); touch(c); }); act(S.cards.find(c => c.t === 'Fictional tossed early').id, 'toss', 'key', {}); mineSave(); }); await W(p, 300);
  await p.goto(U('2026-11-18T09:00')); await W(p, 600);
  await p.evaluate(() => { act(S.cards.find(c => c.t === 'Fictional tossed second').id, 'toss', 'key', {}); mineSave(); }); await W(p, 300);
  const t2 = await p.evaluate(() => { openTossed(); return drawerList().map(id => (byId(id) || {}).t); }); info.tossedNextDay = t2;
  ok.newestTossFirst = t2[0] === 'Fictional tossed second' && t2.includes('Fictional tossed early');
  await p.goto(U('2026-12-30T09:00')); await W(p, 600);
  const t3 = await p.evaluate(() => { openTossed(); return drawerList().map(id => (byId(id) || {}).t); }); info.tossedLater = t3;
  ok.tossedLeavesAfter30Days = !t3.includes('Fictional tossed early') && !t3.includes('Fictional tossed second') && (await p.evaluate(() => S.cards.filter(c => /Fictional tossed/.test(c.t) && c.arch === 'tossed').length)) === 2;
  await C.close();

  const failed = Object.entries(ok).filter(([, v]) => v !== true).map(([k]) => k);
  return {ok, info, errs, failed, pass: !failed.length && !errs.length}; }
