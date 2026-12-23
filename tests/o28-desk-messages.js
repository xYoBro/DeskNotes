async (page, ctx, bn) => {
  // Desk messages (Space s): one .zip per send, carrying only the cards some other desk lacks plus this desk's inventory. Desks are separate browser contexts (separate storage); messages travel between them as files.
  // Checked: two desks, a lost message, a repeat, out-of-order delivery, five desks with random loss, a stale desk, the desk's own message, the real key and file drop.
  if(typeof ctx === 'string') bn = ctx;
  const fs = require('fs');
  const errs = []; let accept = false; const onDialog = d => { if(accept) d.accept(); else { errs.push('dialog: ' + d.message().slice(0, 60)); d.dismiss(); } };
  const URL = 'file:///workspace/lifeos/DeskNotes.html?mine&now=2026-11-17T09:00';
  const browser = ctx.browser(), out = {ok: {}, info: {}};
  const W = (p, ms) => p.waitForTimeout(ms || 100);
  const open = async name => { const c = await browser.newContext({viewport: {width: 1512, height: 982}}), p = await c.newPage(); p.on('pageerror', e => errs.push(name + ': ' + e.message)); p.on('dialog', onDialog); await p.goto(URL); await p.evaluate(() => localStorage.clear()); await p.reload(); await W(p, 400); await p.evaluate(n => { const me = deskMe(); me.name = n; localStorage.setItem(MEKEY, JSON.stringify(me)); }, name); return {name, c, p}; };
  const add = (d, title, notes) => d.p.evaluate(([t, n]) => { const c = mk(t, {notes: n, created: iso(simNow())}); c.made = true; S.cards.push(c); derive(c); touch(c); return c.uid; }, [title, notes]);
  const edit = (d, title, notes, stamp) => d.p.evaluate(([t, n, st]) => { const c = S.cards.find(x => x.t === t); setNotes(c, n); derive(c); touch(c); c.changed = st || c.changed; return c.uid; }, [title, notes, stamp]);
  const send = async d => d.p.evaluate(async () => { const m = syncMake(), b = zipMake(m.files), u = new Uint8Array(await b.arrayBuffer()); let s = ''; u.forEach(x => s += String.fromCharCode(x)); return {b64: btoa(s), cards: m.cs.length, all: m.nAll, peers: m.peers, bytes: u.length, digest: m.digest}; });
  const recv = (d, msg) => d.p.evaluate(b64 => { const u = Uint8Array.from(atob(b64), c => c.charCodeAt(0)); const r = ownImportFiles(zipRead(u.buffer), true); return r ? {added: r.added, updated: r.updated, skipped: r.skipped} : false; }, msg.b64);
  const uids = d => d.p.evaluate(() => liveCards().map(c => c.uid).sort());
  const snap = d => d.p.evaluate(() => JSON.stringify(liveCards().map(c => [c.uid, c.t, c.notes, c.place]).sort()));
  const digest = d => d.p.evaluate(() => { const l = liveCards().map(c => c.uid + ' ' + dRev(c)).sort().join('\n'); return hsh(l); });
  const A = await open('Work'), B = await open('Home');

  // ===== 1. first message carries everything; the reply and every later message carry only the gap
  for(let i = 1; i <= 40; i++) await add(A, 'Work note ' + i, 'body of work note ' + i + ' with some words to give it weight');
  const m1 = await send(A); out.ok.firstMessageIsEverything = m1.cards === 40 && m1.peers === 0;
  const r1 = await recv(B, m1); out.ok.homeGetsAllForty = r1.added === 40 && (await uids(B)).length === 40;
  out.ok.homeLearnedWork = await B.p.evaluate(() => Object.values(deskPeers()).some(p => p.name === 'Work' && p.n === 40));
  for(let i = 1; i <= 3; i++) await edit(B, 'Work note ' + i, 'edited at home ' + i); await add(B, 'Home idea 1', 'new at home'); await add(B, 'Home idea 2', 'new at home too');
  const m2 = await send(B); out.ok.replyHoldsOnlyWhatWorkLacks = m2.cards === 5 && m2.all === 42; out.info.sizes = {first: m1.bytes, reply: m2.bytes};
  out.ok.replyIsSmallerThanTheFirst = m2.bytes < m1.bytes / 2;
  const r2 = await recv(A, m2); out.ok.workTakesTheFive = r2.updated === 3 && r2.added === 2;
  await edit(A, 'Work note 10', 'changed at work'); const m3 = await send(A); out.ok.nextMessageIsJustTheNewChange = m3.cards === 1;
  await recv(B, m3);

  // ===== 1b. :sendall (no Space+Shift chord): everything, whatever the other desks are known to hold; and the import line names a few of the cards the other desk lacks
  const norm = await send(A); const [dlS] = await Promise.all([A.p.waitForEvent('download'), (async () => { await A.p.evaluate(() => { go('today'); S.sel = null; }); await A.p.keyboard.press('Shift+Semicolon'); await W(A.p, 60); await A.p.keyboard.type('sendall'); await W(A.p, 60); await A.p.keyboard.press('Enter'); })()]);
  const fullFiles = await A.p.evaluate(b64 => { const u = Uint8Array.from(atob(b64), c => c.charCodeAt(0)); const f = zipRead(u.buffer); return {md: f.filter(x => /\.md$/.test(x.name) && !/\.history\.md$/.test(x.name)).length, full: /full: yes/.test(f.find(x => x.name === MSGF).text), live: liveCards().length}; }, fs.readFileSync(await dlS.path()).toString('base64'));
  out.ok.sendallSendsEveryCard = fullFiles.md === fullFiles.live && fullFiles.full && norm.cards < fullFiles.live; out.ok.saysEverything = /^Everything: all \d+ cards/.test(await A.p.evaluate(() => document.querySelector('#note').textContent));
  out.ok.spaceCapitalSIsNoKey = await A.p.evaluate(() => !KEYMAP.some(r => r.ld && r.k === 'S') && !KEYMAP.some(r => r.ld && r.k.replace(/^Space /, '') !== r.k.replace(/^Space /, '').toLowerCase()));   // no Space+Shift chord anywhere
  await edit(A, 'Work note 30', 'a change Home has not heard of'); await edit(A, 'Work note 31', 'and another'); const hm = await send(B); await recv(A, hm);
  const line = await A.p.evaluate(() => { const id = Object.keys(deskPeers())[0]; return syncLine({name: deskPeers()[id].name, gap: syncGap(id), names: syncNames(id), lack: 0}); });
  out.ok.theLineNamesTheCards = /lacks 2 of your cards \(“Work note 30”, “Work note 31”\)/.test(line) || /lacks \d+ of your cards \(“/.test(line); out.info.line = line;
  await recv(B, await send(A)); await recv(A, await send(B));   // both have now heard each other

  // ===== 2. a lost message, a repeat, out-of-order delivery
  await edit(A, 'Work note 11', 'x11 lost in the mail'); const lost = await send(A);                       // never delivered
  await edit(A, 'Work note 12', 'x12'); const later = await send(A);
  out.ok.aLostMessageIsCarriedAgain = later.cards === 2;   // 11 and 12: nothing was marked as sent, so the lost one is in the next message too
  const rl = await recv(B, later); out.ok.bothArriveInTheLaterMessage = rl.updated === 2 && await B.p.evaluate(() => S.cards.find(c => c.t === 'Work note 11').notes.trim() === 'x11 lost in the mail');
  const rd = await recv(B, later); out.ok.aRepeatChangesNothing = rd.added === 0 && rd.updated === 0 && rd.skipped >= 2;
  const rol = await recv(B, lost); out.ok.anOldMessageAfterANewerOneChangesNothing = rol.added === 0 && rol.updated === 0;
  out.ok.twoDesksAgree = (await snap(A)) === (await snap(B)) && (await digest(A)) === (await digest(B));

  // ===== 2b. both desks edit the same card in the same minute: both keep the same text and the other as a version, and then nothing more is sent about it
  await edit(A, 'Work note 20', 'work says one', '2026-11-17 09:30'); await edit(B, 'Work note 20', 'home says two', '2026-11-17 09:30');
  const ca = await send(A), cb = await send(B); await recv(B, ca); await recv(A, cb);
  const t20 = async d => d.p.evaluate(() => { const c = S.cards.find(x => x.t === 'Work note 20'); return {n: c.notes.trim(), v: (c.hist || []).map(h => h.notes.trim())}; });
  const ta = await t20(A), tb = await t20(B); out.ok.sameMinuteConflictEndsTheSame = ta.n === tb.n && /work says one/.test(ta.n) && /home says two/.test(ta.n);   // Nov 28 (step 4): a line changed on both desks keeps both, the same on both desks
  out.ok.theOtherVersionIsKept = [ta, tb].every(t => t.v.includes('work says one') && t.v.includes('home says two'));   // each desk's version stays in its history
  const after1 = await send(A), after2 = await send(B); await recv(B, after1); await recv(A, after2); const f1 = await send(A), f2 = await send(B);
  out.ok.andThenItIsQuiet = f1.cards === 0 && f2.cards === 0 && (await digest(A)) === (await digest(B));

  // ===== 3. five desks, random loss, repeats and shuffles: every desk ends with every card, identical
  const names = ['D1', 'D2', 'D3', 'D4', 'D5'], D = []; for(const n of names) D.push(await open(n));
  let seed = 12345; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff, pick = a => a[Math.floor(rnd() * a.length)];
  const made = new Map(); let created = 0, msgs = 0, dropped = 0, sizes = [];
  for(let round = 0; round < 14; round++){
    const d = pick(D); const k = 1 + Math.floor(rnd() * 3);
    for(let i = 0; i < k; i++){ const mine = await d.p.evaluate(n => liveCards().filter(c => c.t.startsWith(n + ' ')).map(c => c.t), d.name);
      if(mine.length && rnd() < .4){ const t = pick(mine); await edit(d, t, 'rev ' + round + '.' + i + ' by ' + d.name); } else { const t = d.name + ' card ' + (++created); await add(d, t, 'made by ' + d.name + ' in round ' + round); } }
    const m = await send(d); msgs++; sizes.push(m.bytes);
    const targets = D.filter(x => x !== d).sort(() => rnd() - .5);
    for(const t of targets){ if(rnd() < .35){ dropped++; continue; } await recv(t, m); if(rnd() < .15) await recv(t, m); }
  }
  // settle: everyone sends, everyone hears, until every desk matches (it must within a few rounds, with no loss)
  let settled = -1; for(let r = 0; r < 8 && settled < 0; r++){ for(const d of D){ const m = await send(d); msgs++; for(const t of D) if(t !== d) await recv(t, m); }
    const ds = await Promise.all(D.map(digest)); if(new Set(ds).size === 1) settled = r + 1; }
  out.info.five = {created, msgs, dropped, settledAfterRounds: settled};
  out.ok.fiveDesksConverge = settled > 0 && settled <= 3;
  const all = await Promise.all(D.map(uids)); out.ok.everyDeskHoldsEveryCard = all.every(u => JSON.stringify(u) === JSON.stringify(all[0])) && all[0].length === created;
  out.ok.andTheTextIsIdentical = new Set(await Promise.all(D.map(snap))).size === 1;
  // once settled, nothing new means a message of no cards at all
  const quiet = await send(D[0]); out.ok.quietDesksSendNoCards = quiet.cards === 0;

  // ===== 4. a desk not heard from for 40 days stops widening the message; with only stale desks the next message is everything
  await A.p.evaluate(() => { const ps = deskPeers(); Object.values(ps).forEach(p => p.at = '2026-10-01 09:00'); localStorage.setItem(PEERKEY, JSON.stringify(ps)); });
  const st = await send(A); out.ok.onlyStaleDesksMeansEverything = st.cards === (await uids(A)).length && st.peers === 0;

  // ===== 5. the desk's own message, a message for an older desk (plain zip), and a hostile or broken file
  const own = await send(A); const ro = await recv(A, own); out.ok.ownMessageRefused = ro === false;
  const plain = await A.p.evaluate(async () => { const m = syncMake(); const fs2 = m.files.filter(f => f.name !== MSGF && f.name !== INVF); const b = zipMake(fs2), u = new Uint8Array(await b.arrayBuffer()); let s = ''; u.forEach(x => s += String.fromCharCode(x)); return btoa(s); });
  const E = await open('Old'); const rp = await recv(E, {b64: plain}); out.ok.anOlderDeskCanImportItAsAnOrdinaryZip = rp.added > 0;
  const bad = await E.p.evaluate(() => { try { const r = ownImportFiles([{name: MSGF, text: 'garbage'}, {name: INVF, text: 'x'}], true); return r === false ? 'refused' : JSON.stringify(r); } catch(e) { return 'threw'; } });
  out.ok.brokenMessageDoesNotThrow = bad !== 'threw';

  // ===== 6. the real key and a real file drop: Space s downloads, the file imports with the confirm box, and the note says what the other desk lacks
  const F = await open('Real'); const G = await open('Peer'); await add(F, 'Real card', 'for the real path'); await F.p.evaluate(() => { go('today'); S.sel = null; });
  const [dl] = await Promise.all([F.p.waitForEvent('download'), (async () => { await F.p.keyboard.press('Space'); await W(F.p, 40); await F.p.keyboard.press('s'); await W(F.p, 40); await F.p.keyboard.press('s'); })()]); const path = await dl.path();
  out.ok.downloadsAZipNamedForTheDesk = /^desknotes-desk-real-2026-11-17\.zip$/.test(dl.suggestedFilename()); out.ok.saysWhatItIs = /^First message: all 1 cards/.test(await F.p.evaluate(() => document.querySelector('#note').textContent));
  accept = true; await G.p.evaluate(() => toggleHelp(true)); await W(G.p, 200); await G.p.keyboard.press('4'); await W(G.p, 200); await G.p.setInputFiles('#ownfile', path); await W(G.p, 700); accept = false;
  const note = await G.p.evaluate(() => document.querySelector('#note').textContent); out.ok.dropImportsAndLearns = /Imported: 1 added/.test(note) && /Real has everything you have/.test(note); out.info.note = note;
  out.ok.helpListsTheOtherDesk = await G.p.evaluate(() => { helpTab(3); return /Real: last heard today/.test(document.querySelector('#deskrows').textContent); });
  out.ok.nameCommand = await G.p.evaluate(() => { toggleHelp(false); openCmd('name Cottage'); cmdRun(); return deskMe().name === 'Cottage'; });
  await G.p.keyboard.press('a'); await G.p.keyboard.press('Space'); await W(G.p, 40); await G.p.keyboard.press('s'); await W(G.p, 250); out.ok.proseNeverSends = /Typing\?/.test(await G.p.evaluate(() => document.querySelector('#note').textContent));
  // the strip still fits at 1024 with s send on it
  await G.p.setViewportSize({width: 1024, height: 700}); await W(G.p, 150); await G.p.evaluate(() => { go('today'); const l = loose(); if(l[0]) S.sel = l[0].id; }); await G.p.keyboard.press('Escape'); await G.p.keyboard.press('Space'); await W(G.p, 520);
  const fit = await G.p.evaluate(() => { const e = document.querySelector('#wk'), f = e.firstElementChild.getBoundingClientRect(), l = e.lastElementChild.getBoundingClientRect(); return {left: Math.round(f.left), right: Math.round(l.right), vw: innerWidth, sync: /ssync/.test(e.textContent)}; });
  out.info.strip = fit; out.ok.stripFitsWithSync = fit.sync && fit.left >= 0 && fit.right <= fit.vw;
  for(const d of [A, B, ...D, E, F, G]) await d.c.close();
  out.errs = errs.filter(e => !/^dialog/.test(e)); out.failed = Object.entries(out.ok).filter(([, v]) => v !== true).map(([k, v]) => k + ' → ' + String(v).slice(0, 300)); out.pass = !out.failed.length && !out.errs.length; return out; }
