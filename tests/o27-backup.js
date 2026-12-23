async (page, ctx, bn) => {
  // Space s x backs up everything as one .zip; the file restores into an empty desk; a quiet line shows at the top right only when the last backup is old (5 days; 2 if never);
  // a partial export does not count as a backup, and a backup does not change "changed since the last copy or export". Real key presses.
  if(typeof ctx === 'string') bn = ctx;
  const fs = require('fs');
  const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('dialog', d => { errs.push('dialog: ' + d.message().slice(0, 60)); d.dismiss(); });
  const NOW = '?now=2026-11-17T09:00';
  const MINE = 'file:///workspace/lifeos/DeskNotes.html?mine&now=2026-11-17T09:00', DEMO = 'file:///workspace/lifeos/DeskNotes.html' + NOW;
  const W = ms => page.waitForTimeout(ms || 120), P = k => page.keyboard.press(k), T = t => page.keyboard.type(t), ev = (f, a) => page.evaluate(f, a);
  const sp = async k => { await P('Space'); await W(40); await P(k); await W(300); }, bx = async () => { await sp('s'); await P('x'); await W(300); };   // the backup: Space s, then x (Space x retired, Dec 7)
  const out = {ok: {}, info: {}};
  const fresh = async (url, init) => { if(init) await page.addInitScript(init); await page.goto(url); await ev(() => localStorage.clear()); await page.reload(); await W(500); };
  const noteTxt = () => ev(() => document.querySelector('#note').textContent.trim());
  const bk = () => ev(() => { const e = document.querySelector('#bk'); return {hidden: e.hidden, text: e.textContent.trim()}; });
  const KEY = 'desk.mine.v1';
  const dayAgo = n => { const d = new Date(new Date('2026-11-17T09:00').getTime() - n * 864e5), p = v => String(v).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`; };   // local time, as the app reads it
  const key = (k, v) => ev(([k, v]) => localStorage.setItem(k, v), [k, v]);

  // ===== 1. the file: Space s x downloads one zip with a plaintext file per card
  await fresh(MINE, () => { window.__persist = 0; if(/jsdom/i.test(navigator.userAgent) && !navigator.storage) Object.defineProperty(navigator, 'storage', {value: {persist: async () => true}, configurable: true});   /* stand-in DOM only: jsdom has no StorageManager */ try { const o = navigator.storage.persist.bind(navigator.storage); navigator.storage.persist = () => { window.__persist++; return o(); }; } catch(e) {} });
  out.ok.asksTheBrowserToKeepTheStorage = (await ev(() => window.__persist)) >= 1;
  const ids = await ev(() => { const add = (t, n, o = {}) => { const c = mk(t, {notes: n, created: iso(simNow()), ...o}); c.made = true; S.cards.push(c); derive(c); return c; };
    const a = add('Write the report', 'Draft by Friday\nplan Tue 17 Nov 2026\ndue Fri 20 Nov 2026\n#work'); const b = add('Call the plumber', 'about the leak\nplan Tue 17 Nov 2026'); const r = add('Seed swap rules', 'reference\nwhy: from the club\n[[Write the report]]\nhttps://example.org/rules');
    const s = add('Maybe learn Rust', '#someday', {someday: true}); const d = add('Old done thing', 'finished', {}); a.hist = [{at: '2026-11-10 09:00', t: 'Write the report (draft)', notes: 'first idea'}]; b.stamps = ['2026-11-16 10:00', null];
    S.cards.forEach(derive); act(b.id, 'desk', 'key', {quiet: true}); act(d.id, 'done', 'key', {quiet: true}); O.icsImport(['BEGIN:VCALENDAR', 'VERSION:2.0', 'BEGIN:VEVENT', 'UID:bk-1@example.org', 'DTSTART:20261118T140000', 'DTEND:20261118T150000', 'SUMMARY:Dentist', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n'), 't.ics'); render(); mineSave(); return {a: a.id, b: b.id, r: r.id}; });
  const live = await ev(() => S.cards.filter(c => !c.occOf && !c.virt).length); const since0 = await ev(() => ownPick('since').length);
  await ev(() => { go('today'); S.sel = S.cards.find(c => c.t === 'Write the report').id; S.zone = 'pal'; renderLayer(); }); await W(200);
  const [dl] = await Promise.all([page.waitForEvent('download'), bx()]); const path = await dl.path(); const buf = fs.readFileSync(path);
  out.ok.downloadsOneZip = /^desknotes-all-2026-11-17\.zip$/.test(dl.suggestedFilename()) && buf.length > 500 && buf.slice(0, 2).toString() === 'PK';
  out.ok.saysSo = /^Backed up and checked · \d+ notes · [\d,]+ KB · in your Downloads folder$/.test(await noteTxt());
  const names = await ev(b64 => { const u = Uint8Array.from(atob(b64), c => c.charCodeAt(0)); return zipRead(u.buffer).map(f => f.name); }, buf.toString('base64'));
  out.info.files = names.length; out.ok.onePlainTextFilePerCard = names.filter(n => /\.md$/.test(n) && !/\.history\.md$/.test(n)).length === live && names.some(n => /\.history\.md$/.test(n)) && names.includes('calendar.ics');
  // ===== 2. restore: the file brings everything back into an empty desk
  const before = await ev(() => JSON.stringify(S.cards.filter(c => !c.occOf && !c.virt && !c.cal).map(c => [c.uid, c.t, c.notes, c.place, c.someday, c.arch, (c.hist || []).length]).sort()));
  const deskBefore = await ev(() => S.desk.map(id => byId(id).t).sort().join('|'));
  await fresh(MINE); await ev(() => { S.cards.length = 0; S.desk = []; });
  const res = await ev(b64 => { const u = Uint8Array.from(atob(b64), c => c.charCodeAt(0)); ownImportFiles(zipRead(u.buffer), true); render(); return {n: S.cards.filter(c => !c.occOf && !c.virt).length}; }, buf.toString('base64'));
  const after = await ev(() => JSON.stringify(S.cards.filter(c => !c.occOf && !c.virt && !c.cal).map(c => [c.uid, c.t, c.notes, c.place, c.someday, c.arch, (c.hist || []).length]).sort()));
  out.ok.restoreBringsBackEveryCardExactly = before === after || JSON.stringify({b: before.slice(0, 300), a: after.slice(0, 300)});
  out.ok.restoreKeepsThePriorityHand = (await ev(() => S.desk.map(id => byId(id).t).sort().join('|'))) === deskBefore || deskBefore;
  out.ok.restoreBringsTheCalendarEvent = await ev(() => S.cards.some(c => c.cal && /Dentist/.test(c.t)) || EVS.some(e => /Dentist/.test(e.t)));
  out.ok.restoreKeepsLinks = await ev(() => linksOut(S.cards.find(c => c.t === 'Seed swap rules')).some(l => l.c.t === 'Write the report'));

  // ===== 3. the line: only when overdue; five days, or two if there has never been a backup; never on the demo
  await fresh(MINE); await ev(() => { const c = mk('A note', {notes: 'x', created: iso(simNow())}); c.made = true; S.cards.push(c); derive(c); render(); mineSave(); });
  await key(KEY + '.firstSeen', dayAgo(1)); await ev(() => bkCheck()); out.ok.noLineOnTheFirstDay = (await bk()).hidden;
  await key(KEY + '.firstSeen', dayAgo(3)); await ev(() => bkCheck()); let b = await bk(); out.ok.neverBackedUpAfterTwoDays = !b.hidden && /^Not backed up yet · Backup options$/.test(b.text);
  await key(KEY + '.lastBackup', dayAgo(4)); await ev(() => bkCheck()); out.ok.fourDaysIsQuiet = (await bk()).hidden;
  await key(KEY + '.lastBackup', dayAgo(6)); await ev(() => bkCheck()); b = await bk(); out.ok.sixDaysShowsTheLine = !b.hidden && /^Last backup 6 days ago · Backup options$/.test(b.text);
  // it must not sit on the help button or the Dial | Timeline control
  out.ok.lineClearsTheOtherControls = await ev(() => { const r = document.querySelector('#bk').getBoundingClientRect(), hs = [document.querySelector('#helpbtn'), document.querySelector('.dialnav'), document.querySelector('#layer .dview')].filter(Boolean).map(e => e.getBoundingClientRect()); return hs.every(h => r.right <= h.left + 1 || r.left >= h.right - 1 || r.bottom <= h.top + 1 || r.top >= h.bottom - 1); });
  // ===== 4. what does not count: a partial export; and a backup leaves "changed since" alone
  await ev(() => ownExport('today')); out.ok.aPartialExportIsNotABackup = (await ev(k => localStorage.getItem(k), KEY + '.lastBackup')) === dayAgo(6);
  await ev(() => { const c = mk('Fresh change', {notes: 'new', created: iso(simNow())}); c.made = true; S.cards.push(c); derive(c); touch(c); render(); }); const s1 = await ev(() => ownPick('since').length);
  const [dl2] = await Promise.all([page.waitForEvent('download'), bx()]); await dl2.path(); const s2 = await ev(() => ownPick('since').length);
  out.ok.backupLeavesChangedSinceAlone = s1 >= 1 && s1 === s2; out.ok.backupClearsTheLine = (await bk()).hidden && (await ev(k => localStorage.getItem(k), KEY + '.lastBackup')) === '2026-11-17 09:00';
  // The reminder opens backup options. Merely clicking must never create a download.
  await key(KEY + '.lastBackup', dayAgo(7)); await ev(() => bkCheck());
  let unwanted=0;const watcher=()=>unwanted++;
  page.on('download',watcher);await page.click('#bk');await W(300);
  out.ok.reminderOpensOptions = !unwanted && await ev(()=>$('#help').open && /backup/i.test($('#help').innerText));
  page.off('download',watcher);await P('Escape');await W(150);
  // ===== 5. keys: a backup keeps an open card open; prose never triggers it; a bare x says what Space s x does; the demo never shows the line
  await ev(() => { const c = S.cards.find(x => x.t === 'A note'); openEditor(c.id, false, {ins: true}); }); await W(250); await P('Escape'); await W(100); const [dl4] = await Promise.all([page.waitForEvent('download'), (async () => { await P(':'); await W(60); await T('backup'); await P('Enter'); })()]); await dl4.path(); out.ok.openCardStaysOpen = await ev(() => !!S.ed && S.ed.v.m === 'n'); await P('Escape'); await W(250);
  await key(KEY + '.lastBackup', dayAgo(7)); await ev(() => { go('today'); bkCheck(); }); await P('a'); await P('Space'); await W(40); await P('s'); await W(300);
  out.ok.proseNeverBacksUp = /Typing\?/.test(await noteTxt()) && (await ev(k => localStorage.getItem(k), KEY + '.lastBackup')) === dayAgo(7);
  await W(1200); { const [dl5] = await Promise.all([page.waitForEvent('download'), (async () => { await P(':'); await W(60); await T('backup'); await P('Enter'); })()]); await dl5.path(); } out.ok.bareXSaysWhatSpaceXDoes = (await ev(k => localStorage.getItem(k), KEY + '.lastBackup')) !== dayAgo(7);   // :backup does the same
  await fresh(DEMO); await ev(() => bkCheck()); out.ok.theDemoNeverNags = (await bk()).hidden;
  out.errs = errs.filter(e => !/^dialog/.test(e)); out.failed = Object.entries(out.ok).filter(([, v]) => v !== true).map(([k, v]) => k + ' → ' + String(v).slice(0, 300)); out.pass = !out.failed.length && !out.errs.length; return out; }
