async (page, ctx, bn) => {
  // Keep (m k, Space k until 5 Dec 2026): "Worth retaining, but not a commitment." One undoable step: the card goes to the drawer and loses only the words the parser reads as control
  // (plan, time, due, the first "waiting on", repeat lines, standalone p1–p3); prose, why:, tags, links and URLs stay; it is then a reference by the same autoRef as ever.
  // Real key presses for the keys; fictional cards only.
  if(typeof ctx === 'string') bn = ctx;
  const errs = [], cons = []; page.on('console', m => { if(m.type() === 'error') cons.push(m.text().slice(0, 200)); }); page.on('pageerror', e => errs.push(e.message)); page.on('dialog', d => { errs.push('dialog: ' + d.message().slice(0, 60)); d.dismiss(); });
  await page.clock.install({time: new Date('2026-11-16T08:10:00')});
  const NAV = 'file:///workspace/lifeos/DeskNotes.html?seed=navsim&now=2026-11-16T08:10';
  const W = ms => page.waitForTimeout(ms || 90), P = k => page.keyboard.press(k), T = t => page.keyboard.type(t), ev = (f, a) => page.evaluate(f, a);
  const sp = async k => { await P('Space'); await W(40); await P(k); await W(260); }, keepK = async () => { await P('m'); await W(40); await P('8'); await W(260); };   // m8 keeps (Dec 7: 8 is Kept; m k retired)
  const out = {ok: {}, info: {}}, trace = []; const tr = async l => trace.push([l, await ev(() => S.m.modelFails || 0)]);
  await page.goto(NAV); await ev(() => localStorage.clear()); await page.reload(); await W(500);
  const noteTxt = () => ev(() => document.querySelector('#note').textContent.trim());
  const state = id => ev(id => { const c = byId(id); return JSON.stringify([KEEP.map(k => [k, c[k]]), S.desk, S.p]); }, id);
  const mkCard = (title, notes, plan) => ev(([t, n, pl]) => { const c = mk(t, {notes: n, created: iso(simNow())}); c.made = true; S.cards.push(c); if(pl) writePlan(c, 'plan', S.day, null); derive(c); setRef(c); check('test'); render(); return c.id; }, [title, notes, plan]);
  const info = id => ev(id => { const c = byId(id); return {place: c.place, plan: c.plan, time: c.time, end: c.end, due: c.due, wait: c.wait, rule: c.rule, pri: c.pri, someday: c.someday, isRef: c.isRef, arch: c.arch, tags: c.tags, refs: c.refs, notes: c.notes, nurl: c.links.length, inDesk: S.desk.includes(c.id)}; }, id);
  const pick = async id => { await ev(id => { go('today'); S.sel = id; S.zone = 'pal'; renderLayer(); }, id); await W(150); };
  const fails0 = await ev(() => ({f: S.m.fails, m: S.m.modelFails, l: S.m.linkFails}));
  out.info.refsAtStart = await ev(() => S.cards.filter(c => c.isRef).length);

  await tr('before 1');
  // 1. the loop: ⌘K capture into Today, then Space k: drawer, a reference, one u restores it
  await P('Control+k'); await W(100); await T('Idea for the trail map'); await P('Enter'); await W(250);
  const capId = await ev(() => S.cards.find(c => c.t === 'Idea for the trail map').id); const cap0 = await info(capId);
  out.ok.captureLandsInTodayPalette = cap0.place === 'drawer' && cap0.plan === 0 && cap0.time == null && !cap0.isRef && /^plan /.test(cap0.notes);
  await pick(capId); const capS = await state(capId), u0 = await ev(() => S.undo.length);
  await keepK(); const cap1 = await info(capId);
  out.ok.keepMovesToDrawer = cap1.place === 'drawer' && cap1.plan == null && cap1.isRef && !cap1.someday && cap1.arch == null; out.ok.keepEmptiesPlanOnlyNotes = cap1.notes === '';
  out.ok.keepNoteExact = (await noteTxt()) === 'Kept in drawer Undo u' && await ev(() => !!document.querySelector('#note [data-note-undo] kbd'));   /* since da47f98 (Dec 20) a trailing " · u undo" shows as an Undo u button */ out.ok.keepIsOneUndoStep = (await ev(() => S.undo.length)) === u0 + 1;
  out.ok.keptCardLeftToday = await ev(id => !inGroup('today').some(c => c.id === id) && inGroup('ref').some(c => c.id === id), capId);
  await P('u'); await W(250); out.ok.oneUndoRestoresCaptured = (await state(capId)) === capS;

  await tr('before 2');
  // 2. every operational word goes; prose, why:, a URL, a tag and a [[link]] stay (Today's palette, no time)
  await mkCard('Link target', 'A neighbour card');
  const body = ['Worth keeping the thought itself.', 'why: the trail depends on it', 'I am waiting on a better answer.', 'This is due to an upstream dependency.', 'Repeat the experiment if results vary.', 'Every beginning is hard.', 'Read https://example.org/doc and [[Link target]] #research'];
  const ctl = ['plan Mon 16 Nov 2026', 'due Fri 20 Nov 2026', 'waiting on [[Link target]]', 'every Tue', 'p1 #urgent'];
  const fullId = await mkCard('Full state', [...body, ...ctl].join('\n'));
  await ev(id => { const c = byId(id); c.stamps = c.notes.split('\n').map((l, i) => '2026-11-10 09:' + String(10 + i)); }, fullId);
  const f0 = await info(fullId); out.info.fullBefore = {plan: f0.plan, due: f0.due, wait: !!f0.wait, rule: !!f0.rule, pri: f0.pri};
  out.ok.fullStateStartsOperational = f0.plan === 0 && f0.due != null && !!f0.wait && !!f0.rule && f0.pri === 1 && !f0.isRef;
  await pick(fullId); const fullS = await state(fullId); await keepK(); const f1 = await info(fullId);
  out.ok.fullIsReference = f1.isRef && f1.place === 'drawer' && f1.plan == null && f1.time == null && f1.end == null && f1.due == null && !f1.wait && !f1.rule && f1.pri == null && !f1.someday;
  const lines1 = f1.notes.split('\n');
  out.ok.proseSurvives = body.slice(0, 6).every(l => lines1.includes(l)); out.ok.whyUrlTagLinkSurvive = lines1.includes(body[6]) && f1.tags.includes('research') && f1.refs.includes('link target') && f1.nurl === 1;
  out.ok.waitingKeepsItsLink = lines1.includes('[[Link target]]'); out.ok.standaloneP1GoesTagStays = lines1.includes('#urgent') && !lines1.some(l => /\bp1\b/.test(l)) && f1.tags.includes('urgent');
  out.ok.controlLinesGone = !lines1.some(l => /^(plan|due|waiting on|every Tue)/.test(l)) && lines1.length === body.length + 2;
  out.ok.stampsFollowSurvivingLines = await ev(([id, keepLines]) => { const c = byId(id), ls = c.notes.split('\n'); return ls.length === c.stamps.length && keepLines.every(l => { const i = ls.indexOf(l); return i >= 0 && /^2026-11-10 09:1\d$/.test(c.stamps[i] || ''); }); }, [fullId, body.slice(0, 6)]);
  await P('u'); await W(250); out.ok.fullOneUndoExact = (await state(fullId)) === fullS;

  await tr('before 3');
  // 3. a timed card with a due, a repeat and p2 (a waiting card cannot hold a time): through the open card, real keys, Esc then Space k
  const timedId = await mkCard('Timed state', ['Notes stay.', 'plan Mon 16 Nov 2026 14:00–15:00', 'due Fri 20 Nov 2026 9:00', 'every 3 days', 'p2'].join('\n'));
  const t0 = await info(timedId); out.ok.timedStartsTimed = t0.time === 840 && t0.end === 900 && t0.due != null && !!t0.rule && t0.pri === 2;
  const timedS = await state(timedId); await ev(id => openEditor(id, false, {ins: true}), timedId); await W(250); await P('Escape'); await W(120);
  out.ok.toolbarShowsKeep = await ev(() => { const b = document.querySelector('#ed .tools [data-ea="keep"]'); return !!b && !b.hidden && b.offsetParent !== null && /^Keep\s*m8$/.test(b.textContent.trim()); });
  await P('Escape'); await W(200); await pick(timedId); await keepK(); const t1 = await info(timedId);   // card keys act once it is closed: Esc, then m8
  out.ok.openCardKeepCloses = await ev(() => !S.ed); out.ok.timedKept = t1.isRef && t1.time == null && t1.end == null && t1.plan == null && t1.due == null && !t1.rule && t1.pri == null && t1.notes === 'Notes stay.';
  await P('u'); await W(250); out.ok.timedOneUndoExact = (await state(timedId)) === timedS;

  await tr('before 4');
  // 4. the toolbar button does the same, one step
  const btnId = await mkCard('Button card', 'plan Mon 16 Nov 2026 16:00–16:30\nwords');
  const u1 = await ev(() => S.undo.length); await ev(id => openEditor(id, false, {ins: true}), btnId); await W(250); await ev(() => document.querySelector('#ed .tools [data-ea="keep"]').click()); await W(250);
  const b1 = await info(btnId); out.ok.toolbarKeeps = b1.isRef && b1.notes === 'words' && !(await ev(() => !!S.ed)); out.ok.toolbarKeepOneStep = (await ev(() => S.undo.length)) === u1 + 1; await P('u'); await W(200);
  out.ok.toolbarUndo = !(await info(btnId)).isRef;

  await tr('before 5');
  // 5. Someday and Priority cards can be kept; Someday ends false
  const sdId = await mkCard('A Someday thought', '#garden'); await ev(id => { act(id, 's', 'key', {quiet: true}); }, sdId); const sd0 = await info(sdId);
  await ev(id => { go('someday'); S.sel = id; renderLayer(); }, sdId); await W(150); await keepK(); const sd1 = await info(sdId);
  out.ok.somedayKept = sd0.someday && !sd0.isRef && !sd1.someday && sd1.isRef && sd1.place === 'drawer';
  const deskId = await mkCard('A Priority card', 'due Sat 21 Nov 2026\nwords', true); await ev(id => { act(id, 'desk', 'key', {quiet: true}); }, deskId); const dk0 = await info(deskId);
  await ev(id => openEditor(id, false, {ins: true}), deskId); await W(250); await P('Escape'); await W(100); await P('Escape'); await W(200); await ev(id => { goPlace(0); S.sel = id; S.p = S.desk.indexOf(id); render(); }, deskId); await W(150); await keepK(); const dk1 = await info(deskId);
  out.ok.priorityKept = dk0.inDesk && dk1.isRef && !dk1.inDesk && dk1.due == null && dk1.notes === 'words' && (await ev(() => S.desk.every(id => byId(id).place === 'desk')));

  await tr('before 6');
  // 6. not offered: an existing reference, an archived card, a calendar event. No snapshot, no change, a quiet reason; the button hides; the strip leaves k out
  const refId = await mkCard('An existing reference', 'just words'); const rf0 = await info(refId); await pick(refId); const rfS = await state(refId), ru = await ev(() => S.undo.length);
  await P('Space'); await W(520); const stripRef = await ev(() => document.querySelector('#wk').textContent); await P('Escape'); await W(100); await keepK();   // the strip waits, then m k (no +card since the cuts)
  out.ok.refStartsRef = rf0.isRef; out.ok.refRefused = (await noteTxt()) === 'Already kept' && (await state(refId)) === rfS && (await ev(() => S.undo.length)) === ru;
  await pick(capId); await P('Space'); await W(520); const stripTask = await ev(() => document.querySelector('#wk').textContent); await P('Escape'); await W(100);
  out.ok.stripLeavesKeepToMK = !/keep/.test(stripTask); out.ok.stripHidesKeepForRefs = !/keep/.test(stripRef);   // keep is m k, never on the one-level strip
  await ev(id => openEditor(id, false, {ins: true}), refId); await W(250); out.ok.toolbarHidesKeepForRef = await ev(() => document.querySelector('#ed .tools [data-ea="keep"]').offsetParent === null); await P('Escape'); await W(100);
  await keepK(); out.ok.openRefStaysOpen = (await ev(() => !!S.ed)) && (await noteTxt()) === 'Already kept'; await P('Escape'); await W(200);
  const arcId = await mkCard('Done already', 'plan Mon 16 Nov 2026'); await ev(id => act(id, 'done', 'key', {quiet: true}), arcId); const ar0 = await state(arcId), au = await ev(() => S.undo.length);
  await ev(id => { keyAct('keep', id); }, arcId); out.ok.archivedRefused = (await state(arcId)) === ar0 && (await ev(() => S.undo.length)) === au && /Archived/.test(await noteTxt());

  await tr('before 7');
  // 7. prose that is not control syntax stays, and a prose-typed Space k is guarded like dd
  const proseId = await mkCard('Prose only', ['I am waiting on a better answer.', 'This is due to an upstream dependency.', 'Repeat the experiment if results vary.', 'plan Mon 16 Nov 2026'].join('\n'));
  await pick(proseId); await W(1200); await P('Space'); await W(40); await P('k'); await W(200); const g1 = await info(proseId); const gNote = await noteTxt();
  out.ok.oldSpaceKPointsToMK = !g1.isRef && /m 0–8 a place/.test(gNote);   // Space k retired 5 Dec 2026: it keeps nothing and names the new key
  await keepK(); const g2 = await info(proseId); out.ok.afterPauseKeeps = g2.isRef && g2.notes === ['I am waiting on a better answer.', 'This is due to an upstream dependency.', 'Repeat the experiment if results vary.'].join('\n');

  await tr('before 8');
  // 8. in INSERT, Space k is text; bare k is up and K is peek (not Keep)
  const insId = await mkCard('Insert test', 'plan Mon 16 Nov 2026\nline one'); await ev(id => openEditor(id, false, {ins: true}), insId); await W(250); await T(' k'); await W(100);
  const ins = await ev(() => ({m: S.ed.v.m, v: byId(S.ed.id).notes})); out.ok.insertTypesSpaceK = ins.m === 'i' && ins.v.split('\n').includes(' k'); await P('Escape'); await W(100); await P('Escape'); await W(250);
  await pick(insId); await P('K'); await W(200); out.ok.kStillPeeks = await ev(() => !!document.querySelector('#peek')); await P('Escape'); await W(100);
  out.ok.insertCardNotKept = !(await info(insId)).isRef;

  await tr('before 9');
  // 9. :keep from the command line, on a selected card and on an open card
  const cmdId = await mkCard('Command keep', 'plan Mon 16 Nov 2026\nwords'); await pick(cmdId); await P(':'); await W(100); await T('keep'); await W(100); await P('Enter'); await W(250); out.ok.colonKeepOnSelected = (await info(cmdId)).isRef;
  const cmd2 = await mkCard('Command keep two', 'plan Mon 16 Nov 2026\nwords'); await ev(id => openEditor(id, false, {ins: true}), cmd2); await W(250); await P('Escape'); await W(100); await P(':'); await W(100); await T('keep'); await W(100); await P('Enter'); await W(300);
  out.ok.colonKeepOnOpenCard = (await info(cmd2)).isRef && await ev(() => !S.ed);

  await tr('before 10');
  // 10. a repeat that has been done before can be kept; its Done history stays and no invariant fails
  const repId = await mkCard('Water the garden', 'every Tue\nplan Mon 16 Nov 2026\nnotes'); await ev(id => act(id, 'done', 'key', {quiet: true}), repId);
  const rp0 = await ev(id => ({occ: S.cards.filter(c => c.occOf === id).length, rule: !!byId(id).rule}), repId); await ev(id => openEditor(id, false, {ins: true}), repId); await W(250); await P('Escape'); await W(100); await P('Escape'); await W(200); await pick(repId); await keepK(); const rp1 = await info(repId);
  out.ok.repeatWithHistoryKept = rp0.occ === 1 && rp0.rule && rp1.isRef && !rp1.rule && (await ev(id => S.cards.filter(c => c.occOf === id).length, repId)) === 1;

  await tr('before 11');
  // 11. Review still draws from references, and a kept card joins them; search, peek and links find it
  const rv = await ev(([id]) => { rvSync(); return {kept: !!S.rv[id], refsInPool: S.cards.filter(c => c.isRef && rvPool(c)).length, refs: S.cards.filter(c => c.isRef).length}; }, [fullId]);
  await pick(fullId); await keepK(); const rv2 = await ev(([id]) => { rvSync(); return {kept: !!S.rv[id]}; }, [fullId]);
  out.ok.keptCardJoinsReview = await ev(id => tagCards('reference').main.concat(tagCards('reference').also).some(c => c.id === id), fullId); out.info.review = rv;   // Dec 7 (D-67, D-68): a kept card waits in Kept (Space 8); Review's seven rules leave references alone
  out.ok.searchFindsKept = await ev(() => drawerFind('Full state').some(r => r.kind === 'card' && byId(r.id).t === 'Full state'));
  out.ok.linkSurvivesInBothDirections = await ev(() => linksOut(S.cards.find(c => c.t === 'Full state')).some(l => l.c.t === 'Link target') && linksIn(S.cards.find(c => c.t === 'Link target')).some(l => l.c.t === 'Full state'));

  await tr('before 12');
  // 12. export and import keep it kept: the .md has no plan line and place: drawer
  const ex = await ev(() => { const f = O.ownFiles('all').fs.find(x => /full-state\.md$/.test(x.name)); const m = f && O.mdParse(f.text); return m && {place: m.place, someday: m.someday, arch: m.arch, hasPlan: /(^|\n)(plan|due|waiting on|every) /.test(m.notes), p1: /\bp1\b/.test(m.notes)}; });
  out.ok.exportKeepsItKept = !!ex && ex.place === 'drawer' && !ex.someday && !ex.arch && !ex.hasPlan && !ex.p1; out.info.export = ex;

  await tr('before 13');
  // 13. the model's own checks: nothing failed along the way
  const fails1 = await ev(() => ({f: S.m.fails, m: S.m.modelFails, l: S.m.linkFails})); out.ok.noInvariantFailed = fails1.f === fails0.f && fails1.m === fails0.m && fails1.l === fails0.l; out.info.fails = [fails0, fails1];
  // 13b. with a Visual range lit, m k keeps every card in it, one undo step (5 Dec 2026: ranges for keep)
  { await ev(() => { go('later'); const l = selList(); S.sel = l[0]; renderLayer(); }); await W(200); const ids = await ev(() => selList().slice(0, 2)); const s0 = await Promise.all(ids.map(state)); await P('V'); await W(150); await P('j'); await W(120); const nv = await ev(() => visIds().length);
    const vu = await ev(() => S.undo.length); await keepK(); const k1 = await Promise.all(ids.map(info)); out.ok.visualRangeKeepsBoth = nv === 2 && k1.every(c => c.isRef) && (await ev(() => S.undo.length)) === vu + 1;
    await P('u'); await W(200); const s1 = await Promise.all(ids.map(state)); out.ok.visualRangeOneUndo = s0.every((s, i) => s === s1[i]); await P('Escape'); await W(120); }
  // 13c. the which-key strip still fits the window (it clipped at 1024 until its gap went from 10 to 7)
  { const fit = []; for(const w of [1024, 1180, 1440]){ await page.setViewportSize({width: w, height: Math.round(w * 0.7)}); await W(150); await ev(() => { go('today'); const l = loose(); S.sel = l[0].id; S.zone = 'pal'; renderLayer(); }); await W(150); await P('Space'); await W(520);
      const r = await ev(() => { const e = document.querySelector('#wk'), f = e.firstElementChild.getBoundingClientRect(), l = e.lastElementChild.getBoundingClientRect(); return {left: Math.round(f.left), right: Math.round(l.right), vw: innerWidth, keep: /kkeep/.test(e.textContent), times: /give times/i.test(e.textContent)}; }); fit.push([w, r]); await P('Escape'); await W(100); }
    await page.setViewportSize({width: 1512, height: 982}); await W(150); out.info.stripFit = fit; out.ok.stripFits = fit.every(([, r]) => r.left >= 0 && r.right <= r.vw); out.ok.stripHasNoGiveTimes = fit.every(([, r]) => !r.times); }   // Space T was removed (17 Nov 2026)
  // 14. a calendar event is not kept (its time belongs to its calendar). Last, because an imported timed event trips the model's old `no appt` check on main too
  await ev(() => { O.icsImport(['BEGIN:VCALENDAR', 'VERSION:2.0', 'BEGIN:VEVENT', 'UID:keep-test-1@example.org', 'DTSTART:20261116T120000', 'DTEND:20261116T130000', 'SUMMARY:Fictional lunch', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n'), 'test.ics'); }); await W(250);
  const calId = await ev(() => { const c = S.cards.find(x => x.cal && x.t === 'Fictional lunch'); return c && c.id; });
  if(calId){ const cs = await state(calId), cu = await ev(() => S.undo.length); await ev(id => keyAct('keep', id), calId); out.ok.calendarEventRefused = (await state(calId)) === cs && (await ev(() => S.undo.length)) === cu && /calendar/i.test(await noteTxt()); } else out.ok.calendarEventRefused = 'no calendar card';
  out.info.trace = trace; out.info.console = [...new Set(cons)].slice(0, 6); out.errs = errs.filter(e => !/^dialog/.test(e)); out.failed = Object.entries(out.ok).filter(([, v]) => v !== true).map(([k]) => k); out.pass = !out.failed.length && !out.errs.length; return out; }
