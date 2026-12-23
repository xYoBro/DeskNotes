async (page, ctx, bn) => {
  // The m language (the best-of-four design, D-65, 7 Dec 2026): one set of words after ⌘K and after m. A digit after m sends at once (8 is Kept);
  // any other key opens m's box with that key typed, which reads fri, @930, due fri, wait Dana, a place's name and a band. ⌘K reads the same words.
  // x is done, o is a new card, and the retired keys answer with their new one. Real key presses; fictional cards only.
  if(typeof ctx === 'string') bn = ctx;
  const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('dialog', d => { errs.push('dialog: ' + d.message().slice(0, 60)); d.dismiss(); });
  await page.clock.install({time: new Date('2026-11-16T08:10:00')});
  const NAV = 'file:///workspace/lifeos/DeskNotes.html?seed=navsim&now=2026-11-16T08:10';
  const W = ms => page.waitForTimeout(ms || 90), P = k => page.keyboard.press(k), T = t => page.keyboard.type(t), ev = (f, a) => page.evaluate(f, a);
  const sp = async k => { await P('Space'); await W(40); await P(k); await W(260); };
  const out = {ok: {}, info: {}};
  const fresh = async () => { await page.goto(NAV); await ev(() => localStorage.clear()); await page.reload(); await W(500); };
  const noteTxt = () => ev(() => document.querySelector('#note').textContent.trim());
  const mkCards = (n, tag) => ev(([n, tag]) => { const ids = []; for(let i = 0; i < n; i++){ const c = mk(`${tag} ${i + 1}`, {notes: `words ${i + 1}`, created: iso(simNow())}); c.made = true; c.someday = false; S.cards.push(c); derive(c); setRef(c); ids.push(c.id); }
    for(const id of ids) fileKey(6, id); check('test'); go('later'); S.sel = ids[0]; render(); return ids; }, [n, tag]);
  const pickIn = async id => { await ev(id => { go('later'); S.sel = id; render(); }, id); await W(150); };
  const info = ids => ev(ids => ids.map(id => { const c = byId(id); return {place: c.place, isRef: !!c.isRef, due: c.due, wait: c.wait && c.wait.on, time: c.time, end: c.end, plan: c.plan, g: group(c), notes: c.notes, tags: c.tags}; }), ids);
  const day = t => ev(t => dueFromText(t), t), today = await (async () => { await fresh(); return ev(() => S.day); })();
  const mBox = async words => { await P('m'); await W(40); await T(words); await W(150); };

  // 1. the parser: the same words, any order, from the end; ⌘K keeps what it cannot read in the title
  const pr = (t, cap) => ev(([t, cap]) => { const P = mwParse(t, cap); return {title: P.title, rest: P.rest, place: P.place, day: P.day, s: P.s, e: P.e, due: P.due, wait: P.wait, band: P.band, tags: P.tags, bad: P.bad}; }, [t, cap]);
  const fri = await day('fri'), dec20 = await day('dec 20');
  let p = await pr('Call dentist @930 due fri #health [[Teeth]]', true); out.info.p1 = p;
  out.ok.parseAll = p.title === 'Call dentist' && p.s === 570 && p.e === 585 && p.due === fri && p.tags.join() === '#health' && p.band === 'Teeth' && p.day == null;
  p = await pr('Call dentist due fri @930', true); out.ok.parseAnyOrder = p.title === 'Call dentist' && p.s === 570 && p.due === fri;
  p = await pr('fri @7p', false); out.ok.parseDayAndTime = p.day === fri && p.s === 19 * 60 && !p.rest;
  p = await pr('Drill schedule questions wait Dana', true); out.ok.parseWait = p.title === 'Drill schedule questions' && p.wait === 'Dana';
  p = await pr("Can't wait to see the show", true); out.ok.capWaitNeedsACapital = p.wait == null && p.title === "Can't wait to see the show";
  p = await pr('wait dana', false); out.ok.mWaitAnyCase = p.wait === 'Dana';
  p = await pr('Read the report later', true); out.ok.parsePlaceWord = p.place === 6 && p.title === 'Read the report';
  p = await pr('later', true); out.ok.capKeepsATitle = p.place == null && p.title === 'later';
  p = await pr('Movie night dec 20', true); out.ok.parseDate = p.day === dec20 && p.title === 'Movie night';
  p = await pr('Read pages 3/4', true); out.ok.capLeavesSlashDates = p.day == null && p.title === 'Read pages 3/4';
  p = await pr('bug hunt', false); out.ok.mRestIsABand = p.band === 'bug hunt';
  p = await pr('Meet @93 due fri', true); out.ok.badTimeKeptAsTyped = p.bad === '93' && p.title === 'Meet @93' && p.due === fri;
  p = await pr('8', false); out.ok.mDigitWord = p.place === 8;

  // 2. m and a digit sends at once; m 8 keeps
  await fresh(); let ids = await mkCards(4, 'Send probe'); await pickIn(ids[0]); await P('m'); await W(40); await P('8'); await W(260); let a = await info(ids);
  out.ok.m8Keeps = a[0].isRef && !a[1].isRef;
  await pickIn(ids[1]); await P('m'); await W(40); await P('2'); await W(260); a = await info(ids); out.ok.m2Moves = a[1].g === 'd1';

  // 3. m and a word opens the box with that key typed; it previews, ↵ sends; '.' repeats it, a count takes several
  await fresh(); ids = await mkCards(5, 'Word probe'); await pickIn(ids[0]); await mBox('fri @7p');
  out.ok.boxOpens = await ev(() => !!(S.band && S.band.mw) && document.querySelector('#band').classList.contains('mw') && document.querySelector('#bandi').value === 'fri @7p');
  out.info.chips = await ev(() => document.querySelector('#bandres .mwc').textContent); out.ok.boxPreviews = /19:00–19:15/.test(out.info.chips) && /Fri/.test(out.info.chips);
  await P('Enter'); await W(300); a = await info(ids); out.info.a3 = a[0]; out.ok.mFriAt7 = a[0].plan === fri && a[0].time === 19 * 60 && a[0].end === 19 * 60 + 15 && a[0].place === 'drawer';
  out.ok.boxCloses = await ev(() => !S.band && !document.querySelector('#band').classList.contains('on'));
  await pickIn(ids[1]); await P('.'); await W(250); a = await info(ids); out.ok.dotRepeatsWords = a[1].plan === fri && a[1].time === 19 * 60 && a[2].time == null;
  await pickIn(ids[2]); await P('2'); await P('.'); await W(250); a = await info(ids); out.ok.countDot = a[2].time === 19 * 60 && a[3].time === 19 * 60 && a[4].time == null;
  await P('u'); await W(250); a = await info(ids); out.ok.countDotOneUndo = a[2].time == null && a[3].time == null && a[1].time === 19 * 60;

  // 4. due, wait and a place by name, in one box
  await fresh(); ids = await mkCards(3, 'Mixed probe'); await pickIn(ids[0]); await mBox('due fri wait dana'); await P('Enter'); await W(300); a = await info(ids);
  out.ok.dueAndWait = a[0].due === fri && a[0].wait === 'Dana'; out.info.a4 = a[0];
  await pickIn(ids[1]); await mBox('someday'); await P('Enter'); await W(300); a = await info(ids); out.ok.placeByName = a[1].g === 'someday';
  await pickIn(ids[2]); await mBox('@930 45m'); await P('Enter'); await W(300); a = await info(ids); out.ok.timeToday = a[2].time === 570 && a[2].end === 615 && a[2].plan === today;

  // 5. a band by its bare name: the box offers it, ↵ bands the card, '.' bands the next; a new name makes a new band, once
  await fresh(); ids = await mkCards(4, 'Band probe'); const kai = await ev(() => { const k = mk('Kai sheet', {notes: '- [[Alpha note]]\n- [[Beta note]]', created: iso(simNow())}); k.made = true; S.cards.push(k); derive(k); setRef(k); check('t'); return k.id; });
  await pickIn(ids[0]); await mBox('kai'); out.info.res5 = await ev(() => S.band.res.map(r => r.nu ? 'new:' + r.nu : byId(r.id).t));
  out.ok.offersBand = out.info.res5[0] === 'Kai sheet'; await P('Enter'); await W(300);
  out.ok.mKaiBands = await ev(([b, id]) => byId(b).notes.includes('[[' + byId(id).t + ']]'), [kai, ids[0]]);
  await pickIn(ids[1]); await P('.'); await W(250); out.ok.dotBandsNext = await ev(([b, id]) => byId(b).notes.includes('[[' + byId(id).t + ']]'), [kai, ids[1]]);
  await pickIn(ids[2]); await mBox('Fictional trip'); out.info.res5b = await ev(() => S.band.res.map(r => r.nu ? 'new:' + r.nu : byId(r.id).t)); await P('Enter'); await W(300);
  await pickIn(ids[3]); await P('.'); await W(250);
  out.ok.newBandOnce = await ev(ids => { const bs = S.cards.filter(c => /^Fictional trip/.test(c.t)); return bs.length === 1 && ids.every(id => bs[0].notes.includes('[[' + byId(id).t + ']]')); }, [ids[2], ids[3]]);

  // 6. a V range takes the box too
  await fresh(); ids = await mkCards(4, 'Range probe'); await pickIn(ids[0]); await P('V'); await W(80); await P('j'); await P('j'); await W(80); await mBox('due dec 20'); await P('Enter'); await W(300);
  a = await info(ids); out.ok.rangeDue = a[0].due === dec20 && a[1].due === dec20 && a[2].due === dec20 && a[3].due == null;

  // 7. x is done, o is a new card, the old keys answer with their new one and change nothing
  await fresh(); ids = await mkCards(3, 'Key probe'); await pickIn(ids[0]); await P('x'); await W(250); a = await info(ids); out.ok.xIsDone = a[0].place === 'archive' && a[1].place !== 'archive';
  const n0 = await ev(() => S.cards.length); await P('o'); await W(300); out.ok.oNewCard = await ev(n0 => S.cards.length === n0 + 1 && !!S.ed, n0); await P('Escape'); await W(200); await P('Escape'); await W(200);
  await pickIn(ids[1]); const before = JSON.stringify(await info(ids)); await W(1100);
  const olds = {}; for(const k of ['t', 'u', 'w', 'e', 'n', 'b', 'g']){ await sp(k); olds[k] = await noteTxt(); await P('Escape'); await W(120); await W(1000); }
  out.info.olds = olds; out.ok.oldLeaderKeysSayNow = Object.values(olds).every(t => /^now: /.test(t)) && /m @930/.test(olds.t) && /x is done/.test(olds.e);
  await mBox('k'); out.info.mk = await ev(() => document.querySelector('#bandres .mwc').textContent); await P('Enter'); await W(250); out.info.mkNote = await noteTxt();
  out.ok.mkSaysM8 = /m 8/.test(out.info.mk) && /now: m 8/.test(out.info.mkNote); out.ok.oldKeysChangeNothing = JSON.stringify(await info(ids)) === before;

  // 8. ⌘K reads the same words: a day and a time, a place by name, waiting, a band's log, and a band with a when (a card too, banded, linked from its line)
  await fresh(); const cap = async t => { await P('Meta+k'); await W(120); await T(t); await W(120); const h = await ev(() => document.querySelector('#cap i').textContent); await P('Enter'); await W(300); return h; };
  const card = t => ev(t => { const c = S.cards.find(x => x.t === t && !x.logBy); return c ? {g: group(c), plan: c.plan, time: c.time, due: c.due, wait: c.wait && c.wait.on, tags: c.tags, place: c.place} : null; }, t);
  let h = await cap('Call dentist fri @930'); let c = await card('Call dentist'); out.info.h1 = h; out.ok.capDayTime = c && c.plan === fri && c.time === 570 && /Fri/.test(h) && /9:30/.test(h);
  h = await cap('Read the fictional report later'); c = await card('Read the fictional report'); out.ok.capLater = c && c.g === 'later';
  h = await cap('Drill schedule questions wait Dana'); c = await card('Drill schedule questions'); out.ok.capWait = c && c.wait === 'Dana';
  await ev(() => { const b = mk('Bug Hunt', {notes: '- [[Warden notes]]\n- [[Session zero]]', created: iso(simNow())}); b.made = true; S.cards.push(b); derive(b); setRef(b); check('t'); });
  h = await cap('rolled panic [[Bug Hunt]]'); out.info.h4 = h; out.ok.capBandLogs = await ev(() => { const L = S.cards.find(c => c.logBy && /Bug Hunt/.test(c.t)); return !!L && L.notes.includes('rolled panic') && !S.cards.some(c => c.t === 'rolled panic'); }) && /Bug Hunt’s log/.test(h);
  h = await cap('Prep part 1 fri [[Bug Hunt]]'); c = await card('Prep part 1'); out.info.h5 = h;
  out.ok.capBandWithWhen = c && c.plan === fri && await ev(() => { const b = S.cards.find(x => x.t === 'Bug Hunt'), L = S.cards.find(x => x.logBy && /Bug Hunt/.test(x.t)); return b.notes.includes('[[Prep part 1]]') && L.notes.includes('[[Prep part 1]]'); });
  h = await cap('Call dentist again @930 due fri #health [[Teeth]]'); c = await card('Call dentist again'); out.info.h6 = h; out.info.c6 = c;
  out.ok.capNewBand = c && c.time === 570 && c.due === fri && c.tags.includes('health') && await ev(() => { const b = S.cards.find(x => x.t === 'Teeth'); return !!b && b.notes.includes('[[Call dentist again]]'); }) && /new band/.test(h);
  out.ok.capNotes = /Captured to/.test(await noteTxt());

  out.errs = errs; out.pass = Object.values(out.ok).every(Boolean) && !errs.length; return out;
}
