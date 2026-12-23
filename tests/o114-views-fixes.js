// o114 (Dec 20, the Dec 20 bug sweep, views): ⌘K closes Help, the Sync sheet and any open dialog first, so capture gets the letters;
// u and CTRL-[ in the Sync sheet; u and CTRL-R in the stream; Space 1 and ? from the stream; a Sync redraw keeps focus where it was.
// Runs in Chrome (node tests/run.js tests/o114-views-fixes.js chromium); a stand-in DOM gets dialog open/close.
async (page, ctx, browserName) => {
  const ok = {}, info = {}, errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => { if(!/jsdom/i.test(navigator.userAgent)) return;
    const D = window.HTMLDialogElement && HTMLDialogElement.prototype; if(D && !D.close){ D.showModal = D.show = function(){ this.setAttribute('open', ''); }; D.close = function(){ if(!this.hasAttribute('open')) return; this.removeAttribute('open'); this.dispatchEvent(new Event('close')); }; Object.defineProperty(D, 'open', {configurable: true, get(){ return this.hasAttribute('open'); }, set(v){ v ? this.setAttribute('open', '') : this.removeAttribute('open'); }}); }
    Element.prototype.scrollIntoView = Element.prototype.scrollIntoView || function(){};
  });
  await page.clock.install({time: new Date('2026-11-16T08:10:00')});
  const NAV = 'file:///workspace/lifeos/DeskNotes.html?seed=navsim&now=2026-11-16T08:10';
  const P = k => page.keyboard.press(k), W = ms => page.waitForTimeout(ms || 80), ev = (f, a) => page.evaluate(f, a);
  const open = async () => { await page.goto(NAV); await ev(() => localStorage.clear()); await page.reload(); await W(500); };
  const sp = async k => { await P('Space'); await W(40); await P(k); await W(160); };
  const st = () => ev(() => ({syncp: !!S.syncp, cap: document.querySelector('#cap').classList.contains('on'), act: (document.activeElement || {}).id || (document.activeElement || {}).tagName,
    dlgs: [...document.querySelectorAll('dialog[open]')].map(d => d.id), help: document.querySelector('#help').classList.contains('on'), stream: !!document.querySelector('#stream.on'), mode: S.mode, pk: {...S.pk}, note: (document.querySelector('#note') || {}).textContent}));

  // 1. ⌘K over the Sync sheet: the sheet closes, capture opens, and x goes into capture instead of backing up everything
  await open(); await sp('s'); const s0 = await st();
  await P('Meta+k'); await W(); const s1 = await st();
  await page.keyboard.type('ax'); await W(300);
  const v = await ev(() => document.querySelector('#capi').value), s2 = await st(); info.sync = {s0, s1, v, s2};
  ok.cmdkClosesSync = s0.syncp && !s1.syncp && s1.cap && !s1.dlgs.length;
  ok.cmdkTypesOverSync = v === 'ax' && s2.cap && !/Backed up/.test(s2.note);
  await P('Escape'); await W();

  // 2. ⌘K over the week's move dialog closes it; Esc out of capture leaves no dialog behind
  await open(); await sp('c'); await P('l'); await P('3'); await P('l'); await P('h'); await P('h'); await W();
  await P('m'); await W(150); const m1 = await st();
  await P('Meta+k'); await W(150); const m2 = await st();
  await P('Escape'); await W(150); const m3 = await st(); info.choose = {m1: m1.dlgs, m2, m3: m3.dlgs};
  ok.cmdkClosesDialog = m1.dlgs.includes('chooseMove') && m2.cap && !m2.dlgs.length && !m3.dlgs.length;

  // 3. ⌘K over Help closes Help its own way, then captures
  await open(); await P('?'); await W(150); const h1 = await st();
  await P('Meta+k'); await W(150); const h2 = await st(); info.help = {h1: h1.help, h2};
  ok.cmdkClosesHelp = h1.help && !h2.help && !(await ev(() => document.querySelector('#help').open)) && h2.cap && h2.act === 'capi';
  await P('Escape'); await W();

  // 4. u in the Sync sheet closes it and undoes; CTRL-[ closes it like Esc
  await open(); await sp('1'); await W(200);
  const id = await ev(() => S.sel); await P('x'); await W(150);
  const gone = await ev(id => byId(id).place, id);
  await sp('s'); await P('u'); await W(150);
  const u1 = await st(), back = await ev(id => byId(id).place, id); info.syncU = {id, gone, back, u1};
  ok.uInSyncUndoes = gone === 'archive' && back !== 'archive' && !u1.syncp && !u1.dlgs.length;
  await sp('s'); const c0 = await st(); await P('Control+['); await W(100); const c1 = await st(); info.syncCtrl = {c0: c0.syncp, c1};
  ok.ctrlBracketClosesSync = c0.syncp && !c1.syncp && !c1.dlgs.length && c1.mode === 'today';

  // 5. in the stream, m into a new band, then u takes it back and CTRL-R does it again; the stream stays open
  await open(); await sp('9'); await W(200);
  const row = () => ev(() => { const r = document.querySelector('#stream .srr.on'); return r ? r.textContent : null; });
  const r0 = await row();
  await P('m'); await W(150); await page.keyboard.type('Garden'); await W(150); await P('Enter'); await W(250);
  const r1 = await row(); await P('u'); await W(200); const r2 = await row(), sU = await st();
  await P('Control+r'); await W(200); const r3 = await row(), sR = await st(); info.stream = {r0, r1, r2, r3};
  ok.streamUndo = /^Garden/.test(r1 || '') && !/^Garden/.test(r2 || '') && sU.stream && /Undone/.test(sU.note);
  ok.streamRedo = !/^Garden/.test(r2 || '') && /^Garden/.test(r3 || '') && sR.stream;

  // 6. a capture made in the stream: u takes it back
  await open(); await sp('9'); await W(150);
  await P('Meta+k'); await W(); await page.keyboard.insertText('Fresh thought zq'); await P('Enter'); await W(250);
  const made = await ev(() => S.cards.some(c => c.t === 'Fresh thought zq'));
  await P('j'); await W(); await P('u'); await W(200);
  const left = await ev(() => S.cards.some(c => c.t === 'Fresh thought zq')), sc = await st(); info.streamCap = {made, left, stream: sc.stream};
  ok.streamUndoCapture = made && !left && sc.stream;

  // 7. Space in the stream starts the leader (Space 1 goes to Today); ? opens Help
  await open(); await sp('9'); await W(150); const on0 = await st();
  await P('Space'); await W(60); await P('1'); await W(200); const l1 = await st(); info.leader = l1;
  ok.streamSpaceLeads = on0.stream && !l1.stream && l1.mode === 'today' && !l1.pk.n && !l1.pk.p;
  await open(); await sp('9'); await W(150); await P('?'); await W(150); const q1 = await st();
  ok.streamQuestionOpensHelp = q1.help && !q1.stream;
  await P('Escape'); await W();

  // 8. a Sync redraw keeps focus on the button that had it
  await open(); await sp('s');
  await ev(() => document.querySelector('#syncp [data-exit]').focus());
  const f0 = await ev(() => document.activeElement.textContent);
  await ev(() => syncDraw()); const f1 = await ev(() => document.activeElement.textContent); info.syncFocus = {f0, f1};
  ok.syncRedrawKeepsFocus = /Close/.test(f0) && f1 === f0;
  await P('Escape'); await W();

  const pass = Object.values(ok).every(Boolean) && !errors.length;
  return {pass, ok, info, errors: errors.slice(0, 5)};
}
