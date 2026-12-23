async (page, ctx, bn) => {
  // Nov 30: the hand-off both ways, and an AI beside DeskNotes. Space y hands the band out (:ai since 7 Dec; the whole band first, then only what is new, the whole band again on a second press);
  // :paste takes an answer back (paste, type or dictate; each line shows where it lands; ↵ files them; u takes them back). With :ai set to a chat server on this network,
  // Space y asks it instead: a question, ↵, the answer in the same box, ↵ files it. A stand-in server on 127.0.0.1 plays the AI. Fictional cards and a fictional key only.
  const URL = 'file:///workspace/lifeos/DeskNotes.html?demo&now=2026-11-16T20:10&cixcheck', out = {ok: {}, info: {}}, errs = [], W = ms => page.waitForTimeout(ms || 150), ev = (f, a) => page.evaluate(f, a), K = async (...ks) => { for(const k of ks){ await page.keyboard.press(k); await W(70); } };
  const cmd = async c => { await page.keyboard.press(':'); await W(80); await page.keyboard.type(c); await W(80); await page.keyboard.press('Enter'); await W(260); };   // Dec 7: the hand-off is :ai and :paste
  page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if(/cix stale/.test(m.text())) errs.push(m.text().slice(0, 160)); });
  try { await ctx.grantPermissions(['clipboard-read', 'clipboard-write']); } catch(_){}
  // the stand-in AI: the common chat API shape, CORS for a page opened from a file
  const http = require('http'), got = [];
  const srv = http.createServer((q, r) => { const H = {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type, Authorization', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Private-Network': 'true'};
    if(q.method === 'OPTIONS'){ r.writeHead(204, H); r.end(); return; } let b = ''; q.on('data', d => b += d); q.on('end', () => { let j = {}; try{ j = JSON.parse(b); }catch(_){} got.push({path: q.url, auth: q.headers.authorization || '', body: j});
      const ask = ((j.messages || [])[1] || {}).content || '';
      if(/fail on purpose/.test(ask)){ r.writeHead(500, {...H, 'Content-Type': 'text/plain'}); r.end('model not loaded'); return; }
      r.writeHead(200, {...H, 'Content-Type': 'application/json'}); r.end(JSON.stringify({choices: [{message: {role: 'assistant', content: 'Rest first.\n```text\nHealth:: 5\nnext: rest at the fictional camp\n```\nGood luck.'}}]})); }); });
  await new Promise(res => srv.listen(0, '127.0.0.1', res)); const PORT = srv.address().port;
  try {
  await page.clock.install({time: new Date('2026-11-16T20:10:00')});
  await page.goto(URL); await ev(() => localStorage.clear()); await page.reload(); await W(400);
  await ev(() => { const mkN = (t, notes, extra) => { const c = mk(t, {raw: true, place: 'drawer', created: '2026-11-10 09:00', notes}); Object.assign(c, extra || {}); derive(c); setRef(c); S.cards.push(c); return c; };
    mkN('Fictional Kai', 'Kai, an Ironsworn\n## Meters\nHealth:: 4/5\nSpirit:: 3/5\nLocation:: Deepwood'); mkN('Fictional Ironsworn', 'state: [[Fictional Kai]]\n- [[Fictional Kai]]');
    const L = mkN('Fictional Ironsworn 2026-11', '[[Fictional Ironsworn]]\nHealth:: 5\nReached the river ford\nHealth:: 4', {logBy: deskMe().id, made: true}); L.stamps = [null, '2026-11-15 19:02:00', '2026-11-15 19:40:00', '2026-11-15 20:30:00']; derive(L);
    CXF++; CXM++; CXT++; render(); });
  const openT = async t => { await K('Escape', 'Escape', 'Space', 'Space'); await W(120); await page.keyboard.type(t, {delay: 15}); await K('Enter'); await W(120);
    for(let i = 0; i < 8; i++){ if(await ev(t => S.sel && byId(S.sel) && byId(S.sel).t === t, t)) break; await K('j'); } await K('Enter'); await W(300); return ev(t => !!S.ed && byId(S.ed.id).t === t, t); };
  const noteTxt = () => ev(() => (document.querySelector('#note') || {}).textContent || '');
  const clip = () => ev(async () => { try{ return await navigator.clipboard.readText(); }catch(_){ return S.lastBrief || ''; } });
  const logTxt = () => ev(() => S.cards.filter(c => isLog(c) && /^\[\[Fictional Ironsworn\]\]/.test(c.notes)).map(c => c.notes).join('\n'));
  const kaiH = () => ev(() => fieldVal(S.cards.find(c => c.t === 'Fictional Kai'), 'health'));
  const take = () => ev(() => S.ask && S.ask.kind === 'take' ? {phase: S.ask.phase, rows: (S.ask.rows || []).map(r => (r.kind || 'out:' + r.out) + '|' + r.t), err: S.ask.err || '', focus: document.activeElement && document.activeElement.id, btn: !!document.querySelector('#ask [data-tk]') && !document.querySelector('#ask [data-tk]').disabled, wide: document.querySelector('#ask').classList.contains('wide')} : null);

  // ===== 1. Space y, the first time: the whole band, with how to answer in one text block
  out.ok.opens = await openT('Fictional Ironsworn');
  await cmd('ai'); await W(300); const b1 = await clip(); out.info.b1 = b1.slice(0, 300);
  out.ok.wholeFirst = /^# Fictional Ironsworn\n/.test(b1) && /## Fictional Kai \(the state/.test(b1) && /## The log/.test(b1) && /## How to answer/.test(b1) && /one ```text block/.test(b1);
  out.ok.saysSpaceI = /:paste takes its answer back/.test(await noteTxt());

  // ===== 2. a minute on, a value logged; Space y now copies only what is new
  await page.clock.fastForward('01:00'); await K('Space', 'o'); await W(200); await page.keyboard.type('Health:: 3'); await K('Enter'); await K('Escape'); await W(250);
  await K('Escape'); await W(100); await cmd('ai'); await W(300); const b2 = await clip(); out.info.b2 = b2;
  out.ok.deltaSecond = /^# Fictional Ironsworn, new since 20:10/.test(b2) && /## Values that moved since 20:10\n- Health: 4 → 3\n/.test(b2) && /## New in the log\n```text\ntoday 20:11  Health:: 3\n```/.test(b2) && !/## Fictional Kai/.test(b2) && /As before/.test(b2);
  out.ok.deltaNote = /Copied what is new in Fictional Ironsworn since 20:10/.test(await noteTxt());
  // again at once: the whole band
  await cmd('ai'); await W(300); const b3 = await clip(); out.ok.againWhole = /^# Fictional Ironsworn\n/.test(b3) && /## Fictional Kai/.test(b3);
  // nothing new since that: says so, copies nothing
  await page.clock.fastForward('00:20'); await ev(() => navigator.clipboard.writeText('untouched')); await cmd('ai'); await W(300);
  out.ok.nothingNew = /Nothing new in Fictional Ironsworn since your last hand-off/.test(await noteTxt()) && (await clip()) === 'untouched';

  // ===== 3. Space i: an answer, pasted; the preview says where each line goes; ↵ files; Esc lands back on the band
  out.info.ed0 = await ev(() => S.ed && byId(S.ed.id).t);
  await cmd('paste'); await W(250); out.info.t0 = await take();
  out.ok.boxOpens = !!out.info.t0 && out.info.t0.phase === 'paste' && out.info.t0.focus === 'takei' && out.info.t0.wide && !out.info.t0.btn;
  await page.keyboard.insertText('Sure, here:\n```text\nHealth:: 2\nnext: find the fictional shrine\nReached the river ford\nHealth:: 2\n```\nGood luck!'); await W(250);
  out.info.t1 = await take();
  out.ok.preview = !!out.info.t1 && out.info.t1.rows.join(',') === 'out:outside the block|Sure, here:,value|Health:: 2,next|next: find the fictional shrine,out:the log has it|Reached the river ford,out:twice|Health:: 2,out:outside the block|Good luck!' && out.info.t1.btn;
  out.ok.previewSays = /Health: 3\/5 → 2\/5|Health: 3 → 2/.test(await ev(() => $('#takep').textContent)) && /2 lines into the log · 4 left out/.test(await ev(() => $('#takep').textContent));
  await K('Enter'); await W(350);
  out.info.log3 = await logTxt(); out.info.n3 = await noteTxt();
  out.ok.filed = /Health:: 2\nnext: find the fictional shrine$/.test(out.info.log3) && (await kaiH()) === '2/5' && /Filed 2 lines in Fictional Ironsworn’s log \(1 value\) · left out 4 · u takes them back/.test(out.info.n3);
  out.ok.backWhereItWas = await ev(t => !S.ask && (t ? !!S.ed && byId(S.ed.id).t === t : !S.ed), out.info.ed0);
  await K('Escape'); await W(150); await K('u'); await W(300);
  out.ok.undoes = !/find the fictional shrine/.test(await logTxt()) && (await kaiH()) === '3/5';
  // Esc closes the box and goes back to the open note; nothing filed
  await openT('Fictional Ironsworn'); await cmd('paste'); await W(200); await page.keyboard.insertText('Health:: 1'); await K('Escape'); await W(250);
  out.ok.escBack = await ev(() => !S.ask && !!S.ed && byId(S.ed.id).t === 'Fictional Ironsworn') && (await kaiH()) === '3/5';

  // ===== 4. dictation: the system types without keys. Into the box, into ⌘K, and into a note in Normal mode, where it moves to Insert at the cursor
  await cmd('paste'); await W(200); await page.keyboard.insertText('next: dictated move'); await W(200); out.ok.dictateBox = ((await take()) || {rows: []}).rows.join(',') === 'next|next: dictated move'; await K('Escape'); await W(200);
  await ev(() => { const c = mk('Fictional Dictation note', {raw: true, place: 'drawer', created: '2026-11-10 09:00', notes: 'first line'}); derive(c); setRef(c); S.cards.push(c); CXF++; CXM++; CXT++; render(); });
  await openT('Fictional Dictation note'); out.info.m4 = await ev(() => S.ed.v.m); await K('g', 'g', 'j', '$'); await W(100);
  await page.keyboard.insertText(' and dictated words'); await W(200);
  out.info.d4 = await ev(() => ({n: byId(S.ed.id).notes, t: $('#ed-title').value, m: S.ed.v.m}));
  out.ok.dictateNormal = out.info.m4 === 'n' && /^first line and dictated words$/.test(out.info.d4.n.split('\n')[0]) && out.info.d4.t === 'Fictional Dictation note' && out.info.d4.m === 'i';
  await K('Escape', 'Escape'); await W(200);
  await K('Meta+k'); await W(150); await page.keyboard.insertText('Fictional dictated capture'); await W(100); out.ok.dictateCapture = await ev(() => $('#capi').value === 'Fictional dictated capture'); await K('Escape'); await W(150);

  // ===== 5. the AI on this network: :ai sets it; Space y asks it, ↵ sends, the answer fills the box, ↵ files it with the question
  const cmdE = async t => { await K('Escape', 'Escape'); await page.keyboard.press(':'); await W(150); await page.keyboard.type(t, {delay: 3}); await K('Enter'); await W(200); };
  await cmdE('ai ?'); out.ok.statusOff = /No AI is set/.test(await noteTxt());
  await cmdE(`ai 127.0.0.1:${PORT} fictional-model`); out.info.cfg = await ev(() => JSON.parse(localStorage.getItem('desknotes-ai')));
  out.ok.setsAddress = !!out.info.cfg && out.info.cfg.url === `http://127.0.0.1:${PORT}/v1/chat/completions` && out.info.cfg.model === 'fictional-model' && /nothing is sent until you press ↵/.test(await noteTxt());
  await cmdE('ai key fictional-key-0000'); out.ok.keySet = (await ev(() => JSON.parse(localStorage.getItem('desknotes-ai')).key)) === 'fictional-key-0000';
  await openT('Fictional Ironsworn'); await cmd('ai'); await W(250); out.info.a0 = await take();
  out.ok.asksInstead = !!out.info.a0 && out.info.a0.phase === 'ask' && out.info.a0.focus === 'takei' && got.length === 0 && /fictional-model/.test(await ev(() => $('#ask').textContent));
  await page.keyboard.insertText('Should Kai rest?'); await K('Enter');
  for(let i = 0; i < 30 && ((await take()) || {}).phase !== 'answer'; i++) await W(100);
  out.info.a1 = await take(); out.info.req = got[0] && {path: got[0].path, auth: got[0].auth, model: got[0].body.model, sys: (got[0].body.messages[0] || {}).content.slice(0, 60), user: got[0].body.messages[1].content.slice(-80), whole: /^# Fictional Ironsworn\n/.test(got[0].body.messages[1].content)};
  out.ok.sent = got.length === 1 && !!out.info.req && out.info.req.path === '/v1/chat/completions' && out.info.req.auth === 'Bearer fictional-key-0000' && out.info.req.model === 'fictional-model' && out.info.req.whole && /## My question\nShould Kai rest\?\n$/.test(out.info.req.user) && /one ```text block/.test(got[0].body.messages[0].content);
  out.ok.answerInBox = !!out.info.a1 && out.info.a1.phase === 'answer' && out.info.a1.rows.join(',') === 'out:outside the block|Rest first.,value|Health:: 5,next|next: rest at the fictional camp,out:outside the block|Good luck.' && /fictional-model/.test(await ev(() => $('#ask .tkt').textContent));
  await K('Enter'); await W(350); out.info.log5 = await logTxt();
  out.ok.filedWithQuestion = /Asked the AI: Should Kai rest\?\nHealth:: 5\nnext: rest at the fictional camp$/.test(out.info.log5) && (await kaiH()) === '5/5';
  out.ok.keyNeverInNotes = await ev(() => S.cards.every(c => !/fictional-key/.test(c.notes + c.t)) && !/fictional-key/.test(localStorage.getItem('desknotes-handoff') || ''));
  // an error says what happened and keeps the question; Copy instead does it by hand
  await K('Escape'); await W(100); await cmd('ai'); await W(200); await page.keyboard.insertText('fail on purpose'); await K('Enter');
  for(let i = 0; i < 30 && !((await take()) || {}).err; i++) await W(100);
  out.info.e5 = await take(); out.ok.errorShown = !!out.info.e5 && out.info.e5.phase === 'ask' && /Could not ask 127\.0\.0\.1:\d+: the server said 500: model not loaded/.test(out.info.e5.err) && (await ev(() => $('#takei').value)) === 'fail on purpose';
  await ev(() => navigator.clipboard.writeText('untouched')); await page.click('#ask [data-tkcopy]'); await W(300);
  out.ok.copyInstead = !(await ev(() => S.ask)) && /^# Fictional Ironsworn/.test(await clip()) && got.length === 2;
  // a new server drops the key; :ai off goes back to copying
  await cmdE('ai http://127.0.0.1:1/v1 other-model'); out.info.cfg2 = await ev(() => JSON.parse(localStorage.getItem('desknotes-ai')));
  out.ok.keyStaysWithServer = out.info.cfg2.url === 'http://127.0.0.1:1/v1/chat/completions' && !out.info.cfg2.key && out.info.cfg2.model === 'other-model';
  await openT('Fictional Ironsworn'); await cmd('ai'); await W(200); await K('Enter');   // nothing listens there: the box says what to check
  for(let i = 0; i < 40 && !((await take()) || {}).err; i++) await W(100);
  out.ok.refusedSays = /Could not ask 127\.0\.0\.1:1: nothing answered on this Mac; is the server or the AI bridge running\? \(python3 tools\/ai-bridge\.py; Ollama needs OLLAMA_ORIGINS=\*\)/.test(((await take()) || {}).err || ''); await K('Escape'); await W(150);
  await cmdE('ai off'); out.ok.off = !(await ev(() => localStorage.getItem('desknotes-ai')));
  await openT('Fictional Ironsworn'); await page.clock.fastForward('00:15'); await cmd('ai'); await W(250); out.ok.copiesAgain = !(await ev(() => S.ask)) && got.length === 2;
  await K('Escape', 'Escape'); await page.screenshot({path: '/workspace/review-scratch/o74-handoff.png'});

  // ===== 6. help says it
  out.ok.inHelp = await ev(() => KEYMAP.some(r => r.k === ':paste' && r.ed && /take an AI's answer back/.test(r.d)) && KEYMAP.some(r => r.k === ':ai' && /:ai http/.test(r.d)) && /Hand a band to an AI/.test(faqHTML()) && /:ai http/.test(faqHTML()));
  } finally { srv.close(); }
  out.ok.noErrors = errs.length === 0; out.info.errs = errs.slice(0, 5);
  return out;
}
