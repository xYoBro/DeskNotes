async (page, ctx, bn) => {
  // Queue item 5 (HANDOFF-CLAUDE, Nov 21): a new day refreshes the desk, and an all-day event that covers several days shows on each of them, as one band across the week. Fictional data only.
  if(typeof ctx === 'string') bn = ctx;
  const browser = ctx.browser ? ctx.browser() : page.context().browser(), errs = [], out = {ok: {}, info: {}};
  const BASE = 'file:///workspace/lifeos/DeskNotes.html';
  const fresh = async (t) => { const c = await browser.newContext({viewport: {width: 1512, height: 982}}); const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.dismiss()); await p.clock.install({time: new Date(t)}); return {c, p}; };
  const W = (p, ms) => p.waitForTimeout(ms || 80);
  // ===== 1. midnight: Tomorrow's card is on Today after the date changes, with one line saying so
  { const {c, p} = await fresh('2026-11-16T23:57:00'); await p.goto(BASE + '?mine'); await p.evaluate(() => localStorage.clear()); await p.reload(); await W(p, 400);
    out.info.before = await p.evaluate(() => dname(0));
    await p.evaluate(() => { const a = mk('Water the fictional plants', {created: iso(simNow())}); a.made = true; derive(a); S.cards.push(a); writePlan(a, 'plan', 1, null); const b = mk('Fictional thing for today', {created: iso(simNow())}); b.made = true; derive(b); S.cards.push(b); writePlan(b, 'plan', 0, null); mineSave(); render(); });
    // a card open at midnight: nothing reloads under it
    await p.evaluate(() => { const c = S.cards.find(x => x.t === 'Fictional thing for today'); S.sel = c.id; render(); openEditor(c.id, false, {ins: true}); }); await W(p, 200); out.info.edOpen = await p.evaluate(() => !!S.ed);
    await p.clock.runFor(4 * 60 * 1000); await W(p, 300);
    out.ok.waitsWhileACardIsOpen = await p.evaluate(() => !!S.ed && dname(0) === 'Mon 16 Nov');
    const nav = p.waitForEvent('load', {timeout: 8000}).catch(() => null); await p.evaluate(() => closeEditor()); await W(p, 100);
    // each other open moment also holds the reload (checked directly, so nothing half-open is left to render)
    out.info.holds = await p.evaluate(() => [['ask', {kind: 'x'}], ['tc', {}], ['lp', {}], ['band', {ids: [], q: '', res: [], i: 0}], ['mode', 'review']].map(([k, v]) => { const was = S[k]; S[k] = v; let r; try{ r = dayWatch(); }catch(_){ r = 'err'; } S[k] = was; return r; }));
    out.ok.waitsWhileAskTimeCursorMBoxOrReviewAreOpen = out.info.holds.every(r => r === false);
    await p.clock.runFor(61 * 1000); await nav; await W(p, 300);
    const a = await p.evaluate(() => ({today: dname(0), day: S.day, note: document.querySelector('#note').textContent, plants: (S.cards.find(x => x.t === 'Water the fictional plants') || {}).plan, old: (S.cards.find(x => x.t === 'Fictional thing for today') || {}).plan}));
    out.info.after = a; out.ok.todayIsTheNewDate = a.today === 'Tue 17 Nov' && a.day === 0;
    out.ok.tomorrowsCardIsNowToday = a.plants === 0; out.ok.yesterdaysCardKeepsItsDay = a.old === -1; out.ok.oneLineSaysSo = /A new day: Today is Tue 17 Nov/.test(a.note);
    await c.close(); }
  // ===== 2. ?now pins the date: no reload
  { const {c, p} = await fresh('2026-11-16T23:57:00'); await p.goto(BASE + '?seed=navsim&now=2026-11-16T23:57'); await W(p, 400); let loads = 0; p.on('load', () => loads++);
    await p.clock.runFor(5 * 60 * 1000); await W(p, 200); out.ok.pinnedDateNeverReloads = loads === 0 && await p.evaluate(() => dname(0) === 'Mon 16 Nov'); await c.close(); }
  // ===== 3. an all-day event over three days: on each day, and one band in the week
  { const {c, p} = await fresh('2026-11-16T08:00:00'); await p.goto(BASE + '?seed=navsim&now=2026-11-16T08:00'); await W(p, 400);
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'BEGIN:VEVENT', 'UID:o37-trip@fictional', 'DTSTART;VALUE=DATE:20261116', 'DTEND;VALUE=DATE:20261119', 'SUMMARY:Fictional conference', 'END:VEVENT', 'BEGIN:VEVENT', 'UID:o37-one@fictional', 'DTSTART;VALUE=DATE:20261117', 'DTEND;VALUE=DATE:20261118', 'SUMMARY:Fictional holiday', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    await p.evaluate(t => O.icsImport(t, 'fictional.ics'), ics); await W(p, 200);
    const cov = await p.evaluate(() => [0, 1, 2, 3].map(d => CALALL(d).map(c => c.t)));
    out.info.cov = cov; out.ok.multiDayOnTheDaysAfter = !cov[0].includes('Fictional conference') && [1, 2].every(d => cov[d].includes('Fictional conference')) && !cov[3].includes('Fictional conference');   // day 0 holds the card itself
    out.ok.oneDayEventIsJustItsCard = cov.every(x => !x.includes('Fictional holiday')) && await p.evaluate(() => S.cards.filter(c => c.t === 'Fictional holiday' && c.plan === 1).length === 1);
    out.ok.cardOnFirstDayOnce = await p.evaluate(() => S.cards.filter(c => c.t === 'Fictional conference').length === 1 && S.cards.find(c => c.t === 'Fictional conference').plan === 0);
    await p.evaluate(() => { go('d1'); render(); }); await W(p, 300); out.ok.dayLabelSaysWhichDay = await p.evaluate(() => /All day · Fictional conference · day 2 of 3/.test(document.body.innerText)); if(!out.ok.dayLabelSaysWhichDay) out.info.d1 = await p.evaluate(() => (document.body.innerText.match(/All day[^\n]*/g) || []).join(' | '));
    await p.evaluate(() => { go('today'); render(); openWeek(); }); await W(p, 300);
    const wk = await p.evaluate(() => [...document.querySelectorAll('.wkev.all')].map(e => ({t: e.textContent, w: e.getBoundingClientRect().width, cls: e.className})));
    out.info.week = wk; const conf = wk.filter(x => /Fictional conference/.test(x.t)), hol = wk.filter(x => /Fictional holiday/.test(x.t));
    const cw = await p.evaluate(() => WK_CW); out.ok.weekShowsOneBandAcrossThreeDays = conf.length === 1 && conf[0].w > cw * 2.8 && hol.length === 0;
    if(process.env.O37_SHOTS){ await p.screenshot({path: process.env.O37_SHOTS + '/week-' + bn + '.png'}); await p.evaluate(() => { go('d1'); render(); }); await W(p, 300); await p.screenshot({path: process.env.O37_SHOTS + '/d1-' + bn + '.png'}); }
    await c.close(); }
  // ===== 4. an all-day event already under way at import gets its card; marking it done keeps its later days (labelled done); tossing removes them
  { const {c, p} = await fresh('2026-11-17T08:00:00'); await p.goto(BASE + '?seed=navsim&now=2026-11-17T08:00'); await W(p, 400);
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'BEGIN:VEVENT', 'UID:o37-under@fictional', 'DTSTART;VALUE=DATE:20261116', 'DTEND;VALUE=DATE:20261119', 'SUMMARY:Fictional retreat', 'END:VEVENT', 'BEGIN:VEVENT', 'UID:o37-over@fictional', 'DTSTART;VALUE=DATE:20261114', 'DTEND;VALUE=DATE:20261116', 'SUMMARY:Fictional fair', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    await p.evaluate(t => O.icsImport(t, 'fictional.ics'), ics); await W(p, 200);
    const u = await p.evaluate(() => ({cards: S.cards.filter(c => c.t === 'Fictional retreat').map(c => c.plan), over: S.cards.filter(c => c.t === 'Fictional fair').length, labs: calLabs(S.day, false)}));
    out.info.underWay = u; out.ok.underWayGetsItsCard = u.cards.length === 1 && u.cards[0] === -1 && u.over === 0 && u.labs.includes('All day · Fictional retreat · day 2 of 3');
    const d = await p.evaluate(() => { const c = S.cards.find(x => x.t === 'Fictional retreat'); act(c.id, 'done'); render(); return {labs: calLabs(S.day, false), d1: calLabs(S.day + 1, false)}; });
    out.info.done = d; out.ok.doneKeepsItsLaterDays = d.labs.includes('All day · Fictional retreat · day 2 of 3 · done') && d.d1.includes('All day · Fictional retreat · day 3 of 3 · done');
    const t = await p.evaluate(() => { const c = S.cards.find(x => x.t === 'Fictional retreat'); c.place = 'drawer'; c.arch = null; act(c.id, 'toss'); return calLabs(S.day, false); });   // back to live, then tossed the way a person tosses it
    out.ok.tossedHasNoLaterDays = !t.some(x => /Fictional retreat/.test(x));
    await c.close(); }
  // ===== 5. a real new day with no pinned date (?newdayin, test only): a capture just before it is in the notes folder before the reload (Chromium with #36), and in the desk after it
  const MOCK = () => { // an in-memory folder: path -> {d: text | {b: base64}, m: lastModified}
    const st = window.__fsStore = {f: {}, dirs: new Set(['']), m: 1};
    const join = (a, b) => a ? a + '/' + b : b, nf = () => Object.assign(new Error('not found'), {name: 'NotFoundError'});
    class F { constructor(p, n){ this.kind = 'file'; this.name = n; this.p = p; } async getFile(){ const e = st.f[this.p]; if(!e) throw nf(); const d = typeof e.d === 'string' ? e.d : Uint8Array.from(atob(e.d.b), c => c.charCodeAt(0)); return new File([d], this.name, {lastModified: e.m}); }
      async createWritable(){ let buf = ''; const p = this.p; return {write: async x => { buf = x; }, close: async () => { let d = buf; if(typeof d !== 'string'){ const u = new Uint8Array(d.buffer ? d.buffer : d); let s = ''; u.forEach(c => s += String.fromCharCode(c)); d = {b: btoa(s)}; } st.f[p] = {d, m: ++st.m}; }}; } }
    class D { constructor(p, n){ this.kind = 'directory'; this.name = n; this.p = p; }
      async getDirectoryHandle(n, o){ const p = join(this.p, n); if(!st.dirs.has(p)){ if(!(o && o.create)) throw nf(); st.dirs.add(p); } return new D(p, n); }
      async getFileHandle(n, o){ const p = join(this.p, n); if(!st.f[p]){ if(!(o && o.create)) throw nf(); st.f[p] = {d: '', m: ++st.m}; } return new F(p, n); }
      async removeEntry(n){ const p = join(this.p, n); if(!st.f[p]) throw nf(); delete st.f[p]; }
      async *entries(){ const pre = this.p ? this.p + '/' : '', seen = new Set(); for(const k of Object.keys(st.f)) if(k.startsWith(pre)){ const r = k.slice(pre.length); if(!r.includes('/')) yield [r, new F(k, r)]; else { const dn = r.split('/')[0]; if(!seen.has(dn)){ seen.add(dn); yield [dn, new D(pre + dn, dn)]; } } }
        for(const dd of st.dirs) if(dd.startsWith(pre) && dd !== this.p && !dd.slice(pre.length).includes('/') && !seen.has(dd.slice(pre.length))){ seen.add(dd.slice(pre.length)); yield [dd.slice(pre.length), new D(dd, dd.slice(pre.length))]; } }
      async queryPermission(){ return 'granted'; } async requestPermission(){ return 'granted'; } }
    window.showDirectoryPicker = async () => new D('', 'DeskNotes');
    addEventListener('pagehide', () => { try{ localStorage.setItem('__fsTest', JSON.stringify(st.f)); }catch(_){} });   // the folder as it stood when the page left, for the test to read after the reload
    window.__fsDump = () => ({f: st.f, dirs: [...st.dirs]}); window.__fsLoad = x => { st.f = JSON.parse(JSON.stringify(x.f)); st.dirs = new Set(x.dirs); st.m = Math.max(st.m, ...Object.values(st.f).map(e => e.m), 1) + 1; }; };
  { const folder = bn === 'chromium'; const c = await browser.newContext({viewport: {width: 1512, height: 982}}); if(folder) await c.addInitScript(MOCK); const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.dismiss());
    await p.goto(BASE + '?mine&newdayin=3'); await W(p, 300); const hasFolder = await p.evaluate(() => typeof fsBeforeReload === 'function' && typeof FSOK !== 'undefined' && FSOK);
    if(folder && hasFolder){ await p.evaluate(() => fsPick()); await W(p, 300); }
    await p.keyboard.press('Control+k'); await W(p, 120); await p.keyboard.type('Fictional late capture'); await p.keyboard.press('Enter'); await W(p, 100);
    const pre = await p.evaluate(() => { const k = typeof FS !== 'undefined' && FS.dir ? Object.keys(window.__fsStore.f).some(k => /fictional-late-capture\.md$/.test(k)) : null; if(typeof fsT !== 'undefined') clearTimeout(fsT); return {inFolderAlready: k}; });   // stop the usual 2 s write: only the pre-reload write can put it there
    const nav = await p.waitForEvent('load', {timeout: 15000}).then(() => true).catch(() => false); await W(p, 400);
    const after = await p.evaluate(() => ({note: document.querySelector('#note').textContent, card: liveCards().some(c => c.t === 'Fictional late capture'), folder: (() => { try{ const f = JSON.parse(localStorage.getItem('__fsTest') || '{}'), k = Object.keys(f).find(k => /^notes\/\d{4}-\d{2}\/[^/]+-fictional-late-capture\.md$/.test(k)); return k ? {k, text: typeof f[k].d === 'string' ? f[k].d : ''} : null; }catch(_){ return null; } })()}));
    out.info.newday = {hasFolder, pre, nav, after};
    out.ok.realNewDayReloadsAndSaysSo = nav && /A new day: Today is/.test(after.note) && after.card;
    if(folder && hasFolder) out.ok.captureIsInTheFolderBeforeTheReload = pre.inFolderAlready === false && !!after.folder && /Fictional late capture/.test(after.folder.text);
    await c.close(); }
  out.errs = errs; out.failed = Object.entries(out.ok).filter(([, v]) => v !== true).map(([k, v]) => k + ' → ' + String(v).slice(0, 200)); out.pass = !out.failed.length && !errs.length; return out; }
