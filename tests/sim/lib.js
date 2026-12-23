// Shared pieces for the Monte Carlo (mc.js) and the simulated year (year.js). Fictional data only: every desk is a fresh browser context on ?mine.
const pw = require('playwright'), fs = require('fs'), path = require('path'), cp = require('child_process');
const ROOT = path.resolve(process.env.DESKNOTES_DIR || process.env.LIFEOS_DIR || path.join(__dirname, '..', '..'));
const DP = ROOT, BUILD = path.join(ROOT, 'DeskNotes.html');
const fileUrl = (p, q) => require('url').pathToFileURL(p).href + (q || '');
const KEYMAP = JSON.parse(fs.readFileSync(path.join(DP, 'src', 'keymap.json'), 'utf8'));
// seeded random: mulberry32
const rng = seed => { let a = seed >>> 0; const r = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  r.int = n => Math.floor(r() * n); r.pick = xs => xs[Math.floor(r() * xs.length)]; r.chance = p => r() < p; return r; };
const WORDS = ['garden', 'bean', 'shelf', 'boiler', 'kayak', 'lantern', 'quilt', 'harbor', 'maple', 'pickle', 'violin', 'compass', 'meadow', 'teapot', 'ladder', 'orchid', 'pebble', 'saddle', 'thimble', 'walnut', 'zephyr', 'canvas', 'drawer', 'fennel', 'gravel', 'hammock', 'igloo', 'juniper', 'kettle', 'lilac'];
const VERBS = ['Call', 'Fix', 'Buy', 'Plan', 'Read', 'Book', 'Email', 'Clean', 'Sort', 'Draft', 'Return', 'Order', 'Check', 'Paint', 'Water'];
const TAGS = ['garden', 'house', 'money', 'health', 'trip', 'kids', 'work', 'car', 'reading', 'cooking'];
// helpers the harness reads (never writes) inside the page; installed before the page's own script, they look up its globals when called
const PAGE_HELPERS = () => { window.__q = {
  snap: () => JSON.stringify({desk: S.desk, cards: S.cards.filter(c => !c.occOf && !c.virt).map(c => { const o = {id: c.id, created: c.created}; KEEP.forEach(k => { if(!['hist', 'vsnap', 'sync'].includes(k)) o[k] = c[k]; }); return o; })}),
  uids: () => S.cards.filter(c => !c.occOf && !c.virt).map(c => c.uid),
  titles: () => S.cards.filter(c => !c.occOf && !c.virt && c.place !== 'archive').map(c => c.t),
  linked: () => S.cards.filter(c => !c.occOf && !c.virt && c.place !== 'archive' && /\[\[[^\]]+\]\]/.test(c.notes)).map(c => c.t),
  st: () => ({ed: !!S.ed, ask: !!S.ask, tc: !!S.tc, cmd: !!S.cmd, mode: S.mode, desk: S.desk.length, find: !!(S.find && S.find.on), help: !!document.querySelector('#help.on'), sel: S.sel && byId(S.sel) ? byId(S.sel).t : null, syncp: !!S.syncp, hint: !!S.hint, lp: !!S.lp}),
  sums: () => { const m = {}; S.cards.filter(c => !c.occOf && !c.virt).forEach(c => { m[c.uid] = hc(c); }); return m; },
  note: () => (document.querySelector('#note') || {}).textContent || '',
  help: () => { const p = [...document.querySelectorAll('#help .hp-panel')][1]; return p ? [...p.querySelectorAll('.keys > span:not(.kc)')].map(e => e.textContent) : []; },
}; };
const helpWant = [...new Set(KEYMAP.map(r => r.g))].flatMap(g => KEYMAP.filter(r => r.g === g).map(r => r.d));
async function openDesk(browser, name, opt){ opt = opt || {};
  const ctx = await browser.newContext({viewport: {width: 1512, height: 982}, acceptDownloads: true}); await ctx.addInitScript(PAGE_HELPERS); if(opt.init) await ctx.addInitScript(opt.init);
  const page = await ctx.newPage(), d = {name, ctx, page, errs: [], url: fileUrl(BUILD, '?mine&now=' + (opt.now || '2026-11-17T09:00'))};
  const hook = p => { p.on('pageerror', e => d.errs.push(e.message + ' @ ' + String(e.stack || '').split('\n').slice(1, 4).map(x => x.trim().replace(/file:.*DeskNotes.html/, 'O')).join(' < '))); p.on('dialog', x => x.dismiss().catch(() => {})); }; hook(page); d.hook = hook;
  await page.goto(d.url); await page.evaluate(() => localStorage.clear()); await page.reload(); await page.waitForTimeout(300);
  if(name){ await K(d, ':'); await page.keyboard.type('name ' + name); await K(d, 'Enter'); await page.waitForTimeout(100); }
  return d; }
const W = (d, ms) => d.page.waitForTimeout(ms == null ? 40 : ms);
async function K(d, ...ks){ for(const k of ks){ await d.page.keyboard.press(k); await d.page.waitForTimeout(25); } }
const Q = (d, fn, ...a) => d.page.evaluate(([fn, a]) => window.__q[fn](...a), [fn, a]);
async function home(d){ for(let i = 0; i < 5; i++){ const s = await Q(d, 'st'); if(!(s.ed || s.ask || s.tc || s.cmd || s.find || s.help || s.syncp || s.hint || s.lp || s.mode === 'drawer' || s.mode === 'week' || s.mode === 'links' || s.mode === 'review')) break; await K(d, 'Escape'); await W(d, 60); } await K(d, 'Space', '1'); await W(d, 60); }
async function pick(d, t){ await home(d); await K(d, '/'); await d.page.keyboard.type(t); await K(d, 'Enter'); await W(d, 60); let n = 0;
  for(let i = 0; i < 8; i++){ const s = await Q(d, 'st'); if(s.sel === t) return n + 1; await K(d, 'j'); n++; } await home(d); return 0; }   // returns how many results it walked (1 = the first hit)
async function openCard(d, t){ if(!await pick(d, t)) return false; await K(d, 'Enter'); await W(d, 120); const s = await Q(d, 'st'); return s.ed; }
async function closeCard(d){ await K(d, 'Escape', 'Escape'); await W(d, 100); await home(d); }
async function download(d, run){ const dl = d.page.waitForEvent('download', {timeout: 20000}); dl.catch(() => {}); await run(); const f = await dl; return fs.readFileSync(await f.path()); }
const sendZip = d => download(d, async () => { await home(d); await K(d, 'Space', 's', 's'); });
const sendAll = d => download(d, async () => { await home(d); await K(d, ':'); await d.page.keyboard.type('sendall'); await K(d, 'Enter'); });
const backup = d => download(d, async () => { await home(d); await K(d, 'Space', 'x'); });
async function drop(d, name, buf, type){ await d.page.evaluate(([n, b, t]) => { const u = Uint8Array.from(atob(b), c => c.charCodeAt(0)), dt = new DataTransfer(); dt.items.add(new File([u], n, {type: t}));
    document.querySelector('#stage').dispatchEvent(new DragEvent('drop', {dataTransfer: dt, bubbles: true, cancelable: true})); }, [name, buf.toString('base64'), type]);
  for(let i = 0; i < 40; i++){ await W(d, 100); const n = await Q(d, 'note'); if(/Imported|Calendar|could not|nothing new|From /.test(n)) break; } await W(d, 150); return Q(d, 'note'); }
// zip entries -> {name: Buffer}, read by python (stdlib zipfile); a broken entry reads as null
function unzip(buf){ const t = path.join(require('os').tmpdir(), 'sim-' + process.pid + '-' + Math.random().toString(36).slice(2) + '.zip'); fs.writeFileSync(t, buf);
  const out = cp.execFileSync('python3', ['-c', 'import zipfile,sys,json,base64\nz=zipfile.ZipFile(sys.argv[1]);r={}\nfor i in z.infolist():\n  try: r[i.filename]=base64.b64encode(z.read(i)).decode()\n  except Exception: r[i.filename]=None\nprint(json.dumps(r))', t], {encoding: 'utf8', maxBuffer: 1 << 28}); fs.unlinkSync(t);
  const j = JSON.parse(out); for(const k in j) j[k] = j[k] == null ? null : Buffer.from(j[k], 'base64'); return j; }
// flip bytes inside the first .md entry's data, so that entry is damaged and the rest of the zip is not
function damage(buf, r){ const b = Buffer.from(buf); let i = 0;
  while(i < b.length - 30){ if(b.readUInt32LE(i) === 0x04034b50){ const csz = b.readUInt32LE(i + 18), nl = b.readUInt16LE(i + 26), xl = b.readUInt16LE(i + 28), nm = b.slice(i + 30, i + 30 + nl).toString(); const s = i + 30 + nl + xl;
      if(/\.md$/.test(nm) && csz > 4){ for(let k = 0; k < Math.min(6, csz); k++){ const at = s + 1 + (r ? r.int(csz - 1) : k); b[at] = b[at] ^ 0xA5; } return {buf: b, entry: nm}; } i = s + csz; } else i++; }
  return {buf: b, entry: null}; }
module.exports = {PAGE_HELPERS, pw, fs, path, cp, ROOT, DP, BUILD, fileUrl, KEYMAP, helpWant, rng, WORDS, VERBS, TAGS, openDesk, K, W, Q, home, pick, openCard, closeCard, sendZip, sendAll, backup, drop, unzip, damage, download};
