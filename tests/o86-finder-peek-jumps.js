async (page, ctx, bn) => {
  // Finding and returning (the best-of-four design, D-66, 7 Dec 2026): Space Space is the one finder (empty, the trail; typed, anything); / searches the board you are on, then n;
  // Ctrl-O and Ctrl-I walk the cards you opened, on the board as in an open card; K peeks a card's next move, its state, what links here and what names it, and in an open card the [[link]]
  // under the cursor. The old ways (' 0, '', Space l) answer with the new key and do nothing; CTRL-] follows a link, as gf does. Real key presses; fictional cards only.
  if(typeof ctx === 'string') bn = ctx;
  const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('dialog', d => { errs.push('dialog: ' + d.message().slice(0, 60)); d.dismiss(); });
  await page.clock.install({time: new Date('2026-11-16T08:10:00')});
  const NAV = 'file:///workspace/lifeos/DeskNotes.html?seed=navsim&now=2026-11-16T08:10';
  const W = ms => page.waitForTimeout(ms || 90), P = k => page.keyboard.press(k), T = t => page.keyboard.type(t), ev = (f, a) => page.evaluate(f, a);
  const sp = async k => { await P('Space'); await W(40); await P(k); await W(260); };
  const out = {ok: {}, info: {}};
  const fresh = async () => { await page.goto(NAV); await ev(() => localStorage.clear()); await page.reload(); await W(500); };
  const noteTxt = () => ev(() => document.querySelector('#note').textContent.trim());
  const mkCards = (list) => ev(list => { const ids = []; for(const [t, n] of list){ const c = mk(t, {notes: n || '', created: iso(simNow())}); c.made = true; c.someday = false; S.cards.push(c); derive(c); setRef(c); ids.push(c.id); }
    for(const id of ids) fileKey(6, id); check('test'); go('later'); S.sel = ids[0]; render(); return ids; }, list);
  const st = () => ev(() => ({mode: S.mode, sel: S.sel, ed: S.ed && S.ed.id, find: S.find && {on: !!S.find.on, q: S.find.q, n: (S.find.res || []).length}, tag: S.dv && S.dv.tag, peek: S.peek}));

  // 1. Space Space opens the finder with its line on; nothing typed shows the trail when there is one; typing finds a card anywhere, ↵ lands on it
  await fresh(); let ids = await mkCards([['Lantern probe alpha'], ['Lantern probe beta'], ['Lantern probe gamma'], ['Lantern probe delta']]);
  await sp('Space'); let s = await st(); const trail = await ev(() => trailStops().length); out.info.trail = trail;
  out.ok.finderOpens = s.mode === 'drawer' && s.find.on && s.find.q === '';
  out.ok.finderEmptyIsTrail = trail ? s.tag === '_trail' : true;
  await T('lantern gamma'); await W(150); s = await st(); out.ok.finderFinds = s.find.n >= 1;
  await P('Enter'); await W(150); s = await st(); out.ok.finderLands = s.sel === ids[2];
  await P('Escape'); await W(80); await P('Escape'); await W(80);

  // 2. / on a board searches here: the selection jumps as you type; ↵ keeps it, n goes on, Esc goes back
  await fresh(); ids = await mkCards([['Kettle probe one', 'salt'], ['Kettle probe two'], ['Kettle probe three', 'salt'], ['Kettle probe four']]);
  await ev(id => { go('later'); S.sel = id; render(); }, ids[0]); await W(100);
  await P('/'); await W(60); await T('three'); await W(100); s = await st(); out.ok.slashJumps = s.sel === ids[2];
  out.ok.slashShows = (await ev(() => document.querySelector('#vl') ? document.querySelector('#vl').textContent : '')).includes('/three');
  await P('Enter'); await W(80); s = await st(); out.ok.slashEnterKeeps = s.sel === ids[2] && !(await ev(() => !!S.hf));
  await ev(id => { S.sel = id; render(); }, ids[3]); await P('/'); await W(60); await T('salt'); await P('Enter'); await W(80); s = await st(); out.ok.slashFindsNotes = s.sel === ids[0];   // wraps to the top
  await P('n'); await W(80); s = await st(); out.ok.nGoesOn = s.sel === ids[2];
  await P('N'); await W(80); s = await st(); out.ok.NGoesBack = s.sel === ids[0];
  await P('/'); await W(60); await T('zzqq'); await W(80); await P('Escape'); await W(80); s = await st(); out.ok.slashEscGoesBack = s.sel === ids[0] && !(await ev(() => !!S.hf));

  // 3. Ctrl-O and Ctrl-I: back and forward along the cards you opened, in an open card and on the board
  await fresh(); ids = await mkCards([['Ladder probe one'], ['Ladder probe two'], ['Ladder probe three']]);
  for(const id of ids){ await ev(id => { if(S.ed) closeEditor(); go('later'); S.sel = id; render(); }, id); await P('Enter'); await W(150); }
  s = await st(); out.ok.openedThird = s.ed === ids[2];
  await P('Control+o'); await W(150); s = await st(); out.ok.ctrlOBack = s.ed === ids[1];
  await P('Control+o'); await W(150); s = await st(); out.ok.ctrlOBackAgain = s.ed === ids[0];
  await P('Control+i'); await W(150); s = await st(); out.ok.ctrlIForward = s.ed === ids[1];
  await ev(() => closeEditor()); await W(80); await P('Control+o'); await W(150); s = await st(); out.ok.ctrlOOnBoardReopens = s.ed === ids[1];
  await ev(() => closeEditor()); await W(80);

  // 4. K peeks: next move, state, linked from, mentions not linked
  await fresh(); ids = await mkCards([['Garden plan notes', 'beds by the fence\nnext: buy seeds'], ['Seed order', 'see [[Garden plan notes]]'], ['Weekend list', 'look over the Garden plan notes again']]);
  await ev(id => { go('later'); S.sel = id; render(); }, ids[0]); await W(80); await P('K'); await W(120);
  const pk = await ev(() => document.querySelector('#peek') ? document.querySelector('#peek').textContent : ''); out.info.peek = pk.slice(0, 300);
  out.ok.peekNext = /next\s*buy seeds/i.test(pk);
  out.ok.peekLinkedFrom = pk.includes('Linked from') && pk.includes('Seed order');
  out.ok.peekMentions = pk.includes('Mentions, not linked') && pk.includes('Weekend list');
  await P('Escape'); await W(80);
  // in an open card, K peeks the [[link]] under the cursor
  await ev(id => { go('later'); S.sel = id; render(); }, ids[1]); await P('Enter'); await W(150); await ev(() => { if(S.ed.v.m !== 'n') toNormal(); vplace({l: 1, c: 7}, 'n'); }); await W(60);
  await P('K'); await W(120); s = await st(); out.ok.peekLinkInCard = s.peek === ids[0] && s.ed === ids[1];
  await P('Escape'); await W(80); s = await st(); out.ok.peekClosesInCard = s.peek == null && s.ed === ids[1];
  await P('Control+]'); await W(150); out.ok.ctrlBracketFollows = (await st()).ed === ids[0];   // vim's own CTRL-] stays: the same follow as gf
  await P('Control+o'); await W(150); out.ok.ctrlOComesBack = (await st()).ed === ids[1];
  await ev(() => closeEditor()); await W(80);

  // 5. the old ways answer with the new key and change nothing
  await ev(id => { go('later'); S.sel = id; render(); }, ids[0]); await W(80);
  await P("'"); await W(40); await P('0'); await W(120); s = await st(); out.ok.quoteZeroRetired = (await noteTxt()).includes('Space Space') && s.mode !== 'drawer';
  await P("'"); await W(40); await P("'"); await W(120); s = await st(); out.ok.quoteQuoteRetired = (await noteTxt()).includes('Ctrl-O') && !s.ed;
  await sp('l'); s = await st(); out.ok.spaceLRetired = (await noteTxt()).includes('K shows') && s.mode !== 'drawer';

  out.ok.noErrors = !errs.length; out.info.errs = errs.slice(0, 5);
  out.pass = Object.values(out.ok).every(Boolean); return out; }
