// o123 (Dec 23, typing at scale and five leftovers). 1. A key in an open note costs the same at 200,000 notes as at 2,000: the work a key does reads the open
// note and its band, never every card (the links-in map, a band's logs, the state notes' values were built again on every key; a key in a log cost ~430 ms at
// 200,000 in the stand-in). It is timed (median of the keys, 200,000 against 2,000, with room for a slow machine) and counted: past 20,000 notes no full build
// of the links-in map or of the state values runs on a key, and a key in a log works out its own band only. 2. The sheet has no Hand off button (it called a
// command gone since :ai; the guidebook hands a band off with :ai). 3. Help lists Space 9 only when the stream is built in. 4. m on a card whose title holds a
// [[link]] writes a valid link into the band. 5. A value logged into a field shown as 2 / 3 keeps its spacing. 6. Copy instead calls off a question still out
// to an AI. Fictional data only. Runs in Chrome (node tests/run.js tests/o123-typing-speed-and-leftovers.js chromium) and in the jsdom stand-in.
async (page, ctx, browserName) => {
  const ok = {}, info = {}, errs = [];
  for(const k of ['typingDoesNotScaleWithCards', 'noFullBuildOnAKey', 'aKeyInALogWorksOutItsOwnBand', 'scaleCachesMatchAFreshBuild', 'sheetHasNoDeadHandOffButton', 'handOffStillReachedByAi',
    'helpListsNineOnlyWithTheStream', 'mLeavesOutATitleWithALink', 'valueKeepsTheFieldsSpacing', 'copyInsteadCallsOffTheAIQuestion']) ok[k] = false;   // a step that throws leaves its keys false
  const ev = (f, a) => page.evaluate(f, a), W = ms => page.waitForTimeout(ms || 80);
  const onErr = e => errs.push(e.message); page.on('pageerror', onErr);
  page.on('console', m => { if(/cix stale/.test(m.text())) errs.push(m.text().slice(0, 160)); });
  const K = async (...ks) => { for(const k of ks){ await page.keyboard.press(k); await W(50); } }, T = async t => { await page.keyboard.type(t); await W(50); };
  const sec = async (name, fn) => { try { await fn(); } catch(e){ info['crash ' + name] = String(e && e.message || e).slice(0, 300); } };
  await page.addInitScript(() => { window.__aborted = 0; if(!/jsdom/i.test(navigator.userAgent)) return;
    if(!document.execCommand) document.execCommand = function(cmd, ui, text){ const el = document.activeElement; if(cmd !== 'insertText' || !el || el.setRangeText == null) return false; el.setRangeText(text, el.selectionStart, el.selectionEnd, 'end'); el.dispatchEvent(new InputEvent('input', {bubbles: true, inputType: 'insertText', data: text})); return true; };
    if(!window.fetch) window.fetch = (u, o) => new Promise((res, rej) => { const s = o && o.signal; if(s) s.addEventListener('abort', () => { window.__aborted++; rej(new DOMException('aborted', 'AbortError')); }); }); });
  const http = require('http'); let srvClosed = 0;   // in Chrome, a stand-in AI on this machine that never answers
  const srv = http.createServer((q, r) => { const H = {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type, Authorization', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Private-Network': 'true'};
    if(q.method === 'OPTIONS'){ r.writeHead(204, H); r.end(); return; } q.on('data', () => {}); r.on('close', () => { if(!r.writableEnded) srvClosed++; }); });
  await new Promise(res => srv.listen(0, '127.0.0.1', res)); const PORT = srv.address().port;
  try {

  // ===== 1. typing at 2,000 and at 200,000 notes: a band of 10 notes, a state note and a log for every 40 notes, the rest plain notes, some linking
  const desk = async (N, cix) => { await page.goto('file:///workspace/lifeos/DeskNotes.html?demo&now=2026-12-19T09:00' + (cix ? '&cixcheck' : '')); await W(400);
    await ev(N => { const TAGS = ['home', 'garden', 'books', 'bikes', 'cabin', 'jazz', 'ink', 'kites'], me = deskMe().id;
      const mkN = (t, notes, extra) => { const c = mk(t, {raw: true, place: 'drawer', created: '2026-12-10 09:00', notes}); Object.assign(c, extra || {}); derive(c); setRef(c); S.cards.push(c); return c; };
      const B = Math.round(N / 40);
      for(let b = 0; b < B; b++){ const mem = []; for(let k = 0; k < 10; k++) mem.push(mkN('Fictional member ' + b + '-' + k, '#' + TAGS[k % 8] + '\nsome text about ' + k + (k === 3 ? '\nHealth: 3' : '')).t);
        const st = mkN('Fictional state ' + b, 'state of ' + b + '\nHealth:: 4/5\nSpirit:: 2 / 3');
        mkN('Fictional band ' + b, 'state: [[' + st.t + ']]\n' + mem.map(t => '- [[' + t + ']]').join('\n'));
        const lines = ['[[Fictional band ' + b + ']]']; for(let i = 0; i < 20; i++) lines.push(i % 5 === 0 ? 'Health:: ' + (i % 4 + 1) : 'went on with [[' + mem[i % 10] + ']] ' + i);
        const L = mkN('Fictional band ' + b + ' 2026-12', lines.join('\n'), {logBy: me, made: true}); L.stamps = lines.map((_, i) => i ? '2026-12-1' + (i % 9) + ' 19:' + String(10 + i).padStart(2, '0') + ':00' : null); derive(L); }
      for(let i = S.cards.length; i < N; i++) mkN('Fictional note ' + i, '#' + TAGS[i % 8] + (i % 7 === 0 ? '\nsee [[Fictional note ' + (i * 31 % N) + ']]' : '') + '\nline two of ' + i);
      mkN('Fictional plain note', 'just a plain note\nwith two lines');
      CXF++; CXM++; CXT++; render(); wixIdle(); wixSync(); }, N); await W(300); };
  // keys typed into the open note as the textarea sends them (one input event each), timed in the page; the counts are of the functions that read every card
  const typeIn = (t, n, value) => ev(([t, n, value]) => { if(S.ed) closeEditor(true); openEditor(S.cards.find(x => x.t === t).id);
    const cnt = {svBuild: 0, cxRefsIn0: 0, stBand: 0, logRows: 0}, keep = {}, missing = Object.keys(cnt).filter(f => typeof window[f] !== 'function');
    for(const f of Object.keys(cnt)){ if(missing.includes(f)) continue; keep[f] = window[f]; window[f] = function(){ cnt[f]++; return keep[f].apply(this, arguments); }; }
    const ta = $('#ed-notes'), ms = [], key = ch => { const p = ta.value.length; ta.focus(); ta.setRangeText(ch, p, p, 'end'); const a = performance.now(); ta.dispatchEvent(new InputEvent('input', {bubbles: true, inputType: 'insertText', data: ch})); return performance.now() - a; };
    try { if(value) for(const ch of '\nHealth:: 3') key(ch);
      key('x'); key('y'); for(const f of Object.keys(cnt)) cnt[f] = 0;   // the first keys may build what an open note needs once (this month's trail is a new note)
      for(let i = 0; i < n; i++) ms.push(key(value ? String(i % 10) : 'abcdefghij'[i % 10]));
    } finally { for(const f of Object.keys(cnt)) if(!missing.includes(f)) window[f] = keep[f]; }
    const s = ms.slice().sort((a, b) => a - b); closeEditor(true); return {med: s[s.length >> 1], cnt, n, missing: missing.length ? missing : undefined}; }, [t, n, value]);
  const runAt = async N => { await desk(N); const mid = Math.floor(Math.round(N / 40) / 2), r = {};
    r.plain = await typeIn('Fictional plain note', 12); r.member = await typeIn('Fictional member ' + mid + '-3', 12); r.log = await typeIn('Fictional band ' + mid + ' 2026-12', 12); r.value = await typeIn('Fictional band ' + mid + ' 2026-12', 12, true);
    r.state = await typeIn('Fictional state ' + mid, 12); return r; };
  await sec('1. typing', async () => {
    const small = await runAt(2000), big = await runAt(200000); info.small = small; info.big = big;
    const kinds = ['plain', 'member', 'log', 'value', 'state'], round = x => Math.round(x * 10) / 10;
    info.medians = Object.fromEntries(kinds.map(k => [k, {at2000: round(small[k].med), at200000: round(big[k].med)}]));
    ok.typingDoesNotScaleWithCards = kinds.every(k => big[k].med <= small[k].med * 2.5 + 10);   // generous for a busy machine or a collection mid-run (before: 4 to 8 times as long)
    ok.noFullBuildOnAKey = kinds.every(k => !big[k].missing && big[k].cnt.svBuild === 0 && big[k].cnt.cxRefsIn0 === 0);
    ok.aKeyInALogWorksOutItsOwnBand = ['log', 'value'].every(k => big[k].cnt.stBand <= 2 * big[k].n && big[k].cnt.logRows <= 4 * big[k].n);   // 5,000 bands and logs: a full pass would be thousands a key
  });
  // the kept answers equal a fresh build all the while: ?cixcheck keeps them as past 20,000 notes, builds each afresh too and compares
  await sec('1b. fresh', async () => { await desk(1200, true); const before = errs.length; await typeIn('Fictional band 15 2026-12', 6); await typeIn('Fictional band 15 2026-12', 6, true); await typeIn('Fictional member 15-3', 6); await typeIn('Fictional state 15', 6);
    const bad = await ev(() => CIXBAD.slice()); info.cixbad = bad; ok.scaleCachesMatchAFreshBuild = !bad.length && errs.length === before; });

  // the small desk for the leftovers
  await page.goto('file:///workspace/lifeos/DeskNotes.html?demo&now=2026-12-19T09:00'); await W(400);
  await ev(() => { const mkN = (t, notes, extra) => { const c = mk(t, {raw: true, place: 'drawer', created: '2026-12-10 09:00', notes}); Object.assign(c, extra || {}); derive(c); setRef(c); S.cards.push(c); return c; };
    mkN('Fictional Kai', 'Kai, an Ironsworn\nHealth:: 4/5\nSpirit:: 2 / 3'); mkN('Fictional Ironsworn', 'state: [[Fictional Kai]]\n- [[Fictional Kai]]'); mkN('Fictional Sam', 'a ferryman');
    mkN('Call [[Fictional Sam]] soon', 'about the toll');
    const L = mkN('Fictional Ironsworn 2026-12', '[[Fictional Ironsworn]]\nHealth:: 4\nReached the river ford', {logBy: deskMe().id, made: true}); L.stamps = [null, '2026-12-18 19:02:00', '2026-12-18 19:40:00']; derive(L);
    CXF++; CXM++; CXT++; render(); });
  const openT = async t => { await ev(t => { if(S.ed) closeEditor(true); S.ask = null; renderAsk(); openEditor(S.cards.find(x => x.t === t).id); }, t); await W(150); };
  const leave = async () => { for(let i = 0; i < 4 && await ev(() => !!(S.ed || S.ask || S.cmd || $('#cap').classList.contains('on'))); i++){ await K('Escape'); await W(80); } };
  const cmd = async c => { await K(':'); await W(60); await T(c); await K('Enter'); await W(200); };

  // ===== 2. the sheet: no Hand off button; :ai still hands the band off
  await sec('2. sheet', async () => { await openT('Fictional Kai'); await W(200);
    // the button was drawn only when RUN.brief was set, which no build sets since :ai: set it here, and the sheet still draws no Hand off
    const sh = await ev(() => { const had = 'brief' in RUN, keep = RUN.brief; RUN.brief = () => {}; try { sheetRender(true); const el = $('#conn .modw[data-mod="sheet"]');
      return {shown: !!el && !el.hidden, text: el ? el.textContent : '', dead: !!document.querySelector('#conn [data-shcopy], #conn .shc')}; } finally { if(had) RUN.brief = keep; else delete RUN.brief; sheetRender(true); } });
    info.sheet = sh; ok.sheetHasNoDeadHandOffButton = sh.shown && /Health/.test(sh.text) && !sh.dead && !/Hand off/.test(sh.text);
    ok.handOffStillReachedByAi = await ev(() => typeof RUN.ai === 'function' && KEYMAP.some(r => r.k === ':ai' && r.run === RUN.ai)); await leave(); });

  // ===== 4. m on a card whose title holds a link: a valid link in the band, and m again adds no second line
  await sec('4. m', async () => { const r = await ev(() => { const c = S.cards.find(x => x.t === 'Call [[Fictional Sam]] soon'), b = S.cards.find(x => x.t === 'Fictional Ironsworn'), n0 = S.cards.length; const n1 = bandAdd([c.id], b); const said = $('#note')?.textContent || ''; openEditor(b.id); closeEditor(); return {n1, notes: b.notes, said, extra: S.cards.length - n0, made: S.cards.some(x => x.t === 'Call Fictional Sam soon')}; });
    info.mTitle = r;
    ok.mLeavesOutATitleWithALink = r.n1 === 0 && !/Call/.test(r.notes) && !r.made && /Rename/.test(r.said); });

  // ===== 5. a value logged into Spirit:: 2 / 3 keeps the spaces: 1 / 3
  await sec('5. spacing', async () => { await openT('Fictional Ironsworn'); await K('Space', 'o'); await W(200); await T('Spirit:: 1'); await K('Escape'); await W(80); await leave(); await W(200);
    const kai = await ev(() => S.cards.find(x => x.t === 'Fictional Kai').notes); info.kai = kai; ok.valueKeepsTheFieldsSpacing = /^Spirit:: 1 \/ 3$/m.test(kai) && /^Health:: 4\/5$/m.test(kai); });

  // ===== 6. Copy instead, with a question still out to the AI, calls it off
  await sec('6. copy instead', async () => { await cmd('ai http://127.0.0.1:' + PORT + ' fictional-model'); await openT('Fictional Ironsworn'); await cmd('ai'); await T('What next?'); await K('Enter'); await W(400);
    const waiting = await ev(() => S.ask && S.ask.phase), ab0 = await ev(() => window.__aborted) + srvClosed;
    await ev(() => { S.ask.phase = 'ask'; renderAsk(); });   // the box as it reads before ↵ and after a failed ask, with the question still out
    await ev(() => document.querySelector('#ask [data-tkcopy]').click()); await W(400);
    const ab = await ev(() => window.__aborted) + srvClosed; info.copyInstead = {waiting, ab0, ab};
    ok.copyInsteadCallsOffTheAIQuestion = waiting === 'wait' && ab0 === 0 && ab >= 1 && await ev(() => !S.ask || S.ask.kind !== 'take'); await cmd('ai off'); await leave(); });

  // ===== 3. help: Space 0–8 in the core; Space 9 only with the stream built in
  await sec('3. help', async () => { const cp = require('child_process'), fs = require('fs'), os = require('os'), path = require('path'), ROOT = path.dirname('/workspace/lifeos/DeskNotes.html');
    const ALL = fs.readFileSync(ROOT + '/src/mods/mods.txt', 'utf8').split('\n').map(l => l.split('#')[0].trim()).filter(Boolean), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'desk-o123-')), res = {};
    for(const [name, mods] of [['all', ALL], ['no-stream', ALL.filter(x => x !== 'stream')]]){ const f = path.join(dir, name + '.html'); cp.execFileSync('python3', [ROOT + '/src/build.py', '--mods', mods.join(','), '--out', f], {encoding: 'utf8'});
      await page.goto('file://' + f + '?demo&now=2026-12-19T09:00'); await W(400); await ev(() => toggleHelp(true)); await W(150);
      res[name] = await ev(() => { const rows = KEYMAP.map(r => r.k + ' | ' + (r.d || '') + ' ' + (r.x || '')); return {places: rows.find(r => /^Space 0/.test(r)) || '', nine: rows.some(r => /^Space 9\b/.test(r)), anyStream: rows.some(r => /stream/i.test(r)), help: $('#help').textContent}; });
      }
    info.help = {all: [res.all.places, res.all.nine], noStream: [res['no-stream'].places, res['no-stream'].nine, res['no-stream'].anyStream]};
    const a = res.all, n = res['no-stream'];
    ok.helpListsNineOnlyWithTheStream = /^Space 0–8 \|/.test(a.places) && !/stream|\b9\b/.test(a.places) && a.nine && /^Space 0–8 \|/.test(n.places) && !n.nine && !n.anyStream && !/9 the stream|Space 0–9/.test(n.help); });

  } finally { srv.close(); if(srv.closeAllConnections) srv.closeAllConnections(); }
  info.errs = errs;
  return {ok, info, pass: Object.values(ok).every(Boolean) && !errs.length};
}
