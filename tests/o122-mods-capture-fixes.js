// o122 (Dec 23, the bolt-ons and capture sweep): ⌘K, :paste, the stream, files and the reader keep what the guidebook says.
// 1. a ⌘K line ending in a [[name]] no note has starts the band and is logged (it threw, and the band was never read); 2. ⌘K over the next: box, before a word of it,
// captures, as ⌘K does everywhere (the thought became the band's next move); 3. u in the note :paste opens again takes the filed lines back, as its note says;
// 4. a kept file with brackets in its name is a link (gf, the backup); 5. a [[name]] no note has, in a line ⌘K or :paste puts in a log, becomes a reference card, as Space o's
// does when the log closes; 6. the ⌘K hint for [[Note#Field]]:: 2 says where ↵ really puts it; 7. '.' in the stream repeats m on the line's own card; 8. a redraw keeps what is
// in the :paste box; 9. a ⌘K line for the band whose log is open stays in that log once typing goes on; 10. K's Part of reads the link index, not every card; 11. : in the
// stream opens the command line; 12. the reader's Find narrows its last matches as a word grows, and [[Ves|the boat]] there is a link to Ves; 13. Esc while an AI is asked calls
// the request off; 14. a value line under a ⌘K band line (Shift-↵) sets the state note; 15. :paste shows Health: 2 (one colon, a field the state note has) as the value it is;
// 16. typing on after a ⌘K line lands in the open log stays on its own line (oldest or newest first), and u there takes back the typing, never the captured line; 17. u after :paste
// takes the lines back with a full undo list (50); 18. a ⌘K card for the band open in the editor keeps its line in the band; 19. the reader's Find reads a note added since its last
// matches; 20. a file whose name has a [ with no ] is a link with its whole name. Fictional data only.
// Runs in Chrome (node tests/run.js tests/o122-mods-capture-fixes.js chromium) and in the jsdom stand-in.
async (page, ctx, browserName) => {
  const ok = {}, info = {}, errs = [];
  for(const k of ['cmdKOverNextBoxCaptures', 'pasteUndoneFromTheNoteItOpens', 'fileWithBracketsIsLinked', 'capturedLogLineLinkMakesReference', 'pastedLineLinkMakesReference', 'capHintTellsWhereAValueGoes',
    'streamDotRepeatsOnTheLinesCard', 'streamColonOpensCommandLine', 'pasteBoxKeepsItsTextOnRedraw', 'capturedLineStaysInTheOpenLog', 'partOfReadsTheLinkIndex', 'escCallsOffTheAIQuestion', 'newBandLineWithNoWhenLogs', 'readerFindNarrowsAsTheWordGrows', 'valueUnderACapturedBandLineSetsState', 'readerAliasedLinkOpens', 'pasteShowsAOneColonValueAsAValue',
    'typingAfterACaptureInTheOpenLogStaysPut', 'pasteUndoneWithAFullUndoList', 'capturedCardStaysInTheOpenBand', 'readerFindSeesANoteAddedSince', 'fileWithAnUnpairedBracketIsLinked']) ok[k] = false;   // a step that throws leaves its keys false
  const ev = (f, a) => page.evaluate(f, a), W = ms => page.waitForTimeout(ms || 80);
  page.on('pageerror', e => errs.push(e.message));
  const K = async (...ks) => { for(const k of ks){ await page.keyboard.press(k); await W(50); } }, T = async t => { await page.keyboard.type(t); await W(50); };
  await page.addInitScript(() => { window.__aborted = 0; window.__narrow = false; if(!/jsdom/i.test(navigator.userAgent)) return;
    if(!document.execCommand) document.execCommand = function(cmd, ui, text){ const el = document.activeElement; if(cmd !== 'insertText' || !el || el.setRangeText == null) return false; el.setRangeText(text, el.selectionStart, el.selectionEnd, 'end'); el.dispatchEvent(new InputEvent('input', {bubbles: true, inputType: 'insertText', data: text})); return true; };
    // the stand-in has no fetch: an AI that never answers, and says when the page calls it off
    if(!window.fetch) window.fetch = (u, o) => new Promise((res, rej) => { const s = o && o.signal; if(s) s.addEventListener('abort', () => { window.__aborted++; rej(new DOMException('aborted', 'AbortError')); }); });
    // the stand-in has no layout: the reader's width is a flag here (Chrome narrows the window instead)
    const ls = []; window.__narrowGo = () => { window.__narrow = true; ls.forEach(f => f()); };
    window.matchMedia = q => ({get matches(){ return /max-width:\s*650px/.test(q) && window.__narrow; }, media: q, addEventListener(t, f){ ls.push(f); }, removeEventListener(){}, addListener(f){ ls.push(f); }, removeListener(){}}); });
  const http = require('http'); let srvClosed = 0;   // in Chrome, a stand-in AI on this machine that never answers
  const srv = http.createServer((q, r) => { const H = {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type, Authorization', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Private-Network': 'true'};
    if(q.method === 'OPTIONS'){ r.writeHead(204, H); r.end(); return; } q.on('data', () => {}); r.on('close', () => { if(!r.writableEnded) srvClosed++; }); });
  await new Promise(res => srv.listen(0, '127.0.0.1', res)); const PORT = srv.address().port;
  try {
  await page.goto('file:///workspace/lifeos/DeskNotes.html?demo&now=2026-12-19T09:00'); await W(400);
  const setup = () => ev(() => { const mkN = (t, notes, extra) => { const c = mk(t, {raw: true, place: 'drawer', created: '2026-12-10 09:00', notes}); Object.assign(c, extra || {}); derive(c); setRef(c); S.cards.push(c); return c; };
    mkN('Fictional Kai', 'Kai, an Ironsworn\n## Meters\nHealth:: 4/5\nSpirit:: 3/5'); mkN('Fictional Ironsworn', 'state: [[Fictional Kai]]\n- [[Fictional Kai]]\n- [[Fictional Ves]]'); mkN('Fictional Ves', 'Ves the ferryman\nHull:: 3'); mkN('Fictional Ferry notes', 'Ask [[Fictional Ves|the boat]] about the toll');
    const L = mkN('Fictional Ironsworn 2026-12', '[[Fictional Ironsworn]]\nHealth:: 5\nReached the river ford\nHealth:: 4', {logBy: deskMe().id, made: true}); L.stamps = [null, '2026-12-18 19:02:00', '2026-12-18 19:40:00', '2026-12-18 20:30:00']; derive(L);
    CXF++; CXM++; CXT++; check('o122'); render(); });
  await setup();
  const LOG0 = '[[Fictional Ironsworn]]\nHealth:: 5\nReached the river ford\nHealth:: 4';
  const logTxt = () => ev(() => S.cards.find(x => x.t === 'Fictional Ironsworn 2026-12').notes), kaiTxt = () => ev(() => S.cards.find(x => x.t === 'Fictional Kai').notes);
  const openT = async t => { await ev(t => { if(S.ed) closeEditor(true); S.ask = null; renderAsk(); openEditor(S.cards.find(x => x.t === t).id); }, t); await W(150); };
  const leave = async () => { for(let i = 0; i < 4 && await ev(() => !!(S.ed || S.ask || S.cmd || $('#cap').classList.contains('on'))); i++){ await K('Escape'); await W(80); } };
  const cap = async txt => { await K('Control+k'); await W(60); await T(txt); const hint = await ev(() => $('#cap i').textContent); await K('Enter'); await W(150); return {hint, note: await ev(() => $('#note').textContent)}; };
  const cmd = async c => { await K(':'); await W(60); await T(c); await K('Enter'); await W(200); };
  const paste = async text => { await cmd('paste'); await ev(t => { const a = $('#takei'); a.value = t; a.dispatchEvent(new Event('input', {bubbles: true})); }, text); };
  const sec = async (name, fn) => { try { await fn(); } catch(e){ info['crash ' + name] = String(e && e.message || e).slice(0, 300); } };

  // 2. leaving a band asks for its next line; ⌘K there, before a word of it, is a capture, not the next line
  await sec('2. leaving', async () => {
  await openT('Fictional Ironsworn'); await K('Space', 'o'); await W(150); await T('Crossed the ford'); await K('Escape'); await W(60); await K('Escape'); await W(150);
  const asked = await ev(() => !!S.capNext && $('#cap').classList.contains('on'));
  await K('Control+k'); await W(60); const hint2 = await ev(() => $('#cap i').textContent); await T('Fictional printer ink'); await K('Enter'); await W(150);
  info.overNext = {asked, hint2, log: await logTxt()};
  ok.cmdKOverNextBoxCaptures = asked && !/Esc skips/.test(hint2) && await ev(() => S.cards.some(c => c.t === 'Fictional printer ink' && !c.logBy)) && !/next: Fictional printer ink/.test(await logTxt());

  });
  // 3. :paste from an open note: the note opens again, and u there takes the filed lines back (from the band, its state note and its log)
  await sec('3. :paste', async () => {
  const undoFrom = {}; for(const from of ['Fictional Ironsworn', 'Fictional Kai', 'Fictional Ironsworn 2026-12']){ const log0 = await logTxt(), kai0 = await kaiTxt();
    await openT(from); await paste('Health:: 2\nThe wolves circle'); await K('Enter'); await W(200);
    const filed = (await logTxt()) !== log0; await K('u'); await W(200); const back = {ed: await ev(() => S.ed && byId(S.ed.id).t), log: await logTxt(), kai: await kaiTxt()};
    await leave(); undoFrom[from] = filed && back.ed === from && back.log === log0 && back.kai === kai0 && (await logTxt()) === log0 && (await kaiTxt()) === kai0; }
  info.undoFrom = undoFrom; ok.pasteUndoneFromTheNoteItOpens = Object.values(undoFrom).every(Boolean);

  });
  // 4. a file whose name has brackets is a link like any other: gf finds it, and the backup carries it
  await sec('4. a file', async () => {
  const f4 = await ev(async () => { const c = S.cards.find(x => x.t === 'Fictional Ves'); await attachFiles([new File(['fictional scan'], 'Fictional scan [1].pdf', {type: 'application/pdf'})], c.id);
    return {notes: c.notes, files: filesOf([c])}; });
  info.brackets = f4; ok.fileWithBracketsIsLinked = f4.files.includes('Fictional scan [1].pdf') && /\[Fictional scan \[1\]\.pdf\]\(files\//.test(f4.notes);

  });
  // 5. a [[name]] no note has, in a line ⌘K or :paste puts in a log, becomes a reference card, as a line typed with Space o does when the log closes
  await sec('5. a [[name]]', async () => {
  await leave(); const lf0 = await ev(() => S.m.linkFails || 0);
  const c5 = await cap('[[Fictional Ironsworn]] met [[Fictional Stranger]] at the ford'); const c5b = await cap('saw [[Fictional Drifter]] again [[Fictional Ironsworn]]');
  info.capRefs = {c5, c5b}; ok.capturedLogLineLinkMakesReference = await ev(() => ['Fictional Stranger', 'Fictional Drifter'].every(t => S.cards.some(c => c.t === t))) && (await ev(() => S.m.linkFails || 0)) === lf0;
  await openT('Fictional Ironsworn'); await paste('The [[Fictional Wanderer]] waits by the road'); await K('Enter'); await W(200); await leave();
  ok.pastedLineLinkMakesReference = await ev(() => S.cards.some(c => c.t === 'Fictional Wanderer')) && /\[\[Fictional Wanderer\]\]/.test(await logTxt()) && (await ev(() => S.m.linkFails || 0)) === lf0;

  });
  // 6. the hint for a value line says where ↵ puts it: a note that does not exist (or a log) takes no value, so it is a capture to Today, and the hint says so
  await sec('6. the hint', async () => {
  await K('Control+k'); await W(60); await T('[[Fictional Nowhere#Hull]]:: 2'); const h6 = await ev(() => $('#cap i').textContent); await K('Enter'); await W(150);
  const n6 = await ev(() => $('#note').textContent); info.hint6 = {h6, n6};
  ok.capHintTellsWhereAValueGoes = !/sets/.test(h6) && /Today/.test(h6) && /Captured to Today/.test(n6);
  await K('Control+k'); await W(60); await T('[[Fictional Kai#Spirit]]:: 2'); const h6b = await ev(() => $('#cap i').textContent); await K('Escape'); await W(80); info.hint6.kai = h6b;
  ok.capHintTellsWhereAValueGoes = ok.capHintTellsWhereAValueGoes && /sets Fictional Kai’s Spirit/.test(h6b);   // a note that takes it still says so

  });
  // 7. in the stream (opened from the board), '.' repeats m on the card of the line you are on, not on the board's card behind the stream
  await sec('7. in the stream', async () => {
  await leave(); await K('Space', '9'); await W(150);
  const rowNoBand = () => ev(() => { const r = srShown()[SR.i]; return r && r.card && !r.home && !/[\[\]]/.test(r.t); });
  for(let i = 0; i < 30 && !(await rowNoBand()); i++) await K('j');
  const r7a = await ev(() => srShown()[SR.i].t); await K('m'); await W(100); await T('Fictional Ironsworn'); await K('Enter'); await W(200);
  await K('j'); for(let i = 0; i < 30 && !(await rowNoBand()); i++) await K('j');
  const r7b = await ev(() => srShown()[SR.i].t), board = await ev(() => current() && byId(current()).t); await K('.'); await W(200);
  const band7 = await ev(() => S.cards.find(c => c.t === 'Fictional Ironsworn').notes); info.dot = {r7a, r7b, board, band7};
  ok.streamDotRepeatsOnTheLinesCard = band7.includes('[[' + r7a + ']]') && band7.includes('[[' + r7b + ']]') && (board === r7b || !band7.includes('[[' + board + ']]'));

  });
  // 11. in the stream, : opens the command line (its letters used to run as stream keys: m opened the band box)
  await sec('11. in the stream', async () => {
  await K(':'); await W(100); const s11 = await ev(() => ({cmd: !!S.cmd, sr: SR.on, band: !!S.band})); info.colon = s11;
  ok.streamColonOpensCommandLine = s11.cmd && !s11.sr && !s11.band; await K('Escape'); await W(80); await leave();

  });
  // 8. what is pasted in the :paste box stays there when the page redraws (a ⌘K line logged meanwhile)
  await sec('8. what is pasted', async () => {
  await openT('Fictional Ironsworn'); await paste('Health:: 1\nThe fire burns low');
  await cap('[[Fictional Ironsworn]] an aside, logged meanwhile');
  const p8 = await ev(() => ({ask: S.ask && S.ask.kind, v: $('#takei') && $('#takei').value})); info.pasteKept = p8;
  ok.pasteBoxKeepsItsTextOnRedraw = p8.ask === 'take' && p8.v === 'Health:: 1\nThe fire burns low'; await leave();

  });
  // 9. ⌘K, from the band's own log open in the editor, with the band named at the end: the line is still there once typing goes on and the log closes
  await sec('9. ⌘K, from', async () => {
  await openT('Fictional Ironsworn 2026-12'); await K('G', 'o'); await T('typing here');
  await cap('a line named at the end [[Fictional Ironsworn]]'); await T(' more'); await leave();
  const l9 = await logTxt(); info.openLog = l9;
  ok.capturedLineStaysInTheOpenLog = /\na line named at the end(\n|$)/.test(l9) && /typing here more/.test(l9);

  });
  // 14. ⌘K with a band at the start or the end, and a value line under it (Shift-↵): the state note follows, as when the line is written with Space o
  await sec('14. values', async () => {
  await leave(); await K('Control+k'); await W(60); await T('[[Fictional Ironsworn]] wolves attack'); await K('Shift+Enter'); await T('Spirit:: 1'); await K('Enter'); await W(200);
  const k1 = await kaiTxt(); await K('Control+k'); await W(60); await T('wolves again [[Fictional Ironsworn]]'); await K('Shift+Enter'); await T('Grit:: 2'); await K('Enter'); await W(200);
  const k2 = await kaiTxt(); info.values = {k1, k2};
  ok.valueUnderACapturedBandLineSetsState = /\nSpirit:: 1\/5(\n|$)/.test(k1) && /\nGrit:: 2$/.test(k2);
  });
  // 15. :paste: Health: 2 with one colon sets Health in this log (the state note has Health), so the look shows it as a value, not a plain line
  await sec('15. loose', async () => {
  await openT('Fictional Ironsworn'); await paste('Spirit: 2\nA quiet night: 2 owls'); const rows = await ev(() => S.ask.rows.map(r => (r.kind || r.out) + '|' + (r.what || ''))); await K('Enter'); await W(200);
  const k15 = await kaiTxt(); info.loose = {rows, k15}; await leave();
  ok.pasteShowsAOneColonValueAsAValue = rows[0] === 'value|Spirit: 1 → 2' && rows[1] === 'line|' && /\nSpirit:: 2\/5(\n|$)/.test(k15);
  });
  // 10. K's Part of: the bands a card is in, read from the cards that link it, never from every card
  await sec("10. K's Part", async () => {
  const p10 = await ev(() => { const A = S.cards, f = A.filter; let n = 0; A.filter = function(...a){ n++; return f.apply(this, a); };
    try { const got = partOf(S.cards.find(c => c.t === 'Fictional Ves')).map(c => c.t); return {got, n}; } finally { delete A.filter; } }); info.partOf = p10;
  ok.partOfReadsTheLinkIndex = p10.n === 0 && p10.got.join('|') === 'Fictional Ironsworn';

  });
  // 13. Esc while an AI is being asked calls the request off
  await sec('13. Esc while', async () => {
  await cmd('ai http://127.0.0.1:' + PORT + ' fictional-model'); await openT('Fictional Ironsworn'); await cmd('ai'); await T('What next?'); await K('Enter'); await W(400);
  const waiting = await ev(() => S.ask && S.ask.phase); await K('Escape'); await W(400);
  const ab = await ev(() => window.__aborted) + srvClosed; info.ai = {waiting, ab};
  ok.escCallsOffTheAIQuestion = waiting === 'wait' && ab >= 1 && await ev(() => !S.ask); await cmd('ai off'); await leave();

  });

  // 16. the log open in the editor: a ⌘K line for its band lands in it; typing on stays on its own line (the fresh line, in either order) and u takes back only the typing
  await sec('16. typing on', async () => {
  const LOG16 = '[[Fictional Ironsworn]]\nReached the river ford';
  const reset16 = async () => { await leave(); await ev(t => { const L = S.cards.find(x => x.t === 'Fictional Ironsworn 2026-12'); L.notes = t; L.stamps = [null, '2026-12-18 19:40:00']; derive(L); }, LOG16); };
  const openO = async (opt) => { await ev(opt => { if(S.ed) closeEditor(true); S.ask = null; renderAsk(); openEditor(S.cards.find(x => x.t === 'Fictional Ironsworn 2026-12').id, false, opt); }, opt); await W(150); };
  await reset16(); await openO({ins: true}); await cap('an aside [[Fictional Ironsworn]]'); await T('my own words'); await leave(); const a16 = await logTxt();
  await reset16(); await openO(); await K('G', 'o'); await T('typed here'); await K('Escape'); await cap('[[Fictional Ironsworn]] captured aside'); await K('u'); await W(150); const b16 = await logTxt(); await leave();
  await reset16(); await ev(() => { S.noteOrder = 'desc'; }); await openO(); await K('g', 'g', 'j', 'A'); await T(' typed'); await cap('[[Fictional Ironsworn]] a newer aside'); await T(' on'); await leave(); await ev(() => { S.noteOrder = 'asc'; }); const d16 = await logTxt();
  info.typingOn = {a16, b16, d16}; await reset16();
  ok.typingAfterACaptureInTheOpenLogStaysPut = a16 === LOG16 + '\nan aside\nmy own words' && b16 === LOG16 + '\ncaptured aside' && d16 === '[[Fictional Ironsworn]]\nReached the river ford typed on\na newer aside';
  });
  // 17. a full undo list (50): :paste from an open note, then u there takes the filed lines back, and CTRL-R puts them in again
  await sec('17. a full', async () => {
  await leave(); await ev(() => { while(S.undo.length < UNDO_MAX) pushUndo(); }); const log0 = await logTxt(), kai0 = await kaiTxt();
  await openT('Fictional Kai'); await paste('The wolves circle the camp'); await K('Enter'); await W(200); const log1 = await logTxt();
  await K('u'); await W(200); const back = (await logTxt()) === log0 && (await kaiTxt()) === kai0 && await ev(() => !!S.ed && byId(S.ed.id).t === 'Fictional Kai');
  await leave(); await K('Control+r'); await W(200); const again = (await logTxt()) === log1; info.fullUndo = {filed: log1 !== log0, back, again};
  ok.pasteUndoneWithAFullUndoList = log1 !== log0 && back && again; await leave();
  });
  // 18. the band open in the editor: a ⌘K card for it with a day joins the band, and the band's line for it stays once typing goes on
  await sec('18. the band', async () => {
  await openT('Fictional Ironsworn'); await K('Control+k'); await W(60); await T('Fictional sharpen sword [[Fictional Ironsworn]] tomorrow'); await K('Enter'); await W(200);
  await K('G', 'o'); await T('more'); await leave(); const b18 = await ev(() => S.cards.find(x => x.t === 'Fictional Ironsworn').notes); info.openBand = b18;
  ok.capturedCardStaysInTheOpenBand = /\n- \[\[Fictional sharpen sword\]\]\n/.test(b18) && /\nmore$/.test(b18);
  });
  // 20. a file whose name has a [ and no ] (the link is written with it escaped): still a link, with its whole name, for gf, the chip and the backup
  await sec('20. a file', async () => {
  const f20 = await ev(async () => { const c = S.cards.find(x => x.t === 'Fictional Ves'); await attachFiles([new File(['fictional page'], 'Fictional page [2.pdf', {type: 'application/pdf'})], c.id);
    return {notes: c.notes, files: filesOf([c]), labels: parseNotes(c.notes, S.day).files.map(f => f.label)}; }); info.unpaired = f20; await leave();
  ok.fileWithAnUnpairedBracketIsLinked = f20.files.includes('Fictional page [2.pdf') && f20.labels.includes('Fictional page [2.pdf') && /\[Fictional page \\\[2\.pdf\]\(files\//.test(f20.notes);
  });
  // 1 (last: on main the band it makes was never read, and every later step that reads the cards threw). ⌘K: a line that names a band no note has, with no day or place: the band is made, read and kept, and the line is in its log
  await sec('1 (last', async () => {
  await leave(); const e1 = errs.length; const c1 = await cap('Fictional pirate talk [[Fictional Harbour]]');
  info.newBand = {c1, errs: errs.slice(e1)};
  ok.newBandLineWithNoWhenLogs = errs.length === e1 && /Logged in Fictional Harbour/.test(c1.note) && await ev(() => { const b = S.cards.find(c => c.t === 'Fictional Harbour'), L = S.cards.find(c => c.logBy && c.t === 'Fictional Harbour 2026-12');
    return !!b && Array.isArray(b.refs) && isBand(b) && !!L && /\nFictional pirate talk$/.test(L.notes) && (S.m.linkFails || 0) === 0; });

  });
  // 12. the reader (a narrow window): Find narrows the last matches as the word grows, so a letter reads those notes, not every note again
  await sec('12. the reader', async () => {
  if(/jsdom/i.test(await ev(() => navigator.userAgent))) await ev(() => window.__narrowGo()); else await page.setViewportSize({width: 600, height: 800});
  await W(300); const rd = await ev(() => !!document.querySelector('#desk-reader'));
  const r12 = rd ? await ev(() => { const p = $('#desk-reader'), inp = p.querySelector('input'); inp.hidden = false; inp.value = 'gar'; inp.dispatchEvent(new Event('input'));
    const lc = String.prototype.toLowerCase; let n = 0; String.prototype.toLowerCase = function(){ n++; return lc.call(this); };
    try { inp.value = 'garden'; inp.dispatchEvent(new Event('input')); } finally { String.prototype.toLowerCase = lc; }
    return {n, cards: S.cards.length, rows: [...p.querySelectorAll('section [data-read]')].map(b => b.textContent)}; }) : null;
  info.reader = r12 && {n: r12.n, cards: r12.cards, rows: r12.rows.length};
  ok.readerFindNarrowsAsTheWordGrows = !!r12 && r12.rows.length > 0 && r12.rows.some(t => /garden/i.test(t)) && r12.n < r12.cards / 4;
  // [[Ves|the boat]] in a note the reader shows is a link to Ves, as everywhere else
  const a12 = rd ? await ev(() => { const p = $('#desk-reader'), inp = p.querySelector('input'); inp.value = 'Fictional Ferry'; inp.dispatchEvent(new Event('input')); const b = [...p.querySelectorAll('section [data-read]')].find(x => x.textContent === 'Fictional Ferry notes'); if(!b) return null; b.click();
    const r = p.querySelector('article .inlineRef'); return r ? {t: r.textContent, to: byId(r.dataset.read) && byId(r.dataset.read).t} : {t: null}; }) : null;
  info.readerAlias = a12; ok.readerAliasedLinkOpens = !!a12 && a12.to === 'Fictional Ves';
  });

  // 19. the reader's Find: a note added after the last matches is found as the word grows
  await sec('19. the reader', async () => {
  const rd = await ev(() => !!document.querySelector('#desk-reader')); const r19 = rd ? await ev(() => { const p = $('#desk-reader'), inp = p.querySelector('input'), rows = () => [...p.querySelectorAll('section [data-read]')].map(b => b.textContent);
    inp.value = 'fictional w'; inp.dispatchEvent(new Event('input'));
    const c = mk('Fictional wayfarer arrived', {raw: true, place: 'drawer', created: '2026-12-19 09:00', notes: 'came in by a sync'}); derive(c); S.cards.push(c);
    inp.value = 'fictional wa'; inp.dispatchEvent(new Event('input')); return rows(); }) : null;
  info.readerAdded = r19; ok.readerFindSeesANoteAddedSince = !!r19 && r19.includes('Fictional wayfarer arrived');
  });
  } finally { srv.close(); if(srv.closeAllConnections) srv.closeAllConnections(); }

  info.errs = errs;
  return {ok, info, pass: Object.values(ok).every(Boolean) && !errs.length};
}
