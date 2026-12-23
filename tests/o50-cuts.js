async (page, ctx, bn) => {
  // Nov 23 (design page §7, PR 8): the cuts. No plan pass, no Space a (+card; Nov 24 Space a is attach, a different verb), no bare p on an empty Today, no jk in the capture line, Task/Reference without "Keep as", no weekly-look help line, no echo notes.
  const URL = 'file:///workspace/lifeos/DeskNotes.html?seed=navsim&now=2026-11-16T08:10', out = {ok: {}, info: {}}, errs = [], W = ms => page.waitForTimeout(ms || 150), ev = (f, a) => page.evaluate(f, a), K = async (...ks) => { for(const k of ks){ await page.keyboard.press(k); await W(70); } };
  page.on('pageerror', e => errs.push(e.message));
  const fresh = async () => { await page.goto(URL); await ev(() => localStorage.clear()); await page.reload(); await W(400); };
  await fresh();
  out.ok.planPassGone = await ev(() => typeof planPass === 'undefined' && typeof planKey === 'undefined' && typeof endPlan === 'undefined' && !O.planPass);
  // the strip (Dec 7): o p s with a card selected, o s without; one level only. In a day, View lights c in place, so c's slot is held (jsdom has no boxes, so there it shows)
  const strip = () => ev(() => { const e = document.querySelector('#wk'); return {on: e.classList.contains('on'), keys: [...e.children].map(x => x.dataset.wk || '')}; });
  await K('Space', '1'); await W(300); await page.keyboard.press('Space'); await W(450); const sel = await strip(); await K('Escape');
  const cDay = (await ev(() => !document.body.getClientRects().length)) ? 'c' : '';
  out.info.sel = sel; out.ok.cardSelectedOPS = sel.on && sel.keys.join(',') === `o,p,${cDay},s`;
  await ev(() => { S.sel = null; render(); }); await page.keyboard.press('Space'); await W(450); const none = await strip(); await K('Escape');
  out.info.none = none; out.ok.nothingSelectedOS = none.on && none.keys.join(',') === `o,,${cDay},s` && none.keys.length === 4;
  out.ok.noPlusCardRow = await ev(() => !O.KEYMAP.some(r => r.ld && r.k === 'Space a' && r.c !== 'attach') && !/\+card/.test(document.querySelector('#help').textContent));
  await K('Space', '1'); await W(300); const id = await ev(() => { S.sel = S.sel || O.selList()[0]; O.renderLayer(); return O.current(); }); await K('Space', 'a'); await W(200); const after = await ev(i => ({due: O.byId(i).due, pend: S.pk.p, ed: !!S.ed}), id); await K('Escape');
  out.info.after = after; out.ok.spaceAIsNotAGroup = after.pend !== '␣a' && after.due == null;
  // an empty Today: no Pull button, and p pulls nothing
  await ev(() => { O.inGroup('today').forEach(c => O.act(c.id, '7', 'test', {quiet: true})); O.go('today'); render(); }); await W(300);
  const clear = await ev(() => ({tclear: !!document.querySelector('.tclear'), pull: !!document.querySelector('.tclear button, [data-pull]'), desk: S.desk.slice()}));
  await K('p'); await W(200); const after2 = await ev(() => ({desk: S.desk.slice(), today: O.inGroup('today').length}));
  out.info.clear = {clear, after2}; out.ok.noBarePull = clear.tclear && !clear.pull && after2.today === 0 && after2.desk.join() === clear.desk.join();
  // the capture line keeps a fast jk as text
  await fresh(); const nc = await ev(() => S.cards.length); await page.keyboard.press('Meta+k'); await W(200); await page.keyboard.type('pj', {delay: 20}); await page.keyboard.type('k', {delay: 0}); await W(150);
  const cap = await ev(() => ({open: document.querySelector('#cap').classList.contains('on') || getComputedStyle(document.querySelector('#cap')).display !== 'none', v: document.querySelector('#capi').value}));
  out.info.cap = cap; out.ok.capKeepsJk = cap.open && cap.v === 'pjk'; await K('Escape');
  out.ok.escStillCancels = await ev(nc => document.activeElement !== document.querySelector('#capi') && S.cards.length === nc, nc);
  // Task and Reference, never "Keep as"
  const kr = await ev(() => { S.ask = {kind: 'keepref', id: S.cards[0].id}; renderAsk(); const t = [...document.querySelectorAll('#ask button')].map(b => b.textContent.replace(/\s+\S+$/, '').trim()); S.ask = null; renderAsk(); return t; });
  out.info.kr = kr; out.ok.taskAndReference = kr.join('|') === 'Reference|Task';
  // the cut line was "Later and Someday ask for a look once a week; going to the end of the list counts". Since Dec 7 (f604328) ? 3 names Review's rule 6, "Later once a week and Someday once a month", a different thing
  out.ok.noWeeklyLookHelp = await ev(() => { const t = document.querySelector('#help').textContent; return !/ask for a look once a week|end of the list counts|look over (Later|Someday) once a week/i.test(t) && /6 Later once a week and Someday once a month/.test(t); });
  // the bar's echo note is gone
  await K('Space', '6'); await W(300); const n0 = await ev(() => document.querySelector('#note') ? document.querySelector('#note').textContent : ''); await ev(() => barFocus()); await W(100);
  out.ok.barFocusSaysNothing = await ev(n0 => !/Bar · h l/.test(document.body.innerText), n0);
  out.errs = errs; out.failed = Object.entries(out.ok).filter(([, v]) => v !== true).map(([k]) => k); out.pass = !out.failed.length && !errs.length; return out; }
