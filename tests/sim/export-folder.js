// Writes the year's desk as the plaintext notes folder (the #36 layout), through the page's own folder sync and a mock folder picker.
// usage: node export-folder.js <desk-storage.json> <out dir>   (Chromium; fictional data)
const L = require('./lib'), {fs, path, K, W} = L, [storeF, outDir] = process.argv.slice(2);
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
    window.showDirectoryPicker = async () => new D('', 'DeskNotes-test');
    window.__fsDump = () => ({f: st.f, dirs: [...st.dirs]}); window.__fsLoad = x => { st.f = JSON.parse(JSON.stringify(x.f)); st.dirs = new Set(x.dirs); st.m = Math.max(st.m, ...Object.values(st.f).map(e => e.m), 1) + 1; }; };
(async () => { const store = JSON.parse(fs.readFileSync(storeF, 'utf8')), base = JSON.parse(store['desk.mine.v1']).base.slice(0, 10), b = await L.pw.chromium.launch(), ctx = await b.newContext();
  await ctx.addInitScript(MOCK); await ctx.addInitScript(L.PAGE_HELPERS); const page = await ctx.newPage(), d = {page};
  await page.goto(L.fileUrl(L.BUILD, `?mine&now=${base}T09:00`)); await page.evaluate(s => { localStorage.clear(); for(const k in s) localStorage.setItem(k, s[k]); }, store); await page.reload(); await W(d, 800);
  await K(d, 'Space', 's', 'f'); let n = 0; for(let i = 0; i < 60; i++){ await W(d, 500); const m = await page.evaluate(() => Object.keys(window.__fsStore.f).length); if(m && m === n) break; n = m; }
  const dump = await page.evaluate(() => window.__fsDump()); let files = 0;
  for(const [p, e] of Object.entries(dump.f)){ const f = path.join(outDir, p); fs.mkdirSync(path.dirname(f), {recursive: true}); fs.writeFileSync(f, typeof e.d === 'string' ? e.d : Buffer.from(e.d.b, 'base64')); files++; }
  console.log(JSON.stringify({files, top: [...new Set(Object.keys(dump.f).map(p => p.split('/')[0]))].slice(0, 20)})); await b.close(); })();
