// o121 (Dec 23, the Dec 23 bug sweep, time and planning): a date typed after m or ⌘K is never behind today (dec 20 typed on Dec 23 is next year's), while a note keeps its own;
// a day the month lacks (feb 29 in 2027, 2/30) is no date; 0630 and 06:30 are 6:30, not 18:30; "every month" from the 31st keeps the 31st; Done keeps its day and order
// across a reload, and a thought caught yesterday afternoon is not "New today"; an .ics time the clocks skip is 3:30, not 1:30; a repeating event keeps its own zone's time.
// Fictional data only. The times assume TZ=America/New_York, as the other calendar tests do (node tests/run.js tests/o121-time-fixes.js chromium).
async (page, ctx, browserName) => {
  const ok = {}, info = {}, errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('dialog', d => d.dismiss());
  const W = ms => page.waitForTimeout(ms || 90), ev = (f, a) => page.evaluate(f, a);
  const K = async (...ks) => { for(const k of ks){ await page.keyboard.press(k); await W(60); } };
  const T = async s => { for(const ch of s){ await page.keyboard.press(ch === ' ' ? 'Space' : ch); await W(40); } };
  const open = async now => { await page.clock.setFixedTime(new Date(now + ':00')); await page.goto('file:///workspace/lifeos/DeskNotes.html?seed=navsim&now=' + now); await ev(() => localStorage.clear()); await page.reload(); await W(500); };
  const mkCard = (t, notes) => ev(([t, notes]) => { const c = mk(t, {notes: notes || '', created: iso(simNow())}); c.made = true; derive(c); S.cards.push(c); setRef(c); check('test'); return c.id; }, [t, notes]);
  const longOf = id => ev(id => { const c = byId(id); return {plan: c.plan != null ? longDate(c.plan) : null, due: c.due != null ? longDate(c.due) : null, time: c.time, end: c.end, notes: c.notes}; }, id);
  await page.clock.install({time: new Date('2026-12-23T08:10:00')});

  // 1. a typed date with no year is the next one; a note's date keeps the day it meant
  await open('2026-12-23T08:10');
  const d = await ev(() => { const L = t => { const x = dueFromText(t); return x == null ? null : longDate(x); };
    return {dec20: L('dec 20'), dec23: L('dec 23'), slash: L('12/20'), jan5: L('jan 5'), capDay: longDate(mwParse('Movie night dec 20', true).day), mDue: longDate(mwParse('due nov 30', false).due),
      atDay: longDate(timeInTitle('Movie night @dec 20 7p').day), noteDay: longDate(parseNotes('due dec 20', S.day).due), noteNov: longDate(parseNotes('plan nov 30', S.day).plan),
      abs: absolutise('due dec 20'), absPlan: absolutise('plan dec 20'), absYear: absolutise('due dec 20 2026'), absAhead: absolutise('due jan 5')}; }); info.dates = d;
  ok.typedPastDateIsNextYear = d.dec20 === 'Mon 20 Dec 2027' && d.slash === 'Mon 20 Dec 2027' && d.capDay === 'Mon 20 Dec 2027' && d.mDue === 'Tue 30 Nov 2027' && d.atDay === 'Mon 20 Dec 2027';
  ok.typedTodayAndAheadStay = d.dec23 === 'Wed 23 Dec 2026' && d.jan5 === 'Tue 5 Jan 2027';
  ok.noteDateKeepsItsDay = d.noteDay === 'Sun 20 Dec 2026' && d.noteNov === 'Mon 30 Nov 2026';
  // a date typed into a card's body (written out when the card closes) is typed now too: dec 20 is next year's; one with its year stays as written
  ok.cardBodyDateIsNextYear = d.abs === 'due Mon 20 Dec 2027' && d.absPlan === 'plan Mon 20 Dec 2027' && d.absYear === 'due dec 20 2026' && d.absAhead === 'due Tue 5 Jan 2027';
  // the same through the keys: m dec 20 ↵ on a card in Later
  let id = await mkCard('Fictional tile order', await ev(() => 'plan ' + longDate(S.day + 10))); await ev(id => { go('later'); S.sel = id; render(); }, id); await W(150);
  await K('m'); await T('dec 20'); await W(150); await K('Enter'); await W(300);
  info.mKeys = await longOf(id); ok.mDec20KeysNextYear = info.mKeys.plan === 'Mon 20 Dec 2027';
  // and on ⌘K's second line (Shift-↵)
  await K('Control+k'); await T('Fictional cap body'); await K('Shift+Enter'); await T('due dec 20'); await K('Enter'); await W(300);
  info.capBody = await ev(() => (S.cards.find(c => c.t === 'Fictional cap body') || {}).notes); ok.capSecondLineDateIsNextYear = /^due Mon 20 Dec 2027$/m.test(info.capBody || '');

  // 2. a day the month does not have is no date, in a typed phrase and in a note
  const nd = await ev(() => ({feb29: dueFromText('feb 29'), feb30: dueFromText('2/30'), apr31: dueFromText('apr 31'), iso: dueFromText('2027-02-29'), leap: dueFromText('2028-02-29') != null && longDate(dueFromText('2028-02-29')),
    note: parseNotes('due feb 29', S.day).due, cap: mwParse('Fictional party feb 29', true)})); info.noDay = nd;
  ok.noSuchDayIsNoDate = nd.feb29 == null && nd.feb30 == null && nd.apr31 == null && nd.iso == null && nd.note == null && nd.cap.day == null && nd.cap.title === 'Fictional party feb 29';
  ok.leapDayStillADate = nd.leap === 'Tue 29 Feb 2028';

  // 3. a leading zero is the 24-hour clock as written; 1 to 6 alone stay the afternoon
  const tz = await ev(() => ({a: cmdTime('0630'), b: cmdTime('06:30'), c: cmdTime('00:30'), d: cmdTime('630'), e: cmdTime('2'), f: cmdTime('0915'), at: timeInTitle('Fictional run @0630 45m'), ph: tcPhrase('0645', 600, 15)})); info.zero = tz;
  ok.leadingZeroIsMorning = tz.a === 390 && tz.b === 390 && tz.c === 30 && tz.f === 555 && tz.at && tz.at.s === 390 && tz.at.e === 435 && tz.ph && tz.ph.s === 405;
  ok.bareSmallHourStaysAfternoon = tz.d === 1110 && tz.e === 840;
  id = await mkCard('Fictional stretch', 'plan ' + await ev(() => longDate(S.day)));
  await ev(id => { go('today'); S.sel = id; render(); }, id); await W(200);
  await ev(id => tcOpen(id), id); await W(150); await T('0630'); await W(100); await K('Enter'); await W(300);
  info.tcZero = await longOf(id); ok.timeCursorTypes0630 = info.tcZero.time === 390 && info.tcZero.end === 405;

  // 4. "every month" from the 31st: Feb 28, then back to the 31st (it came back on the 28th from then on)
  id = await mkCard('Fictional rent', 'every month\nplan Sun 31 Jan 2027');
  const seq = [(await longOf(id)).plan]; for(let i = 0; i < 3; i++){ await ev(id => act(id, 'done', 'key', {quiet: true}), id); seq.push((await longOf(id)).plan); }
  const rl = await longOf(id); info.monthly = {seq, notes: rl.notes};
  ok.monthlyKeepsThe31st = seq.join() === ['Sun 31 Jan 2027', 'Sun 28 Feb 2027', 'Wed 31 Mar 2027', 'Fri 30 Apr 2027'].join();
  ok.monthlyLineSaysItsDay = /^every month on the 31st$/m.test(rl.notes);
  id = await mkCard('Fictional filter', 'every 2 months\nplan Wed 30 Dec 2026'); const s2 = [(await longOf(id)).plan]; for(let i = 0; i < 2; i++){ await ev(id => act(id, 'done', 'key', {quiet: true}), id); s2.push((await longOf(id)).plan); }
  info.twoMonths = s2; ok.everyTwoMonthsKeepsThe30th = s2.join() === ['Wed 30 Dec 2026', 'Sun 28 Feb 2027', 'Fri 30 Apr 2027'].join();
  id = await mkCard('Fictional book club', 'every month\nplan Fri 15 Jan 2027'); await ev(id => act(id, 'done', 'key', {quiet: true}), id); const mid = await longOf(id);
  ok.monthlyMidMonthUntouched = mid.plan === 'Mon 15 Feb 2027' && /^every month$/m.test(mid.notes);

  // 5. your own desk across a reload on the next day: Done keeps its day and order; a thought caught yesterday afternoon is not new today
  await page.clock.setFixedTime(new Date('2026-12-22T15:00:00')); await page.goto('file:///workspace/lifeos/DeskNotes.html?mine'); await ev(() => localStorage.clear()); await page.reload(); await W(500);
  await ev(() => { const add = (t, notes) => { const c = mk(t, {created: iso(simNow()), arrived: S.day, notes: notes || ''}); c.made = true; derive(c); S.cards.push(c); setRef(c); return c.id; };
    const a = add('Fictional A', 'plan ' + longDate(S.day)), b = add('Fictional B', 'plan ' + longDate(S.day)); add('Fictional C', 'plan ' + longDate(S.day)); add('Fictional D', 'plan ' + longDate(S.day)); add('Fictional caught', 'due ' + longDate(S.day + 2));
    check('t'); act(a, 'done', 'key', {quiet: true}); act(b, 'toss', 'key', {quiet: true}); mineSave(); });
  await page.clock.setFixedTime(new Date('2026-12-23T09:00:00')); await page.reload(); await W(600);
  const r1 = await ev(() => { const by = t => S.cards.find(x => x.t === t), cl = () => (clearHTML(0).match(/(\d+) done today/) || [0, 0])[1] * 1, n0 = S.cards.filter(c => c.place === 'archive' && c.arch === 'done' && Math.floor(c.doneAt / 10000) === S.day).length;
    act(by('Fictional C').id, 'done', 'key', {quiet: true}); mineSave(); const k = by('Fictional caught');
    return {today: dname(0), n0, n1: cl(), arch: inGroup('archive').map(c => c.t), why: whyNow(k), arr: arrDay(k)}; }); info.reload = r1;
  ok.doneYesterdayNotToday = r1.today === 'Wed 23 Dec' && r1.n0 === 0 && r1.n1 === 1;
  ok.doneTodayComesFirst = r1.arch[0] === 'Fictional C';
  ok.caughtYesterdayNotNewToday = r1.why !== 'New today' && r1.arr === -1;
  await page.reload(); await W(600);   // the same day again: one done after the reload goes above the one done before it
  const r2 = await ev(() => { const by = t => S.cards.find(x => x.t === t); act(by('Fictional D').id, 'done', 'key', {quiet: true}); mineSave(); return {arch: inGroup('archive').map(c => c.t), n: (clearHTML(0).match(/(\d+) done today/) || [0, 0])[1] * 1}; }); info.sameDay = r2;
  ok.sameDayReloadKeepsOrder = r2.arch.slice(0, 2).join() === 'Fictional D,Fictional C' && r2.n === 2;
  await page.clock.setFixedTime(new Date('2027-02-01T09:00:00')); await page.reload(); await W(600);
  const r3 = await ev(() => inGroup('archive').filter(c => c.arch === 'tossed' && Math.floor((c.doneAt ?? 0) / 10000) >= S.day - 30).map(c => c.t)); info.tossed = r3;
  ok.tossedAgesOut = r3.length === 0;
  await ev(() => localStorage.clear());

  // 6. .ics: a time the clocks skip, and a repeating event in another zone, across the US change on Mar 14 2027
  await open('2027-03-16T08:10');
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Fictional//EN',
    'BEGIN:VEVENT', 'UID:o121-gap@fictional', 'DTSTART;TZID=America/New_York:20270321T023000', 'DTEND;TZID=America/New_York:20270321T033000', 'SUMMARY:Fictional early run', 'END:VEVENT',
    'BEGIN:VEVENT', 'UID:o121-utc@fictional', 'DTSTART:20261216T140000Z', 'DTEND:20261216T150000Z', 'RRULE:FREQ=WEEKLY', 'SUMMARY:Fictional UTC call', 'END:VEVENT',
    'BEGIN:VEVENT', 'UID:o121-ldn@fictional', 'DTSTART;TZID=Europe/London:20261216T150000', 'DTEND;TZID=Europe/London:20261216T160000', 'RRULE:FREQ=WEEKLY', 'SUMMARY:Fictional London call', 'END:VEVENT',
    'BEGIN:VEVENT', 'UID:o121-ny@fictional', 'DTSTART;TZID=America/New_York:20261216T090000', 'DTEND;TZID=America/New_York:20261216T093000', 'RRULE:FREQ=WEEKLY', 'SUMMARY:Fictional NY call', 'END:VEVENT',
    'BEGIN:VEVENT', 'UID:o121-float@fictional', 'DTSTART:20261216T163000', 'DTEND:20261216T170000', 'RRULE:FREQ=WEEKLY', 'SUMMARY:Fictional floating call', 'END:VEVENT',
    'END:VCALENDAR'].join('\r\n');
  const gap = await ev(t => { const P = icsParse(t.replace('20270321T023000', '20270314T023000').replace('20270321T033000', '20270314T033000')), g = P.find(e => e.t === 'Fictional early run'), x = new Date(g.s);
    const ber = icsTime('20270328T023000', ';TZID=Europe/Berlin'); return {h: x.getHours(), m: x.getMinutes(), day: x.getDate(), ber: ber.ms === Date.UTC(2027, 2, 28, 1, 30)}; }, ics); info.gap = gap;
  ok.icsSkippedTimeIsAfterTheJump = gap.h === 3 && gap.m === 30 && gap.day === 14 && gap.ber;
  const evs = await ev(t => { icsImport(t, 'fictional.ics'); return S.cards.filter(c => c.cal && c.plan === S.day + 1).map(c => [c.t, fmtT(c.time), fmtT(c.end)]); }, ics); info.repeats = evs;
  const at = t => (evs.find(x => x[0] === t) || []).slice(1).join('-');
  ok.utcRepeatKeepsUtcTime = at('Fictional UTC call') === '10:00-11:00';
  ok.londonRepeatKeepsLondonTime = at('Fictional London call') === '11:00-12:00';
  ok.localRepeatUnchanged = at('Fictional NY call') === '9:00-9:30' && at('Fictional floating call') === '16:30-17:00';
  // DeskNotes's own calendar.ics (the notes folder writes it) reads back at the same clock times
  const back = await ev(() => { const out = icsOut(); S.cards = S.cards.filter(c => !c.cal); EVS.length = 0; icsImport(out, 'calendar.ics'); return {out: out.split('\r\n').filter(l => /^DTSTART/.test(l)), cards: S.cards.filter(c => c.cal && c.plan === S.day + 1).map(c => [c.t, fmtT(c.time), fmtT(c.end)])}; }); info.roundTrip = back;
  const bt = t => (back.cards.find(x => x[0] === t) || []).slice(1).join('-');
  ok.ownCalendarReadsBackLocal = bt('Fictional NY call') === '9:00-9:30' && bt('Fictional floating call') === '16:30-17:00';
  ok.ownCalendarReadsBackZones = bt('Fictional UTC call') === '10:00-11:00' && bt('Fictional London call') === '11:00-12:00';
  // writing calendar.ics (every notes-folder write) builds no new date formatter per event: one per zone, kept (it took about 200 ms a write at 920 events)
  const fmt = await ev(() => { const I = Intl.DateTimeFormat; let n = 0; Intl.DateTimeFormat = function(...a){ n++; return new I(...a); }; Intl.DateTimeFormat.prototype = I.prototype; Intl.DateTimeFormat.supportedLocalesOf = I.supportedLocalesOf;
    try{ const a = icsOut(), b = icsOut(); return {n, same: a === b, zoned: /TZID=Europe\/London/.test(a)}; } finally { Intl.DateTimeFormat = I; } }); info.fmt = fmt;
  ok.icsWriteReusesZoneFormatters = fmt.n === 0 && fmt.same && fmt.zoned;

  info.errors = errors.slice(0, 5); ok.noErrors = errors.length === 0;
  return {ok, info, failed: Object.keys(ok).filter(k => !ok[k])};
}
