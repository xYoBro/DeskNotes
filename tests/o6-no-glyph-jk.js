async (page, bn) => {
  // (1) the leader glyph ␣ never shows in visible text, in any state; (2) jk typed fast is Esc in every text field, never in Normal
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.goto('file:///workspace/lifeos/DeskNotes.html?seed=navsim&now=2026-11-16T08:10'); await page.evaluate(() => localStorage.clear()); await page.reload(); await page.waitForTimeout(300);
  const ev = (f, a) => page.evaluate(f, a), P = k => page.keyboard.press(k), T = t => page.keyboard.type(t), W = ms => page.waitForTimeout(ms || 60), L = async k => { await P(' '); await T(k); await W(120); };
  const out = {states: 0, bad: [], ok: {}, jk: {}};
  const look = async label => { out.states++; const r = await ev(() => { const vis = e => { const s = getComputedStyle(e); return s.visibility !== 'hidden' && s.display !== 'none' && e.getClientRects().length; };
      const parts = [document.body.innerText]; document.querySelectorAll('input, textarea').forEach(e => { if(vis(e)) parts.push(e.value || '', e.placeholder || ''); }); document.querySelectorAll('[title]').forEach(e => { if(vis(e)) parts.push(e.title); });
      const all = parts.join('\n'); const i = all.indexOf('␣'); return i < 0 ? null : all.slice(Math.max(0, i - 30), i + 30); });
    if(r) out.bad.push({label, near: r}); };
  const home = async () => { for(let i = 0; i < 8; i++){ if(await ev(() => O.S.mode === 'rest' && !O.S.ed && !O.S.ask && !O.S.tc && !O.S.cmd && !document.querySelector('#help').classList.contains('on'))) return; await P('Escape'); await W(40); } };
  await look('rest'); await P(' '); await W(450); await look('which-key'); await T('1'); await W(300); await look('today palette');
  await T('j'); await W(); await look('today dial'); await P('Enter'); await W(250); await look('fan'); await P('Escape'); await P('Escape'); await W();
  // Dec 6 (76d8d24) retired Space t, w and l: the time cursor is m@ ↵ (docs/KEYS.md), Waiting on is on the open card's toolbar, K peeks at the links
  await T('k'); await T('m'); await T('@'); await P('Enter'); await W(200); await look('time start'); await P('Enter'); await W(); await look('time end'); await P('Escape'); await P('Escape'); await W();
  await T(':'); await W(); await look('command line'); await T('to'); await W(); await look('command typed'); await P('Escape'); await W();
  await T('m'); await W(); await look('m strip'); await P('Escape'); await L('x'); await W(); await look('note: not a key'); await T('n'); await W(); await look('note: n');
  await home(); await L('1'); await W(200); await P('Enter'); await W(300); await page.click('#ed .tools [data-ea="wait"]'); await W(200); await look('ask wait'); await P('Escape'); await W(); await home();
  await L('1'); await W(200); await T('K'); await W(200); await look('links'); await home();
  for(const k of ['0', '2', '3', '6', '7']){ await L(k); await W(250); await look('place ' + k); await T('j'); await W(); await look('place ' + k + ' sel'); await home(); }
  await L(' '); await W(250); await look('drawer search'); await T('gar'); await W(); await look('drawer typed'); await P('ArrowDown'); await W(); await look('drawer results'); await home();
  await L('r'); await W(250); await look('review'); await home();
  await T('?'); await W(250); await look('help'); await P('Escape'); await W();
  await L('1'); await W(200); await T('i'); await W(300); await look('card insert'); await P('Escape'); await W(); await look('card normal');
  await P(' '); await W(450); await look('card leader'); await P('Escape'); await W(); await T('?'); await W(200); await look('card help'); await P('Escape'); await W();
  await T(':'); await W(); await look('card command'); await P('Escape'); await W(); await T('/'); await W(); await look('card search'); await P('Escape'); await W(); await home();
  await L('1'); await W(200); await T('.'); await W(); await look('repeat note');
  out.ok.noGlyph = !out.bad.length;
  // jk
  const st = () => ev(() => ({ed: O.S.ed ? O.S.ed.v.m : null, cmd: !!O.S.cmd, ask: O.S.ask && O.S.ask.kind, find: !!(O.S.find && O.S.find.on), mode: O.S.mode, vs: document.querySelector('#ed .vsrch') ? getComputedStyle(document.querySelector('#ed .vsrch')).display : null,
    notes: document.querySelector('#ed-notes').value, title: document.querySelector('#ed-title').value}));
  await home(); await L('1'); await W(200); await T('i'); await W(300); await T('xyzjk'); await W(); let s = await st(); out.jk.insert = s; out.ok.jkInsert = s.ed === 'n' && (s.notes + s.title).includes('xyz') && !(s.notes + s.title).includes('xyzj');
  await W(300); await T('jk'); await W(150); s = await st(); out.ok.jkInNormalMoves = s.ed === 'n';   // jk is Esc in text fields only (the owner, 16 Nov 2026): in Normal j and k just move
  await P('Escape'); await W(150); await T('i'); await W(300); await T('j'); await W(320); await T('k'); await W(); s = await st(); out.jk.lone = s; out.ok.loneJ = s.ed === 'i' && /jk/.test(s.notes + s.title);
  // after a jk escape, printable keys are ignored for 250 ms: the tail of a word typed fast cannot run as commands
  await T('jk'); await W(300); await T('o'); await W(); for(const ch of 'Dijkstra'){ await P(ch); await W(30); } await W(300); s = await st(); out.jk.word = s; out.ok.jkWordTail = s.ed === 'n' && /^Di$/m.test(s.notes); await T('u'); await W(300); await P('i'); await W();
  await T('jk'); await W(300); await T('/'); await W(); await T('xyjk'); await W(300); s = await st(); out.jk.vsearch = s; out.ok.jkVimSearch = s.ed === 'n' && s.vs === 'none';
  await home(); await T(':'); await W(); await T('tojk'); await W(300); s = await st(); out.ok.jkCmd = !s.cmd; out.jk.cmd = s;   // 300 ms: keys are ignored for 250 ms after a jk escape
  // Dec 6 (76d8d24): / on the board searches what is on screen; the drawer's find line is Space Space ("the one way to find anything")
  await home(); await L(' '); await W(250); await T('garjk'); await W(300); s = await st(); out.ok.jkDrawerFindTypes = s.mode === 'drawer' && s.find && await ev(() => O.S.find.q) === 'garjk'; out.jk.find = s;   // Dec 5 (review): jk types in the find line, as in the capture line
  await P('Escape'); await W(150); s = await st(); out.ok.escLeavesDrawerFind = !s.find || s.mode !== 'drawer';
  // Dec 6 (76d8d24): Space w retired (it now says "m wait Dana"); the Waiting on ask opens from the open card's toolbar
  await home(); await L('1'); await W(200); await P('Enter'); await W(300); await page.click('#ed .tools [data-ea="wait"]'); await W(200); const a0 = (await st()).ask; await T('Samjk'); await W(300); s = await st(); out.ok.jkAsk = a0 === 'wait' && !s.ask; out.jk.ask = {a0, ...s};
  await home(); await L('1'); await W(200); await T('m'); await T('@'); await P('Enter'); await W(); await T(':'); await W(); await T('13jk'); await W(); s = await st(); out.ok.jkTimeEntry = !s.cmd; out.jk.time = s;
  out.errs = errs; out.failed = Object.entries(out.ok).filter(([, v]) => !v).map(([k]) => k); out.pass = !out.failed.length && !errs.length; return out; }
