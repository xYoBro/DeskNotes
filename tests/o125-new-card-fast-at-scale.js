// o125 (Dec 23, a new card at 200,000 notes). Past 20,000 notes the kept answers (title index, links-in map, band logs, state bands, state values, the parts, the word
// index, the undo snapshot) took in a changed card but built again over every card when a card was pushed or taken out, so the first key after a new card cost a full
// rebuild (in a log at 200,000: about 0.4 s in the stand-in, on top of the key). Now a single card pushed (a ⌘K capture, the month's first log line, a reference card
// made from a link, an imported note) or taken out (a new card closed empty) is taken in or dropped by each of them; a reorder, a new list or an undo still builds
// them again. 1. Timed: the first key in an open log after each of those stays within a generous bound of a normal key, at 2,000 and at 200,000 notes, and counted:
// at 200,000 no full build runs for them. 2. Under ?cixcheck every kept answer equals a fresh build through the same steps, a dropped log and band, and undo and redo.
// 3. Without ?cixcheck, a desk that grows past 20,000 and shrinks back under it by single cards keeps answers equal to fresh ones. Fictional data only.
// Runs in Chrome (node tests/run.js tests/o125-new-card-fast-at-scale.js chromium) and in the jsdom stand-in.
async (page, ctx, browserName) => {
  const ok = {}, info = {}, errs = [];
  for(const k of ['firstKeyAfterNewCardFast', 'noFullBuildForANewCard', 'newCardsLandWhereTheyShould', 'scaleCachesMatchAFreshBuild', 'crossingTwentyThousandMatchesAFreshBuild']) ok[k] = false;
  const ev = (f, a) => page.evaluate(f, a), W = ms => page.waitForTimeout(ms || 80);
  page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if(/cix stale/.test(m.text())) errs.push(m.text().slice(0, 160)); });
  const sec = async (name, fn) => { try { await fn(); } catch(e){ info['crash ' + name] = String(e && e.message || e).slice(0, 300); } };

  // a band of 10 notes, a state note and a band note for every 40 notes; the even bands have a log this month, the odd ones none yet; the rest plain notes, some linking
  const desk = async (N, cix) => { await page.goto('file:///workspace/lifeos/DeskNotes.html?demo&now=2026-12-19T09:00' + (cix ? '&cixcheck' : '')); await W(400);
    await ev(N => { const TAGS = ['home', 'garden', 'books', 'bikes', 'cabin', 'jazz', 'ink', 'kites'], me = deskMe().id;
      const mkN = (t, notes, extra) => { const c = mk(t, {raw: true, place: 'drawer', created: '2026-12-10 09:00', notes}); Object.assign(c, extra || {}); derive(c); setRef(c); S.cards.push(c); return c; };
      const B = Math.round(N / 40);
      for(let b = 0; b < B; b++){ const mem = []; for(let k = 0; k < 10; k++) mem.push(mkN('Fictional member ' + b + '-' + k, '#' + TAGS[k % 8] + '\nsome text about ' + k + (k === 3 ? '\nHealth: 3' : '')).t);
        const st = mkN('Fictional state ' + b, 'state of ' + b + '\nHealth:: 4/5\nSpirit:: 2 / 3');
        mkN('Fictional band ' + b, 'state: [[' + st.t + ']]\n' + mem.map(t => '- [[' + t + ']]').join('\n'));
        if(b % 2) continue;
        const lines = ['[[Fictional band ' + b + ']]']; for(let i = 0; i < 20; i++) lines.push(i % 5 === 0 ? 'Health:: ' + (i % 4 + 1) : 'went on with [[' + mem[i % 10] + ']] ' + i);
        const L = mkN('Fictional band ' + b + ' 2026-12', lines.join('\n'), {logBy: me, made: true}); L.stamps = lines.map((_, i) => i ? '2026-12-1' + (i % 9) + ' 19:' + String(10 + i).padStart(2, '0') + ':00' : null); derive(L); }
      for(let i = S.cards.length; i < N; i++) mkN('Fictional note ' + i, '#' + TAGS[i % 8] + (i % 7 === 0 ? '\nsee [[Fictional note ' + (i * 31 % N) + ']]' : '') + '\nline two of ' + i);
      mkN('Fictional plain note', 'just a plain note\nwith two lines');
      CXF++; CXM++; CXT++; render(); wixIdle(); wixSync(); }, N); await W(300); };

  // the steps that make or take out one card, each run with the log of band mid open, then the first key typed into that log; timed in the page, with counts of
  // the functions that build over every card and of the kept answers that were replaced (built again)
  const steps = N => ev(N => { const B = Math.round(N / 40), mid = 2 * Math.floor(B / 4), logT = 'Fictional band ' + mid + ' 2026-12', R = x => Math.round(x * 10) / 10;
    const F = ['svBuild', 'cxRefsIn0', 'tix0', 'wixStart'], cnt = {}, keep = {}; for(const f of F){ keep[f] = window[f]; cnt[f] = 0; window[f] = function(){ cnt[f]++; return keep[f].apply(this, arguments); }; }
    const kept = () => [['stv', SVS], ['blogs', CXK.blogs && CXK.blogs.st], ['stBands', CXK.stBands && CXK.stBands.st], ['refs', RFS], ['titles', TIX], ['snap', SNAPST], ['ids', CXG.ids], ['pos', CXG.pos], ...Object.keys(CXP).map(k => ['part ' + k, CXP[k].st])];
    const openLog = () => { if(S.ed && byId(S.ed.id) && byId(S.ed.id).t === logT) return; if(S.ed) closeEditor(true); openEditor(S.cards.find(x => x.t === logT).id); };
    const ta = () => $('#ed-notes'), key = ch => { const t = ta(), p = t.value.length; t.focus(); t.setRangeText(ch, p, p, 'end'); const a = performance.now(); t.dispatchEvent(new InputEvent('input', {bubbles: true, inputType: 'insertText', data: ch})); return performance.now() - a; };
    const cap = text => { const i = $('#capi'); capOpen(); i.value = text; i.dispatchEvent(new InputEvent('input', {bubbles: true})); capClose(true); };
    const out = {mid, steps: {}};
    try {
      openLog(); key('x'); key('y'); const ms = []; for(let i = 0; i < 9; i++) ms.push(key('abcdefghij'[i])); out.normal = R(ms.sort((a, b) => a - b)[4]);
      const run = (name, act) => { openLog(); key('z'); const n0 = S.cards.length, before = kept(); for(const f of F) cnt[f] = 0; const a = performance.now(); act(); const actMs = performance.now() - a; openLog(); const first = key('q'), second = key('r');
        const after = new Map(kept()), rebuilt = before.filter(([k, v]) => v && after.get(k) !== v).map(([k]) => k);
        out.steps[name] = {act: R(actMs), first: R(first), second: R(second), cards: S.cards.length - n0, builds: Object.fromEntries(Object.entries(cnt).filter(([, v]) => v)), rebuilt}; };
      run('capture', () => cap('Fictional captured thought'));
      run('firstLogLine', () => cap('[[Fictional band ' + (mid + 1) + ']] the first fictional line this month'));
      run('newCardClosedEmpty', () => { if(S.ed) closeEditor(true); newTask('Fictional empty card'); const c = S.cards[S.cards.length - 1]; openEditor(c.id); S.ed.fresh = 'new'; closeEditor(); });
      run('referenceFromALink', () => { if(S.ed) closeEditor(true); openEditor(S.cards.find(x => x.t === 'Fictional plain note').id); const t = ta(); t.value += '\n- [[Fictional new place]]'; t.dispatchEvent(new InputEvent('input', {bubbles: true, inputType: 'insertText', data: ']'})); closeEditor(); });
      run('import', () => { const c0 = S.cards.find(x => x.t === 'Fictional plain note'), fake = {...c0, uid: 'fictionalimport1', t: 'Fictional imported note', notes: 'brought in from another desk\n#ink', stamps: [null, null]};
        out.imported = ownImportFiles([{name: 'fictionalimport1-fictional-imported-note.md', text: mdOf(fake)}], true); });
      const b1 = S.cards.find(x => x.t === 'Fictional band ' + (mid + 1)), L1 = S.cards.find(x => x.t === 'Fictional band ' + (mid + 1) + ' 2026-12');
      out.land = {captured: S.cards.some(x => x.t === 'Fictional captured thought'), log: !!L1 && isLog(L1) && (bandLogs().get(b1) || []).includes(L1) && /first fictional line/.test(L1.notes),
        empty: !S.cards.some(x => x.t === 'Fictional empty card'), ref: S.cards.some(x => x.t === 'Fictional new place'), imported: S.cards.some(x => x.t === 'Fictional imported note'),
        logState: (() => { const tg = S.cards.find(x => x.t === 'Fictional state ' + (mid + 1)); return !!tg && stateOfBand(b1) === tg; })()};
    } finally { for(const f of F) window[f] = keep[f]; if(S.ed) closeEditor(true); }
    out.bad = CIXBAD.slice(); return out; }, N);

  await sec('1. timing', async () => {
    await desk(2000); const small = await steps(2000); await desk(200000); const big = await steps(200000); info.small = small; info.big = big;
    const names = Object.keys(big.steps); info.firstKeys = Object.fromEntries(names.map(k => [k, {at2000: small.steps[k] && small.steps[k].first, at200000: big.steps[k].first}])); info.normal = {at2000: small.normal, at200000: big.normal};
    ok.firstKeyAfterNewCardFast = names.length === 5 && names.every(k => big.steps[k].first <= big.normal * 2.5 + 15 && big.steps[k].first <= small.steps[k].first * 3 + 25);   // generous for a busy machine (before: a full build, ~0.4 s, on the first key)
    ok.noFullBuildForANewCard = names.every(k => !Object.keys(big.steps[k].builds).length && !big.steps[k].rebuilt.length);
    const l = big.land; ok.newCardsLandWhereTheyShould = l.captured && l.log && l.empty && l.ref && l.imported && l.logState && big.steps.newCardClosedEmpty.cards === 0 && big.steps.capture.cards >= 1 && big.steps.import.cards === 1 && !big.bad.length;
  });

  // ===== 2. under ?cixcheck: every kept answer is built afresh too and compared, through the same steps, a dropped log and band, and undo and redo
  await sec('2. fresh', async () => { await desk(1200, true); const before = errs.length; const r = await steps(1200);
    const more = await ev(() => { const out = {};
      const L = S.cards.find(x => isLog(x) && /^Fictional band 4 /.test(x.t)), b = S.cards.find(x => x.t === 'Fictional band 6');
      cxDropAll(new Set([L])); stateVals(); bandLogs(); stateSyncAll(); cxDropAll(new Set([b])); stateVals(); stateBandsAll(); render();
      const i = $('#capi'); capOpen(); i.value = 'Fictional undone thought'; i.dispatchEvent(new InputEvent('input', {bubbles: true})); capClose(true); stateVals();
      undo(); out.undone = !S.cards.some(x => x.t === 'Fictional undone thought'); stateVals(); redo(); out.redone = S.cards.some(x => x.t === 'Fictional undone thought'); stateVals(); cxRefsIn(); snap();
      for(const c of S.cards) if(!c.occOf) linksIn(c); out.bad = CIXBAD.slice(); return out; });
    info.fresh = {bad: r.bad, more}; ok.scaleCachesMatchAFreshBuild = !r.bad.length && !more.bad.length && more.undone && more.redone && errs.length === before; });

  // ===== 3. without ?cixcheck: past 20,000 notes and back, one card at a time; each kept answer against one built afresh
  await sec('3. crossing', async () => { await desk(19994); info.crossing = await ev(() => { const res = [], openId = () => S.ed && S.ed.id;
      const same = (a, b) => a.size === b.size && [...a].every(([k, x]) => { const y = b.get(k); return Array.isArray(x) ? !!y && y.length === x.length && x.every((c, i) => c === y[i]) : y === x; });
      const fresh = () => { const sv = stateVals(), bl = bandLogs(), sb = stateBandsAll(), rf = cxRefsIn(), tm = new Map(titleMap()), pos = cxPos(), ids = cxIds();
        const k1 = CXK.blogs.st, k2 = CXK.stBands.st, s1 = SVS, r1 = RFS; CXK.blogs.st = null; CXK.stBands.st = null; SVS = null; RFS = null;
        const r = {n: S.cards.length, stv: svSame(sv, svBuild(openId()).out), blogs: same(bl, bandLogs()), stBands: same(sb, stateBandsAll()), refs: same(rf, cxRefsIn0()), titles: same(tm, tix0().m),
          pos: S.cards.every((c, i) => pos.get(c) === i), ids: S.cards.every(c => ids.get(c.id) === c)};
        if(cxBig()){ CXK.blogs.st = k1; CXK.stBands.st = k2; SVS = s1; RFS = r1; } return r; };   // put the kept ones back, so the next step goes on from them
      const cap = text => { const i = $('#capi'); capOpen(); i.value = text; i.dispatchEvent(new InputEvent('input', {bubbles: true})); capClose(true); };
      res.push(fresh()); for(let i = 0; i < 8; i++){ cap(i === 3 ? '[[Fictional band 1]] a fictional line past the line' : i === 5 ? 'Fictional member 1-2' : 'Fictional crossing thought ' + i); stateVals(); bandLogs(); stateBandsAll(); cxRefsIn(); }
      res.push(fresh()); const gone = () => { newTask('Fictional empty ' + S.cards.length); const c = S.cards[S.cards.length - 1]; openEditor(c.id); S.ed.fresh = 'new'; closeEditor(); };
      while(S.cards.length > 20000){ const c = S.cards.find(x => /^Fictional crossing thought/.test(x.t)); if(!c) break; cxDropAll(new Set([c])); stateVals(); bandLogs(); cxRefsIn(); }
      res.push(fresh()); gone(); res.push(fresh()); cap('Fictional crossing again'); cap('Fictional crossing more'); stateVals(); bandLogs(); res.push(fresh()); gone(); res.push(fresh());
      return res; });
    const c = info.crossing; ok.crossingTwentyThousandMatchesAFreshBuild = c.length === 6 && c.some(r => r.n > 20000) && c.some(r => r.n <= 20000) && c.every(r => r.stv && r.blogs && r.stBands && r.refs && r.titles && r.pos && r.ids); });

  info.errs = errs;
  return {ok, info, pass: Object.values(ok).every(Boolean) && !errs.length};
}
