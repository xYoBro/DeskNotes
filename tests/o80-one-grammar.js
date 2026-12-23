async (page, ctx, bn) => {
  // One grammar for card verbs (the speed review, 5 Dec 2026; one key each, 7 Dec): every verb takes a count, a V range and '.'; the m box (due, waiting on,
  // a time, a band) remembers its answer, so '.' gives the next card the same one. m is the one key for where a card goes: m 0–8 at once, or m and words ↵.
  // The old Space verbs are retired: each names the new key and does nothing else. Real key presses; fictional cards only.
  if(typeof ctx === 'string') bn = ctx;
  const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('dialog', d => { errs.push('dialog: ' + d.message().slice(0, 60)); d.dismiss(); });
  await page.clock.install({time: new Date('2026-11-16T08:10:00')});
  const NAV = 'file:///workspace/lifeos/DeskNotes.html?seed=navsim&now=2026-11-16T08:10';
  const W = ms => page.waitForTimeout(ms || 90), P = k => page.keyboard.press(k), T = t => page.keyboard.type(t), ev = (f, a) => page.evaluate(f, a);
  const mb = async t => { await P('m'); await W(60); await T(t); await W(60); await P('Enter'); await W(300); };   // the m box: words, then ↵
  const sp = async k => { await P('Space'); await W(40); await P(k); await W(260); }, m = async k => { await P('m'); await W(40); await P(k); await W(260); };
  const out = {ok: {}, info: {}};
  const fresh = async () => { await page.goto(NAV); await ev(() => localStorage.clear()); await page.reload(); await W(500); };
  const noteTxt = () => ev(() => document.querySelector('#note').textContent.trim());
  const mkCards = (n, tag) => ev(([n, tag]) => { const ids = []; for(let i = 0; i < n; i++){ const c = mk(`${tag} ${i + 1}`, {notes: `words ${i + 1}`, created: iso(simNow())}); c.made = true; c.someday = false; S.cards.push(c); derive(c); setRef(c); ids.push(c.id); }
    for(const id of ids) fileKey(6, id); check('test'); go('later'); S.sel = ids[0]; render(); return ids; }, [n, tag]);
  const pickIn = async id => { await ev(id => { go('later'); S.sel = id; render(); }, id); await W(150); };
  const info = ids => ev(ids => ids.map(id => { const c = byId(id); return {place: c.place, isRef: !!c.isRef, due: c.due, wait: c.wait, time: c.time, notes: c.notes}; }), ids);
  const lst = () => ev(() => selList());

  // 1. a count on a verb: 3x finishes this card and the next two, nothing more
  await fresh(); let ids = await mkCards(5, 'Count probe'); await pickIn(ids[0]); const l0 = await lst(); const three = l0.slice(l0.indexOf(ids[0]), l0.indexOf(ids[0]) + 3);
  await P('3'); await W(40); await P('x'); await W(260); let st = await ev(ids => ids.map(id => byId(id).place), l0);
  out.ok.threeXDoneThree = three.every(id => st[l0.indexOf(id)] === 'archive') && st.filter(p => p === 'archive').length === 3;

  // 2. m 8 keeps, and '.' on the next card keeps it too (it replayed done before)
  await fresh(); ids = await mkCards(4, 'Keep probe'); await pickIn(ids[0]); await m('8'); let a = await info(ids); out.ok.m8Keeps = a[0].isRef && !a[1].isRef;
  await pickIn(ids[1]); await P('.'); await W(250); a = await info(ids); out.ok.dotRepeatsKeep = a[1].isRef && a[1].place !== 'archive' && !a[2].isRef;

  // 3. due remembers its answer: m due fri ↵, then the next card and '.', then 2. gives two more
  await fresh(); ids = await mkCards(5, 'Due probe'); await pickIn(ids[0]); await mb('due fri'); a = await info(ids); const d0 = a[0].due;
  out.ok.dueSet = d0 != null && a[1].due == null;
  await pickIn(ids[1]); await P('.'); await W(250); a = await info(ids); out.ok.dotGivesTheSameDue = a[1].due === d0 && a[2].due == null;
  await pickIn(ids[2]); await P('2'); await P('.'); await W(250); a = await info(ids); out.ok.countDotGivesTwoMore = a[2].due === d0 && a[3].due === d0 && a[4].due == null;
  const u0 = await ev(() => S.undo.length); await P('u'); await W(250); a = await info(ids); out.ok.countDotIsOneUndo = a[2].due == null && a[3].due == null && a[1].due === d0;

  // 4. waiting on: a V range asks once, and '.' waits the next card on the same person
  await fresh(); ids = await mkCards(5, 'Wait probe'); await pickIn(ids[0]); await P('V'); await W(120); await P('j'); await W(120); await mb('wait Sam');
  a = await info(ids); out.info.wait = a.map(x => x.wait); const l4 = await lst(); const nx = l4[l4.indexOf(ids[1]) + 1];
  out.ok.rangeWaitsBoth = !!a[0].wait && !!a[1].wait && !a[2].wait;
  await pickIn(ids[2]); await P('.'); await W(250); a = await info(ids); out.ok.dotWaitsOnTheSame = !!a[2].wait && JSON.stringify(a[2].wait).includes('Sam');

  // 5. m and a band's name bands the card (a new name makes the band); the band then repeats with '.'
  await fresh(); ids = await mkCards(3, 'Band probe'); await pickIn(ids[0]); await P('m'); await W(80); await T('Fictional trip'); await W(150); out.ok.mOpensTheBox = await ev(() => !!S.band && document.querySelector('#band').classList.contains('on')); await P('Enter'); await W(300); const bandId = await ev(() => { const c = S.cards.find(x => x.t === 'Fictional trip'); return c && c.id; });
  out.ok.bandMade = !!bandId && await ev(([b, id]) => byId(b).notes.includes(byId(id).t), [bandId, ids[0]]);
  await pickIn(ids[1]); await P('.'); await W(250); out.ok.dotBandsTheNext = await ev(([b, id]) => byId(b).notes.includes(byId(id).t), [bandId, ids[1]]);

  // 6. Space e and Space u are retired: a note names x and m, nothing changes
  await fresh(); ids = await mkCards(2, 'Retired probe'); await pickIn(ids[0]); const before = JSON.stringify(await info(ids)); await W(1200);
  await sp('e'); const nk = await noteTxt(); await W(300); await sp('u'); await W(200); const nm = await noteTxt();
  out.info.notes = [nk, nm]; out.ok.spaceENamesX = /^now: x is done/.test(nk); out.ok.spaceUNamesM = /^now: m due fri/.test(nm); out.ok.retiredChangeNothing = JSON.stringify(await info(ids)) === before;

  // 7. Space c opens the week; m 2 still moves the card
  await pickIn(ids[0]); await sp('c'); out.ok.spaceCOpensWeek = await ev(() => S.mode === 'week'); await P('Escape'); await W(200); await P('Escape'); await W(200);
  await pickIn(ids[1]); await m('2'); a = await info(ids); out.ok.m2Moves = await ev(id => inGroup('d1').some(c => c.id === id), ids[1]);

  // 8. a count is one step: one u takes back all of 3m2, 3x, 3dd and 3 m due fri ↵ (Dec 5, the guidebook's full read)
  for(const [name, go] of [['m2', async () => { await P('3'); await m('2'); }], ['done', async () => { await P('3'); await P('x'); await W(260); }], ['dd', async () => { await P('3'); await P('d'); await W(40); await P('d'); await W(260); }], ['due', async () => { await P('3'); await mb('due fri'); }], ['V_done', async () => { await P('V'); await W(60); await P('j'); await P('j'); await W(60); await P('x'); await W(260); }], ['V_m2', async () => { await P('V'); await W(60); await P('j'); await P('j'); await W(60); await m('2'); }]]){
    await fresh(); const ids8 = await mkCards(5, 'Undo ' + name); await pickIn(ids8[0]); const b8 = JSON.stringify(await info(ids8)); await go(); const a8 = await info(ids8);
    await P('u'); await W(250); const c8 = await info(ids8); out.info['undo_' + name] = {changed: JSON.stringify(a8) !== b8, same: JSON.stringify(c8) === b8};
    out.ok['countIsOneUndo_' + name] = JSON.stringify(a8) !== b8 && JSON.stringify(c8) === b8; }
  out.errs = errs; out.failed = Object.entries(out.ok).filter(([, v]) => v !== true).map(([k]) => k); out.pass = !out.failed.length && !errs.length;
  return out;
}
