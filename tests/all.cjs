#!/usr/bin/env node
/* Runs every browser test and exits 0 only when each one ran and passed.
     node tests/all.cjs                    all of them, four at a time
     node tests/all.cjs o27 pages          only the ones whose names start so
     node tests/all.cjs --shard 2/8        one eighth of them (GitHub runs the eight side by side)
   Needs `npm i playwright` and Chrome (or DESKNOTES_CHROME=/path/to/chromium). --jobs N sets how many run at once, --out DIR keeps each test's output.
   A test counts as failed when it fails, crashes, hangs past its time, or never ran. A failed one is tried again alone, because a busy computer can miss a key, and has to pass twice in a row; it is then named as unsteady.
   Every .js and .cjs file here is a test, apart from the three named below, so a new one is run without being listed anywhere. A .js test is run by run.js, which judges its result; a .cjs test ends by printing PASS all. */
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const HERE = __dirname, ROOT = path.resolve(HERE, '..'), NOT = new Set(['run.js', 'all.cjs', 'chrome.cjs']), LIMIT = +process.env.DESKNOTES_TEST_LIMIT || 170e3;
// seconds a slow test takes: only used to share them out evenly
const SLOW = {'o2-12day-run.js': 100, 'o24-keymap-integrity.js': 90, 'o39-e2e.js': 65, 'o4-sizes.js': 65, 'o10-traps.js': 60, 'o23-workflow-qa.js': 45, 'o35-space-t-phrase.js': 45, 'o58-file-links.js': 40, 'o14-day-dial.js': 40, 'o13-week.js': 60, 'o9-m0-everywhere.js': 60, 'o63-next-and-trail.js': 40, 'o123-typing-speed-and-leftovers.js': 40, 'o125-new-card-fast-at-scale.js': 38, 'o127-whole-backups.js': 30, 'o74-handoff.js': 30, 'o76-ai-bridge.js': 60};
const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf(n); return i < 0 ? d : args.splice(i, 2)[1]; };
const jobs = Math.max(1, +opt('--jobs', 4)), out = path.resolve(opt('--out', path.join(os.tmpdir(), 'desknotes-tests'))), [shard, of] = opt('--shard', '1/1').split('/').map(Number);
if(!(shard >= 1 && shard <= of)){ console.error('--shard wants something like 2/6'); process.exit(2); }
let tests = fs.readdirSync(HERE).filter(f => /\.[cm]?js$/.test(f) && !NOT.has(f)).sort(); const every = tests.length;
if(args.length){ tests = tests.filter(t => args.some(a => t.startsWith(a.replace(/^.*\//, '')))); const none = args.filter(a => !tests.some(t => t.startsWith(a.replace(/^.*\//, '')))); if(none.length){ console.error('no test called ' + none.join(', ')); process.exit(2); } }
{ const bins = Array.from({length: of}, () => ({s: 0, t: []})); for(const t of [...tests].sort((a, b) => (SLOW[b] || 15) - (SLOW[a] || 15) || (a < b ? -1 : 1))){ const b = bins.reduce((m, x) => x.s < m.s ? x : m); b.s += SLOW[t] || 15; b.t.push(t); } tests = bins[shard - 1].t; }
if(!tests.length){ console.error('no tests to run'); process.exit(2); }
fs.mkdirSync(out, {recursive: true});
const running = new Set(); for(const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { running.forEach(k => { try{ process.kill(-k.pid, 'SIGKILL'); }catch(_){} }); process.exit(130); });
/* one test in a process of its own, in a folder of its own: a .cjs test opens ./DeskNotes.html and writes ./evidence */
function one(t, n){ return new Promise(done => { const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dn-')), log = path.join(out, t + (n > 1 ? '.again' + (n - 1) : '') + '.txt'), fd = fs.openSync(log, 'w'), at = Date.now();
  fs.copyFileSync(path.join(ROOT, 'DeskNotes.html'), path.join(dir, 'DeskNotes.html')); for(const d of ['docs', 'src', 'tools', 'tests']) fs.symlinkSync(path.join(ROOT, d), path.join(dir, d), 'junction'); fs.mkdirSync(path.join(dir, 'evidence')); fs.mkdirSync(path.join(dir, 'shots'));
  const k = cp.spawn(process.execPath, t.endsWith('.cjs') ? [path.join(HERE, t)] : [path.join(HERE, 'run.js'), path.join(HERE, t), 'chromium'], {cwd: dir, detached: process.platform !== 'win32', stdio: ['ignore', fd, fd], env: {...process.env, TZ: 'America/New_York', O_SHOTS: path.join(dir, 'shots')}}); running.add(k);
  let late = false; const kill = setTimeout(() => { late = true; try{ process.kill(-k.pid, 'SIGKILL'); }catch(_){ k.kill('SIGKILL'); } }, LIMIT);
  const end = (code, sig, err) => { clearTimeout(kill); running.delete(k); fs.closeSync(fd); fs.rmSync(dir, {recursive: true, force: true}); const text = fs.readFileSync(log, 'utf8'), lines = text.trim().split('\n'), why = late ? `hung for ${LIMIT / 1000} s` : err ? 'could not start: ' + err.message : code === 0 ? (t.endsWith('.cjs') && lines[lines.length - 1] !== 'PASS all' ? 'it ended without finishing: a .cjs test prints PASS all last' : '') : (lines.filter(l => /^FAIL /.test(l)).pop() || lines.filter(l => /^\S*Error\b/.test(l)).pop() || lines.pop() || 'exit ' + (code ?? sig)).slice(0, 700); done({t, ok: !why, why, text, s: Math.round((Date.now() - at) / 1000), log}); };
  k.once('error', e => end(null, null, e)); k.once('exit', (c, s) => { k.removeAllListeners('error'); end(c, s); }); }); }
(async () => { const at = Date.now(), q = [...tests], res = new Map(); console.log(`${tests.length} of ${every} tests, ${jobs} at a time${of > 1 ? `, part ${shard} of ${of}` : ''}`);
  await Promise.all(Array.from({length: jobs}, async () => { let t; while((t = q.shift())){ const r = await one(t, 1); res.set(t, r); console.log(`${r.ok ? 'pass' : 'FAIL'}  ${t}  ${r.s} s${r.ok ? '' : '\n      ' + r.why}`); } }));
  const shaky = []; for(const r of [...res.values()].filter(r => !r.ok)){ let a = await one(r.t, 2); if(a.ok) a = await one(r.t, 3); if(!a.ok) console.log((r.t.endsWith('.cjs') ? a.text.trim().split('\n').slice(-60).join('\n') : a.text.split('\n{\n')[0]).slice(-12000)); console.log(`again: ${a.ok ? 'pass' : 'FAIL'}  ${r.t}  ${a.s} s${a.ok ? '' : '\n      ' + a.why}`); if(a.ok){ shaky.push(r.t); res.set(r.t, a); } }
  const bad = tests.filter(t => !res.get(t)?.ok); if(shaky.length) console.log(`${process.env.GITHUB_ACTIONS ? '::warning::' : ''}Unsteady, passed only when tried again: ${shaky.join(', ')}`);
  console.log(`${tests.length - bad.length} of ${tests.length} passed in ${Math.round((Date.now() - at) / 1000)} s`); if(bad.length) console.log(`${process.env.GITHUB_ACTIONS ? '::error::' : ''}Failed: ${bad.join(', ')}. Output in ${out}`); process.exit(bad.length ? 1 : 0); })().catch(e => { console.error(e); process.exit(1); });
