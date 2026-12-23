async (page, bn) => {
  const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if(m.type() === 'error') errs.push('console: ' + m.text()); });
  const ev = (f, a) => page.evaluate(f, a), W = ms => page.waitForTimeout(ms || 30), P = k => page.keyboard.press(k), T = t => page.keyboard.type(t);
  await page.goto('file:///workspace/lifeos/DeskNotes.html?now=2026-11-15T07:30'); await ev(() => localStorage.clear()); await page.reload(); await W(500);
  const out = {};
  // negative invariant tests: each fault must be caught (each poke marks its card changed, as the app's own writers do)
  out.neg = await ev(() => { const M = window.O, S = M.S, res = {}; const f0 = () => S.m.modelFails || 0;
    const ref = S.cards.find(c => c.isRef); let b = f0(); ref.plan = S.day; wixDirty(ref); M.check('neg-ref'); res.refDated = f0() > b; ref.plan = null; wixDirty(ref);
    const sd = S.cards.find(c => c.place === 'drawer' && !c.isRef && c.someday); b = f0(); sd.isRef = true; wixDirty(sd); M.check('neg-refflag'); res.refFlagWrong = f0() > b; sd.isRef = false; wixDirty(sd);
    b = f0(); ref.time = 600; wixDirty(ref); M.check('neg-ref-t'); res.refTimed = f0() > b; ref.time = null; wixDirty(ref);
    const t = S.cards.find(c => c.place === 'drawer' && !c.isRef && c.time != null); b = f0(); const e0 = t.end; t.end = null; wixDirty(t); M.check('neg-cal'); res.timedOffCal = f0() > b; t.end = e0; wixDirty(t);
    b = f0(); t.end = t.time - 10; wixDirty(t); M.check('neg-end'); res.endBeforeStart = f0() > b; t.end = e0; wixDirty(t);
    b = f0(); t.appt = true; wixDirty(t); M.check('neg-fixed'); res.fixedFlag = f0() > b; t.appt = false; wixDirty(t);
    const u = S.cards.find(c => c.place === 'drawer' && !c.isRef && c.time == null && c.plan === S.day); b = f0(); u.end = 700; u.time = null; wixDirty(u); M.check('neg-untimed'); res.untimedEndOnly = f0() === b ? 'not on calendar (by design)' : 'fail'; u.end = null; wixDirty(u);
    b = f0(); M.check('neg-clean'); res.cleanAfter = f0() === b; S.m.modelFails = 0; S.m.fails = 0; S.m.linkFails = 0; return res; });

  // swap ask: Esc pops only the ask; j ↵ picks
  const fill = await ev(() => { const M = window.O; while(M.S.desk.length < 3){ const c = M.loose().find(c => !c.wait && !c.isRef); M.toNow(c.id, 'key'); } M.go('today'); return M.S.desk.length; });
  await T('m0'); await W(80); const a1 = await ev(() => O.S.ask && O.S.ask.kind); await P('Escape'); await W(60);
  out.swap = {fill, ask: a1, after: await ev(() => [O.S.ask, O.S.sel != null, O.S.desk.length])};
  await T('m0'); await W(60); await T('j'); await P('Enter'); await W(80); out.swapPick = await ev(() => [O.S.ask, O.S.desk.length, O.S.mode]);
  // a drop on the dial opens the end stage of the time cursor; a click away keeps 15 min
  const st = {days: 0, acts: 0, tcs: 0, drags: 0, dragOK: 0, dockDrags: 0, dockOK: 0, maxEsc: 0, stuck: 0, finds: 0, vimEdits: 0, lfinds: 0, cmds: 0, reps: 0};
  let seed = 7; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pk = a => a[Math.floor(r() * a.length)];
  const home = async () => { let n = 0; while(n < 10 && await ev(() => O.S.mode !== 'rest' || !!O.S.ask || !!O.S.ed || !!O.S.tc || !!O.S.cmd || !!O.S.lf || document.querySelector('#help').classList.contains('on'))){ await P('Escape'); await W(25); n++; } st.maxEsc = Math.max(st.maxEsc, n); if(n >= 10) st.stuck++; };
  const dragTo = async (from, to) => { await page.mouse.move(from[0], from[1]); await page.mouse.down(); for(let i = 1; i <= 8; i++) await page.mouse.move(from[0] + (to[0] - from[0]) * i / 8, from[1] + (to[1] - from[1]) * i / 8); await W(60); await page.mouse.up(); await W(80); };
  for(let d = 0; d < 12; d++){
    await home(); await P(' '); await T('1'); await W(100);
    // time the first few cards with no time, one m @ ↵ each (Space t until 7 Dec), with random cursor moves
    for(let n = 0; n < 4; n++){ if(!(await ev(() => { const l = O.loose().filter(c => !c.wait && !c.isRef); if(!l.length) return false; O.S.sel = l[0].id; O.S.zone = 'pal'; return true; }))) break; await T('m'); await W(40); await T('@'); await P('Enter'); await W(60);
      for(let i = 0; i < 1 && await ev(() => !!O.S.tc); i++){ const mv = pk(['', '2j', 'w', 'l', '3l', 'b', 'k', '930', '90m', '9-1030', '1100 45']); await T(mv); if(!/^\d/.test(mv) && r() < .2){ await T(':'); await T(pk(['9', '13', '2pm', '7:30'])); await P('Enter'); st.cmds++; } if(await ev(() => !!O.S.tc)) await P(pk(['Enter', 'Enter', 'Escape'])); st.tcs++; } }   /* one phrase, one ↵ (or Esc): the cursor has no end stage, so the typed phrases join the moves and the second ↵ is gone */
    for(let j = 0; j < 6; j++){
      await home(); await P(' '); await T('1'); await W(80);
      if(r() < .5){ await T('j'); const nm = await ev(() => O.todayMarks().length); if(nm) await T(String(1 + Math.floor(r() * nm)) + 'l'); }
      else await T(pk(['l', '2l', '4l', 'G', 'gg']));
      const k = pk(['m2', 'm7', 'x', 'dd', 'm0', 'm3', 'K', 'mwait', '↵', 'm1', 'm6', 'm@', 'C-a', 'C-x', '.']);   // Dec 7: x done, K peek, m wait, m @
      if(k === 'mwait' || k === 'm@'){ await T('m'); await W(40); if(k === 'm@'){ await T('@'); await P('Enter'); } else { await T('wait Kai'); await P('Enter'); } } else if(k === 'K'){ await T('K'); await W(60); await P('Escape'); } else if(k === '↵') await P('Enter'); else if(k.startsWith('C-')) await P('Control+' + k[2]); else await T(k);
      await W(60); st.acts++; if(k === '.') st.reps++;
      const ak = await ev(() => O.S.ask && O.S.ask.kind);
      if(ak === 'wait'){ await T('Kai'); await P('Enter'); }
      if(ak === 'swap'){ if(r() < .5) await P('Escape'); else { await T('k'); await P('Enter'); } }
      if(await ev(() => !!O.S.tc)){ await T(pk(['3j', 'w', '9-1030', ''])); await P('Enter'); }
      if(await ev(() => !!O.S.ed)){ // a few vim edits, then close
        for(let i = 0; i < 3; i++){ await T(pk(['"x"', 'note ', 'p2 '])); }
        await P('Escape'); for(let i = 0; i < 4; i++) await T(pk(['w', 'b', 'x', 'dw', 'u', 'A!', '0', '$', 'j', 'k', 'yyp', 'J', '~', 'dd', 'u', 'ciw', 'gg', 'G']));
        if(await ev(() => O.S.ed && O.S.ed.v.m === 'i')) await P('Escape'); st.vimEdits++; await P('Escape'); await W(60); }
      // a drag from the palette onto the dial
      if(r() < .5){ await home(); await P(' '); await T('1'); await W(80);
        const b = await ev(() => { const e = document.querySelector('#layer .pal .cc'); if(!e) return null; const q = e.getBoundingClientRect(); return [q.x + q.width / 2, q.y + q.height / 2, e.dataset.id]; });
        const dial = await ev(() => { const s = O.S.s, st = document.querySelector('#stage').getBoundingClientRect(); return [st.x + (500 + Math.random() * 500) * s, st.y + 560 * s]; });
        if(b){ st.drags++; const before = await ev(i => O.byId(i).time, b[2]); await dragTo(b, dial);
          const tc = await ev(() => O.S.tc && O.S.tc.st); st.dropTc = st.dropTc || {}; st.dropTc[tc] = (st.dropTc[tc] || 0) + 1; if(tc){ await T(pk(['', 'j', '2j'])); await P(pk(['Enter', 'Escape'])); }
          if(await ev(([i, t]) => O.byId(i).time !== t, [b[2], before])) st.dragOK++; else { st.why = st.why || {}; const w = await ev(i => { const c = O.byId(i); return c.wait ? 'waiting' : c.isRef ? 'ref' : 'other:' + c.t; }, b[2]); st.why[w] = (st.why[w] || 0) + 1; } } }
    }
    // a pile, a card, onto a dock tile
    await home(); await P(' '); await T(pk(['2', '3', '4', '6', '7'])); await W(100); await T('j'); await W(40);
    const card = await ev(() => { const e = document.querySelector('#layer .cc.sel') || document.querySelector('#layer .cc'); if(!e) return null; const q = e.getBoundingClientRect(); return [q.x + q.width / 2, q.y + q.height / 2, e.dataset.id]; });
    if(card){ const g = pk(['today', 'd3', 'someday']); const tile = await ev(g => { const q = document.querySelector(`#bar .pile[data-g="${g}"]`).getBoundingClientRect(); return [q.x + q.width / 2, q.y + q.height / 2]; }, g);
      st.dockDrags++; await dragTo(card, tile); const dk = await ev(([i, g]) => { const c = O.byId(i); return {ok: O.group(c) === g, t: c.t, g: O.group(c), due: c.due, day: O.S.day, wait: !!c.wait}; }, [card[2], g]); if(dk.ok) st.dockOK++; else (st.dockWhy = st.dockWhy || []).push({to: g, ...dk}); }
    // find here, the drawer, the command line
    await home(); await P(' '); await T('6'); await W(60); await T('/'); await W(60); st.lfinds += await ev(() => !!O.S.hf) ? 1 : 0; await T('e'); await P(pk(['Enter', 'Escape'])); await W(60);   // / searches the board you are on (Dec 7)
    await home(); await P(' '); await P(' '); await W(60); const q = await ev(() => { const o = O.S.cards.filter(c => c.place === 'drawer'); return o[Math.floor(Math.random() * o.length)].t.slice(0, 5); }); await T(q); await P(pk(['Enter', 'ArrowDown'])); await W(60); st.finds++;
    if(await ev(() => !!O.S.ed)){ await P('Escape'); await P('Escape'); }
    await home(); await T(':'); await T(pk(['tod', 'some', 'new', 'help'])); await P('Enter'); await W(60); st.cmds++;
    await home(); const rn = await ev(() => O.reviewCount()); if(rn){ await P(' '); await T('r'); await W(60); for(let i = 0; i < 8 && await ev(() => O.S.mode === 'review'); i++){ await T(pk(['h', 'l', 'l', 'm7', 'dd'])); await W(40); } }
    await home(); await ev(() => O.newDay()); st.days++;
    const inv = await ev(() => { const M = O; M.check('day'); return [M.S.m.fails || 0, M.S.m.linkFails || 0, M.S.m.modelFails || 0, M.metrics().lost]; }); if(inv.some(x => x)){ out.failDay = {d, inv}; break; }
  }
  out.st = st; out.final = await ev(() => { const M = O, m = M.metrics(); return {fails: M.S.m.fails || 0, linkFails: M.S.m.linkFails || 0, modelFails: M.S.m.modelFails || 0, lost: m.lost, total: m.total, undo: m.undo, timed: m.timed}; });
  const real = errs.filter(x => !/neg-/.test(x)); out.errs = real.slice(0, 8); out.negLogged = errs.length - real.length; out.pass = !real.length && !out.final.fails && !out.final.linkFails && !out.final.modelFails && out.final.lost === 0 && !st.stuck && Object.values(out.neg).every(v => v === true || /by design/.test(v)); return out; }
