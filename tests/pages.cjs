// The hosted copy (tools/pages): the site is DeskNotes.html plus its install lines, opens with no network after one visit, shows a new version on the next open,
// and takes a backup made by a copy opened from a file. Fictional notes only.   node tests/pages.cjs
const {chromium} = require('./chrome.cjs'), http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process'), {pathToFileURL} = require('url');
const root = path.resolve(__dirname, '..'), work = fs.mkdtempSync(path.join(os.tmpdir(), 'desknotes-pages-')), site = path.join(work, 'DeskNotes');
cp.execFileSync('python3', [path.join(root, 'tools/pages/build.py'), site]);
const TYPES = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.png': 'image/png', '.webmanifest': 'application/manifest+json'};
let hang = false, asked = 0, slow = 0, bad = '';
const server = http.createServer((q, r) => { if(hang) return; asked++; const p = decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html'), f = path.join(work, p);
  if(bad && f.endsWith('index.html')){ if(bad === 'redirect'){ r.writeHead(302, {Location: '/DeskNotes/DeskNotes.html'}); return r.end(); } r.writeHead(200, {'Content-Type': 'text/html'}); return r.end('<title>Blocked</title>This network blocks this site'); }
  if(!f.startsWith(work) || !fs.existsSync(f)){ r.writeHead(404); return r.end(); } r.writeHead(200, {'Content-Type': TYPES[path.extname(f)] || 'text/plain', 'Cache-Control': 'max-age=600'}); const d = fs.readFileSync(f); if(slow && f.endsWith('index.html')){ r.write(d.subarray(0, 9e5)); setTimeout(() => r.end(d.subarray(9e5)), slow); } else r.end(d); });
(async () => { const ok = {}, errs = []; await new Promise(r => server.listen(0, '127.0.0.1', r)); const port = server.address().port, URL0 = `http://127.0.0.1:${port}/DeskNotes/`;
  const br = await chromium.launch(), ready = p => p.waitForFunction(() => window.__deskReady === true), has = (p, t) => p.evaluate(x => S.cards.some(c => c.t === x), t);
  const app = fs.readFileSync(path.join(root, 'DeskNotes.html'), 'utf8'), idx = fs.readFileSync(path.join(site, 'index.html'), 'utf8'), cut = idx.indexOf('\n<meta name="description"'), end = idx.indexOf('</script>', cut) + 9;
  ok.siteIsTheAppPlusItsHead = idx.slice(0, cut) + idx.slice(end) === app; ok.plainFileIsUntouched = fs.readFileSync(path.join(site, 'DeskNotes.html'), 'utf8') === app;
  ok.appHasNoHostedLines = !/serviceWorker|webmanifest/.test(app);
  const man = JSON.parse(fs.readFileSync(path.join(site, 'manifest.webmanifest'), 'utf8')); ok.iconsExist = man.icons.every(i => fs.existsSync(path.join(site, i.src)));
  // a copy opened from a file writes a note and backs up
  const c1 = await br.newContext({acceptDownloads: true}), a = await c1.newPage(); a.on('pageerror', e => errs.push('file: ' + e.message)); await a.goto(pathToFileURL(path.join(root, 'DeskNotes.html')).href); await ready(a);
  await a.keyboard.press('Control+k'); await a.keyboard.type('Water the ferns'); await a.keyboard.press('Enter'); await a.waitForTimeout(300); ok.fileKeepsANote = await has(a, 'Water the ferns');
  await a.keyboard.press('Space'); await a.keyboard.press('s'); await a.waitForTimeout(200); const [dl] = await Promise.all([a.waitForEvent('download'), a.keyboard.press('x')]); const zip = path.join(work, 'backup.zip'); await dl.saveAs(zip); ok.spaceSxDownloadsAZip = /\.zip$/.test(dl.suggestedFilename());
  // the hosted copy starts empty, and the zip dropped on it brings the note
  const c2 = await br.newContext(), p = await c2.newPage(); p.on('pageerror', e => errs.push('site: ' + e.message)); await p.goto(URL0); await ready(p); ok.startsEmpty = !(await has(p, 'Water the ferns')) && await p.evaluate(() => S.cards.length === 0);
  const drop = b64 => p.evaluate(b => { const bin = atob(b), u = Uint8Array.from(bin, x => x.charCodeAt(0)), dt = new DataTransfer(); dt.items.add(new File([u], 'backup.zip', {type: 'application/zip'})); document.body.dispatchEvent(new DragEvent('drop', {dataTransfer: dt, bubbles: true, cancelable: true})); }, b64);
  await drop(fs.readFileSync(zip).toString('base64')); await p.waitForTimeout(700); ok.zipDroppedBringsTheNote = await has(p, 'Water the ferns');
  const n1 = await p.evaluate(() => S.cards.length); await drop(fs.readFileSync(zip).toString('base64')); await p.waitForTimeout(700); ok.droppedTwiceAddsNothing = await p.evaluate(() => S.cards.length) === n1;
  await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForFunction(() => caches.open('desknotes-app').then(c => c.match('./')).then(r => !!r)); ok.workerInstalled = true; await p.waitForTimeout(800);
  // no network: it opens, notes and all, by the bare address and with a query
  await c2.setOffline(true); await p.reload(); await ready(p); ok.opensOffline = await has(p, 'Water the ferns'); await p.goto(URL0 + '?demo'); await p.waitForTimeout(500); ok.demoOffline = await p.evaluate(() => S.cards.length > 5); await c2.setOffline(false);
  // a new version is there the next time it opens, inside the ten minutes the browser may keep the old one
  fs.writeFileSync(path.join(site, 'index.html'), idx.replace('<title>DeskNotes</title>', '<title>DeskNotes</title><meta name="next" content="1">')); await p.goto(URL0); await ready(p); ok.newVersionOnNextOpen = await p.evaluate(() => !!document.querySelector('meta[name=next]')); ok.notesStay = await has(p, 'Water the ferns');
  // a network that hangs: the kept copy opens
  hang = true; const t0 = Date.now(); await p.goto(URL0); await ready(p); ok.hangingNetworkOpensTheKeptCopy = await has(p, 'Water the ferns'); const waited = Date.now() - t0; hang = false; server.closeAllConnections?.();
  // a slow network: the kept copy opens in time, the download goes on, and the next open has it
  const v3 = idx.replace('<title>DeskNotes</title>', '<title>DeskNotes</title><meta name="next" content="3">'), ver = () => p.evaluate(() => document.querySelector('meta[name=next]')?.content || ''); fs.writeFileSync(path.join(site, 'index.html'), v3);
  slow = 8000; await p.goto(URL0); await ready(p); const s1 = await ver(); await p.waitForTimeout(3500); slow = 0; hang = true; await p.goto(URL0); await ready(p); ok.slowDownloadIsThereNextTime = s1 === '1' && await ver() === '3'; hang = false; server.closeAllConnections?.();
  // what is not DeskNotes never replaces it
  for(const b of ['redirect', 'blocked']){ bad = b; await p.goto(URL0); await ready(p); const on = await has(p, 'Water the ferns'); await c2.setOffline(true); await p.goto(URL0); await ready(p); ok[b + 'PageNeverReplacesTheApp'] = on && await ver() === '3'; await c2.setOffline(false); } bad = '';
  let inst = null; try{ const s = await c2.newCDPSession(p); const m = await s.send('Page.getAppManifest'); inst = m.errors; ok.manifestReads = inst.length === 0; }catch(e){ inst = String(e.message); }
  ok.noPageErrors = !errs.length; await br.close(); server.close(); server.closeAllConnections?.(); const pass = Object.values(ok).every(Boolean); console.log(JSON.stringify({pass, ok, info: {waited, asked, inst, errs}}, null, 1)); fs.rmSync(work, {recursive: true, force: true}); console.log(pass ? 'PASS all' : 'FAIL'); process.exit(pass ? 0 : 1); })().catch(e => { console.error(e); process.exit(2); });
