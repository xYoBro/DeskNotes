async (page, ctx, bn) => {
  // Found by the simulated year (Nov 22): two tabs on one desk wiped each other's new cards, and a drawer seat whose tag lost its last card threw in overItems.
  if(typeof ctx === 'string') bn = ctx;
  const URL = 'file:///workspace/lifeos/DeskNotes.html?mine&now=2026-11-17T09:00', out = {ok: {}, info: {}}, errs = [], W = (p, ms) => p.waitForTimeout(ms || 80);
  const c = await ctx.browser().newContext({viewport: {width: 1512, height: 982}}), A = await c.newPage(); [A].forEach(p => p.on('pageerror', e => errs.push(e.message)));
  await A.goto(URL); await A.evaluate(() => localStorage.clear()); await A.reload(); await W(A, 300);
  const B = await c.newPage(); B.on('pageerror', e => errs.push(e.message)); await B.goto(URL); await W(B, 300);
  const SS = async p => { await p.keyboard.press(' '); await p.keyboard.press(' '); };   // Dec 6 (76d8d24): the drawer's find is Space Space; / on the board now searches what is on screen
  const cap = async (p, t) => { await p.keyboard.press('Control+k'); await W(p); await p.keyboard.type(t); await p.keyboard.press('Enter'); await W(p, 700); };
  // ===== 1. two tabs: a card captured in each survives both saves, in storage and on reload
  await cap(A, 'Fictional from tab A'); await cap(B, 'Fictional from tab B'); await W(A, 300);
  const stored = await B.evaluate(async () => (await deskSaved()).cards.map(x => x.t).sort());
  const seenA = await A.evaluate(() => S.cards.map(x => x.t).sort()); await B.reload(); await W(B, 300); const seenB = await B.evaluate(() => S.cards.map(x => x.t).sort());
  const ids = await B.evaluate(() => S.cards.map(x => x.id)); out.info.tabs = {stored, seenA, seenB, ids};
  const both = xs => xs.includes('Fictional from tab A') && xs.includes('Fictional from tab B');
  out.ok.bothTabsCardsSurvive = both(stored) && both(seenB) && new Set(ids).size === ids.length;
  // WebKit does not deliver storage events between file:// tabs here, so the open tab sees the other's cards only at its next save or reload; that is still checked above
  const LIVE = bn !== 'webkit'; if(LIVE) out.ok.theOtherTabSeesItWithoutAReload = both(seenA); else out.info.live = 'skipped in WebKit: no storage events between file:// tabs';
  // ===== 2. a later edit in one tab replaces the other tab's older copy, not the other way round
  await A.keyboard.press('Escape'); await SS(A); await A.keyboard.type('Fictional from tab B'); await A.keyboard.press('Enter'); await W(A); await A.keyboard.press('i'); await W(A, 200);
  await A.keyboard.press('Escape'); await A.keyboard.press('G'); await A.keyboard.press('o'); await A.keyboard.type('edited in A'); await A.keyboard.press('Escape'); await A.keyboard.press('Escape'); await W(A, 700);
  await cap(B, 'Fictional second from B'); await W(A, 300);
  const notes = await B.evaluate(async () => (await deskSaved()).cards.find(x => x.t === 'Fictional from tab B').notes);
  out.info.notes = notes; if(LIVE) out.ok.theNewerEditWins = /edited in A/.test(notes);
  await B.close();
  // ===== 3. the drawer: toss the only card with a tag while the drawer is open, then back to its shelf: no error
  await cap(A, 'Fictional lone card'); for(let i = 0; i < 4; i++){ await A.keyboard.press('Escape'); await W(A, 60); } await SS(A); await A.keyboard.type('Fictional lone'); await A.keyboard.press('Enter'); await W(A); await A.keyboard.press('i'); await W(A, 200); out.info.lone = await A.evaluate(() => ({ed: S.ed && byId(S.ed.id).t, sel: S.sel && byId(S.sel).t, mode: S.mode}));
  await A.keyboard.press('Escape'); await A.keyboard.press('G'); await A.keyboard.press('o'); await A.keyboard.type('#lonetag'); await A.keyboard.press('Escape'); await A.keyboard.press('Escape'); await W(A, 300);
  for(let i = 0; i < 4; i++){ await A.keyboard.press('Escape'); await W(A, 60); }
  await SS(A); await W(A, 200); await A.keyboard.press('Escape'); await W(A, 200);   // the drawer, seated with #lonetag
  const seated = await A.evaluate(() => S.mode === 'drawer' && S.seats.includes('lonetag')); out.info.seats = await A.evaluate(() => ({mode: S.mode, seats: S.seats, tags: S.cards.map(x => x.t + ':' + x.tags.join(','))}));
  await SS(A); await A.keyboard.type('Fictional lone'); await A.keyboard.press('Enter'); await W(A); await A.keyboard.press('d'); await A.keyboard.press('d'); await W(A, 200);
  await A.keyboard.press('Escape'); await W(A, 200); await A.keyboard.press('Escape'); await W(A, 200);
  out.info.drawer = {seated, mode: await A.evaluate(() => S.mode), errs: errs.slice()};
  out.ok.aSeatWhoseTagEmptiedDrawsNothing = seated && !errs.some(e => /reading 'length'/.test(e));
  // ===== 4. a capture undone in one tab stays gone when another tab, open since before the undo, saves next (Monte Carlo seed 1181)
  for(let i = 0; i < 4; i++){ await A.keyboard.press('Escape'); await W(A, 60); } await cap(A, 'Fictional undone card');
  const C = await c.newPage(); C.on('pageerror', e => errs.push(e.message)); await C.goto(URL); await W(C, 300);
  for(let i = 0; i < 4; i++){ await A.keyboard.press('Escape'); await W(A, 60); } await A.keyboard.press('u'); await W(A, 700);
  await cap(C, 'Fictional from tab C'); await W(C, 300); await C.reload(); await W(C, 300);
  const st4 = await C.evaluate(async () => ({stored: (await deskSaved()).cards.map(x => x.t), seen: S.cards.map(x => x.t)})); out.info.undone = st4;
  out.ok.anUndoneCaptureStaysGone = !st4.stored.includes('Fictional undone card') && !st4.seen.includes('Fictional undone card') && st4.stored.includes('Fictional from tab C');
  await c.close(); out.errs = errs; out.failed = Object.entries(out.ok).filter(([, v]) => v !== true).map(([k, v]) => k); out.pass = !out.failed.length && !errs.length; return out; }
