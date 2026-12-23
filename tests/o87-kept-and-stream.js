async (page, ctx, bn) => {
  // 8 Kept and 9 Stream (the best-of-four design, D-67, 7 Dec 2026). Space 8 opens Kept, the shelf m 8 fills. Space 9 is the stream: every line and card written this
  // month, newest first, named by band; pinned bands run as rails; the selected line lights its band; ] [ follow it; ↵ opens the line in its band; / filters; Esc leaves.
  // Real key presses; fictional cards only.
  if(typeof ctx === 'string') bn = ctx;
  const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('dialog', d => { errs.push('dialog: ' + d.message().slice(0, 60)); d.dismiss(); });
  await page.clock.install({time: new Date('2026-11-16T08:10:00')});
  const NAV = 'file:///workspace/lifeos/DeskNotes.html?seed=navsim&now=2026-11-16T08:10';
  const W = ms => page.waitForTimeout(ms || 90), P = k => page.keyboard.press(k), T = t => page.keyboard.type(t), ev = (f, a) => page.evaluate(f, a);
  const sp = async k => { await P('Space'); await W(40); await P(k); await W(260); };
  const out = {ok: {}, info: {}};
  const fresh = async () => { await page.goto(NAV); await ev(() => localStorage.clear()); await page.reload(); await W(500); };
  const noteTxt = () => ev(() => document.querySelector('#note').textContent.trim());

  // 1. Space 8: Kept, with what m 8 put there
  await fresh(); const id = await ev(() => { const c = mk('Torque table for the bike', {notes: 'front 40 Nm', created: iso(simNow())}); c.made = true; c.someday = false; S.cards.push(c); derive(c); setRef(c); fileKey(6, c.id); check('t'); go('later'); S.sel = c.id; render(); return c.id; });
  await P('m'); await W(40); await P('8'); await W(200); await sp('8');
  let s = await ev(() => ({mode: S.mode, tag: S.dv && S.dv.tag, sel: S.sel, head: (document.querySelector('#layer .dtagh b') || {}).textContent}));
  out.info.kept = s; out.ok.spaceEightKept = s.mode === 'drawer' && s.tag === 'reference' && s.sel === id && s.head === 'Kept';

  // 2. the stream
  await fresh();
  const B = await ev(() => { const mkB = (t, n) => { const c = mk(t, {notes: n, created: '2026-11-02T09:00'}); c.made = true; S.cards.push(c); derive(c); setRef(c); return c; };
    const kai = mkB('Kai sheet', 'Health:: 4'), bug = mkB('Bug hunt', 'next: read the trace');
    const say = (b, t, at) => { const L = logAppend(b, t); L.stamps[L.stamps.length - 1] = at; derive(L); };
    say(kai, 'Kai took a hit at the bridge', '2026-11-16T07:00:00'); say(bug, 'the crash is in the parser', '2026-11-16T07:10:00'); say(kai, 'Kai rests at the inn', '2026-11-16T07:20:00');
    say(bug, 'fixed it, see [[Kai sheet]] for the test notes', '2026-11-16T07:30:00'); say(kai, 'Kai finds the map', '2026-10-30T07:30:00');   // last month: not shown
    const loose = mk('Buy lamp oil', {notes: '', created: '2026-11-16T07:40:00'}); loose.made = true; S.cards.push(loose); derive(loose); setRef(loose);
    CXF++; S.pins = [kai.id, bug.id]; check('t'); render(); return {kai: kai.id, bug: bug.id, loose: loose.id}; });
  await sp('9'); s = await ev(() => ({on: !!document.querySelector('#stream.on'), rows: [...document.querySelectorAll('#stream .srr')].map(r => ({x: r.querySelector('.srx').textContent, n: r.querySelector('.srn').textContent, f: [...r.querySelectorAll('.rl.f')].map(x => x.className), o: [...r.querySelectorAll('.rl.o')].map(x => x.className), lit: r.classList.contains('lit'), on: r.classList.contains('on')}))}));
  out.info.rows = s.rows.slice(0, 7);
  const xs = s.rows.map(r => r.x);
  out.ok.streamOpens = s.on;
  out.ok.newestFirst = xs[0] === 'Buy lamp oil' && xs.indexOf('fixed it, see Kai sheet for the test notes') === 1 && xs.indexOf('Kai took a hit at the bridge') > xs.indexOf('Kai rests at the inn');
  out.ok.monthOnly = !xs.includes('Kai finds the map');
  out.ok.namesColumn = s.rows[1].n.startsWith('Bug hunt') && s.rows[0].n.trim() === '▫';
  const fx = s.rows[1]; out.ok.filledAndOpenDots = fx.f.some(c => c.includes('p2')) && fx.o.some(c => c.includes('p1'));
  out.ok.selectedLightsBand = (() => { const kaiRows = s.rows.filter(r => r.n.startsWith('Kai')); return s.rows[0].on && !kaiRows.some(r => r.lit); })();
  await P('j'); await W(60); await P('j'); await W(60);   // on "Kai rests at the inn"
  s = await ev(() => [...document.querySelectorAll('#stream .srr')].map(r => ({x: r.querySelector('.srx').textContent, lit: r.classList.contains('lit'), on: r.classList.contains('on')})));
  out.ok.litShares = s.find(r => r.on).x === 'Kai rests at the inn' && s.find(r => r.x === 'Kai took a hit at the bridge').lit && s.find(r => r.x.startsWith('fixed it')).lit && !s.find(r => r.x === 'the crash is in the parser').lit;
  await P(']'); await W(60); let cur = await ev(() => document.querySelector('#stream .srr.on .srx').textContent); out.ok.bracketFollowsBand = cur === 'Kai took a hit at the bridge';
  await P('['); await W(60); cur = await ev(() => document.querySelector('#stream .srr.on .srx').textContent); out.ok.bracketBack = cur === 'Kai rests at the inn';
  await P('/'); await W(40); await T('parser'); await P('Enter'); await W(80);
  s = await ev(() => [...document.querySelectorAll('#stream .srr')].map(r => r.querySelector('.srx').textContent)); out.ok.slashFilters = s.length === 1 && s[0] === 'the crash is in the parser';
  await P('Enter'); await W(250); s = await ev(() => ({ed: S.ed && byId(S.ed.id).logBy && S.ed.id, line: S.ed && S.ed.v && vbuf()[S.ed.v.cur.l], on: !!document.querySelector('#stream.on')}));
  out.ok.enterOpensLine = !!s.ed && s.line === 'the crash is in the parser' && !s.on;
  await ev(() => closeEditor()); await W(80);
  await sp('9'); await P('Escape'); await W(80); out.ok.escCloses = !(await ev(() => !!document.querySelector('#stream.on')));
  // m on a card with no band gives it one, and the row names it at once
  await sp('9'); await P('m'); await W(60); await T('bug hunt'); await W(120); await P('Enter'); await W(250);
  s = await ev(() => ({n: document.querySelector('#stream .srr.on .srn').textContent, on: !!document.querySelector('#stream.on')})); out.info.mrow = s; out.ok.mGivesABand = s.on && s.n.startsWith('Bug hunt');
  await P('Escape'); await W(80);

  out.ok.noErrors = !errs.length; out.info.errs = errs.slice(0, 5);
  out.pass = Object.values(out.ok).every(Boolean); return out; }
