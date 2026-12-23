async (page, bn) => {
  const TC = async () => { await page.keyboard.press('m'); await page.waitForTimeout(80); await page.keyboard.type('@'); await page.keyboard.press('Enter'); await page.waitForTimeout(80); };   // m @ ↵: the time cursor (Space t retired)
  const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if(m.type() === 'error') errs.push('console: ' + m.text()); });
  await page.clock.install({time: new Date('2026-11-16T08:10:00')});
  await page.goto('file:///workspace/lifeos/DeskNotes.html?seed=navsim&now=2026-11-16T08:10'); await page.evaluate(() => localStorage.clear()); await page.reload(); await page.waitForTimeout(300);
  const ev = (f, a) => page.evaluate(f, a), P = k => page.keyboard.press(k), T = t => page.keyboard.type(t), W = ms => page.waitForTimeout(ms || 40);
  const layer = () => ev(() => { const S = O.S; return S.ed ? 'ed-' + S.ed.v.m : S.cmd ? 'cmd' : S.tc ? 'tc-' + S.tc.st : S.ask ? 'ask' : S.mode + (S.sel ? '+sel' : '') + (S.spread ? '+fan' : '') + (S.mode === 'drawer' && S.find && (S.find.on || S.find.q) ? '+find' : '') + (S.mode === 'drawer' && S.dv.view === 'tag' ? '+tag' : ''); });
  const out = {esc: {}, vim: {}, ok: {}};
  const chain = async (name, setup) => { await setup(); const seq = [await layer()]; for(let i = 0; i < 7 && seq.at(-1) !== 'rest'; i++){ await P('Escape'); await W(); seq.push(await layer()); } out.esc[name] = seq; return seq; };
  // the Esc table, one real layer per press; a selection is not a layer, it stays (the owner, 16 Nov 2026)
  const e1 = await chain('time cursor', async () => { await P(' '); await T('1'); await TC(); await W(); });   // one stage now: the cursor is one layer, Esc leaves it (it used to step end, start, none)
  out.ok.escTime = e1.join() === 'tc-span,today+sel,rest';
  const e2 = await chain('open card', async () => { await P(' '); await T('1'); await P('Enter'); await W(); });
  out.ok.escCard = e2.join() === 'ed-n,today+sel,rest';   // a card opens in Normal (design page, PR 4)
  const e3 = await chain('drawer', async () => { await P(' '); await P(' '); await W(); await T('garden'); await P('Enter'); await T('j'); await W(); });
  out.ok.escDrawer = e3.join() === 'drawer+sel+tag,drawer,rest';
  const e4 = await chain('slash from a place', async () => { await P(' '); await T('1'); await P(' '); await P(' '); await W(); });
  out.e4 = e4; out.ok.slashDrawer = e4[0].startsWith('drawer') && e4[2] === 'today+sel' && e4.at(-1) === 'rest' && e4.length === 4;
  // ␣/ is gone; ␣ lights the tile numbers while it waits
  await P(' '); await W(60); out.lead = await ev(() => ({on: document.querySelector('#bar').classList.contains('lead'), n: document.querySelectorAll('#bar.lead .kk.ld').length}));
  await T('/'); await W(); out.ok.noLeaderSlash = await ev(() => O.S.mode !== 'drawer'); out.ok.leadLit = out.lead.on && out.lead.n >= 8 && await ev(() => !document.querySelector('#bar').classList.contains('lead'));
  await P('Escape'); await P('Escape'); await P('Escape');
  const e5 = await chain('command line', async () => { await T(':'); await T('to'); await W(); }); out.ok.escCmd = e5.join() === 'cmd,rest';
  // pending keys show a token and Esc drops only the token
  await P(' '); await T('1'); await T('d'); out.pendTok = await ev(() => document.querySelector('#vl .pend').textContent); await P('Escape'); out.afterPend = await layer(); out.ok.pending = out.pendTok === 'd…' && out.afterPend === 'today+sel';
  await T('3'); await T('m'); out.pendM = await ev(() => [document.querySelector('#vl .pend').textContent, document.querySelector('#wk').classList.contains('on'), document.querySelector('#wk').textContent]); await P('Escape');
  out.ok.mStrip = out.pendM[0] === '3m…' && out.pendM[1] && /Priority/.test(out.pendM[2]) && /Someday/.test(out.pendM[2]);
  // the which-key strip waits 300 ms; the repeat token names what . repeats
  await P(' '); await W(100); const early = await ev(() => document.querySelector('#wk').classList.contains('on')); await W(350); const late = await ev(() => document.querySelector('#wk').textContent); await P('Escape');
  out.ok.whichKey = !early && !/\+card/.test(late) && /log/.test(late) && !/week/.test(late) && await ev(() => document.querySelector('.dview .wki')?.textContent === 'c') && !/time|dd/.test(late);   /* in Today the View control carries the week's c, so the line leaves it out (76d8d24: a key on screen is never repeated on the line) */   // one line, one level (no +card since the cuts): t and dd light in place or stay bare keys
  await T('m2'); out.repTok = await ev(() => document.querySelector('#vl .rep').textContent); out.ok.repTok = out.repTok === '. = m2';
  // ␣0–7 from an open card closes every layer above
  await P('Enter'); await P('Escape'); await P(' '); await T('6'); out.leaderFromCard = await layer(); out.ok.leaderFromCard = out.leaderFromCard.startsWith('pile');
  for(let i = 0; i < 4; i++) await P('Escape');
  // vim in the card: each case starts from the same text
  const vcase = async (name, keys, title, notes, cur) => { await ev(([t, n, c]) => { const M = O; if(!M.S.ed){ M.go('desk'); M.openEditor(M.S.desk[0], false, {ins: true}); } document.querySelector('#ed-title').value = t; document.querySelector('#ed-notes').value = n; M.S.ed.v.m = 'n'; M.S.ed.v.ul = []; M.S.ed.v.rl = []; M.S.ed.v.last = null; M.S.ed.v.srch = null; M.S.ed.v.cnt = ''; M.S.ed.v.op = ''; M.S.ed.v.pk = ''; document.querySelector('#ed-notes').dispatchEvent(new Event('input')); }, [title, notes, cur]);
    await ev(c => { O.S.ed.v.want = c.c; }, cur);
    await ev(c => { const B = O.vbuf(); const el = c.l === 0 ? document.querySelector('#ed-title') : document.querySelector('#ed-notes'); let off = c.c; if(c.l > 0){ off = B.slice(1, c.l).reduce((a, l) => a + l.length + 1, 0) + c.c; } el.focus(); el.setSelectionRange(off, off + 1); O.S.ed.v.cur = c; }, cur);
    for(const k of keys.match(/<[^>]+>|"[^"]*"|\S/g)){ if(k[0] === '"') await T(k.slice(1, -1)); else if(k === '<Esc>') await P('Escape'); else if(k === '<CR>') await P('Enter'); else if(k === '<Sp>') await P(' '); else if(k.startsWith('<C-')) await P('Control+' + k[3]); else await T(k); }
    await W(30); const r = await ev(() => ({B: O.vbuf(), cur: O.S.ed && O.S.ed.v.cur, m: O.S.ed && O.S.ed.v.m})); out.vim[name] = r; return r; };
  const L1 = 'alpha beta gamma', N = (r, want) => JSON.stringify(r.B.slice(1)) === JSON.stringify(want);
  const cases = [
    ['dw', '0dw', ['beta gamma']], ['undo', '0dwu', [L1]], ['redo', '0dwu<C-r>', ['beta gamma']], ['cw+.', 'wcw"BETA"<Esc>w.', ['alpha BETA BETA']],
    ['3x', '03x', ['ha beta gamma']], ['d$', 'wd$', ['alpha ']], ['D', 'wD', ['alpha ']], ['x$', '$x', ['alpha beta gamm']], ['yyp', 'yyp', [L1, L1]], ['2dd', 'yypk2dd', ['']],
    ['dd.', 'yypyypdd.', [L1]], ['J', 'yypkJ', [L1 + ' ' + L1]], ['~', '0~~', ['ALpha beta gamma']], ['r', '0rA', ['Alpha beta gamma']], ['f;', '0fa;x', ['alpha bet gamma']], ['t,', '$Fa,x', ['alpha beta gamm']], ['t', '0tbx', ['alphabeta gamma']],
    ['ciw', 'wciw"x"<Esc>', ['alpha x gamma']], ['daw', 'wdaw', ['alpha gamma']], ['search', '/"gam"<CR>x', ['alpha beta amma']], ['n', '/"a"<CR>nx', ['alpha bet gamma']], ['A', 'A"!"<Esc>', [L1 + '!']],
    ['o', 'o"two"<Esc>', [L1, 'two']], ['O', 'O"zero"<Esc>', ['zero', L1]], ['e', '0dex', ['beta gamma']], ['3l count', '03lx', ['alpa beta gamma']], ['b', '$bx', ['alpha beta amma']], ['cc', 'cc"new"<Esc>', ['new']],
    ['p char', '0xp', ['lapha beta gamma']], ['s', '0s"A"<Esc>', ['Alpha beta gamma']], ['^', '$^x', ['lpha beta gamma']], ['dj', 'yypkdj', ['']], ['I', '$I"> "<Esc>', ['> ' + L1]], ['X', '$X', ['alpha beta gama']]];
  for(const [n, k, want] of cases){ const r = await vcase(n, k, 'Title here', L1, {l: 1, c: 0}); out.ok['vim ' + n] = N(r, want); if(!out.ok['vim ' + n]) out.vim[n].want = want; else delete out.vim[n]; }
  const rt = await vcase('title gg w', 'ggwdw', 'Raised bd quote', L1, {l: 1, c: 0}); out.ok['vim title'] = rt.B[0] === 'Raised quote'; if(out.ok['vim title']) delete out.vim['title gg w'];
  const rg = await vcase('gg dd clears title', 'ggdd', 'Raised bd quote', L1, {l: 1, c: 0}); out.ok['vim ggdd'] = rg.B[0] === '' && rg.B[1] === L1; if(out.ok['vim ggdd']) delete out.vim['gg dd clears title'];
  const rj = await vcase('j from title', 'gg2jx', 'T', 'one\ntwo\nthree', {l: 1, c: 0}); out.ok['vim j count'] = JSON.stringify(rj.B.slice(1)) === JSON.stringify(['one', 'wo', 'three']); if(out.ok['vim j count']) delete out.vim['j from title'];
  await T('?'); await W(); const hOn = await ev(() => document.querySelector('#help').classList.contains('on')); await P('Escape'); await W(); out.helpOverCard = [hOn, await ev(() => !!O.S.ed && !document.querySelector('#help').classList.contains('on'))]; out.ok.helpOverCard = out.helpOverCard.every(Boolean);
  await P('Escape'); await W(); out.ok.cardClosed = await ev(() => !O.S.ed);
  // the now mark moves every 60 s
  await P(' '); await T('1'); const x0 = await ev(() => +document.querySelector('#dial .now').getAttribute('x1')); await page.clock.runFor(61000); await W(50); const x1 = await ev(() => +document.querySelector('#dial .now').getAttribute('x1'));
  out.now = [x0, x1]; out.ok.nowTicks = x1 > x0 && Math.abs(x1 - x0 - 200 / 60) < 2;
  for(let i = 0; i < 4; i++) await P('Escape');
  // help, labels and keys agree: every KEYMAP key is in help; no stale keys anywhere a person reads
  out.help = await ev(() => { const h = document.querySelector('#help').innerHTML, txt = document.querySelector('#help').textContent; const missing = O.KEYMAP.filter(r => !r.k.split(' · ').every(k => txt.includes(k)) || !txt.includes(r.d))   /* the m and ⌘K word rows show each word as its own key */.map(r => r.k);
    O.go('today'); const today = document.body.innerText; O.go('desk'); const desk = document.body.innerText; O.openEditor(O.S.desk[0], false, {ins: true}); const ed = document.querySelector('#ed').innerText; O.closeEditor();
    const all = [txt, today, desk, ed, document.querySelector('#bar').innerText].join('\n'), stale = ['⌥', '⇧', ' U ', 'Letter keys', 'look over', '␣/'].filter(s => all.includes(s));
    const bar = [...document.querySelectorAll('#bar .kk')].map(e => e.textContent);
    return {missing, stale, bar}; });
  out.ok.helpKeymap = !out.help.missing.length; out.ok.noStale = !out.help.stale.length; out.ok.barKeys = ['0 1 2 3 4 5 6 7 Space r', '0 1 2 3 4 5 6 7 Space'].includes(out.help.bar.join(' '))   /* The owner, 22 Nov 2026: the week moved off the Today tile into View, so the bar has no c */; out.ok.noLookText = await ev(() => !document.querySelector('#bar .look'));
  out.errs = errs; out.pass = Object.values(out.ok).every(Boolean) && !errs.length; out.failed = Object.entries(out.ok).filter(([, v]) => !v).map(([k]) => k);
  return out;
}
