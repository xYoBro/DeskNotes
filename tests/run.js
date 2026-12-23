// usage: node run.js <test.js> chromium,webkit out.json   (needs `npm i playwright`; a test is an `async (page, ctx, browserName) => result` expression)
// It exits 0 only when the test ran and passed. Anything else is a failure: an error, a check that is not true, a page error, or a result that says neither pass nor fail (see verdict). tests/all.cjs runs them all.
// Paths come from the environment, not from the test files:
//   DESKNOTES_DIR  the checkout the tests open (default: this checkout, found from this file's place)
//   O_SHOTS     where screenshots go (default: the system temp folder)
// The tests still name file:///workspace/lifeos/… and /workspace/review-scratch/…; this runner swaps those for the two settings above before it runs a test, so no test needs editing.
const pw = require('./chrome.cjs'), fs = require('fs'), path = require('path'), os = require('os'), {pathToFileURL} = require('url');
const ROOT = path.resolve(process.env.DESKNOTES_DIR || process.env.LIFEOS_DIR || path.join(__dirname, '..')), SHOTS = path.resolve(process.env.O_SHOTS || os.tmpdir());
const fwd = p => p.split(path.sep).join('/');   // C:\x\y is C:/x/y, which Node's fs reads on Windows too
const URL_ROOT = pathToFileURL(ROOT).href, DRIVE = !fwd(ROOT).startsWith('/');   // file:///C:/x on Windows, file:///workspace/x elsewhere
// file:// URLs get the URL form; every other mention is a file path and gets the plain form, so fs calls never see /C:/…
// A test that builds a URL as 'file://' + path gets the third slash a drive letter needs.
const localize = src => { let s = src.split('file:///workspace/lifeos/').join(URL_ROOT + '/').split('/workspace/lifeos/').join(fwd(ROOT) + '/').split('/workspace/review-scratch/').join(fwd(SHOTS) + '/');
  if(DRIVE) s = s.split("'file://' + ").join("'file:///' + ").split('`file://${').join('`file:///${'); return s; };
/* why a result is not a pass, or '' when it is one */
function verdict(r){ if(!r || typeof r !== 'object' || Array.isArray(r)) return 'gave no result to judge'; if(r.error) return 'error: ' + r.error; if(r.cixStale) return 'a kept answer was stale: ' + r.cixStale.join(' | ');
  const why = [], ok = r.ok && typeof r.ok === 'object' ? Object.entries(r.ok) : []; for(const k of ['pass', 'allOk']) if(k in r && r[k] !== true) why.push(k + ' is ' + JSON.stringify(r[k])); if(r.ok ? !ok.length : !('pass' in r)) why.push('it checked nothing');
  const bad = ok.filter(([, v]) => v !== true).map(([k, v]) => k + (v === false ? '' : ' → ' + String(JSON.stringify(v)).slice(0, 200))); if(bad.length) why.push('not true: ' + bad.join(', '));
  if(Array.isArray(r.failed) && r.failed.length && !bad.length) why.push('failed: ' + r.failed.join(', ')); for(const [k, v] of [...Object.entries(r), ...Object.entries(r.info || {})]) if(/^(page)?(errs?|errors?)$/i.test(k) && (Array.isArray(v) ? v.length : typeof v === 'string' && v)) why.push('page errors: ' + String(Array.isArray(v) ? v.join(' | ') : v).slice(0, 400)); return why.join('; '); }
process.exitCode = 1;   // until a verdict says otherwise: a test that never finishes lets Node run out of work and end quietly
(async () => { const [file, brs = 'chromium', out] = process.argv.slice(2); const fn = eval(localize(fs.readFileSync(file, 'utf8'))); const res = {};
  await Promise.all(brs.split(',').map(async b => { const br = await pw[b].launch(); const ctx = await br.newContext({viewport: {width: 1512, height: 982}}); const stale = [];
    if(process.env.DESK_CIXCHECK){ await ctx.addInitScript(() => { window.CIXCHECK = true; }); ctx.on('page', p => p.on('console', m => { if(/cix stale/.test(m.text())) stale.push(m.text()); })); }   // DESK_CIXCHECK=1: every cached answer is checked against a fresh one
    const ready = p => { for(const m of ['goto', 'reload', 'goBack', 'goForward']){ const f = p[m].bind(p); p[m] = async (...a) => { const r = await f(...a); await p.waitForFunction(() => !document.getElementById('desk-main') || window.__deskReady === true, null, {timeout: 20000}).catch(() => {}); return r; }; } };
    ctx.on('page', ready); { const nc = br.newContext.bind(br); br.newContext = async (...a) => { const c = await nc(...a); c.on('page', ready); if(process.env.DESK_CIXCHECK){ await c.addInitScript(() => { window.CIXCHECK = true; }); c.on('page', p => p.on('console', m => { if(/cix stale/.test(m.text())) stale.push(m.text()); })); } return c; }; }   // your own desk starts once the bigger store has been read: every page waits for that after it loads
    const page = await ctx.newPage();
    try { res[b] = await fn(page, ctx, b); } catch(e) { res[b] = {error: String(e && e.stack || e)}; } if(stale.length) res[b] = {cixStale: [...new Set(stale)].slice(0, 20), was: res[b]}; await br.close(); }));
  const j = JSON.stringify(res, null, 1); if(out) fs.writeFileSync(out, j);
  const bad = Object.entries(res).map(([b, r]) => [b, verdict(r)]).filter(([, w]) => w); bad.forEach(([b, w]) => { if(process.env.GITHUB_ACTIONS && res[b] && typeof res[b] === 'object'){ let n = 0; Object.entries(res[b]).map(([k, v]) => k + ': ' + JSON.stringify(v)).sort((x, y) => x.length - y.length).some(l => { console.error('  ' + l.slice(0, 3000)); return (n += l.length) > 9000; }); }   // GitHub's log is all there is to go by there: the shortest parts first
    console.error(`FAIL ${path.basename(file)} in ${b}: ${w}`); }); process.stdout.write(j + '\n', () => process.exit(bad.length || !Object.keys(res).length ? 1 : 0)); })().catch(e => { console.error('FAIL ' + path.basename(process.argv[2] || '') + ': ' + (e && e.stack || e)); process.exit(1); });
