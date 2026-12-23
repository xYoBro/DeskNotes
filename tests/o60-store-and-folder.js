async (page, ctx, bn) => {
  // Nov 28 (Core and Rings, step 1): the bigger store and the notes folder by month. Fictional cards only.
  // 1. A change made just before the tab closes is there after a reload. 2. Two tabs, each changing its own cards at once, lose nothing.
  // 3. Past 2,000 changes the log folds into the snapshot and every card is still right. 4. The folder keeps notes in month folders; an older desk's note in notes/ moves into its month,
  // and its old copy goes. 5. A change made in the folder by another computer is taken in by the next save, not written over.
  const URL = 'file:///workspace/lifeos/DeskNotes.html?mine&now=2026-11-17T09:00', out = {ok: {}, info: {}}, errs = [], W = (p, ms) => p.waitForTimeout(ms || 100);
  const browser = ctx.browser();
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
  const ready = p => p.waitForFunction(() => window.__deskReady === true && window.O, null, {timeout: 60000});
  const c1 = await browser.newContext({viewport: {width: 1512, height: 982}, acceptDownloads: true}); await c1.addInitScript(MOCK);
  const p = await c1.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if(m.type() === 'error') errs.push(m.text().slice(0, 160)); });
  await p.goto(URL); await ready(p); await p.evaluate(() => localStorage.clear()); await p.reload(); await ready(p); await W(p, 300);
  // ===== 1. a change made as the tab closes lands
  await p.evaluate(() => { for(let i = 0; i < 40; i++){ const c = mk('Fictional card ' + i, {notes: 'line ' + i, created: '2026-10-0' + (1 + i % 9) + ' 10:00'}); S.cards.push(c); derive(c); } mineSave(); });
  await W(p, 300);
  await p.evaluate(() => { const c = S.cards.find(x => x.t === 'Fictional card 3'); setNotes(c, 'changed as the tab closed'); derive(c); touch(c); });   // no save: pagehide makes it
  await p.reload(); await ready(p); await W(p, 200);
  out.ok.closeSaves = await p.evaluate(() => S.cards.find(x => x.t === 'Fictional card 3').notes === 'changed as the tab closed' && S.cards.length === 40);
  // ===== 2. two tabs at once
  const q = await c1.newPage(); q.on('pageerror', e => errs.push('tab2: ' + e.message)); await q.goto(URL); await ready(q); await W(q, 300);
  await Promise.all([p.evaluate(() => { for(let i = 0; i < 20; i += 2){ const c = S.cards.find(x => x.t === 'Fictional card ' + i); setNotes(c, 'tab one'); derive(c); touch(c); } mineSave(); }),
                     q.evaluate(() => { for(let i = 1; i < 20; i += 2){ const c = S.cards.find(x => x.t === 'Fictional card ' + i); setNotes(c, 'tab two'); derive(c); touch(c); } mineSave(); })]);
  await W(p, 600); await q.close(); await p.reload(); await ready(p); await W(p, 200);
  const two = await p.evaluate(() => { const g = i => S.cards.find(x => x.t === 'Fictional card ' + i).notes; let a = 0, b = 0; for(let i = 0; i < 20; i++){ if(i % 2 ? g(i) === 'tab two' : g(i) === 'tab one') (i % 2 ? b++ : a++); } return {a, b, n: S.cards.length}; });
  out.info.two = two; out.ok.twoTabs = two.a === 10 && two.b === 10 && two.n === 40;
  // ===== 3. the fold: 2,500 more cards, a few changed and removed after, all right after a reload
  const fold = await p.evaluate(async () => { for(let i = 0; i < 2500; i++){ const c = mk('Fictional bulk ' + i, {notes: 'bulk', created: '2026-09-15 10:00'}); S.cards.push(c); derive(c); } mineSave(); await IDBQ; await new Promise(r => setTimeout(r, 2500));
    const logAfter = await new Promise(r => { const t = SB.db.transaction('log'); t.objectStore('log').count().onsuccess = e => r(e.target.result); });
    const c = S.cards.find(x => x.t === 'Fictional bulk 7'); setNotes(c, 'after the fold'); derive(c); touch(c); S.cards = S.cards.filter(x => x.t !== 'Fictional bulk 8'); mineSave(); await IDBQ; return {logAfter}; });
  await p.reload(); await ready(p); await W(p, 200);
  const f2 = await p.evaluate(() => ({n: S.cards.length, seven: (S.cards.find(x => x.t === 'Fictional bulk 7') || {}).notes, eight: S.cards.some(x => x.t === 'Fictional bulk 8'), uids: new Set(S.cards.map(c => c.uid)).size}));
  out.info.fold = {...fold, ...f2}; out.ok.folded = fold.logAfter === 0 && f2.n === 2539 && f2.seven === 'after the fold' && !f2.eight && f2.uids === 2539;
  await p.evaluate(() => { S.cards = S.cards.filter(c => !/^Fictional bulk/.test(c.t)); mineSave(); }); await W(p, 400);
  // ===== 4. month folders
  await p.evaluate(() => fsPick()); await W(p, 300); await p.evaluate(() => fsSync('test')); await W(p, 100);
  let fl = await p.evaluate(() => Object.keys(window.__fsStore.f).filter(k => k.startsWith('notes/')));
  out.ok.byMonth = fl.length >= 39 && fl.every(k => /^notes\/2026-10\/[^/]+\.md$/.test(k));
  // an older desk wrote a note in notes/ itself: read, then moved into its month
  const flat = await p.evaluate(() => { const c = S.cards.find(x => x.t === 'Fictional card 5'), st = window.__fsStore, k = Object.keys(st.f).find(k => k.includes(c.uid)); const txt = st.f[k].d.replace(/changed: .*/, 'changed: 2026-11-17 10:15').replace('tab two', 'edited on an older desk');
    delete st.f[k]; st.f['notes/' + k.split('/')[2]] = {d: txt, m: ++st.m}; return k; });
  await p.evaluate(() => fsSync('test')); await W(p, 100); await p.evaluate(() => fsSync('test')); await W(p, 100);
  const mv = await p.evaluate(k => ({notes: S.cards.find(x => x.t === 'Fictional card 5').notes, month: !!window.__fsStore.f[k], flat: Object.keys(window.__fsStore.f).some(x => /^notes\/[^/]+\.md$/.test(x))}), flat);
  out.info.mv = mv; out.ok.flatMoves = mv.notes === 'edited on an older desk' && mv.month && !mv.flat;
  // ===== 5. a save takes in what another computer changed in that note's file first
  const k6 = await p.evaluate(() => { const c = S.cards.find(x => x.t === 'Fictional card 6'), st = window.__fsStore, k = Object.keys(st.f).find(k => k.includes(c.uid)); st.f[k] = {d: st.f[k].d.replace(/changed: .*/, 'changed: 2026-11-17 10:30').replace('tab one', 'from the other Mac'), m: ++st.m}; return k; });
  await p.evaluate(() => { const c = S.cards.find(x => x.t === 'Fictional card 6'); c.pri = 1; touch(c); return fsSync('save'); }); await W(p, 100);
  const s5 = await p.evaluate(k => ({notes: S.cards.find(x => x.t === 'Fictional card 6').notes, file: window.__fsStore.f[k] && window.__fsStore.f[k].d}), k6);
  out.info.s5 = {notes: s5.notes}; out.ok.saveReadsFirst = /from the other Mac/.test(s5.notes) && /from the other Mac/.test(s5.file || '');
  await c1.close();
  out.errs = errs; out.ok.noErrors = !errs.length;
  out.pass = Object.values(out.ok).every(Boolean);
  return out;
}
