async (page, ctx, bn) => {
  // End-to-end check for the Nov 22 stack (#36 notes folder, #37 @ times, #38 new day, #39 import wording, #40 week in View, #42 folder before reload), run on integration/e2e-nov22 only.
  // It walks INFERRED_INTENT.md section 8, checks 1-7, on fresh fictional desks (?mine in new browser contexts, so no real notes are ever opened). Check 8 (what the owner must try himself) is a list in the PR, not a test.
  // Chromium gets the folder (a mock of the File System Access API in a folder named DeskNotes-test); WebKit is the Safari path: no folder writing, zips only.
  if(typeof ctx === 'string') bn = ctx;
  const fsn = require('fs'), cp = require('child_process'), ROOT = require('path').dirname('/workspace/lifeos/DeskNotes.html'), SHOTS = '/workspace/review-scratch/e2e';
  const URL = 'file://' + ROOT + '/DeskNotes.html?mine&now=2026-11-17T09:00';
  const browser = ctx.browser(), errs = [], out = {ok: {}, info: {}}, W = (p, ms) => p.waitForTimeout(ms || 60);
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
    window.showDirectoryPicker = async () => new D('', 'DeskNotes-test');
    window.__fsDump = () => ({f: st.f, dirs: [...st.dirs]}); window.__fsLoad = x => { st.f = JSON.parse(JSON.stringify(x.f)); st.dirs = new Set(x.dirs); st.m = Math.max(st.m, ...Object.values(st.f).map(e => e.m), 1) + 1; }; };
  const open = async (name, mock) => { const c = await browser.newContext({viewport: {width: 1512, height: 982}}); if(mock) await c.addInitScript(MOCK); const p = await c.newPage(); p.on('pageerror', e => errs.push(name + ': ' + e.message)); p.on('dialog', d => d.dismiss());
    await p.goto(URL); await p.evaluate(() => localStorage.clear()); await p.reload(); await W(p, 400); await p.evaluate(n => { const me = deskMe(); me.name = n; localStorage.setItem(MEKEY, JSON.stringify(me)); }, name); return {name, c, p}; };
  const shot = (d, n) => d.p.screenshot({path: SHOTS + '/' + n + '-' + bn + '.png'});
  const note = d => d.p.evaluate(() => document.querySelector('#note').textContent);
  // Every step a person does goes through the real page: keys (⌘K capture, / to find, m2 m4 m0 to move, ↵ to open, vim keys to type, gf, Space s s to send, :sendall, Space s f for the folder, ? for help),
  // the View button for the week, and real drop events (a File in a DataTransfer) for every .zip and .ics. page.evaluate only reads state, steps the test clock, and copies the mock folder between devices (standing in for iCloud).
  const card = (d, t) => d.p.evaluate(t => { const c = liveCards().find(x => x.t === t); return c && {id: c.id, uid: c.uid, t: c.t, plan: c.plan, time: c.time, end: c.end, place: c.place, tags: c.tags, notes: c.notes.trim(), day: S.day}; }, t);
  const K = (d, ...ks) => ks.reduce((q, k) => q.then(() => d.p.keyboard.press(k)).then(() => W(d.p, 40)), Promise.resolve());
  const home = async d => { for(let i = 0; i < 4; i++){ const busy = await d.p.evaluate(() => !!(S.ed || S.ask || S.cmd || S.syncp || (S.find && S.find.on) || S.mode === 'drawer' || S.mode === 'week' || document.querySelector('#help.on'))); if(!busy) break; await K(d, 'Escape'); await W(d.p, 120); } await K(d, 'Space', '1'); await W(d.p, 200); };
  const pick = async (d, t) => { await home(d); await K(d, 'Space', 'Space'); await d.p.keyboard.type(t); await K(d, 'Enter'); await W(d.p, 150);   // Space Space finds (Dec 6, 76d8d24: / on a board searches only what is on screen), ↵ selects the first hit; j steps down until the selected card is the one asked for
    for(let i = 0; i < 6; i++){ const s = await d.p.evaluate(() => S.sel && byId(S.sel) && byId(S.sel).t); if(s === t) return true; await K(d, 'j'); await W(d.p, 80); } return false; };
  const openCard = async (d, t) => { const ok = await pick(d, t); await K(d, 'i');   // i opens it typing (↵ opens it in Normal)
    await W(d.p, 250); return ok && await d.p.evaluate(t => !!S.ed && byId(S.ed.id).t === t, t); };
  const closeCard = async d => { await K(d, 'Escape', 'Escape'); await W(d.p, 200); await home(d); };
  const appendLine = async (d, t, line) => { const ok = await openCard(d, t); await K(d, 'Escape', 'G', 'o'); await d.p.keyboard.type(line); await closeCard(d); return ok; };   // Normal, last line, o, type, Esc Esc
  const send = async (d, full) => { const dl = d.p.waitForEvent('download', {timeout: 15000}); await home(d);
    if(full){ await K(d, ':'); await d.p.keyboard.type('sendall'); await K(d, 'Enter'); } else await K(d, 'Space', 's', 's');
    const f = await dl; return fsn.readFileSync(await f.path()).toString('base64'); };
  const drop = async (d, name, b64, type) => { const before = await d.p.evaluate(() => document.querySelector('#note').textContent + '|' + Date.now());
    await d.p.evaluate(([n, b, t]) => { const u = Uint8Array.from(atob(b), c => c.charCodeAt(0)), dt = new DataTransfer(); dt.items.add(new File([u], n, {type: t}));
      document.querySelector('#stage').dispatchEvent(new DragEvent('drop', {dataTransfer: dt, bubbles: true, cancelable: true})); }, [name, b64, type]);
    await W(d.p, 900); return d.p.evaluate(() => document.querySelector('#note').textContent); };
  const recv = (d, b64) => drop(d, 'desknotes-desk-fictional.zip', b64, 'application/zip');
  const FOLDER = bn === 'chromium';
  const A = await open('Laptop', FOLDER), P = k => A.p.keyboard.press(k), T = t => A.p.keyboard.type(t);

  // ===== 1. Capture: Ctrl-K "Call dentist @930 45m" lands on Today's pile and dial at 9:30-10:15; "Price 1000-1200" stays text; one u undoes
  const cap = async t => { await P('Control+k'); await W(A.p, 120); await T(t); await P('Enter'); await W(A.p, 250); };
  await cap('Call dentist @930 45m'); const c1 = await card(A, 'Call dentist');
  const onDial = await A.p.evaluate(() => O.blocks().some(b => b.t === 570 && b.end === 615 && b.cards.some(c => c.t === 'Call dentist')));
  await home(A); await shot(A, '1-capture-dial');
  await cap('Price 1000-1200'); const c2 = await card(A, 'Price 1000-1200');
  await P('u'); await W(A.p, 200); const undone = !(await card(A, 'Price 1000-1200')) && !!(await card(A, 'Call dentist'));
  out.ok.c1_capture = !!c1 && c1.plan === c1.day && c1.time === 570 && c1.end === 615 && onDial && !!c2 && c2.time === null && undone; out.info.c1 = {c1, onDial, c2, undone};

  // ===== 2. Plan: m2 moves to Tomorrow, m4 to 3 days out; the week opens from View; m0 on a 4th card asks which Priority card leaves, so Priority still holds 3
  const pk1 = await pick(A, 'Call dentist'); await K(A, 'm', '2'); await W(A.p, 200); const d1 = (await card(A, 'Call dentist')).plan - (await card(A, 'Call dentist')).day;
  const pk2 = await pick(A, 'Call dentist'); await K(A, 'm', '4'); await W(A.p, 200); const d3 = (await card(A, 'Call dentist')).plan - (await card(A, 'Call dentist')).day;
  const pk3 = await pick(A, 'Call dentist'); await K(A, 'm'); await W(A.p, 120); await A.p.keyboard.type('+3 @930 45m'); await K(A, 'Enter'); await W(A.p, 250);   // a move to a place drops the time; since Dec 6 (76d8d24, one grammar) m and a phrase gives a day and a time: +3 @930 45m, ↵ (m c, the week grid, is gone: c just starts the phrase)
  const tmc = await card(A, 'Call dentist'), tm = tmc.time, tmd = tmc.plan - tmc.day, tme = tmc.end;
  const ps = ['Fictional p1', 'Fictional p2', 'Fictional p3', 'Fictional p4']; for(const t of ps) await cap(t);
  let asked = false; for(const t of ps){ await pick(A, t); await K(A, 'm', '0'); await W(A.p, 200); if(await A.p.evaluate(() => S.ask && S.ask.kind === 'swap')){ asked = true; await K(A, 'Enter'); await W(A.p, 200); } }
  const pl = await A.p.evaluate(() => ({desk: S.desk.length, max: HAND_MAX})); pl.d1 = d1; pl.d3 = d3; pl.picked = pk1 && pk2 && pk3; pl.time = tm; pl.timeDay = tmd; pl.end = tme; pl.asked = asked;
  await home(A); await A.p.click('#layer .dview [data-dview="week"]'); await W(A.p, 300);
  const wk = await A.p.evaluate(() => ({mode: S.mode, has: /Call dentist/.test(document.querySelector('#layer').textContent), dentist: (c => c && {plan: c.plan - S.day, time: c.time})(liveCards().find(x => x.t === 'Call dentist'))}));
  await shot(A, '2-week-from-view'); await home(A);
  out.ok.c2_plan = pl.picked && pl.time === 570 && pl.end === 615 && pl.timeDay === 3 && pl.d1 === 1 && pl.d3 === 3 && pl.asked && pl.desk === 3 && pl.max === 3 && wk.mode === 'week' && wk.has; out.info.c2 = {pl, wk};

  // ===== 3. Note: captured, opened with ↵, typed in vim; title larger than the notes; gf on the [[link]] opens it; a version is kept
  await cap('Fictional seed shelf'); await cap('Fictional garden plan');
  const o1 = await openCard(A, 'Fictional seed shelf'); await A.p.keyboard.type('Extras go to the swap.'); await closeCard(A);
  const o2 = await openCard(A, 'Fictional garden plan'); await A.p.keyboard.type('Beds by the fence first.'); await K(A, 'Enter'); await A.p.keyboard.type('Check [['); await W(A.p, 200); await A.p.keyboard.type('Fictional seed'); await W(A.p, 250); await K(A, 'Enter'); await W(A.p, 150); await A.p.keyboard.type(' for what we have');   // [[ opens the link slip; ↵ picks the card
  const fsz = await A.p.evaluate(() => ({t: parseFloat(getComputedStyle(document.querySelector('#ed-title')).fontSize), n: parseFloat(getComputedStyle(document.querySelector('#ed-notes')).fontSize)}));
  await shot(A, '3-note-open');
  await K(A, 'Escape', '0', 'f', '[', 'l', 'l', 'g', 'f'); await W(A.p, 300);   // Normal; start of the link line; onto the link; gf
  const gf = await A.p.evaluate(() => S.ed && byId(S.ed.id).t); await closeCard(A);
  const garden = (await card(A, 'Fictional garden plan')) || {};
  await A.p.evaluate(() => { const c = liveCards().find(x => x.t === 'Fictional garden plan'); if(c.vsnap) c.vsnap.at = iso(new Date(simNow().getTime() - 11 * 60000)); });   // test clock: step past the 10-minute version gap
  await appendLine(A, 'Fictional garden plan', 'Add the bean poles');
  const ver = await A.p.evaluate(() => (liveCards().find(x => x.t === 'Fictional garden plan').hist || []).length);
  out.ok.c3_note = o1 && o2 && /\[\[Fictional seed shelf\]\]/.test(garden.notes || '') && fsz.t > fsz.n && gf === 'Fictional seed shelf' && ver >= 1; out.info.c3 = {o1, o2, fsz, gf, ver, notes: garden.notes, versionNote: 'the 10-minute version gap is stepped over by back-dating the last snapshot'};

  // ===== 4. Folder: Space s f picks DeskNotes-test; a typed change lands as notes/<month made>/<uid>-<slug>.md within about 3 s (Chromium; Safari cannot write folders)
  let Win = null;
  if(FOLDER){ await home(A); await K(A, 'Space', 's', 'f'); await W(A.p, 400); }
  const t0 = Date.now(); await appendLine(A, 'Fictional seed shelf', 'Fictional e2e edit');   // the edit check 5 carries to the second device, in both engines
  if(FOLDER){ let hit = null;
    while(Date.now() - t0 < 6000 && !hit){ await W(A.p, 200); hit = await A.p.evaluate(() => { const st = window.__fsStore, k = Object.keys(st.f).find(k => /^notes\/\d{4}-\d{2}\/[^/]+-fictional-seed-shelf\.md$/.test(k)); return k && typeof st.f[k].d === 'string' && /Fictional e2e edit/.test(st.f[k].d) ? k : null; }); }
    const ms = Date.now() - t0, uid = (await card(A, 'Fictional seed shelf')).uid, folder = await A.p.evaluate(() => FS.name);
    out.ok.c4_folder = !!hit && ms <= 4500 && /^notes\/\d{4}-\d{2}\//.test(hit) && hit.split('/')[2].startsWith(uid + '-') && folder === 'DeskNotes-test'; out.info.c4 = {hit, ms, uid, folder, note: 'ms counts from opening the card, so it includes typing the line'}; }
  else out.info.c4 = 'skipped in WebKit: Safari has no folder writing (it reads a folder once with the picker); checked in Chromium';

  // ===== 5. Second device: through the folder (Chromium) and a change-only zip (Safari path); doubled or out-of-order zips change nothing; a bad entry never rejects the zip
  const r5 = {};
  if(FOLDER){ Win = await open('Desktop', true); const x = await A.p.evaluate(() => window.__fsDump()); await Win.p.evaluate(x => window.__fsLoad(x), x); await home(Win); await K(Win, 'Space', 's', 'f'); await W(Win.p, 500);
    r5.folder = ((await card(Win, 'Fictional seed shelf')) || {}).notes; }
  const B = await open('Phone', false);
  r5.first = await recv(B, await send(A, true)); r5.reached = ((await card(B, 'Fictional seed shelf')) || {}).notes;
  await appendLine(A, 'Fictional garden plan', 'v2 fictional'); const X = await send(A); await appendLine(A, 'Fictional garden plan', 'v3 fictional'); const Y = await send(A);
  r5.y = await recv(B, Y); r5.x = await recv(B, X); r5.afterOld = ((await card(B, 'Fictional garden plan')) || {}).notes;
  const n0 = await B.p.evaluate(() => liveCards().map(c => c.uid + c.notes).sort().join('|')); r5.again = await recv(B, Y); const n1 = await B.p.evaluate(() => liveCards().map(c => c.uid + c.notes).sort().join('|'));
  const fx = fsn.readFileSync(ROOT + '/tests/fixtures/fictional-damaged-zip.html', 'utf8').match(/base64,([A-Za-z0-9+\/=]+)"/)[1]; r5.damaged = await drop(B, 'fictional-damaged.zip', fx, 'application/zip');
  r5.restIn = await B.p.evaluate(() => [2, 3].every(i => liveCards().some(c => c.t === 'Fictional note ' + i)));
  await shot(B, '5-second-device-damaged-zip');
  out.ok.c5_secondDevice = (!FOLDER || /Fictional e2e edit/.test(r5.folder || '')) && /Fictional e2e edit/.test(r5.reached || '') && /v3 fictional/.test(r5.afterOld || '') && n0 === n1 && /could not read “Fictional note 1” \(damaged\)/.test(r5.damaged) && r5.restIn; out.info.c5 = r5;

  // ===== 6. Calendar: a dropped .ics event arrives as a note tagged #calendar; a removal travels to every device
  const ics = n => fsn.readFileSync(ROOT + '/tests/fixtures/' + n + '/fictional-calendar.ics').toString('base64'), dropIcs = (d, n) => drop(d, 'fictional-calendar.ics', ics(n), 'text/calendar');
  await dropIcs(A, 'calendar-before'); const lunchA = await card(A, 'Team lunch (fictional)');
  await recv(B, await send(A)); await recv(A, await send(B)); const lunchB = await card(B, 'Team lunch (fictional)');
  await dropIcs(A, 'calendar-after'); const goneA = !(await card(A, 'Team lunch (fictional)'));
  const line = await recv(B, await send(A)); const goneB = !(await card(B, 'Team lunch (fictional)')), dentB = !!(await card(B, 'Dentist (fictional)'));
  let goneW = true; if(FOLDER){ await W(A.p, 3000);   // the folder write is debounced (about 2 s)
    const x = await A.p.evaluate(() => window.__fsDump()); await Win.p.evaluate(x => window.__fsLoad(x), x); await home(Win); await K(Win, 'Space', 's', 'f'); await W(Win.p, 500); goneW = !(await card(Win, 'Team lunch (fictional)')); }
  await home(A); await shot(A, '6-calendar-after-removal');
  out.ok.c6_calendar = !!lunchA && lunchA.tags.includes('calendar') && !!lunchB && goneA && goneB && dentB && goneW; out.info.c6 = {tags: lunchA && lunchA.tags, line, goneA, goneB, goneW};

  // ===== 7. Docs agree: build.py --check, and the help card (?) shows every keymap.json row, in order
  let chk = ''; try{ chk = cp.execFileSync('python3', [ROOT + '/src/build.py', '--check'], {encoding: 'utf8'}); }catch(e){ chk = 'FAILED ' + (e.stdout || e.message); }
  const km = JSON.parse(cp.execFileSync('python3', [ROOT + '/src/build.py', '--rows'], {encoding: 'utf8'}));   // keymap.json and the bolt-ons' rows, merged as the build merges them
  await home(A); await K(A, '?'); await W(A.p, 250);
  const help = await A.p.evaluate(() => [...[...document.querySelectorAll('#help .hp-panel')][2].querySelectorAll('[data-km]')].map(e => e.firstChild.textContent));   // a keymap row's main line; its detail (x) is the <small> after it
  const want = [...new Set(km.map(r => r.g))].flatMap(g => km.filter(r => r.g === g).map(r => r.d));   // the card groups rows by g, in first-seen order
  const same = help.length === km.length && want.every((d, i) => help[i] === d);
  await K(A, 'Escape');
  out.ok.c7_docsAgree = /key tables match keymap\.json/.test(chk) && same; out.info.c7 = {check: chk.trim(), helpRows: help.length, keymapRows: km.length, firstDiff: want.findIndex((d, i) => help[i] !== d)};

  for(const d of [A, B, Win].filter(Boolean)) await d.c.close();
  out.errs = errs; out.failed = Object.entries(out.ok).filter(([, v]) => v !== true).map(([k]) => k); out.pass = !out.failed.length && !errs.length; return out; }
