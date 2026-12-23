async (page, ctx, bn) => {
  // D-55 (the owner, 21 Nov 2026): a time after @ at the end of a title is the card's time and leaves the title ("Call dentist @930 45m"); it works from ⌘K and o (Space n until Dec 7). Without @ nothing is a time.
  // I is retired (Dec 7): ↵ opens a card and cc renames its first line; in / search ↵ on a card selects it and i or a second ↵ opens it (a tag opens at once). The parser is also tested alone, on forms that must and must not read as times.
  if(typeof ctx === 'string') bn = ctx;
  const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('dialog', d => { errs.push('dialog: ' + d.message().slice(0, 60)); d.dismiss(); });
  await page.clock.install({time: new Date('2026-11-16T08:10:00')});
  const NAV = 'file:///workspace/lifeos/DeskNotes.html?seed=navsim&now=2026-11-16T08:10';
  const W = ms => page.waitForTimeout(ms || 90), P = k => page.keyboard.press(k), T = t => page.keyboard.type(t), ev = (f, a) => page.evaluate(f, a);
  const sp = async k => { await P('Space'); await W(40); await P(k); await W(220); };
  const out = {ok: {}, info: {}};
  await page.goto(NAV); await ev(() => localStorage.clear()); await page.reload(); await W(500);

  // ===== 1. the parser alone. [text, title, start, end] (minutes from midnight); null = not a time, the title stays whole
  const YES = [
    ['Call dentist @930 45m', 'Call dentist', 570, 615], ['Standup @9-930', 'Standup', 540, 570], ['Buy eggs @2p', 'Buy eggs', 840, 855], ['Buy eggs @2pm', 'Buy eggs', 840, 855],
    ['Lunch @12:30-1:15p', 'Lunch', 750, 795], ['Call dentist @ 2p', 'Call dentist', 840, 855], ['Dentist @9:30', 'Dentist', 570, 585], ['Dentist @930', 'Dentist', 570, 585], ['Standup @9', 'Standup', 540, 555],
    ['Call dentist @930 1h', 'Call dentist', 570, 630], ['Meeting @9:30-10', 'Meeting', 570, 600], ['Meeting @11-1145', 'Meeting', 660, 705], ['Meet @2p-3p', 'Meet', 840, 900], ['Pages 3-5 @10-11', 'Pages 3-5', 600, 660],
    ['Call dentist @930 45m  ', 'Call dentist', 570, 615], ['Read 1984 @2p', 'Read 1984', 840, 855], ['Call dentist @9 45 min', 'Call dentist', 540, 585], ['Gym @6-7p', 'Gym', 1080, 1140], ['Price 1000-1200 @1100', 'Price 1000-1200', 660, 675], ['Run @7a 1 hour', 'Run', 420, 480], ['Run @7a 2 hours', 'Run', 420, 540], ['Call dentist @930 45', 'Call dentist', 570, 615]];
  const NO = ['Price 1000-1200', 'Take 5 30m', 'Call 911', 'Call dentist 930 45m', 'Standup 9-930', 'Buy eggs 2p', 'Dentist 9:30', 'Email dana@example.com', 'Meet @home', '@930', 'Read "1984"', 'Room 12', 'Read pages 3-5', 'Budget 2026', 'Buy eggs', 'Read "Room @2p', 'Ratio 3:1', 'Version 2.5', 'Buy 12 eggs'];
  const BAD = [['Meet @93', '93'], ['Lunch @25', '25'], ['Call @9-8a', '9-8a'], ['Gym @11:75', '11:75'], ['Meet @9.30', '9.30'], ['Call @2p dentist', '2p dentist'], ['Run @7a 1 day', '7a 1 day'], ['Show @8p-7p', '8p-7p']];
  const got = await ev(([y, n, b]) => ({yes: y.map(([t]) => { const r = timeInTitle(t); return r && [r.title, r.s, r.e]; }), no: n.map(t => timeInTitle(t)), bad: b.map(([t]) => (timeInTitle(t) || {}).bad)}), [YES, NO, BAD]);
  const badYes = YES.filter((r, i) => JSON.stringify(got.yes[i]) !== JSON.stringify(r.slice(1))).map((r, i) => r[0] + ' → ' + JSON.stringify(got.yes[YES.indexOf(r)]));
  out.ok.everyFormReads = badYes.length === 0; if(badYes.length) out.info.badYes = badYes;
  const badNo = NO.filter((t, i) => got.no[i] !== null); out.ok.withoutAtNothingIsATime = badNo.length === 0; if(badNo.length) out.info.badNo = badNo;
  const badBad = BAD.filter((r, i) => got.bad[i] !== r[1]).map(r => r[0]); out.ok.anAtThatIsNoTimeSaysWhy = badBad.length === 0; if(badBad.length) out.info.badBad = badBad;
  // a real time that runs past midnight ends at midnight and says so; one with no room left before midnight stays text
  const late = await ev(() => ({cut: ['Movie @1150p', 'Party @10p-1a', 'Show @11p 2h'].map(t => timeInTitle(t)), none: timeInTitle('Read @1158p'), morning: timeInTitle('Call @9-8a'), noteCut: atBadNote(timeInTitle('Show @11p 2h')), noteNone: atBadNote(timeInTitle('Read @1158p'))}));
  out.info.late = late;
  out.ok.pastMidnightEndsAtMidnight = JSON.stringify(late.cut.map(r => r && [r.title, r.s, r.e, r.late])) === JSON.stringify([['Movie', 1430, 1440, '1150p'], ['Party', 1320, 1440, '10p-1a'], ['Show', 1380, 1440, '11p 2h']]) && /runs past midnight/.test(late.noteCut);
  out.ok.noRoomBeforeMidnightStaysText = !!late.none && late.none.bad === '1158p' && late.none.late === true && /too late to fit before midnight/.test(late.noteNone) && late.morning && late.morning.bad === '9-8a' && !late.morning.late;

  // ===== 2. ⌘K: the title loses the time, the card gets it
  const cap = async t => { await P('Control+k'); await W(120); await T(t); await P('Enter'); await W(250); };
  const card = t => ev(t => { const c = O.S.cards.find(c => c.t === t); return c && {t: c.t, plan: c.plan, time: c.time, end: c.end, day: O.S.day, notes: c.notes}; }, t);
  await cap('Call dentist @930 45m'); const c1 = await card('Call dentist');
  out.ok.captureKeepsTheTitleClean = !!c1 && c1.plan === c1.day && c1.time === 570 && c1.end === 615; out.info.capture = c1;
  out.ok.captureSaysWhen = /Captured to Today at 9:30–10:15/.test(await ev(() => document.querySelector('#note').textContent));
  out.ok.itIsOnTheDial = await ev(() => O.blocks().some(b => b.t === 570 && b.end === 615 && b.cards.some(c => c.t === 'Call dentist')));
  await P('u'); await W(200); out.ok.oneUndoRemovesIt = (await card('Call dentist')) === undefined || (await card('Call dentist')) === null;
  await cap('Standup @9-930'); const c2 = await card('Standup'); out.ok.rangeCapture = !!c2 && c2.time === 540 && c2.end === 570;
  await cap('Buy eggs @2p'); const c3 = await card('Buy eggs'); out.ok.lonePmCapture = !!c3 && c3.time === 840 && c3.end === 855;
  await cap('Buy milk'); const c4 = await card('Buy milk'); out.ok.noTimeNoChange = !!c4 && c4.time === null && c4.plan === c4.day;
  await cap('Read "1984"'); const c5 = await card('Read "1984"'); out.ok.quotedNumberStaysText = !!c5 && c5.time === null;
  await cap('Call 911'); const c6 = await card('Call 911'); out.ok.bareNumberStaysText = !!c6 && c6.time === null;
  await cap('Price 1000-1200'); const c7 = await card('Price 1000-1200'); out.ok.priceRangeStaysText = !!c7 && c7.time === null;
  await cap('Take 5 30m'); const c8 = await card('Take 5 30m'); out.ok.numberAndMinutesStayText = !!c8 && c8.time === null;
  await cap('Email dana@example.com'); const c9 = await card('Email dana@example.com'); out.ok.emailStaysText = !!c9 && c9.time === null;
  await cap('Meet @93'); const c10 = await card('Meet @93'); const n10 = await ev(() => document.querySelector('#note').textContent); out.ok.badAtKeepsTheThought = !!c10 && c10.time === null && /93 is not a time/.test(n10); out.info.badAt = n10;

  // ===== 3. o (Space n until Dec 7): type the title, Esc Esc; the time is set when the card closes
  await ev(() => { O.go('today'); O.S.sel = null; }); await W(200);
  await P('o'); await W(220); await T('Pay rent @4p 30m'); await P('Escape'); await P('Escape'); await W(300);
  const n1 = await card('Pay rent'); out.ok.spaceNSetsTheTime = !!n1 && n1.time === 960 && n1.end === 990; out.info.spaceN = n1;
  out.ok.spaceNSaysSo = /16:00–16:30 from the title|4:00–4:30/.test(await ev(() => document.querySelector('#note').textContent)) || (await ev(() => document.querySelector('#note').textContent));
  await P('o'); await W(220); await T('Lunch @25'); await P('Escape'); await P('Escape'); await W(300); const nb = await card('Lunch @25'); out.ok.spaceNBadAtKeepsTitle = !!nb && nb.time === null && /25 is not a time/.test(await ev(() => document.querySelector('#note').textContent));
  await P('o'); await W(220); await T('Plain new card'); await P('Escape'); await P('Escape'); await W(300); const n2 = await card('Plain new card'); out.ok.spaceNWithoutATimeIsAsBefore = !!n2 && n2.time === null;
  // an existing card renamed with a time in the title is left alone: only a card being written for the first time reads it
  await ev(() => { const l = O.loose()[0]; O.S.zone = 'pal'; O.S.sel = l.id; O.render(); }); await W(150);
  await P('Enter'); await W(250); await T('ggcc'); await T('Renamed @2p'); await P('Escape'); await P('Escape'); await W(300); const r1 = await card('Renamed @2p'); out.ok.renamingKeepsTheTitleAsTyped = !!r1 && r1.time === null;

  // ===== 4. I retired (Dec 7): it says the new way and opens nothing; ↵ opens the card, its title is the first line, and cc renames it
  await ev(() => { O.go('today'); const l = O.loose()[0]; O.S.zone = 'pal'; O.S.sel = l.id; O.render(); }); await W(200);
  const first = await ev(() => { const l = O.loose()[0]; return {id: l.id, t: l.t}; });
  await P('I'); await W(300);
  const ed = await ev(() => ({open: !!O.S.ed, note: document.querySelector('#note').textContent}));
  out.ok.iOpensTheTitleSelected = !ed.open && /↵ opens the card; its title is the first line/.test(ed.note); out.info.I = ed;
  await P('Enter'); await W(250); await T('ggcc'); await T('A better name'); await P('Escape'); await P('Escape'); await W(300); out.ok.typingRenamesIt = await ev(id => O.S.cards.find(c => c.id === id).t === 'A better name', first.id);
  await ev(id => { O.go('today'); O.S.zone = 'pal'; O.S.sel = id; O.render(); }, first.id); await W(200);
  await P('Enter'); await W(250); out.ok.enterStillOpensTheNotes = await ev(() => ({open: !!O.S.ed, active: document.activeElement.id})).then(x => x.open && x.active === 'ed-notes'); await P('Escape'); await P('Escape'); await W(250);
  await ev(id => { O.go('today'); O.S.zone = 'pal'; O.S.sel = id; O.render(); }, first.id); await W(200);
  await P('i'); await W(250); out.ok.iStillOpensTheNotes = await ev(() => ({open: !!O.S.ed, active: document.activeElement.id})).then(x => x.open && x.active === 'ed-notes'); await P('Escape'); await P('Escape'); await W(250);
  await ev(() => { O.go('today'); O.S.zone = 'pal'; O.S.sel = null; O.render(); }); await W(150); await P('I'); await W(150);   // a place with nothing selected: I says the same, and opens nothing
  out.ok.iWithNothingSelectedSaysSo = await ev(() => !O.S.ed) && /↵ opens the card/.test(await ev(() => document.querySelector('#note').textContent));

  // ===== 5. Space Space, the finder: ↵ selects the top match and leaves the search; ↵ again or i opens it
  const q = await ev(() => { const c = O.S.cards.find(c => c.place !== 'archive' && c.t.length > 6 && O.drawerFind(c.t.slice(0, 7))[0] && O.drawerFind(c.t.slice(0, 7))[0].kind === 'card'); return c && {q: c.t.slice(0, 7), id: O.drawerFind(c.t.slice(0, 7))[0].id}; });
  out.info.query = q;
  const find = async txt => { await ev(() => { O.go('today'); O.S.sel = null; }); await W(150); await P('Space'); await W(40); await P('Space'); await W(150); await T(txt); await W(150); await P('Enter'); await W(250); };
  await find(q.q); const s1 = await ev(() => ({ed: !!O.S.ed, on: !!(O.S.find && O.S.find.on), sel: O.S.sel, mode: O.S.mode}));
  out.ok.enterSelectsTheTopMatch = !s1.ed && !s1.on && s1.sel === q.id && s1.mode === 'drawer'; out.info.afterEnter = s1;
  await P('Enter'); await W(250); out.ok.aSecondEnterOpensIt = await ev(id => !!O.S.ed && O.S.ed.id === id, q.id); await P('Escape'); await P('Escape'); await W(250);
  await find(q.q); await P('i'); await W(250); out.ok.iOpensIt = await ev(id => !!O.S.ed && O.S.ed.id === id, q.id); await P('Escape'); await P('Escape'); await W(250);
  // card keys work on the selected match at once: m 7 sends it to Someday
  await find(q.q); await P('m'); await P('7'); await W(300); out.ok.cardKeysActOnTheSelectedMatch = await ev(id => O.S.cards.find(c => c.id === id).someday === true, q.id);
  // a tag at the top has nothing to select: ↵ opens its list, as before
  const tg = await ev(() => { for(const c of O.S.cards) for(const t of c.tags){ const r = O.drawerFind(t)[0]; if(r && r.kind === 'tag') return t; } return null; }); out.info.tag = tg;
  if(tg){ await find(tg); const s2 = await ev(() => ({ed: !!O.S.ed, on: !!(O.S.find && O.S.find.on), dv: O.S.dv && O.S.dv.view})); out.ok.aTagTopMatchOpensAtOnce = !s2.ed && !s2.on && s2.dv === 'tag'; out.info.tagStep = s2; }
  out.errs = errs.filter(e => !/^dialog/.test(e)); out.failed = Object.entries(out.ok).filter(([, v]) => v !== true).map(([k, v]) => k + ' → ' + String(v).slice(0, 300)); out.pass = !out.failed.length && !out.errs.length; return out; }
