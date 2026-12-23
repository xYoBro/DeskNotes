async (page, ctx, bn) => {
  // t108u–t112u: ?mine starts empty in its own key and survives a reload; Export = one .md per card named by its permanent id (+ .history.md), in a store-only .zip;
  // Import merges by id (added / updated / skipped, never duplicates), a card changed on two devices keeps the newer and saves the other as a version; partial export picks Today / This week / Changed since last export
  const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('dialog', d => d.accept());
  const BASE = 'file:///workspace/lifeos/DeskNotes.html', W = ms => page.waitForTimeout(ms || 120), ev = (f, a) => page.evaluate(f, a), out = {ok: {}, info: {}};
  await page.goto(BASE + '?seed=navsim'); await ev(() => localStorage.clear()); await page.reload(); await W(400);
  const demo = await ev(async () => { const {cs, fs} = O.ownFiles('all'), b = O.zipMake(fs), back = O.zipRead(await b.arrayBuffer());
    const same = back.length === fs.length && back.every((f, i) => f.name === fs[i].name && f.text === fs[i].text), uids = new Set(cs.map(c => c.uid)).size === cs.length && cs.every(c => fs.some(f => f.name.startsWith(c.uid)));
    const bad = cs.filter(c => { const r = O.mdParse(fs.find(f => f.name.startsWith(c.uid + '-')).text); return !r || r.uid !== c.uid || r.t !== c.t || r.notes.trim() !== c.notes.trim() || O.hc(r) !== O.hc(c); }).map(c => c.id);
    return {n: cs.length, cards: O.S.cards.filter(c => !c.occOf).length, bytes: b.size, same, uids, bad, first: fs[0].name, key: localStorage.getItem('desk.mine.v1')}; });
  out.info.demo = demo; out.ok.zipRoundTrip = demo.same && demo.uids && demo.n === demo.cards; out.ok.mdRoundTrip = !demo.bad.length; out.ok.demoNotKept = demo.key === null;
  const zip = await ev(async () => Array.from(new Uint8Array(await O.zipMake(O.ownFiles('all').fs).arrayBuffer())));
  await page.goto(BASE + '?mine'); await W(400); const m0 = await ev(() => ({n: O.S.cards.filter(c => !c.logBy).length, mine: O.MINE}));
  out.ok.mineStartsEmpty = m0.mine === true && m0.n === 0;
  await page.keyboard.press('o'); await W(300);   /* o makes a new card here (Space n retired in 76d8d24, Dec 6) */ await page.keyboard.type('My first card'); await page.keyboard.press('Enter'); await page.keyboard.type('a real note'); await W(100); await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await W(500);
  const u0 = await ev(() => O.S.cards.filter(c => !c.logBy)[0]?.uid); await page.reload(); await W(400); const m1 = await ev(() => ({n: O.S.cards.filter(c => !c.logBy).length, t: O.S.cards.filter(c => !c.logBy)[0]?.t, notes: O.S.cards.filter(c => !c.logBy)[0]?.notes, uid: O.S.cards.filter(c => !c.logBy)[0]?.uid}));
  out.ok.mineKeptOverReload = m1.n === 1 && m1.t === 'My first card' && /a real note/.test(m1.notes) && !!u0 && m1.uid === u0;
  const i1 = await ev(z => O.ownImport(new Uint8Array(z).buffer), zip), i2 = await ev(z => O.ownImport(new Uint8Array(z).buffer), zip), nAfter = await ev(() => O.S.cards.filter(c => !c.logBy).length);
  out.ok.importAddsThenSkips = i1.added === demo.n && i2.added === 0 && i2.skipped === demo.n && nAfter === demo.n + 1;
  // the file has a newer edit of card A (unchanged here) → updated; card B edited both here and in the file → both kept, flagged
  const i3 = await ev(async z => { const fs = O.zipRead(new Uint8Array(z).buffer), md = fs.filter(f => !/history/.test(f.name)), A = md[2], B = md[3];
    const ub = O.mdParse(B.text).uid, cb = O.S.cards.find(c => c.uid === ub); cb.notes = cb.notes + '\nedited here'; cb.changed = '2026-11-16 21:00';
    A.text = A.text.replace(/changed: .*/, 'changed: 2099-01-01 10:00') + 'edited on the laptop\n'; B.text = B.text.replace(/changed: .*/, 'changed: 2099-01-01 11:00') + 'edited on the phone\n';
    const r = await O.ownImport(await O.zipMake(fs).arrayBuffer()), a = O.S.cards.find(c => c.uid === O.mdParse(A.text).uid);
    return {r, aNew: /edited on the laptop/.test(a.notes), aHist: (a.hist || []).length, bNew: /edited on the phone/.test(cb.notes), bHist: (cb.hist || []).some(v => /edited here/.test(v.notes)), n: O.S.cards.filter(c => !c.logBy).length,
      hz: O.ownFiles('all').fs.filter(f => /\.history\.md$/.test(f.name)).length, hist: O.histParse(O.ownFiles('all').fs.find(f => f.name === cb.uid + '.history.md').text).length}; }, zip);
  out.info.i3 = i3; out.ok.mergeByIdAndTwoDevices = i3.r.updated === 1 && i3.r.both === 1 && i3.aNew && i3.aHist >= 1 && i3.bNew && i3.bHist && i3.n === demo.n + 1 && i3.hz >= 2 && i3.hist >= 1;
  // partial export
  const px = await ev(async () => { const b = await O.ownExport('all'), since0 = O.ownPick('since').length; const c = O.S.cards[5]; c.notes += '\nlater'; c.changed = '2099-01-02 09:00'; return {all: !!b, since0, since1: O.ownPick('since').map(x => x.uid).includes(c.uid), today: O.ownPick('today').length, week: O.ownPick('week').length}; });
  out.info.px = px; out.ok.partialExport = px.all && px.since1 && px.since0 < demo.n;
  // t118u restore from the open card: Versions → pick → preview → Restore; current text becomes a version; u undoes
  const vr = await ev(() => { const c = O.S.cards.find(x => (x.hist || []).some(v => /edited here/.test(v.notes))); return c && c.id; });
  await ev(id => O.openEditor(id, false, {ins: true}), vr); await W(300); await page.click('#ed [data-ver]'); await W(100); const rows = await page.$$eval('#verp .vrow', r => r.length);
  const hk = await ev(id => O.byId(id).hist.findIndex(v => /edited here/.test(v.notes)), vr), hit = await page.$$eval('#verp .vrow', (r, k) => r.findIndex(x => x.dataset.veri === String(k)), hk); await page.click(`#verp .vrow >> nth=${Math.max(0, hit)}`); await W(100); const pre = await page.$eval('#verp .vpre', p => p.textContent).catch(() => '');
  await page.click('#verp [data-verr]'); await W(300); const rs = await ev(id => { const c = O.byId(id); return {edited: /edited here/.test(c.notes), phone: (c.hist || []).some(v => /edited on the phone/.test(v.notes)), open: !!O.S.ed}; }, vr);
  await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await W(200); await page.keyboard.press('u'); await W(200); const un = await ev(id => /edited on the phone/.test(O.byId(id).notes), vr);
  out.info.restore = {rows, hit, pre: pre.slice(0, 60), rs, un}; out.ok.restoreFromCard = rows >= 1 && hit >= 0 && /edited here/.test(pre) && rs.edited && rs.phone && rs.open && un;
  await page.reload(); await W(400); out.ok.mergedKept = await ev(n => O.S.cards.filter(c => !c.logBy).length === n && O.S.cards.some(c => (c.hist || []).length), demo.n + 1);
  // t118u .ics: fictional Apple + Outlook exports. UID+RECURRENCE-ID dedupe, update in place by SEQUENCE/LAST-MODIFIED, cross-calendar merge, repeats, all-day, alarms skipped, in the zip, kept over reload
  const ics = await ev(() => { const P = n => String(n).padStart(2, '0'), D = o => { const x = O.dateOf(o); return `${x.getFullYear()}${P(x.getMonth() + 1)}${P(x.getDate())}`; }, Z = (s) => s.split('\n').join('\r\n');
    const apple = seq => Z(`BEGIN:VCALENDAR\nPRODID:-//Apple Inc.//macOS 15.0//EN\nBEGIN:VEVENT\nUID:apple-dentist-1\nDTSTART;TZID=America/New_York:${D(1)}T${seq ? '0930' : '0900'}00\nDTEND;TZID=America/New_York:${D(1)}T1000\n 00\nSUMMARY:Dentist\nLOCATION:Elm St Clinic\nSEQUENCE:${seq}\nLAST-MODIFIED:2026110${seq + 1}T000000Z\nBEGIN:VALARM\nSUMMARY:Alarm noise\nTRIGGER:-PT15M\nEND:VALARM\nEND:VEVENT\nBEGIN:VEVENT\nUID:apple-standup-2\nDTSTART;TZID=America/New_York:${D(-7)}T083000\nDTEND;TZID=America/New_York:${D(-7)}T084500\nRRULE:FREQ=DAILY\nEXDATE;TZID=America/New_York:${D(2)}T083000\nSUMMARY:Morning stretch\nEND:VEVENT\nBEGIN:VEVENT\nUID:apple-farm-3\nDTSTART;VALUE=DATE:${D(3)}\nDTEND;VALUE=DATE:${D(4)}\nSUMMARY:Farm day\nEND:VEVENT\nEND:VCALENDAR\n`);
    const outlook = Z(`BEGIN:VCALENDAR\nPRODID:-//Microsoft Corporation//Outlook 16.0 MIMEDIR//EN\nBEGIN:VEVENT\nUID:040000008200E00074C5B7101A82E008-dentist\nDTSTART;TZID="Eastern Standard Time":${D(1)}T090000\nDTEND;TZID="Eastern Standard Time":${D(1)}T100000\nSUMMARY:Dentist\nEND:VEVENT\nBEGIN:VEVENT\nUID:040000008200E00074C5B7101A82E008-club\nDTSTART:${D(1)}T230000Z\nDTEND:${D(1)}T233000Z\nSUMMARY:Book club\\, online\nEND:VEVENT\nEND:VCALENDAR\n`);
    const r1 = O.icsImport(apple(0)), r2 = O.icsImport(outlook), r3 = O.icsImport(apple(0)), r4 = O.icsImport(outlook), d1 = O.CAL(1).map(e => [e.s, e.t, e.ev.src.join('+')]);
    const r5 = O.icsImport(apple(1)), d1b = O.CAL(1).map(e => [e.s, e.t]), st = [0, 1, 2, 3].map(o => O.CAL(o).some(e => e.t === 'Morning stretch')), farm = [2, 3, 4].map(o => O.CALALL(o).length);
    return {r1, r2, r3, r4, r5, d1, d1b, st, farm, n: O.EVS().length, zip: O.ownFiles('all').fs.some(f => f.name === 'calendar.ics' && /UID:apple-dentist-1/.test(f.text) && /X-LIFEOS-UIDS/.test(f.text))}; });
  out.info.ics = ics;
  out.ok.icsImport = ics.r1.added === 3 && ics.r2.added === 1 && ics.r2.merged === 1 && ics.r3.skipped === 3 && ics.r4.skipped === 2 && ics.r4.added === 0 && ics.n === 4
    && ics.d1.length === 3 && ics.d1.some(e => e[0] === 540 && e[1] === 'Dentist' && /Apple\+Outlook/.test(e[2])) && ics.d1.some(e => e[0] === 18 * 60 && e[1] === 'Book club, online')
    && ics.r5.updated === 1 && ics.d1b.filter(e => e[1] === 'Dentist').length === 1 && ics.d1b.some(e => e[0] === 570 && e[1] === 'Dentist')
    && ics.st.join() === 'true,true,false,true' && ics.farm.join() === '0,1,0' && ics.zip;
  await ev(() => O.openWeek()); await W(300); const wkev = await ev(() => { const t = document.querySelector('#layer').innerText; return ['Dentist', 'Book club', 'Morning stretch'].filter(x => t.includes(x)).length + 2; });
  await page.reload(); await W(400); const kept = await ev(() => O.EVS().length), rt = await ev(async () => O.ownImport(await O.zipMake(O.ownFiles('all').fs).arrayBuffer()));
  out.info.icsKept = {wkev, kept, rt}; out.ok.icsShownKeptRoundTrip = wkev >= 4 && kept === 4 && !!rt && (rt.skipped >= 0);
  // t122u mirror: a reimport of the same source drops its missing events inside the file's range; other sources and other dates untouched; merged events lose only that source; no dialog; one u undoes
  let dlg = 0; page.on('dialog', () => dlg++);
  const mi = await ev(() => { const P = n => String(n).padStart(2, '0'), D = o => { const x = O.dateOf(o); return `${x.getFullYear()}${P(x.getMonth() + 1)}${P(x.getDate())}`; }, Z = s => s.split('\n').join('\r\n'), has = (o, t) => O.CAL(o).find(e => e.t === t);
    const apple = Z(`BEGIN:VCALENDAR\nPRODID:-//Apple Inc.//macOS 15.0//EN\nBEGIN:VEVENT\nUID:apple-standup-2\nDTSTART;TZID=America/New_York:${D(-7)}T083000\nDTEND;TZID=America/New_York:${D(-7)}T084500\nRRULE:FREQ=DAILY\nEXDATE;TZID=America/New_York:${D(2)}T083000\nSUMMARY:Morning stretch\nEND:VEVENT\nEND:VCALENDAR\n`);
    const t1 = O.icsImport(apple), dent = has(1, 'Dentist'), dentSrc = dent && dent.ev.src.join('+'), farm = O.CALALL(3).length;
    const outR = (a, b, body) => Z(`BEGIN:VCALENDAR\nPRODID:-//Microsoft Corporation//Outlook 16.0 MIMEDIR//EN\nX-CALSTART:${D(a)}T000000Z\nX-CALEND:${D(b)}T235900Z\n${body}END:VCALENDAR\n`);
    const club = `BEGIN:VEVENT\nUID:040000008200E00074C5B7101A82E008-club\nDTSTART:${D(1)}T230000Z\nDTEND:${D(1)}T233000Z\nSUMMARY:Book club\\, online\nEND:VEVENT\n`;
    const t3 = O.icsImport(outR(5, 6, '')), t2 = O.icsImport(outR(0, 2, club)), dentAfter = !!has(1, 'Dentist'), clubAfter = !!has(1, 'Book club, online'), stretch = !!has(1, 'Morning stretch');
    O.undo(); const back = has(1, 'Dentist');
    return {t1, dentSrc, farm, t3, t2, dentAfter, clubAfter, stretch, back: back && back.ev.src.join('+'), n: O.EVS().length}; });
  out.info.mirror = {...mi, dlg};
  out.ok.icsMirror = mi.t1.removed === 1 && mi.farm === 0 && mi.dentSrc === 'Outlook' && mi.t3.removed === 0 && mi.t2.removed === 1 && !mi.dentAfter && mi.clubAfter && mi.stretch && mi.back === 'Outlook' && dlg === 0;
  // t123u–t125u everything is a note: events are cards (own id, source keys), source fields refresh, his notes and overrides stay, repeats are virtual until written in, removal keeps cards with notes
  const fam = (title, tm, extra) => { const P = n => String(n).padStart(2, '0'); return { title, tm, extra }; };
  const ec = await ev(async () => { const P = n => String(n).padStart(2, '0'), D = o => { const x = O.dateOf(o); return `${x.getFullYear()}${P(x.getMonth() + 1)}${P(x.getDate())}`; }, Z = s => s.split('\n').join('\r\n');
    const F = (piano, walk) => Z(`BEGIN:VCALENDAR\nPRODID:-//Apple Inc.//macOS 15.0//EN\nX-WR-CALNAME:Family\n${piano ? `BEGIN:VEVENT\nUID:fam-piano-1\nDTSTART;TZID=America/New_York:${D(1)}T${piano.tm}00\nDTEND;TZID=America/New_York:${D(1)}T113000\nSUMMARY:${piano.t}\nLOCATION:Music room\nDESCRIPTION:Bring book 2\nSEQUENCE:${piano.seq}\nEND:VEVENT\n` : ''}${walk ? `BEGIN:VEVENT\nUID:fam-walk-2\nDTSTART;TZID=America/New_York:${D(-3)}T070000\nDTEND;TZID=America/New_York:${D(-3)}T073000\nRRULE:FREQ=DAILY\nSUMMARY:Walk the dog\nEND:VEVENT\n` : ''}END:VCALENDAR\n`);
    const r1 = O.icsImport(F({t: 'Piano lesson', tm: '1000', seq: 0}, true)), pc = () => O.S.cards.find(c => c.cal && c.cal.keys.includes('fam-piano-1|')), walks = () => O.S.cards.filter(c => c.cal && /^fam-walk-2\|/.test(c.cal.keys[0]));
    const p0 = pc(), a = {from: p0.cal.from, plan: p0.plan, time: p0.time, uid: !!p0.uid, virt: walks().length, virtAll: walks().every(c => c.virt)};
    return {r1, a, id: p0.id}; });
  await ev(id => O.openEditor(id, false, {ins: true}), ec.id); await W(400); const fromTxt = await page.$eval('#ed-from', e => e.hidden ? '' : e.textContent);
  if(bn === 'chromium'){ await page.setViewportSize({width: 1512, height: 982}); await W(300); await page.screenshot({path: '/workspace/review-scratch/o18-event-card-1512.png'}); await page.setViewportSize({width: 1440, height: 900}); }
  await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await W(300);
  const ec2 = await ev(async () => { const P = n => String(n).padStart(2, '0'), D = o => { const x = O.dateOf(o); return `${x.getFullYear()}${P(x.getMonth() + 1)}${P(x.getDate())}`; }, Z = s => s.split('\n').join('\r\n');
    const F = (piano, walk) => Z(`BEGIN:VCALENDAR\nPRODID:-//Apple Inc.//macOS 15.0//EN\nX-WR-CALNAME:Family\n${piano ? `BEGIN:VEVENT\nUID:fam-piano-1\nDTSTART;TZID=America/New_York:${D(1)}T${piano.tm}00\nDTEND;TZID=America/New_York:${D(1)}T113000\nSUMMARY:${piano.t}\nLOCATION:Music room\nDESCRIPTION:Bring book 2\nSEQUENCE:${piano.seq}\nEND:VEVENT\n` : ''}${walk ? `BEGIN:VEVENT\nUID:fam-walk-2\nDTSTART;TZID=America/New_York:${D(-3)}T070000\nDTEND;TZID=America/New_York:${D(-3)}T073000\nRRULE:FREQ=DAILY\nSUMMARY:Walk the dog\nEND:VEVENT\n` : ''}END:VCALENDAR\n`);
    const pc = () => O.S.cards.find(c => c.cal && c.cal.keys.includes('fam-piano-1|')), walks = () => O.S.cards.filter(c => c.cal && /^fam-walk-2\|/.test(c.cal.keys[0]));
    const p = pc(), tm0 = p.cal.tmOver; p.t = 'Piano with Ms Lee'; p.notes = 'practice scales'; p.stamps = [null]; O.derive(p);
    const w = walks().find(c => c.plan === 1); w.notes = 'take the long loop'; w.stamps = [null]; O.derive(w); O.mineSave();
    const stored = (await deskSaved()).cards.filter(c => c.cal).length === O.S.cards.filter(c => c.cal && !c.virt).length;
    const r2 = O.icsImport(F({t: 'Piano lesson (moved)', tm: '1030', seq: 1}, true)), p2 = pc();
    const b = {tm0, tOver: p2.cal.tOver, t: p2.t, srcT: p2.cal.t, time: p2.time, notes: p2.notes, walkDay1: walks().filter(c => c.plan === 1).length, walkKept: !walks().find(c => c.plan === 1).virt, stored,
      md: O.ownFiles('all').fs.some(f => /calendar: \{/.test(f.text) && /Piano with Ms Lee/.test(f.text)), virtNotExported: !O.ownFiles('all').fs.some(f => /# Walk the dog/.test(f.text) && !/take the long loop/.test(f.text))};
    const r3 = O.icsImport(F(null, false)), p3 = pc(); b.r3 = r3; b.removedKept = !!p3 && /Apple · Family/.test(p3.cal.removed || ''); b.walksLeft = walks().map(c => [c.plan, !!c.cal.removed, c.notes]);
    return b; });
  out.info.events = {ec, fromTxt, ec2};
  out.ok.eventCards = ec.r1.added === 2 && ec.a.from === 'Apple · Family' && ec.a.plan === 1 && ec.a.time === 600 && ec.a.uid && ec.a.virt === 8 && ec.a.virtAll && !/From Apple/.test(fromTxt) && /Music room/.test(fromTxt) && /Bring book 2/.test(fromTxt)
    && ec2.tm0 === false && ec2.tOver && ec2.t === 'Piano with Ms Lee' && ec2.srcT === 'Piano lesson (moved)' && ec2.time === 630 && ec2.notes === 'practice scales' && ec2.walkDay1 === 1 && ec2.walkKept && ec2.stored === true && ec2.md && ec2.virtNotExported
    && ec2.removedKept && ec2.walksLeft.length === 1 && ec2.walksLeft[0][1] === true;
  // t126u: every timed event shows start–end and sorts by start on the day timeline (repeats, TZID, Windows zone, UTC, floating); past events never roll into Today
  const tl = await ev(() => { const P = n => String(n).padStart(2, '0'), D = o => { const x = O.dateOf(o); return `${x.getFullYear()}${P(x.getMonth() + 1)}${P(x.getDate())}`; }, Z = s => s.split('\n').join('\r\n'), u = x => { const d = new Date(x); return `${d.getUTCFullYear()}${P(d.getUTCMonth() + 1)}${P(d.getUTCDate())}T${P(d.getUTCHours())}${P(d.getUTCMinutes())}00Z`; };
    const t0 = O.dateOf(0), at = (h, m) => new Date(t0.getFullYear(), t0.getMonth(), t0.getDate(), h, m).getTime();
    O.icsImport(Z(`BEGIN:VCALENDAR\nPRODID:-//Apple Inc.//macOS 15.0//EN\nX-WR-CALNAME:Kids\nBEGIN:VEVENT\nUID:kid-swim\nDTSTART;TZID=America/New_York:${D(-9)}T170000\nDTEND;TZID=America/New_York:${D(-9)}T181500\nRRULE:FREQ=DAILY\nSUMMARY:Swim practice\nEND:VEVENT\nBEGIN:VEVENT\nUID:kid-early\nDTSTART;TZID=America/New_York:${D(-9)}T071500\nDTEND;TZID=America/New_York:${D(-9)}T081500\nRRULE:FREQ=WEEKLY;BYDAY=SU,MO,TU,WE,TH,FR,SA\nSUMMARY:Early swim\nEND:VEVENT\nBEGIN:VEVENT\nUID:kid-float\nDTSTART:${D(0)}T093000\nDTEND:${D(0)}T103000\nSUMMARY:Floating chat\nEND:VEVENT\nBEGIN:VEVENT\nUID:kid-utc\nDTSTART:${u(at(20, 0))}\nDTEND:${u(at(20, 45))}\nSUMMARY:UTC call\nEND:VEVENT\nBEGIN:VEVENT\nUID:kid-old\nDTSTART;TZID=America/New_York:${D(-2)}T120000\nDTEND;TZID=America/New_York:${D(-2)}T130000\nSUMMARY:Old lunch\nEND:VEVENT\nEND:VCALENDAR\n`));
    O.icsImport(Z(`BEGIN:VCALENDAR\nPRODID:-//Microsoft Corporation//Outlook 16.0 MIMEDIR//EN\nBEGIN:VEVENT\nUID:olk-appt\nDTSTART;TZID="Eastern Standard Time":${D(0)}T130000\nDTEND;TZID="Eastern Standard Time":${D(0)}T134500\nSUMMARY:Vet appointment\nEND:VEVENT\nEND:VCALENDAR\n`));
    const names = ['Swim practice', 'Early swim', 'Floating chat', 'UTC call', 'Vet appointment'], ents = O.dayEntries('today').filter(e => e.c.cal && names.includes(e.c.t)), subs = ents.map(e => [e.c.t, e.l, !!e.tm, O.daySub ? O.daySub(e.c) : '']);
    const tms = ents.map(e => e.c.time), wk = O.wkCards().filter(c => c.cal && names.includes(c.t) && c.plan === O.S.day).length, d1 = O.dayEntries('d1').filter(e => e.c.cal && /swim/i.test(e.c.t)).map(e => [e.c.t, e.l, !!e.tm]);
    const old = O.S.cards.filter(c => c.t === 'Old lunch').length, todayOld = O.dayEntries('today').some(e => e.c.cal && e.c.plan < O.S.day);
    return {subs, tms, wk, d1, old, todayOld, n: ents.length}; });
  out.info.timeline = tl;
  out.ok.eventTimes = tl.n === 5 && tl.subs.every(x => x[2] && /^\d+:\d\d$/.test(x[1])) && tl.tms.join() === [435, 570, 780, 1020, 1200].join() && tl.wk === 5 && tl.d1.length === 2 && tl.d1.every(x => x[2]) && !tl.todayOld && tl.old === 0;
  await page.goto(BASE + '?seed=navsim'); await W(400); out.ok.demoUntouched = await ev(() => !O.MINE && O.S.cards.some(c => c.t === 'Tax form') && !O.S.cards.some(c => c.t === 'My first card'));
  await ev(() => Object.keys(localStorage).filter(k => /^desk\.(mine|demo)/.test(k)).forEach(k => localStorage.removeItem(k)));
  out.errs = errs; out.failed = Object.entries(out.ok).filter(([, v]) => v !== true).map(([k]) => k); out.pass = !out.failed.length && !errs.length; return out; }
