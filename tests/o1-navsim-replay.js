async (page, ctx, bn) => { if(typeof ctx === 'string') bn = ctx;
  // NAV-SIM.md pass 1, keystroke by keystroke. K counts each key press; typed text counts one per character; ⇧ and CTRL count as keys
  const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if(m.type() === 'error') errs.push('console: ' + m.text()); });
  await page.clock.install({time: new Date('2026-11-16T08:10:00')});
  await page.goto('file:///workspace/lifeos/DeskNotes.html?seed=navsim&now=2026-11-16T08:10'); await page.evaluate(() => localStorage.clear()); await page.reload(); await page.waitForTimeout(300);
  const ev = (f, a) => page.evaluate(f, a);
  const st = () => ev(() => { const M = O, S = M.S, t = id => id && M.byId(id) ? M.byId(id).t : null;
    return {mode: S.mode, pile: S.pile, zone: S.zone, sel: t(S.sel), cur: t(M.current()), desk: S.desk.map(t), primary: t(S.desk[S.p]), loose: M.loose().map(c => c.t), ed: S.ed ? {t: M.byId(S.ed.id).t, m: S.ed.v.m, title: document.querySelector('#ed-title').value, notes: document.querySelector('#ed-notes').value} : null, tc: S.tc ? {st: S.tc.st, s: S.tc.s, e: S.tc.e} : null, ask: S.ask && S.ask.kind}; });
  const where = t => ev(t => { const c = O.S.cards.find(x => x.t === t); if(!c) return null; return {g: O.group(c), place: c.place, time: c.time, end: c.end, wait: c.wait && c.wait.on, plan: c.plan, notes: c.notes, arch: c.arch}; }, t);
  let K = 0; const log = [];
  async function keys(spec){ // tokens: ␣ ↵ Esc ⌫ ↓ C-x ⌘K, "typed text", anything else a key; ⇧ letters are typed as capitals and count 2
    const toks = spec.match(/"[^"]*"|\S+/g) || [];
    for(const tk of toks){
      if(tk[0] === '"'){ const txt = tk.slice(1, -1).replace(/_/g, ' '); for(const ch of txt){ await page.keyboard.type(ch); K += /[A-Z$!?:"]/.test(ch) ? 2 : 1; } continue; }
      const map = {'␣': ' ', '↵': 'Enter', 'Esc': 'Escape', '⌫': 'Backspace', '↓': 'ArrowDown'};
      if(tk === '⌘K'){ await page.keyboard.press('Meta+k'); K += 2; }
      else if(/^C-.$/.test(tk)){ await page.keyboard.press('Control+' + tk[2]); K += 2; }
      else if(map[tk]){ await page.keyboard.press(map[tk]); K += 1; }
      else if(tk.length === 1){ await page.keyboard.type(tk); K += /[A-Z:?$]/.test(tk) ? 2 : 1; }
      else { for(const ch of tk){ if(ch === '␣'){ await page.keyboard.press(' '); K++; } else { await page.keyboard.type(ch); K += /[A-Z:?$]/.test(ch) ? 2 : 1; } } }
      await page.waitForTimeout(15);
    } await page.waitForTimeout(60); }
  const res = {}, ok = {};
  const task = async (n, spec, check) => { const k0 = K; await keys(spec); const r = await check(); res[n] = {keys: spec, K: K - k0, ...r}; ok[n] = Object.entries(r).filter(([k]) => k.startsWith('ok')).every(([, v]) => v === true); };
  // T1 morning triage: Today opens on the no-time palette with the first card selected
  await task('T1', '␣1 m2 m0 m7 dd m2 m7 dd m "wait_Sam" ↵ m0 j ↵', async () => { const s = await st();
    const W = {};
    for(const t of ['Renew passport photo', 'Call plumber about the leak', 'Gift for Mia', 'Ski deals newsletter', 'Book the dentist', 'Read the garden article', 'Old raffle ticket', 'Quote from Sam for the deck', 'Call the bank about the fee', 'Car insurance']) W[t] = await where(t);
    return {s, okPassport: W['Renew passport photo'].g === 'd1', okPlumber: W['Call plumber about the leak'].place === 'desk', okMia: W['Gift for Mia'].g === 'someday', okSki: W['Ski deals newsletter'].arch === 'tossed',
      okDentist: W['Book the dentist'].g === 'd1', okArticle: W['Read the garden article'].g === 'someday', okRaffle: W['Old raffle ticket'].arch === 'tossed', okSam: W['Quote from Sam for the deck'].wait === 'Sam',
      okBank: W['Call the bank about the fee'].place === 'desk', okCarBack: W['Car insurance'].g === 'today', okSelWater: s.sel === 'Water the plants'}; });
  // T2 plan Today on the dial (now 8:10): ONE phrase, ONE ↵ (queue item 9): m and a start and its length (@9 60m, @13 30m), or m @ ↵ ↵ for the next open 15 minutes (Dec 7: m holds the time)
  await task('T2', '2l m "@9_60m" ↵ 2h m "@" ↵ ↵ l m "@13_30m" ↵', async () => { const a = await where('Draft trip costs'), b = await where('Water the plants'), c = await where('Renew library card'), s = await st();
    return {s, a: [a.time, a.end], b: [b.time, b.end], c: [c.time, c.end], okTrip: a.time === 540 && a.end === 600, okWater: b.time === 495 && b.end === 510, okLib: c.time === 780 && c.end === 810, okNoCursor: s.tc === null}; });
  // T3 work from Priority: plumber done; the bank card: a note, done
  await task('T3', '␣0 x l i "fee_refunded_$35" Esc Esc x', async () => { const a = await where('Call plumber about the leak'), b = await where('Call the bank about the fee'), s = await st();
    return {s, okPlumber: a.arch === 'done', okBank: b.arch === 'done', okNote: /fee refunded \$35/.test(b.notes), okClosed: s.ed === null}; });
  // T3b capture mid-work: ⌘K from anywhere, one line, ↵; the card lands in Today and Priority stays as it was
  await task('T3b', '⌘K "Buy_filters" ↵', async () => { const a = await where('Buy filters'), s = await st(); return {s, okToday: a && a.g === 'today' && a.time == null, okClosed: s.ed === null, okDesk: s.desk.length === 1, okStayed: s.mode === 'rest'}; });
  // T4 find a tag with Space Space; ↵ takes the top match (the tag); 3j i opens the third card in Insert (↵ would open it in Normal)
  await task('T4', '␣ ␣ "garden" ↵ 3j i', async () => { const s = await st(); return {s, okOpen: !!s.ed && s.ed.t === 'Raised bd quote', okInsert: s.ed && s.ed.m === 'i'}; });
  // T5 edit in vim: the title typo, then a line at the end
  await task('T5', 'Esc gg w a e Esc G i "Ask_Lee_by_Fri" Esc', async () => { const s = await st(); return {s, okTitle: s.ed && s.ed.title === 'Raised bed quote', okLine: s.ed && /\nAsk Lee by Fri$/.test('\n' + s.ed.notes.trimEnd()), okNormal: s.ed && s.ed.m === 'n'}; });
  // T6 link to another card, close, back to Today
  await task('T6', 'o [[ "budg" ↵ Esc Esc ␣1', async () => { const a = await where('Raised bed quote'), s = await st(); return {s, notes: a.notes, okLink: /\[\[Garden budget\]\]/.test(a.notes), okLine: /Ask Lee by Fri/.test(a.notes), okToday: s.mode === 'today' && !s.ed}; });
  // T7 end of day (17:30): two blocks done with x and ., Renew card to Tomorrow, Trail map to Later, then review
  await page.clock.fastForward('09:20:00'); await page.waitForTimeout(100);
  const now = await ev(() => O.nowMin());
  await task('T7', '␣1 j gg x . w m2 k 2l m6 ␣r m2 j j m2', async () => { const rv = await ev(() => O.S.rvLog.filter(x => x.day === O.S.day).map(x => { const c = O.byId(x.id); return {t: c.t, out: x.out, g: O.group(c), g0: x.g0}; })); const W = {}; for(const t of ['Water the plants', 'Draft trip costs', 'Renew library card', 'Trail map', 'Boiler service', 'Learn three knots', 'Return the drill', 'Bird feeder']) W[t] = await where(t); const s = await st();
    return {s, W: Object.fromEntries(Object.entries(W).map(([k, v]) => [k, v.arch || v.g])), okDone: W['Water the plants'].arch === 'done' && W['Draft trip costs'].arch === 'done', okLib: W['Renew library card'].g === 'd1', okTrail: W['Trail map'].g === 'later',
      rv, okReview: rv.length === 4 && rv.map(x => x.out).join() === 'plan,keep,keep,plan' && rv.every(x => x.out === 'plan' ? x.g === 'd1' : x.g === x.g0), okBack: s.mode === 'today'}; });
  // T8 Later and Someday: the weekly look-over; the tile clears at the end of each list
  const look0 = await ev(() => ({later: O.lookDue('later'), someday: O.lookDue('someday')}));
  await task('T8', '␣6 j j m7 j dd j j j G ␣7 5j C-d m6 dd G', async () => { const s = await st(), look = await ev(() => ({later: O.lookDue('later'), someday: O.lookDue('someday')}));
    return {s, look0, look, okLook: look0.later && look0.someday && !look.later && !look.someday}; });
  const fin = await ev(() => { const m = O.metrics(); return {lost: m.lost, fails: O.S.m.fails, modelFails: O.S.m.modelFails || 0, linkFails: O.S.m.linkFails || 0}; });
  return {bn, now, K, ok, allOk: Object.values(ok).every(Boolean) && !errs.length && fin.lost === 0 && !fin.fails, fin, errs, res};
}
