async (page, ctx, bn) => {
  // Bare u is always undo (the owner, queue item 8, Nov 18). It used to be refused for one second after a key that means nothing in a place ("about": the u of prose never undid anything).
  // Now there is no pause and no guard: u undoes at once, whatever was pressed just before. CTRL-R redoes it.
  if(typeof ctx === 'string') bn = ctx;
  const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('dialog', d => { errs.push('dialog: ' + d.message().slice(0, 60)); d.dismiss(); });
  await page.clock.install({time: new Date('2026-11-16T08:10:00')});
  const NAV = 'file:///workspace/lifeos/DeskNotes.html?seed=navsim&now=2026-11-16T08:10';
  const W = ms => page.waitForTimeout(ms || 90), P = k => page.keyboard.press(k), ev = (f, a) => page.evaluate(f, a);
  const sp = async k => { await P('Space'); await W(40); await P(k); await W(220); }, X = async () => { await P('x'); await W(220); };   // x is done (Dec 7)
  const out = {ok: {}, info: {}};
  await page.goto(NAV); await ev(() => localStorage.clear()); await page.reload(); await W(500);
  const pick = async () => { await ev(() => { const l = O.loose()[0]; O.S.zone = 'pal'; O.S.sel = l ? l.id : null; O.render(); }); await W(150); };
  const U = () => ev(() => O.S.undo.length);   // the undo stack is the one thing every action and every undo changes
  await pick(); const u0 = await U(); await X(); out.ok.doneIsOneStepOnTheStack = (await U()) === u0 + 1;
  // an unbound key, then u straight away (well inside the old one-second guard)
  await P('q'); await P('u'); await W(200); out.ok.uAfterAnUnboundKeyUndoes = (await U()) === u0;
  await P('Control+r'); await W(200); out.ok.ctrlRRedoes = (await U()) === u0 + 1;
  // the u of prose typed in a place at speed: z q u. x is done now, so it comes after a pause: the q above started the prose guard, and the x of prose never acts
  await P('u'); await W(1000); await pick(); const u1 = await U(); await X(); const done2 = (await U()) === u1 + 1;
  for(const ch of 'zqu') await P(ch); await W(200); out.ok.theUOfProseUndoes = done2 && (await U()) === u1;
  out.ok.noPauseNoteIsShown = !/after a pause/.test(await ev(() => document.querySelector('#note')?.textContent || '')) || /Space x/.test(await ev(() => document.querySelector('#note')?.textContent || ''));
  // dd keeps its guard: only u was ruled. A key that means nothing, then dd at once: nothing is tossed
  await W(1200); await pick(); const u2 = await U(); await P('q'); await P('d'); await P('d'); await W(250); out.ok.ddAfterProseStillWaits = (await U()) === u2;
  await W(1200); await P('d'); await P('d'); await W(250); out.ok.ddAfterAPauseTosses = (await U()) === u2 + 1;
  out.errs = errs.filter(e => !/^dialog/.test(e)); out.failed = Object.entries(out.ok).filter(([, v]) => v !== true).map(([k, v]) => k + ' → ' + v); out.pass = !out.failed.length && !out.errs.length; return out; }
