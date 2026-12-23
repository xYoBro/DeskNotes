async (page, ctx, bn) => {
  // Sync correctness, queue items 1, 3 and 4 (Nov 18): an old message never undoes a newer version, whatever order messages arrive in; a calendar removal travels in the message and the event does not come back;
  // the import line names the notes the other desk holds that this one lacks. Desks are separate browser contexts (separate storage); messages travel between them as .zip files. Fictional data only.
  if(typeof ctx === 'string') bn = ctx;
  const fs = require('fs');
  const errs = []; const onDialog = d => { errs.push('dialog: ' + d.message().slice(0, 60)); d.dismiss(); };
  const URL = 'file:///workspace/lifeos/DeskNotes.html?mine&now=2026-11-17T09:00';
  const browser = ctx.browser(), out = {ok: {}, info: {}};
  const W = (p, ms) => p.waitForTimeout(ms || 100);
  const open = async name => { const c = await browser.newContext({viewport: {width: 1512, height: 982}}), p = await c.newPage(); p.on('pageerror', e => errs.push(name + ': ' + e.message)); p.on('dialog', onDialog); await p.goto(URL); await p.evaluate(() => localStorage.clear()); await p.reload(); await W(p, 400); await p.evaluate(n => { const me = deskMe(); me.name = n; localStorage.setItem(MEKEY, JSON.stringify(me)); }, name); return {name, c, p}; };
  const add = (d, title, notes) => d.p.evaluate(([t, n]) => { const c = mk(t, {notes: n, created: iso(simNow())}); c.made = true; S.cards.push(c); derive(c); touch(c); return c.uid; }, [title, notes]);
  const edit = (d, title, notes) => d.p.evaluate(([t, n]) => { const c = S.cards.find(x => x.t === t); setNotes(c, n); derive(c); touch(c); return c.uid; }, [title, notes]);
  const send = async (d, full) => d.p.evaluate(async f => { const m = syncMake(f), b = zipMake(m.files), u = new Uint8Array(await b.arrayBuffer()); let s = ''; u.forEach(x => s += String.fromCharCode(x)); return {b64: btoa(s), cards: m.cs.length, all: m.nAll, peers: m.peers, bytes: u.length}; }, !!full);
  const recv = (d, msg) => d.p.evaluate(b64 => { const u = Uint8Array.from(atob(b64), c => c.charCodeAt(0)); const r = ownImportFiles(zipRead(u.buffer), true); return r ? {added: r.added, updated: r.updated, skipped: r.skipped, both: r.both, gone: r.gone, note: document.querySelector('#note').textContent} : false; }, msg.b64);
  const text = (d, t) => d.p.evaluate(t => { const c = S.cards.find(x => x.t === t); return c ? c.notes.trim() : null; }, t);
  const digest = d => d.p.evaluate(() => hsh(liveCards().map(c => c.uid + ' ' + dRev(c)).sort().join('\n')));
  const snap = d => d.p.evaluate(() => JSON.stringify(liveCards().map(c => [c.uid, c.t, c.notes, c.place]).sort()));

  // ===== 1. the exact case: desk A writes v2 (message X), then v3 (message Y). B hears Y, then X. B stays on v3.
  const A = await open('Work'), B = await open('Home');
  for(let i = 1; i <= 5; i++) await add(A, 'Note ' + i, 'v1 of note ' + i);
  await recv(B, await send(A)); await recv(A, await send(B));                     // both have heard each other, both hold v1
  await edit(A, 'Note 3', 'v2 of note 3'); const X = await send(A);
  await edit(A, 'Note 3', 'v3 of note 3'); const Y = await send(A);
  out.ok.eachMessageCarriesTheNote = X.cards === 1 && Y.cards === 1;
  const ry = await recv(B, Y); out.ok.homeTakesV3 = ry.updated === 1 && (await text(B, 'Note 3')) === 'v3 of note 3';
  const rx = await recv(B, X);
  out.ok.theOlderMessageChangesNothing = rx.updated === 0 && rx.added === 0 && (await text(B, 'Note 3')) === 'v3 of note 3'; out.info.afterX = rx.note;
  out.ok.theLineDoesNotSayUpdated = /0 updated/.test(rx.note);
  const rx2 = await recv(B, X), ry2 = await recv(B, Y); out.ok.repeatsChangeNothing = rx2.updated === 0 && ry2.updated === 0 && (await text(B, 'Note 3')) === 'v3 of note 3';
  await recv(A, await send(B)); await recv(B, await send(A));
  out.ok.bothDesksAgreeOnV3 = (await text(A, 'Note 3')) === 'v3 of note 3' && (await text(B, 'Note 3')) === 'v3 of note 3' && (await digest(A)) === (await digest(B));
  out.ok.nothingMoreIsSentAboutIt = (await send(A)).cards === 0 && (await send(B)).cards === 0;

  // ===== 1b. four versions, delivered newest first, then the oldest, then a middle one; and a plain Export zip of an old version arriving after a message with a newer one
  await edit(A, 'Note 4', 'v2 of note 4'); const m2 = await send(A); await edit(A, 'Note 4', 'v3 of note 4'); const m3 = await send(A); await edit(A, 'Note 4', 'v4 of note 4'); const m4 = await send(A);
  await recv(B, m4); await recv(B, m2); await recv(B, m3); out.ok.newestFirstThenTheRest = (await text(B, 'Note 4')) === 'v4 of note 4';
  await edit(A, 'Note 5', 'v2 of note 5');
  await A.p.evaluate(() => { go('today'); S.sel = null; }); const [dl] = await Promise.all([A.p.waitForEvent('download'), (async () => { await A.p.keyboard.press('Space'); await W(A.p, 40); await A.p.keyboard.press('s'); await W(A.p, 200); await A.p.keyboard.press('x'); })()]); /* Space s then x: the whole desk as a plain zip */ const plain = fs.readFileSync(await dl.path()).toString('base64');
  await edit(A, 'Note 5', 'v3 of note 5'); const m5 = await send(A);
  await recv(B, m5); const rp = await recv(B, {b64: plain}); out.ok.anOldExportAfterANewerMessage = (await text(B, 'Note 5')) === 'v3 of note 5' && rp.updated === 0;
  await recv(A, await send(B)); await recv(B, await send(A));

  // ===== 2. three desks, random loss, repeats and shuffles. Each desk owns its notes and only it edits them, so a note's revision number only ever goes up:
  //          on no desk, at no step, may a note go back to an older revision. At the end every desk holds every note at its latest revision.
  const D = []; for(const n of ['D1', 'D2', 'D3']) D.push(await open(n));
  let seed = 4242; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff, pick = a => a[Math.floor(rnd() * a.length)];
  const rev = new Map(), want = new Map(); let back = [], steps = 0, delivered = 0, dropped = 0, dup = 0;
  const revs = d => d.p.evaluate(() => liveCards().map(c => [c.t, +((c.notes.match(/rev (\d+)/) || [])[1] || 0)]));
  const watch = async d => { for(const [t, n] of await revs(d)){ const k = d.name + '|' + t; if(n < (rev.get(k) || 0)) back.push(`${d.name} ${t}: rev ${rev.get(k)} → ${n} at step ${steps}`); rev.set(k, Math.max(n, rev.get(k) || 0)); } };
  for(const d of D) for(let i = 1; i <= 3; i++){ await add(d, `${d.name} note ${i}`, 'rev 1'); want.set(`${d.name} note ${i}`, 1); }
  const inbox = new Map(D.map(d => [d, []]));
  const publish = async d => { const m = await send(d); for(const t of D) if(t !== d) inbox.get(t).push(m); };
  for(const d of D) await publish(d);
  for(steps = 1; steps <= 140; steps++){
    const d = pick(D);
    if(rnd() < .3){ const t = `${d.name} note ${1 + Math.floor(rnd() * 3)}`, n = want.get(t) + 1; want.set(t, n); await edit(d, t, 'rev ' + n); await publish(d); }
    else { const q = inbox.get(d); if(!q.length) continue; const i = Math.floor(rnd() * q.length), m = q[i]; if(rnd() < .2){ q.splice(i, 1); dropped++; continue; } if(rnd() < .6) q.splice(i, 1); else dup++; await recv(d, m); delivered++; await watch(d); } }
  out.info.random = {steps: steps - 1, delivered, dropped, dup, inboxLeft: [...inbox.values()].map(q => q.length)};
  out.ok.noNoteEverGoesBack = back.length === 0; if(back.length) out.info.back = back.slice(0, 6);
  // settle: everyone sends and everyone hears, in order, until all three match
  let settled = -1; for(let r = 0; r < 6 && settled < 0; r++){ for(const d of D){ const m = await send(d); for(const t of D) if(t !== d){ await recv(t, m); await watch(t); } } if(new Set(await Promise.all(D.map(snap))).size === 1) settled = r + 1; }
  out.info.settledAfter = settled; out.ok.threeDesksSettle = settled > 0 && settled <= 3;
  const fin = await Promise.all(D.map(revs)); out.ok.everyNoteAtItsLatestRevision = fin.every(l => l.length === 9 && l.every(([t, n]) => n === want.get(t)));
  out.ok.noNoteWentBackWhileSettling = back.length === 0;

  // ===== 3. a calendar removal travels. Work drops "Team lunch" on a reimport; Home still holds it; Home must lose it too, and nobody sends it back.
  const ICS = (...ev) => ['BEGIN:VCALENDAR', 'VERSION:2.0', ...ev.flatMap(([uid, day, sum]) => ['BEGIN:VEVENT', `UID:${uid}@example.org`, `DTSTART:202611${day}T120000`, `DTEND:202611${day}T130000`, `SUMMARY:${sum}`, 'END:VEVENT']), 'END:VCALENDAR'].join('\r\n');
  const older = (d, hrs) => d.p.evaluate(() => { S.cards.filter(c => c.cal).forEach(c => c.created = '2026-11-16 08:00'); });   // time has passed since the import
  const W1 = await open('Work2'), H1 = await open('Home2');
  await W1.p.evaluate(t => { O.icsImport(t, 'work.ics'); }, ICS(['lunch', '18', 'Team lunch'], ['dent', '19', 'Dentist'], ['sync', '20', 'Sync call']));
  await older(W1); const g1 = await send(W1); await recv(H1, g1); await older(H1); await recv(W1, await send(H1));
  out.ok.homeHasTheEvents = (await H1.p.evaluate(() => S.cards.filter(c => c.cal).map(c => c.t).sort())).join() === 'Dentist,Sync call,Team lunch';
  await edit(H1, 'Sync call', 'dial-in is on the invite');   // Home writes in one of them: that one must survive a removal
  await recv(W1, await send(H1));
  const r1 = await W1.p.evaluate(t => O.icsImport(t, 'work.ics'), ICS(['dent', '19', 'Dentist']));   // Work's calendar no longer has Team lunch or Sync call
  out.ok.workDroppedThem = r1.removed === 2 && (await W1.p.evaluate(() => S.cards.filter(c => c.cal && !c.cal.removed).map(c => c.t))).join() === 'Dentist' || (await W1.p.evaluate(() => S.cards.filter(c => c.cal).map(c => c.t + (c.cal.removed ? '*' : '')).join()));
  out.ok.workKeptARecord = (await W1.p.evaluate(() => goneList().map(g => g.t).sort())).join() === 'Sync call,Team lunch' || (await W1.p.evaluate(() => goneList().map(g => g.t).sort().join()));
  // Home sends everything before it has heard of the removal: Work must not take Team lunch back
  const homeFull = await send(H1, true), rh = await recv(W1, homeFull);
  out.ok.workDoesNotTakeItBack = !(await W1.p.evaluate(() => S.cards.some(c => c.t === 'Team lunch'))) && rh.added === 0; out.info.workNote = rh.note;
  // now Home hears Work: the removal comes with the message
  const wm = await send(W1), rw = await recv(H1, wm);
  out.ok.theMessageCarriesTheRecords = await W1.p.evaluate(b64 => { const u = Uint8Array.from(atob(b64), c => c.charCodeAt(0)); return zipRead(u.buffer).some(f => f.name === 'removed.txt'); }, wm.b64);
  const hc = await H1.p.evaluate(() => S.cards.filter(c => c.cal).map(c => c.t + (c.cal.removed ? '*' : '')).sort().join());
  out.ok.homeLosesTheOneWithNoNotes = !/Team lunch/.test(hc); out.ok.homeKeepsTheOneWithHisNotesMarkedRemoved = /Sync call\*/.test(hc) && (await text(H1, 'Sync call')) === 'dial-in is on the invite'; out.info.home = hc;
  out.ok.theLineNamesIt = /removed from the calendar: Team lunch/.test(rw.note); out.info.homeNote = rw.note;
  // Home's reply must not resurrect anything, and Work then holds Home's notes on the removed event (kept, marked)
  const rb = await recv(W1, await send(H1)); out.ok.noResurrection = !(await W1.p.evaluate(() => S.cards.some(c => c.t === 'Team lunch')));
  const wk = await W1.p.evaluate(() => { const c = S.cards.find(x => x.t === 'Sync call'); return c ? {n: c.notes.trim(), removed: !!c.cal.removed} : null; });
  out.ok.workHoldsHomesNotesOnTheRemovedEvent = !!wk && wk.n === 'dial-in is on the invite' && wk.removed; out.info.work = wk;
  out.ok.andThenBothAreQuiet = (await send(W1)).cards === 0 && (await send(H1)).cards === 0 || ((await send(W1)).cards + ',' + (await send(H1)).cards);
  // a third desk that joins later never gets the removed event either
  const T = await open('Third'); await recv(T, await send(H1, true)); await recv(T, await send(W1, true));
  out.ok.aThirdDeskNeverGetsIt = !(await T.p.evaluate(() => S.cards.some(c => c.t === 'Team lunch')));
  // u after the calendar import brings the event back and takes its record back
  const U = await open('Undo'); await U.p.evaluate(t => { O.icsImport(t, 'w.ics'); }, ICS(['a', '18', 'Standup'], ['b', '19', 'Review']));
  await U.p.evaluate(t => { O.icsImport(t, 'w.ics'); }, ICS(['b', '19', 'Review'])); const gone1 = await U.p.evaluate(() => goneList().length);
  await U.p.evaluate(() => O.undo()); const back1 = await U.p.evaluate(() => ({cards: S.cards.filter(c => c.cal).map(c => c.t).sort().join(), gone: goneList().length}));
  out.ok.undoBringsItBackWithNoRecord = gone1 === 1 && back1.cards === 'Review,Standup' && back1.gone === 0; out.info.undo = back1;
  // an event that is put back in the calendar later is a new event: it is not held back by the old record
  for(const d of [W1, H1]) await d.p.evaluate(() => { const m = goneRaw(); Object.values(m).forEach(g => g.at = '2026-11-17 08:30'); goneSet(m); });   // the removal was an hour ago
  await W1.p.evaluate(t => { O.icsImport(t, 'work.ics'); }, ICS(['lunch', '18', 'Team lunch'], ['dent', '19', 'Dentist']));
  const re = await send(W1); const rr = await recv(H1, re); out.ok.aReAddedEventComesThrough = rr.added >= 1 && await H1.p.evaluate(() => S.cards.some(c => c.t === 'Team lunch' && !(c.cal && c.cal.removed))); out.info.readd = rr.note;

  // ===== 4. the line names the notes the sender holds that this desk lacks (it cannot be sent them yet: the sender thought this desk had them)
  const P = await open('Papa'), Q = await open('Quebec'), R = await open('Romeo');
  for(const t of ['Taxes 2026', 'Passport renewal', 'Roof quote', 'Garden plan']) await add(P, t, 'body of ' + t);
  await recv(Q, await send(P)); await recv(P, await send(Q));
  await add(P, 'Birthday list', 'for the weekend'); const pm = await send(P);                     // only the new card: P thinks Q holds the other four
  out.ok.theMessageIsJustTheNewCard = pm.cards === 1;
  const rr2 = await recv(R, pm);                                                                  // R was never sent the first message
  out.ok.theLineNamesWhatIsComing = /it holds 4 you do not \(“[^”]+”, “[^”]+”, “[^”]+” and 1 more\)/.test(rr2.note) && (await text(R, 'Birthday list')) === 'for the weekend'; out.info.line = rr2.note;
  const named = (rr2.note.match(/it holds 4 you do not \(([^)]*)\)/) || [])[1] || ''; out.ok.theNamesAreRealNotes = ['Taxes 2026', 'Passport renewal', 'Roof quote', 'Garden plan'].filter(t => named.includes(t)).length === 3;
  await recv(P, await send(R)); await recv(R, await send(P));                                     // R tells P what it lacks; P's next message carries the four
  out.ok.andThenRHasThemAll = (await R.p.evaluate(() => liveCards().length)) === 5;

  // ===== 5. a late message does not make a desk's record older; a message from an older version of O (no seq, no titles) still imports
  const S1 = await open('Sierra'), S2 = await open('Tango');
  await add(S1, 'Late note', 'one'); const s1 = await send(S1); await add(S1, 'Later note', 'two'); const s2 = await send(S1);
  await recv(S2, s2); const ordNew = await S2.p.evaluate(() => Object.values(deskPeers())[0].ord); await recv(S2, s1);
  const peerNow = await S2.p.evaluate(() => { const p = Object.values(deskPeers())[0]; return {ord: p.ord, n: p.n}; });
  out.ok.aLateMessageKeepsTheNewerRecord = peerNow.ord === ordNew && peerNow.n === 2; out.info.ord = peerNow;
  const old = await S2.p.evaluate(() => { const r = ownImportFiles([{name: MSGF, text: 'LifeOS desk message 1\nfrom: abc123\nname: Old\nmade: 2026-11-10 09:00\ncards: 1\nall: 1 zz'}, {name: INVF, text: 'uid0001 rev0001\n'}, {name: 'uid0001-old-card.md', text: '---\nid: uid0001\nplace: drawer\ncreated: 2026-11-10 09:00\nchanged: 2026-11-10 09:00\n---\n# Old card\nfrom an older O\n'}], true); return {added: r && r.added, note: document.querySelector('#note').textContent}; });
  out.ok.anOlderMessageStillImports = old.added === 1 && /Old lacks 3 of your cards/.test(old.note); out.info.old = old.note;

  for(const d of [A, B, ...D, W1, H1, T, U, P, Q, R, S1, S2]) await d.c.close();
  out.errs = errs.filter(e => !/^dialog/.test(e)); out.failed = Object.entries(out.ok).filter(([, v]) => v !== true).map(([k, v]) => k + ' → ' + String(v).slice(0, 300)); out.pass = !out.failed.length && !out.errs.length; return out; }
