async (page, ctx, bn) => {
  // Queue item 9, second half (Nov 18; key-audit-2026-11-18.md): Space t is ONE typed phrase and ONE ↵. The cursor opens on the card's own time and length (an untimed card: the next open 15 minutes, 15 long),
  // keeps the length unless a new one is typed, and ↵ sets exactly what it shows: it never joins a block for you (typing the block's start is joining it). Every phrase is run on a timed card and on an untimed one.
  if(typeof ctx === 'string') bn = ctx;
  const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('dialog', d => { errs.push('dialog: ' + d.message().slice(0, 60)); d.dismiss(); });
  await page.clock.install({time: new Date('2026-11-16T10:40:00')});
  const NAV = 'file:///workspace/lifeos/DeskNotes.html?seed=navsim&now=2026-11-16T10:40';
  const W = ms => page.waitForTimeout(ms || 90), P = k => page.keyboard.press(k), T = t => page.keyboard.type(t), ev = (f, a) => page.evaluate(f, a);
  const sp = async k => { await P('Space'); await W(40); await P(k); await W(220); }, TC = async () => { await P('m'); await W(80); await T('@'); await P('Enter'); await W(220); };
  const out = {ok: {}, info: {}};
  await page.goto(NAV); await ev(() => localStorage.clear()); await page.reload(); await W(500);

  const cap = async t => { await P('Control+k'); await W(120); await T(t); await P('Enter'); await W(250); };
  const card = t => ev(t => { const c = O.S.cards.find(c => c.t === t); return c && {t: c.t, plan: c.plan, time: c.time, end: c.end, day: O.S.day}; }, t);
  const span = async t => { const c = await card(t); return c && c.time != null ? [c.time, c.end] : null; };
  const tc = () => ev(() => { const c = O.S.tc; if(!c) return null; const q = s => document.querySelector(s); return {st: c.st, s: c.s, e: c.e, typed: c.typed, bad: c.bad, tok: q('.tctok b').textContent, em: (q('.tctok em') || {}).textContent || '', tch: q('.tctok .tch').textContent}; });
  const note = () => ev(() => document.querySelector('#note').textContent);
  const setCard = (t, s, e) => ev(([t, s, e]) => { const c = O.S.cards.find(c => c.t === t); O.act(c.id, 'time', 'key', s == null ? {time: null, snap: false, quiet: true} : {time: s, end: e, snap: false, quiet: true}); }, [t, s, e]);
  const open = async t => { await ev(t => { const c = O.S.cards.find(c => c.t === t); O.go('today'); O.S.zone = 'pal'; O.S.sel = c.id; O.render(); }, t); await W(150); await TC(); };   // m @ ↵: the time cursor (Space t retired Dec 7)
  const leave = async () => { for(let i = 0; i < 3 && await ev(() => !!O.S.tc); i++){ await P('Escape'); await W(60); } };
  const DEN = 'Call dentist', BIN = 'Put the bins back', MILK = 'Buy milk', BREAD = 'Buy bread';

  // ===== 0. the desk: a 45-minute dentist at 10:45, bins at 8:00, a 9:00–10:30 pile, two cards with no time. It is 10:40.
  await cap('Call dentist @1045 45m'); await cap('Put the bins back @8a'); await cap('Pile one @9-1030'); await cap(MILK); await cap(BREAD);
  out.ok.fixture = JSON.stringify([await span(DEN), await span(BIN), await span('Pile one'), await span(MILK), await span(BREAD)]) === JSON.stringify([[645, 690], [480, 495], [540, 630], null, null]);

  // ===== 1. where the cursor opens
  await open(DEN); const o1 = await tc();
  out.ok.opensOnItsOwnTime = !!o1 && o1.st === 'span' && o1.s === 645 && o1.e === 690 && /10:45–11:30 · 45 min/.test(o1.tok); out.info.dentist = o1;
  out.ok.hintTeachesThePhrases = !!o1 && /930/.test(o1.tch) && /9-1030/.test(o1.tch) && /45m/.test(o1.tch);
  await leave();
  await open(BIN); const o2 = await tc();   // at 10:40 the next open 15 minutes is 11:30 (the dentist is in the way): the card's own 8:00 is where it opens, not there
  out.ok.opensOnItsOwnTimeNotTheNextGap = !!o2 && o2.s === 480 && o2.e === 495; out.info.bins = o2; await leave();
  await open(MILK); const o3 = await tc();
  out.ok.untimedOpensAtNextOpenSlotFifteenLong = !!o3 && o3.s === 690 && o3.e === 705; out.info.milk = o3; await leave();

  // ===== 2. every phrase: live (the cursor follows as you type), then one ↵ sets it and closes. [phrase, start, end]
  // timed card (dentist 10:45–11:30, 45 min): a start keeps 45 min; a length keeps the start
  const TIMED = [['11', 660, 705], ['1100', 660, 705], ['930', 570, 615], ['2p', 840, 885], ['90m', 645, 735], ['1h', 645, 705], ['11-1145', 660, 705], ['9-930', 540, 570], ['2p-3p', 840, 900], ['1100 30', 660, 690], ['930 1h', 570, 630], ['9:30', 570, 615], ['1:30p 20m', 810, 830]];
  // untimed card (opens 11:30–11:45): a start gets the usual 15; a length keeps the shown start
  const UNTIMED = [['11', 660, 675], ['1100', 660, 675], ['930', 570, 585], ['2p', 840, 855], ['90m', 690, 780], ['1h', 690, 750], ['11-1145', 660, 705], ['9-930', 540, 570], ['2p-3p', 840, 900], ['1100 45', 660, 705], ['930 45m', 570, 615]];
  const run = async (title, rows, reset) => { const bad = []; for(const [ph, s, e] of rows){
      await reset(); await open(title); await T(ph); await W(50); const live = await tc();
      const liveOk = !!live && live.s === s && live.e === e && !live.bad && live.typed === ph;
      await P('Enter'); await W(220); const done = await ev(() => !!O.S.tc), got = await span(title);
      if(!liveOk || done || !got || got[0] !== s || got[1] !== e) bad.push(ph + ' → live ' + (live && [live.s, live.e, live.bad]) + ', set ' + got + ', open ' + done + ', want ' + [s, e]); }
    return bad; };
  const resetDen = async () => { await leave(); await setCard(DEN, 645, 690); await setCard(MILK, null); await setCard(BREAD, null); };
  const bt = await run(DEN, TIMED, resetDen); out.ok.everyPhraseOnATimedCard = bt.length === 0; if(bt.length) out.info.badTimed = bt;
  const bu = await run(MILK, UNTIMED, resetDen); out.ok.everyPhraseOnAnUntimedCard = bu.length === 0; if(bu.length) out.info.badUntimed = bu;

  // ===== 3. the dentist: only the start changes, so it stays 45 minutes
  await resetDen(); await open(DEN); await T('11'); await P('Enter'); await W(220); const d1 = await span(DEN);
  out.ok.dentistKeepsFortyFiveWhenOnlyTheStartChanges = !!d1 && d1[0] === 660 && d1[1] - d1[0] === 45;
  await resetDen(); await open(DEN); await T('45m'); await P('Enter'); await W(220); out.ok.sameLengthSameStartChangesNothing = JSON.stringify(await span(DEN)) === JSON.stringify([645, 690]);

  // ===== 4. joining a block is a choice: 930 inside the 9:00–10:30 pile is 9:30, not the pile's 9:00
  await resetDen(); await open(MILK); await T('930'); await W(60); const j1 = await tc();
  out.ok.insideTheBlockIsSaid = !!j1 && /inside the 9:00 block/.test(j1.em); out.info.inside = j1;
  await P('Enter'); await W(220); const m1 = await card(MILK), n1 = await note();
  out.ok.typedStartInsideAPileIsNotJoined = !!m1 && m1.time === 570 && m1.end === 585 && !/In the 9:00 block/.test(n1); out.info.insideNote = n1;
  out.ok.itStillStandsOnThePileTimeline = await ev(() => O.blocks().some(b => b.t === 540 && b.end === 630 && b.cards.some(c => c.t === 'Buy milk')));
  await resetDen(); await open(BREAD); await T('9'); await P('Enter'); await W(220); const b1 = await card(BREAD), n2 = await note();   // typing the block's own start is joining it
  out.ok.typingTheBlockStartJoinsIt = !!b1 && b1.time === 540 && /In the 9:00 block/.test(n2); out.info.joinNote = n2;
  await P('u'); await W(200); out.ok.oneUndoTakesItBack = (await card(BREAD)).time === null;

  // ===== 5. a bare number is a start: 93 is refused; a length needs m or h; ⌫ takes a character back
  await resetDen(); await open(DEN); await T('93'); await W(60); const x1 = await tc();
  out.ok.ninetyThreeIsMarked = !!x1 && x1.bad === true && /…/.test(x1.tok); await P('Enter'); await W(150);
  out.ok.ninetyThreeIsRefused = (await ev(() => !!O.S.tc)) && /93 is not a time/.test(await note()) && JSON.stringify(await span(DEN)) === JSON.stringify([645, 690]);
  await P('Backspace'); await W(60); const x2 = await tc(); out.ok.backspaceTakesACharacterBack = !!x2 && x2.typed === '9' && !x2.bad && x2.s === 540;
  await P('Backspace'); await W(60); const x3 = await tc(); out.ok.backspaceToNothingRestoresTheSpan = !!x3 && x3.typed === '' && x3.s === 645 && x3.e === 690 && !x3.bad;
  await P('Escape'); await W(120); out.ok.escLeavesUnchanged = !(await ev(() => !!O.S.tc)) && JSON.stringify(await span(DEN)) === JSON.stringify([645, 690]);
  for(const bad of ['11-', '930h', '25', '11-9-3', '90m5']){ await open(DEN); await T(bad); await W(40); const t = await tc(); await leave(); if(!(t && t.bad === true)) (out.info.shouldBeBad = out.info.shouldBeBad || []).push(bad); }
  out.ok.halfTypedAndStrayPhrasesAreMarked = !out.info.shouldBeBad;
  await open(DEN); await T('1100 '); await W(40); const sp1 = await tc(); await leave(); out.ok.aTrailingSpaceIsFine = !!sp1 && !sp1.bad && sp1.s === 660 && sp1.e === 705;
  await open(DEN); await T('9'); await T('x'); await W(40); const sx = await tc(); await leave(); out.ok.anyOtherKeyDropsTheDigits = !!sx && sx.typed === '' && sx.s === 645 && sx.e === 690;
  await open(DEN); await T('4h'); await W(50); const h4 = await tc(); out.ok.nHoursIsALengthNotACount = !!h4 && h4.s === 645 && h4.e === 645 + 240; await leave();
  await open(DEN); await T('4k'); await W(60); const k4 = await tc(); out.ok.nkIsStillACountBack = !!k4 && k4.s === 585 && k4.e === 630 && k4.typed === ''; await leave();

  // ===== 6. nudging moves the whole span, length kept; ⌫ with nothing typed clears the time
  const nudge = async (keys, s) => { await resetDen(); await open(DEN); for(const k of keys) await P(k); await W(60); const t = await tc(); await leave(); return !!t && t.s === s && t.e - t.s === 45; };
  out.ok.jMovesWholeSpan = await nudge(['j'], 660); out.ok.kMovesWholeSpan = await nudge(['k'], 630); out.ok.lMovesWholeSpan = await nudge(['l'], 660); out.ok.hMovesWholeSpan = await nudge(['h'], 630);
  out.ok.ctrlAAndXAreLeftAlone = await (async () => { await resetDen(); await open(DEN); await P('Control+a'); await P('Control+x'); await W(60); const t = await tc(); await leave(); return !!t && t.s === 645 && t.e === 690; })();   // in a place they make a block 15 min longer or shorter; in the cursor they never did anything
  out.ok.countJIsAnHourLater = await (async () => { await resetDen(); await open(DEN); await T('4j'); await W(60); const t = await tc(); await leave(); return !!t && t.s === 705 && t.e === 750 && t.typed === ''; })();
  out.ok.wJumpsToTheNextGapKeepingLength = await nudge(['w'], 780); out.ok.bJumpsToThePreviousGapKeepingLength = await nudge(['b'], 630);
  out.ok.dayEndKeepsTheLength = await (async () => { await resetDen(); await open(DEN); await T('99j'); await W(60); const t = await tc(); await leave(); return !!t && t.e === 1440 && t.e - t.s === 45; })();
  out.ok.dayStartKeepsTheLength = await (async () => { await resetDen(); await open(DEN); await T('99k'); await W(60); const t = await tc(); await leave(); return !!t && t.s === 300 && t.e - t.s === 45; })();
  out.ok.typedStartNearMidnightKeepsTheStart = await (async () => { await resetDen(); await open(DEN); await T('2330'); await W(60); const t = await tc(); await leave(); return !!t && t.s === 1410 && t.e === 1440; })();
  await resetDen(); await open(DEN); await P('Backspace'); await W(220); const cl = await card(DEN);
  out.ok.backspaceOnAnEmptyPhraseClearsTheTime = !(await ev(() => !!O.S.tc)) && !!cl && cl.time === null && cl.plan === cl.day; await P('u'); await W(200);
  out.ok.uBringsItBack = JSON.stringify(await span(DEN)) === JSON.stringify([645, 690]);

  // ===== 7. ↵ with nothing changed adds no undo step; ↵ after a change adds exactly one
  await resetDen(); const u0 = await ev(() => O.S.undo.length); await open(DEN); await P('Enter'); await W(200); out.ok.enterOnTheSameSpanIsNoUndoStep = (await ev(() => O.S.undo.length)) === u0 && !(await ev(() => !!O.S.tc));
  await open(DEN); await T('11'); await P('Enter'); await W(200); out.ok.aChangeIsOneUndoStep = (await ev(() => O.S.undo.length)) === u0 + 1;
  await P('u'); await W(200); out.ok.oneUChangesItBack = JSON.stringify(await span(DEN)) === JSON.stringify([645, 690]);

  // ===== 8. the help and the keymap carry the phrases
  const km = await ev(() => { const r = O.KEYMAP.find(x => x.k === '@930 45m'); return r.d + ' ' + (r.x || '') + ' ' + document.querySelectorAll('#help .hp-panel')[2].textContent; });   // the row, its detail, and the Time cursor group under All keys
  out.ok.helpRowHasThePhrases = /930/.test(km) && /90m/.test(km) && /9-1030/.test(km) && /930 45m/.test(km); out.info.keymapRow = km;

  // the same midnight cut as a title: 10p-1a and 11p 2h end at midnight and say so; 8p-7p is no phrase
  const mid = await ev(() => ({r: tcPhrase('10p-1a', 600, 45), l: tcPhrase('11p 2h', 600, 45), x: tcPhrase('8p-7p', 600, 45)}));
  out.info.midnight = mid; out.ok.spaceTCutsAtMidnightLikeATitle = !!mid.r && mid.r.s === 1320 && mid.r.e === 1440 && mid.r.late === true && !!mid.l && mid.l.s === 1380 && mid.l.e === 1440 && mid.l.late === true && mid.x === null;
  out.errs = errs.filter(e => !/^dialog/.test(e)); out.failed = Object.entries(out.ok).filter(([, v]) => v !== true).map(([k, v]) => k + ' → ' + String(v).slice(0, 300)); out.pass = !out.failed.length && !out.errs.length; return out; }
