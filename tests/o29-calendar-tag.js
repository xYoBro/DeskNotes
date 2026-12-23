async (page, ctx, bn) => {
  // Every card that came from a calendar (.ics) file carries the tag #calendar: one-off and repeating events, new and already there. It is worked out like #reference
  // (after the card's own tags, so its first tag stays its home; not written into its notes), so it shows in the drawer and in search, and survives an export and a restore.
  if(typeof ctx === 'string') bn = ctx;
  const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('dialog', d => { errs.push('dialog: ' + d.message().slice(0, 60)); d.dismiss(); });
  const URL = 'file:///workspace/lifeos/DeskNotes.html?mine&now=2026-11-17T09:00';
  const W = ms => page.waitForTimeout(ms || 120), ev = (f, a) => page.evaluate(f, a);
  const out = {ok: {}, info: {}};
  await page.goto(URL); await ev(() => localStorage.clear()); await page.reload(); await W(450);
  const ICS = ['BEGIN:VCALENDAR', 'VERSION:2.0',
    'BEGIN:VEVENT', 'UID:one@example.org', 'DTSTART:20261118T140000', 'DTEND:20261118T150000', 'SUMMARY:Dentist', 'END:VEVENT',
    'BEGIN:VEVENT', 'UID:rep@example.org', 'DTSTART:20261118T090000', 'DTEND:20261118T093000', 'RRULE:FREQ=DAILY', 'SUMMARY:Stand-up', 'END:VEVENT',
    'BEGIN:VEVENT', 'UID:all@example.org', 'DTSTART;VALUE=DATE:20261119', 'DTEND;VALUE=DATE:20261120', 'SUMMARY:Family day', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  await ev(t => { O.icsImport(t, 'test.ics'); }, ICS); await W(300);
  const cards = await ev(() => S.cards.filter(c => c.cal).map(c => ({t: c.t, virt: !!c.virt, tags: c.tags.slice(), notes: c.notes})));
  out.info.n = cards.length; out.info.virtual = cards.filter(c => c.virt).length;
  out.ok.everyEventHasTheTag = cards.length >= 3 && cards.every(c => c.tags.includes('calendar'));
  out.ok.repeatingOccurrencesToo = cards.filter(c => c.virt).length >= 1 && cards.filter(c => c.virt).every(c => c.tags.includes('calendar'));
  out.ok.itIsNotWrittenIntoTheNotes = cards.every(c => !/#calendar/.test(c.notes) && c.notes === '');
  // an event with its own tag keeps that tag as its home
  await ev(() => { const c = S.cards.find(x => x.t === 'Dentist'); setNotes(c, '#health\nbring the form'); derive(c); touch(c); });
  const d = await ev(() => { const c = S.cards.find(x => x.t === 'Dentist'); return {tags: c.tags.slice(), home: c.tags[0]}; }); out.ok.itsOwnTagStaysFirst = d.home === 'health' && d.tags.includes('calendar');
  // the drawer lists #calendar and search finds it
  const dm = await ev(() => { const m = drawerModel(); return {n: (m.by.get('calendar') || []).length, tags: [...m.by.keys()]}; }); out.ok.drawerHasTheTag = dm.n >= 2; out.info.drawer = dm;
  out.ok.searchFindsIt = await ev(() => drawerFind('calendar').some(r => r.kind === 'tag' && r.tag === 'calendar'));
  // export and restore: the card file has no #calendar (it is derived), the restored event has it again
  const files = await ev(() => ownFiles('all').fs.filter(f => /\.md$/.test(f.name) && !/\.history\.md$/.test(f.name)).map(f => f.text));
  out.ok.fileHoldsNoCalendarTag = files.every(t => !/#calendar/.test(t)); out.ok.fileHasTheCalendarField = files.some(t => /^calendar:/m.test(t));
  const b64 = await ev(async () => { const b = zipMake(ownFiles('all').fs), u = new Uint8Array(await b.arrayBuffer()); let s = ''; u.forEach(x => s += String.fromCharCode(x)); return btoa(s); });
  await page.goto(URL); await ev(() => localStorage.clear()); await page.reload(); await W(450);
  await ev(b => { const u = Uint8Array.from(atob(b), c => c.charCodeAt(0)); ownImportFiles(zipRead(u.buffer), true); render(); }, b64);
  out.ok.restoredEventsHaveItAgain = await ev(() => { const cs = S.cards.filter(c => c.cal); return cs.length >= 2 && cs.every(c => c.tags.includes('calendar')); });
  // a plain card never gets it
  await ev(() => { const c = mk('Plain note', {notes: '#home', created: iso(simNow())}); c.made = true; S.cards.push(c); derive(c); }); out.ok.plainCardsDoNot = await ev(() => !S.cards.find(c => c.t === 'Plain note').tags.includes('calendar'));
  out.errs = errs.filter(e => !/^dialog/.test(e)); out.failed = Object.entries(out.ok).filter(([, v]) => v !== true).map(([k, v]) => k + ' → ' + String(v).slice(0, 300)); out.pass = !out.failed.length && !out.errs.length; return out; }
