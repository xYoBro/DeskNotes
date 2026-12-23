async (page, ctx, bn) => {
  // Nov 30: tools/ai-bridge.py lets :ai ask Claude Code, Codex or Gemini CLI (or any command) on the Mac, on that tool's own sign-in.
  // Stand-in claude, codex and gemini commands play the AIs here (the real ones are unchecked until run with a real sign-in). Fictional cards only.
  const URL = 'file:///workspace/lifeos/DeskNotes.html?demo&now=2026-11-16T20:10&cixcheck', out = {ok: {}, info: {}}, errs = [], W = ms => page.waitForTimeout(ms || 150), ev = (f, a) => page.evaluate(f, a), K = async (...ks) => { for(const k of ks){ await page.keyboard.press(k); await W(70); } };
  page.on('pageerror', e => errs.push(e.message));
  const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process'), http = require('http');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'o76-')), bin = path.join(tmp, 'bin'), seen = path.join(tmp, 'seen.jsonl'); fs.mkdirSync(bin);
  // one stand-in for all three: it notes what it was run with, then answers the way that tool does
  const fake = `#!/usr/bin/env python3
import sys, os, json, time
me = os.path.basename(sys.argv[0]); prompt = sys.stdin.read()
open(${JSON.stringify(seen)}, 'a').write(json.dumps({'me': me, 'argv': sys.argv[1:], 'stdin': prompt, 'cwd': os.getcwd(), 'cwdFiles': os.listdir('.'), 'paidKey': ('ANTHROPIC_API_KEY' if me == 'claude' else 'OPENAI_API_KEY') in os.environ}) + '\\n')
ans = 'Rest first.\\n\`\`\`text\\nHealth:: 5\\nnext: rest at the fictional camp (' + me + ')\\n\`\`\`'
if 'slow on purpose' in prompt: time.sleep(8)
nologin = 'not signed in on purpose' in prompt
if me == 'claude':
    print(json.dumps({'type': 'result', 'subtype': 'success', 'is_error': nologin, 'result': 'Invalid API key · Please run /login' if nologin else ans})); sys.exit(1 if nologin else 0)
if me == 'codex':
    sys.stderr.write('[fictional progress] thinking...\\n')
    if nologin: sys.stderr.write('Error: not logged in. Run codex login.\\n'); sys.exit(1)
    print(ans); sys.exit(0)
if me == 'gemini':
    if nologin: print(json.dumps({'error': {'message': 'Please set an Auth method in settings'}})); sys.exit(1)
    print(json.dumps({'response': ans, 'stats': {}})); sys.exit(0)
print(ans)
`;
  for(const n of ['claude', 'codex', 'gemini', 'mine']){ fs.writeFileSync(path.join(bin, n), fake); fs.chmodSync(path.join(bin, n), 0o755); }
  const PORT = 18000 + Math.floor(Math.random() * 2000), keyFile = path.join(tmp, 'key');
  const env = {...process.env, PATH: bin + ':' + process.env.PATH, ANTHROPIC_API_KEY: 'fictional-paid-key', OPENAI_API_KEY: 'fictional-paid-key'};
  const br = cp.spawn('python3', ['/workspace/lifeos/tools/ai-bridge.py', '--port', String(PORT), '--timeout', '3', '--key-file', keyFile, '--cmd', 'mine', path.join(bin, 'mine') + ' --fictional-flag', '--cmd', 'ghost', 'no-such-command-o76'], {env});
  let said = ''; br.stdout.on('data', d => said += d); br.stderr.on('data', d => said += d);
  for(let i = 0; i < 50 && !/Ctrl-C/.test(said); i++) await W(100);
  out.info.said = said;
  const lines = said.split('\n').map(s => s.trim()).filter(s => s.startsWith(':ai '));
  out.ok.printsTwoLines = lines.length === 2 && lines[0] === `:ai http://localhost:${PORT} claude` && /^:ai key [A-Za-z0-9_-]{16,}$/.test(lines[1]) && /this Mac only/.test(said) && /Found here: claude, codex, gemini, mine, ghost/.test(said);
  out.ok.keyFilePrivate = (fs.statSync(keyFile).mode & 0o077) === 0;
  const KEY = (lines[1] || '').slice(8);
  const raw = (o) => new Promise(res => { const q = http.request({host: '127.0.0.1', port: PORT, method: o.method || 'POST', path: o.path || '/v1/chat/completions', headers: {'Content-Type': 'application/json', ...(o.h || {})}}, r => { let b = ''; r.on('data', d => b += d); r.on('end', () => res({code: r.statusCode, body: b, acao: r.headers['access-control-allow-origin'] || ''})); }); q.on('error', e => res({code: 0, body: String(e)})); q.end(o.body || '{}'); });
  try {
  await page.clock.install({time: new Date('2026-11-16T20:10:00')});
  await page.goto(URL); await ev(() => localStorage.clear()); await page.reload(); await W(400);
  await ev(() => { const mkN = (t, notes, extra) => { const c = mk(t, {raw: true, place: 'drawer', created: '2026-11-10 09:00', notes}); Object.assign(c, extra || {}); derive(c); setRef(c); S.cards.push(c); return c; };
    mkN('Fictional Kai', 'Kai, an Ironsworn\n## Meters\nHealth:: 4/5\nLocation:: Deepwood'); mkN('Fictional Ironsworn', 'state: [[Fictional Kai]]\n- [[Fictional Kai]]');
    const L = mkN('Fictional Ironsworn 2026-11', '[[Fictional Ironsworn]]\nHealth:: 4', {logBy: deskMe().id, made: true}); L.stamps = [null, '2026-11-15 19:02:00']; derive(L); CXF++; CXM++; CXT++; render(); });
  const openT = async t => { await K('Escape', 'Escape', 'Space', 'Space'); await W(120); await page.keyboard.type(t, {delay: 15}); await K('Enter'); await W(120);
    for(let i = 0; i < 8; i++){ if(await ev(t => S.sel && byId(S.sel) && byId(S.sel).t === t, t)) break; await K('j'); } await K('Enter'); await W(300); return ev(t => !!S.ed && byId(S.ed.id).t === t, t); };
  const cmd = async t => { await K('Escape', 'Escape'); await page.keyboard.press(':'); await W(150); await page.keyboard.type(t, {delay: 3}); await K('Enter'); await W(200); };
  const take = () => ev(() => S.ask && S.ask.kind === 'take' ? {phase: S.ask.phase, rows: (S.ask.rows || []).map(r => (r.kind || 'out:' + r.out) + '|' + r.t), err: S.ask.err || ''} : null);
  const logTxt = () => ev(() => S.cards.filter(c => isLog(c) && /^\[\[Fictional Ironsworn\]\]/.test(c.notes)).map(c => c.notes).join('\n'));
  const runs = () => fs.existsSync(seen) ? fs.readFileSync(seen, 'utf8').trim().split('\n').filter(Boolean).map(l => JSON.parse(l)) : [];
  const askIt = async q => { await openT('Fictional Ironsworn'); await page.keyboard.press(':'); await W(150); await page.keyboard.type('ai', {delay: 3}); await K('Enter'); await W(250);   // Dec 6 (76d8d24): the bolt-ons are commands; Space , y is retired (it says :ai), :ai on the band asks the AI that is set
    await page.keyboard.insertText(q); await K('Enter');
    for(let i = 0; i < 80; i++){ const t = await take(); if(t && (t.phase === 'answer' || t.err)) break; await W(100); } return take(); };

  // ===== 1. the two printed lines, typed as they are; Space y, a question, ↵: Claude answers on its own sign-in
  await cmd(lines[0].slice(1)); await cmd(lines[1].slice(1));
  out.info.cfg = await ev(() => JSON.parse(localStorage.getItem('desknotes-ai')));
  out.ok.setUp = out.info.cfg.url === `http://localhost:${PORT}/v1/chat/completions` && out.info.cfg.model === 'claude' && out.info.cfg.key === KEY;
  const a1 = await askIt('Should Kai rest?'); out.info.a1 = a1;
  out.ok.claudeAnswers = !!a1 && a1.phase === 'answer' && a1.rows.includes('value|Health:: 5') && a1.rows.includes('next|next: rest at the fictional camp (claude)');
  const r1 = runs()[0] || {}; out.info.r1 = {argv: r1.argv && r1.argv.map(x => x.slice(0, 40)), stdinEnd: (r1.stdin || '').slice(-40), cwdFiles: r1.cwdFiles, paidKey: r1.paidKey};
  const ai = (r1.argv || []).indexOf('--system-prompt'), ti = (r1.argv || []).indexOf('--tools');
  out.ok.claudeFlags = r1.me === 'claude' && r1.argv[0] === '-p' && r1.argv.includes('--output-format') && r1.argv[r1.argv.indexOf('--output-format') + 1] === 'json' && ti > 0 && r1.argv[ti + 1] === '' && r1.argv.includes('--strict-mcp-config') && r1.argv.includes('--no-session-persistence') && ai > 0 && /plain-text notebook/.test(r1.argv[ai + 1]) && !r1.argv.includes('--model');
  out.ok.claudePrompt = /^# Fictional Ironsworn\n/.test(r1.stdin || '') && /## My question\nShould Kai rest\?\n$/.test(r1.stdin || '') && !/plain-text notebook/.test(r1.stdin || '');
  out.ok.emptyFolderNoPaidKey = Array.isArray(r1.cwdFiles) && r1.cwdFiles.length === 0 && r1.paidKey === false && /desknotes-ask-/.test(r1.cwd || '');
  await K('Enter'); await W(350); out.ok.filed = /Asked the AI: Should Kai rest\?\nHealth:: 5\nnext: rest at the fictional camp \(claude\)$/.test(await logTxt());

  // ===== 2. switching is one line: codex, gemini with a model, claude with a model, a command of your own; the key stays (same bridge)
  await cmd(`ai http://localhost:${PORT} codex`); out.ok.keyKept = (await ev(() => JSON.parse(localStorage.getItem('desknotes-ai')).key)) === KEY;
  const a2 = await askIt('And Codex?'); const r2 = runs()[1] || {};
  out.ok.codex = !!a2 && a2.phase === 'answer' && a2.rows.includes('next|next: rest at the fictional camp (codex)') && r2.me === 'codex' && r2.argv.join(' ') === 'exec --sandbox read-only --skip-git-repo-check -' && /^You are helping in DeskNotes/.test(r2.stdin) && /## My question\nAnd Codex\?\n$/.test(r2.stdin) && r2.paidKey === false;
  await K('Escape');
  await cmd(`ai http://localhost:${PORT} gemini:fictional-flash`); const a3 = await askIt('And Gemini?'); const r3 = runs()[2] || {};
  out.ok.gemini = !!a3 && a3.phase === 'answer' && a3.rows.includes('next|next: rest at the fictional camp (gemini)') && r3.me === 'gemini' && r3.argv.join(' ') === '--output-format json --model fictional-flash' && /^You are helping in DeskNotes/.test(r3.stdin);
  await K('Escape');
  await cmd(`ai http://localhost:${PORT} claude:opus`); await askIt('With Opus?'); const r4 = runs()[3] || {};
  out.ok.claudeModel = r4.me === 'claude' && r4.argv[r4.argv.indexOf('--model') + 1] === 'opus';
  await K('Escape');
  await cmd(`ai http://localhost:${PORT} mine`); const a5 = await askIt('Mine?'); const r5 = runs()[4] || {};
  out.ok.ownCommand = !!a5 && a5.phase === 'answer' && r5.me === 'mine' && r5.argv.join(' ') === '--fictional-flag' && /^You are helping in DeskNotes/.test(r5.stdin);
  await K('Escape');

  // ===== 3. what goes wrong says what to do
  await cmd(`ai http://localhost:${PORT} claude`); const e1 = await askIt('not signed in on purpose'); out.info.e1 = e1 && e1.err;
  out.ok.claudeSignIn = /claude isn't signed in on this Mac: run `claude` in Terminal once and sign in/.test(e1 && e1.err || ''); await K('Escape');
  await cmd(`ai http://localhost:${PORT} codex`); const e2 = await askIt('not signed in on purpose'); out.info.e2 = e2 && e2.err;
  out.ok.codexSignIn = /codex isn't signed in on this Mac: run `codex login` in Terminal/.test(e2 && e2.err || ''); await K('Escape');
  await cmd(`ai http://localhost:${PORT} gemini`); const e3 = await askIt('not signed in on purpose'); out.info.e3 = e3 && e3.err;
  out.ok.geminiSignIn = /gemini isn't signed in on this Mac/.test(e3 && e3.err || ''); await K('Escape');
  await cmd(`ai http://localhost:${PORT} claude`); const e4 = await askIt('slow on purpose'); out.info.e4 = e4 && e4.err;
  out.ok.timeout = /claude gave no answer in 3 seconds; it was stopped/.test(e4 && e4.err || ''); await K('Escape');
  await cmd(`ai http://localhost:${PORT} ghost`); const e5 = await askIt('Anyone?'); out.info.e5 = e5 && e5.err;
  out.ok.notInstalled = /no-such-command-o76 isn't installed on this Mac/.test(e5 && e5.err || ''); await K('Escape');
  await cmd(`ai http://localhost:${PORT} nosuch`); const e6 = await askIt('Anyone?'); out.ok.unknownName = /no AI called 'nosuch' here; try claude, codex or gemini, mine, ghost/.test(e6 && e6.err || ''); await K('Escape');
  await cmd(`ai http://localhost:${PORT + 1} claude`); const e7 = await askIt('Anyone?'); out.info.e7 = e7 && e7.err;
  out.ok.bridgeNotRunning = /nothing answered on this Mac; is the server or the AI bridge running\? \(python3 tools\/ai-bridge\.py/.test(e7 && e7.err || ''); await K('Escape');
  await cmd(`ai http://localhost:${PORT} claude`); const e8 = await askIt('No key?'); out.info.e8 = e8 && e8.err;   // a new port dropped the key
  out.ok.wantsKey = /the bridge wants its key: type :ai key/.test(e8 && e8.err || ''); await K('Escape');

  // ===== 4. only this Mac, only DeskNotes, only with the key
  const good = {Authorization: 'Bearer ' + KEY}, body = JSON.stringify({model: 'claude', messages: [{role: 'user', content: 'fictional'}]}), n0 = runs().length;
  const s1 = await raw({h: {...good, Origin: 'https://fictional-site.example'}, body}), s2 = await raw({h: {...good, Host: 'fictional-rebind.example:' + PORT}, body}), s3 = await raw({h: {Authorization: 'Bearer wrong', Origin: 'null'}, body}), s4 = await raw({method: 'OPTIONS', h: {Origin: 'https://fictional-site.example'}});
  const s5 = await raw({method: 'OPTIONS', h: {Origin: 'null'}}), s6 = await raw({h: {...good, Origin: 'http://localhost:5173'}, body});
  out.info.guards = [s1.code, s2.code, s3.code, s4.code, s5.code, s6.code, s5.acao];
  out.ok.guards = s1.code === 403 && s2.code === 403 && s3.code === 401 && s4.code === 403 && !s4.acao && s5.code === 204 && s5.acao === 'null' && s6.code === 200 && runs().length === n0 + 1;
  const m = await raw({method: 'GET', path: '/v1/models'}); out.ok.models = m.code === 200 && JSON.parse(m.body).data.map(x => x.id).join(',') === 'claude,codex,gemini,mine,ghost';
  out.ok.listensHereOnly = /'127\.0\.0\.1', a\.port/.test(fs.readFileSync('/workspace/lifeos/tools/ai-bridge.py', 'utf8'));

  // ===== 5. help says it, and the key never lands in a note
  out.ok.inHelp = await ev(() => /Ask Claude, Codex or Gemini on my plan/.test(faqHTML()) && /python3 tools\/ai-bridge\.py/.test(faqHTML()) && /Only on that Mac/.test(faqHTML()));
  out.ok.keyNeverInNotes = await ev(k => S.cards.every(c => !(c.notes + c.t).includes(k)), KEY);
  } finally { br.kill(); }
  out.ok.noErrors = errs.length === 0; out.info.errs = errs.slice(0, 5);
  return out;
}
