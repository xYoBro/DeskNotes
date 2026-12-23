async (page, ctx, bn) => {
  // peek (K: what the card says, why it is here, what it links to), and the clipboard path that used to sit beside it (Space y / Space Y copy cards as text, ⌘V imports) is gone: zips are the only transport (the owner, queue item 6, Nov 18)
  if(typeof ctx === 'string') bn = ctx;
  const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('dialog', d => { errs.push('dialog: ' + d.message().slice(0, 60)); d.dismiss(); });
  await page.clock.install({time: new Date('2026-11-16T08:10:00')});
  const NAV = 'file:///workspace/lifeos/DeskNotes.html?seed=navsim&now=2026-11-16T08:10';
  const W = ms => page.waitForTimeout(ms || 90), P = k => page.keyboard.press(k), T = t => page.keyboard.type(t), ev = (f, a) => page.evaluate(f, a);
  const sp = async k => { await P('Space'); await W(40); await P(k); await W(220); };
  const out = {ok: {}, info: {}};
  await page.goto(NAV); await ev(() => localStorage.clear()); await page.reload(); await W(500);
  // stub the clipboard so the copy is observable (a real read needs a permission prompt)
  await ev(() => { window.__clip = null; Object.defineProperty(navigator, 'clipboard', {value: {writeText: t => { window.__clip = t; return Promise.resolve(); }}, configurable: true}); });
  const selFirst = async () => { await ev(() => { const l = O.loose()[0]; O.S.zone = 'pal'; O.S.sel = l ? l.id : null; O.render(); }); await W(150); };
  const paste = txt => ev(t => { const dt = new DataTransfer(); dt.setData('text/plain', t); const e = new ClipboardEvent('paste', {clipboardData: dt, bubbles: true, cancelable: true}); (document.activeElement && document.activeElement !== document.body ? document.activeElement : document.body).dispatchEvent(e); return e.defaultPrevented; }, txt);   // aimed at whatever has focus, as a real ⌘V is
  const n0 = await ev(() => O.S.cards.length);

  // 1 · the clipboard path is gone. Space Y copies nothing; Space y (since Nov 29) copies a plain brief for an AI, never cards to carry; ⌘V on the bare desk imports nothing, however the text is marked
  await sp('Y'); out.ok.spaceYCopiesNothing = (await ev(() => window.__clip)) === null;
  await P('Space'); await W(40); await P(','); await W(40); await P('y'); await W(220); const yc = await ev(() => window.__clip); out.info.spaceY = yc && yc.slice(0, 120);
  out.ok.spaceYIsABriefNotCards = yc === null || (!/<<<DeskNotes card>>>|^id: /m.test(yc) && /^# /.test(yc));
  out.ok.noKeyIsLeftOnSpaceYOrCapitalY = await ev(() => !KEYMAP.some(r => r.ld && r.k === 'Y') && KEYMAP.filter(r => r.ld && r.k === ', y').every(r => r.c === 'brief'));
  if(yc){ await ev(() => { window.__n1 = O.S.cards.length; }); await paste(yc); await W(300); out.ok.briefPasteImportsNothing = await ev(() => O.S.cards.length === window.__n1); }
  const fresh = '\n<<<DeskNotes card>>>\n---\nid: zz-ferry-test\nplace: drawer\ncreated: 2026-11-16 07:30\nchanged: 2026-11-16 07:30\n---\n# Ferry test card\nwritten on another machine\n';
  await paste(fresh); await W(300); out.ok.pasteImportsNothing = await ev(n => O.S.cards.length === n && !O.S.cards.some(c => c.t === 'Ferry test card'), n0);
  out.ok.nothingAsked = !errs.some(e => /^dialog/.test(e));
  await ev(() => { go('today'); S.sel = null; });

  // 2 · peek
  await sp('1'); await selFirst(); await P('K'); await W(200);
  const pk = await ev(() => { const e = document.querySelector('#peek'); return e && {t: e.querySelector('h4').textContent, why: e.querySelector('.why').textContent, n: e.querySelectorAll('.pn p').length, sel: O.S.sel}; });
  out.info.peek = pk; out.ok.peekShowsTitleAndWhy = !!pk && /^Renew passport photo$/.test(pk.t) && /planned today/.test(pk.why) && /written/.test(pk.why);
  await P('Escape'); out.ok.escClosesPeek = await ev(() => !document.querySelector('#peek'));
  const selStill = await ev(() => O.S.sel); out.ok.peekKeepsSelection = selStill === pk.sel;
  await P('K'); await W(150); await P('K'); await W(150); out.ok.kTogglesPeek = await ev(() => !document.querySelector('#peek'));
  await P('K'); await W(150); await P('l'); await W(200); const moved = await ev(() => ({peek: !!document.querySelector('#peek'), sel: O.S.sel})); out.ok.moveKeyClosesAndMoves = !moved.peek && moved.sel !== pk.sel;
  await P('K'); await W(150); await P('Enter'); await W(300); const opened = await ev(() => ({peek: !!document.querySelector('#peek'), ed: !!O.S.ed})); out.ok.enterOpensCard = !opened.peek && opened.ed;
  await P('Escape'); await P('Escape'); await W(200);
  // a card with links shows them both ways; a due card says so; the desk card says it is on the desk
  const lk = await ev(() => { const c = O.S.cards.find(c => O.neighbours(c).length); return c && {id: c.id, t: c.t, n: O.neighbours(c).length}; }); out.info.linked = lk;
  if(lk){ await ev(id => { O.S.sel = id; }, lk.id); await ev(() => O.S.mode === 'today' || O.go('today')); }
  await sp('0'); await P('K'); await W(200); const dk = await ev(() => document.querySelector('#peek .why')?.textContent); out.ok.deskCardSaysDesk = /On your desk/.test(dk || ''); await P('Escape');
  // Esc is one layer: peek first, then the place's own back-step (no extra Esc needed to clear it, none left over)
  await sp('1'); await P('K'); await W(150); await P('Escape'); await W(100); const here0 = await ev(() => O.here()); out.ok.escPeekLeavesPlace = here0 === 'today';
  out.errs = errs.filter(e => !/^dialog/.test(e)); out.failed = Object.entries(out.ok).filter(([, v]) => v !== true).map(([k]) => k); out.pass = !out.failed.length && !out.errs.length; return out; }
