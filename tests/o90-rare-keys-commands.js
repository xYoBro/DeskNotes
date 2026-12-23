async (page, ctx, bn) => {
  // Rare keys become commands and second ways go (the best-of-four design, 7 Dec 2026): yy p copies a card (a fresh note on a #template), v turns a day,
  // f now opens global Find. I, Space v, Space a, Space x and Space , answer with their new way; x on the sync sheet backs up; :ai, :paste, :template, :toss run. Real key presses; fictional cards.
  if(typeof ctx === 'string') bn = ctx;
  const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('dialog', d => { errs.push('dialog: ' + d.message().slice(0, 60)); d.dismiss(); });
  await page.clock.install({time: new Date('2026-11-16T08:10:00')});
  const NAV = 'file:///workspace/lifeos/DeskNotes.html?seed=navsim&now=2026-11-16T08:10';
  const W = ms => page.waitForTimeout(ms || 90), P = k => page.keyboard.press(k), T = t => page.keyboard.type(t), ev = (f, a) => page.evaluate(f, a);
  const sp = async k => { await P('Space'); await W(40); await P(k); await W(260); };
  const cmd = async c => { await P(':'); await W(80); await T(c); await W(80); await P('Enter'); await W(260); };
  const out = {ok: {}, info: {}};
  await page.goto(NAV); await ev(() => localStorage.clear()); await page.reload(); await W(500);
  const noteTxt = () => ev(() => document.querySelector('#note').textContent.trim());
  const ids = await ev(() => { const mkC = (t, n) => { const c = mk(t, {notes: n || '', created: '2026-11-01T09:00'}); c.made = true; c.someday = false; S.cards.push(c); derive(c); setRef(c); fileKey(6, c.id); return c; };
    const a = mkC('Seed list', 'peas\nbeans'), t = mkC('Session notes', '## Who came\n## What happened\n- [x] snacks\n#template'); render(); return {a: a.id, t: t.id}; });
  await sp('6'); await ev(id => { S.sel = id; renderLayer(); focusSel(); }, ids.a); await W(100);
  await P('y'); await W(40); await P('y'); await W(120); await P('p'); await W(250);
  let s = await ev(() => ({n: S.cards.filter(c => /^Seed list/.test(c.t)).length, ed: !!S.ed, sel: S.sel && byId(S.sel).t, notes: S.sel && byId(S.sel).notes}));
  out.info.put = s; out.ok.yyPCopies = s.n === 2 && !s.ed && /^Seed list/.test(s.sel) && /^peas\nbeans/.test(s.notes);
  await P('u'); await W(150); out.ok.uTakesItBack = (await ev(() => S.cards.filter(c => /^Seed list/.test(c.t)).length)) === 1;
  await ev(id => { S.sel = id; renderLayer(); focusSel(); }, ids.t); await W(80);
  await P('y'); await W(40); await P('y'); await W(120); await P('p'); await W(300);
  s = await ev(() => ({ed: S.ed && byId(S.ed.id).t, notes: S.ed && byId(S.ed.id).notes})); out.info.tpl = s;
  out.ok.templateCopyIsFresh = /^Session notes 2026-11-16/.test(s.ed || '') && !/#template/.test(s.notes) && /- \[ \] snacks/.test(s.notes);
  await P('Escape'); await W(200); await P('Escape'); await W(150);
  await sp('1'); await P('f'); await W(120); out.ok.fOpensFinder = await ev(() => document.querySelector('#quickFind').open && document.activeElement.id === 'quickFindq');
  await P('Escape'); await W(120);
  await P('I'); await W(120); out.ok.ISaysEnter = /↵ opens the card/.test(await noteTxt());
  const v0 = await ev(() => S.dayv.today); await P('v'); await W(250); out.ok.vTurnsTheDay = (await ev(() => S.dayv.today)) !== v0; await P('v'); await W(250);
  await sp('v'); out.ok.spaceVSays = /v in the day/.test(await noteTxt());
  await sp('a'); out.ok.spaceASays = /:attach/.test(await noteTxt());
  await sp('x'); out.ok.spaceXSays = /Space s, then x/.test(await noteTxt());
  await sp(','); out.ok.spaceCommaSays = /:ai/.test(await noteTxt()) && /:paste/.test(await noteTxt());
  await ev(() => { window.__bk = 0; const o = ownExport; ownExport = (...a) => { window.__bk++; }; });
  await sp('s'); await W(100); await P('x'); await W(200); out.ok.syncXBacksUp = (await ev(() => window.__bk)) === 1 && !(await ev(() => S.syncp));
  await sp('c'); await W(200); const w0 = await ev(() => S.dayv[DGRP(S.wk.d)]); await P('v'); await W(150); out.ok.weekV = (await ev(() => S.dayv[DGRP(S.wk.d)])) !== w0; await P('Escape'); await W(200);
  // commands
  const names = await ev(() => CMDS().map(x => x.c)); out.ok.commandsThere = ['ai', 'paste', 'template', 'attach', 'tossed', 'toss', 'backup'].every(c => names.includes(c)); out.info.missing = ['ai', 'paste', 'template', 'attach', 'tossed', 'toss', 'backup'].filter(c => !names.includes(c));
  await sp('6'); await ev(id => { S.sel = id; renderLayer(); focusSel(); }, ids.a); await P('Enter'); await W(250);
  await cmd('toss'); out.ok.tossOnOpenCard = !(await ev(() => !!S.ed)) && (await ev(id => byId(id).place === 'archive', ids.a));
  await ev(id => { S.sel = id; renderLayer(); focusSel(); }, ids.t); await cmd('template'); s = await ev(() => S.ed && byId(S.ed.id).t); out.ok.templateCmd = /^Session notes 2026-11-16/.test(s || ''); await P('Escape'); await W(200);
  out.ok.noErrors = !errs.length; out.info.errs = errs.slice(0, 5);
  out.pass = Object.values(out.ok).every(Boolean); return out; }
