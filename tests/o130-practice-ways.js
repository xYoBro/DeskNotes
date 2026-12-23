async (page, ctx, bn) => {
  // Dec 23: Shift → plays the whole run by itself; the ways into the practice window and out of it, back to where you were; then the values and slips the run leans on. Made-up notes only.
  const URL = 'file:///workspace/lifeos/DeskNotes.html', out = {ok: {}, info: {}}, errs = [], W = ms => page.waitForTimeout(ms || 60), ev = (f, a) => page.evaluate(f, a);
  page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if(m.type() === 'error' && !/Blocked autofocus/.test(m.text())) errs.push(m.text().slice(0, 200)); });
  page.setDefaultTimeout(8000);
  const P = k => page.keyboard.press(k), KEY = {'↵': 'Enter', Esc: 'Escape', '⌘K': 'Control+k', 'CTRL-A': 'Control+a', 'CTRL-X': 'Control+x'};
  const fresh = async (q = '') => { await page.goto(URL + q); await page.waitForFunction(() => window.__deskReady); await ev(() => { localStorage.clear(); }); await page.goto(URL + q); await page.waitForFunction(() => window.__deskReady); await W(300); };
  const cmd = async c => { await P(':'); await page.keyboard.type(c); await P('Enter'); await page.waitForSelector('#tutor[open]'); };
  const frame = async () => { for(let i = 0; i < 80; i++){ const f = page.frames().find(f => /tutor=desk/.test(f.url())); if(f && await f.evaluate(() => typeof T === 'object' && T.steps.length > 0).catch(() => false)) return f; await W(100); } throw new Error('no practice desk'); };
  const at = f => f.evaluate(() => { const x = T.steps[T.i]; return x ? {i: T.i, n: T.steps.length, go: ttSay(x.go, x), keys: ttSplit(ttSay(x.keys, x)), raw: ttSay(x.keys, x), again: !!x.again} : {end: true}; });
  const press = async keys => { for(const k of keys){ if(k.t != null) await page.keyboard.type(k.t); else await P(KEY[k.k] || k.k); await W(25); } };
  const walk = async (f, label, each) => { const seen = [], bad = []; for(let s = 0; s < 60; s++){ const x = await at(f); if(x.end) break; seen.push(x.go); if(each) await each(x); await press(x.keys);
      let moved = false; for(let i = 0; i < 25 && !moved; i++){ await W(60); const y = await at(f); moved = y.end || y.i > x.i; } if(!moved){ bad.push(`${label} ${x.i + 1}: ${x.go} [${x.raw}] ` + await f.evaluate(() => JSON.stringify({mode: S.mode, ed: S.ed && byId(S.ed.id).t, m: S.ed && S.ed.v && S.ed.v.m, note: document.querySelector('#note').textContent, sel: S.sel && byId(S.sel) && byId(S.sel).t}))); break; } }
    return {seen, bad}; };

  const ended = () => page.waitForSelector('.tt-page:not([hidden]) h1', {timeout: 3000}).then(() => true, () => { errs.push('no end page'); return false; });

  await fresh();
  // ===== 4. Shift → plays every step itself
  await cmd('tutor'); await P('Enter'); { const f = await frame(), stuck = []; await f.evaluate(() => { T.pace = .4; }); for(let s = 0; s < 60; s++){ const x = await at(f); if(x.end) break; await P('Shift+ArrowRight'); let moved = false; for(let i = 0; i < 90 && !moved; i++){ await W(100); const y = await at(f); moved = y.end || y.i > x.i; } if(!moved){ stuck.push(x.go); break; } const made = await f.evaluate(() => window.__ttHit); if(made === false) stuck.push('no result: ' + x.go); }
    out.info.play = stuck; out.ok.showMePlaysAll = !stuck.length; await ended(); }
  // ===== 5. n starts the note on your own desk; u takes it back
  await P('n'); await W(400); out.info.own = await ev(() => ({ed: S.ed && byId(S.ed.id).t, notes: S.ed && byId(S.ed.id).notes, group: S.ed && group(byId(S.ed.id))})); out.ok.ownNote = /Health:: 5\/5/.test(out.info.own.notes || '');
  await page.keyboard.type('Red Keep'); await P('Escape'); await P('Space'); await P('o'); await page.keyboard.type('Health:: 4'); await P('Escape'); await P('Escape'); await W(300);
  out.ok.ownNoteWorks = await ev(() => { const c = S.cards.find(c => c.t === 'Red Keep'); return !!c && /Health:: 4\/5/.test(c.notes) && c.plan == null; });
  // ===== 6. over an open note: leaving puts you back in it, where you were
  await ev(() => { openEditor(S.cards.find(c => c.t === 'Red Keep').id); toNormal(); vplace({l: 1, c: 3}, 'n'); }); await cmd('tutor'); await P('Escape'); await W(200);
  out.ok.backInNote = await ev(() => !!S.ed && S.ed.v.m === 'n' && S.ed.v.cur.l === 1 && S.ed.v.cur.c === 3); await P('Escape'); await W(100);
  // ===== 7. ways in: a link (?tutor), help, and one line after two weeks away with what is new on the card
  await page.goto(URL + '?tutor'); await page.waitForSelector('#tutor[open]'); out.ok.link = /in five minutes/.test(await page.innerText('.tt-page')); out.ok.linkKeepsYourDesk = await ev(() => MINE === true); await P('Escape'); await W(150);
  await P('?'); await page.fill('#helpQuery', 'rusty'); out.ok.helpFinds = /Been away\?/.test(await page.innerText('#helpResults')); await page.fill('#helpQuery', 'tutorial'); out.ok.helpFinds2 = /Practice the keys/.test(await page.innerText('#helpResults')); await page.click('#helpResults [data-do=tutor]'); await page.waitForSelector('#tutor[open]'); out.ok.helpOpens = true; await P('Escape'); await W(150);
  await ev(() => { const r = ttRead(); const d = new Date(); d.setDate(d.getDate() - 23); ttKeep({last: iso(d).slice(0, 10), keys: r.keys.filter(k => k !== 'Space r')}); }); await page.goto(URL); await page.waitForFunction(() => window.__deskReady); await W(300);
  out.info.away = await page.innerText('#note'); out.ok.awayLine = /23 days away · :refresher/.test(out.info.away);
  await cmd('refresher'); { const f = await frame(); const r = await walk(f, 'away'); await ended(); out.ok.newKeys = !r.bad.length && /New since you were last here[\s\S]*review/.test(await page.innerText('.tt-page')); await P('Enter'); await W(250); out.ok.endsOnTrail = await ev(() => S.mode === 'drawer'); }
  await page.goto(URL); await page.waitForFunction(() => window.__deskReady); await W(300); out.ok.awayOnce = !/days away/.test(await page.innerText('#note'));
  // ===== 8. the two value fixes it leans on: a bare Health:: in ⌘K finds a band that only has it in its log; CTRL-X on a band's own value writes the log
  await fresh('?demo&now=2026-11-16T08:10&cixcheck'); await ev(() => localStorage.clear()); await P('Control+k'); await page.keyboard.type('Fictional start [[Fictional Keep]]'); await P('Enter'); await P('f'); await page.keyboard.type('fictional keep'); await W(150); await P('Enter'); await W(200); await P('Space'); await P('o'); await page.keyboard.type('Torches:: 5'); await P('Escape'); await P('Escape'); await W(150); await P('Escape'); await W(150);
  await P('Control+k'); await page.keyboard.type('Torches:: 4'); out.info.hint = await page.innerText('#cap i'); await P('Enter'); await W(200);
  out.ok.bareValueFindsLog = /sets Fictional Keep’s Torches/.test(out.info.hint) && await ev(() => /Torches:: 4$/.test(S.cards.find(c => isLog(c) && /^Fictional Keep/.test(c.t)).notes) && !S.cards.some(c => /^Torches/.test(c.t)));
  await ev(() => { const c = S.cards.find(c => c.t === 'Fictional Keep'); openEditor(c.id); toNormal(); }); await P('o'); await page.keyboard.type('Oil:: 3/6'); await P('Escape'); await P('Control+x'); await W(200);
  out.info.oil = await ev(() => ({b: vbuf().join('|'), log: S.cards.find(c => isLog(c) && /^Fictional Keep/.test(c.t)).notes})); out.ok.stepIsLogged = /Oil:: 2\/6/.test(out.info.oil.b) && /Oil:: 2$/.test(out.info.oil.log);
  await P('u'); await W(200); out.ok.stepUndone = await ev(() => /Oil:: 3\/6/.test(vbuf().join('|')) && !/Oil:: 2/.test(S.cards.find(c => isLog(c) && /^Fictional Keep/.test(c.t)).notes));
  // ===== 9. a value from ⌘K on a note that has one and no log yet starts its log (it made a card in Today); / on Priority finds everywhere
  await fresh(); await P('Space'); await P('1'); await P('o'); await page.keyboard.type('Fictional Vale'); await P('Enter'); await page.keyboard.type('Health:: 5/5'); await P('Escape'); await P('Escape'); await W(200); await P('Control+k'); await page.keyboard.type('Health:: 3'); out.info.hint2 = await page.innerText('#cap i'); await P('Enter'); await W(200);
  out.ok.valueStartsLog = /sets Fictional Vale’s Health/.test(out.info.hint2) && await ev(() => /Health:: 3\/5/.test(S.cards.find(c => c.t === 'Fictional Vale').notes) && !S.cards.some(c => /^Health/.test(c.t)) && S.cards.some(c => isLog(c) && /Health:: 3$/.test(c.notes))); await P('u'); await W(150);
  out.ok.valueUndone = await ev(() => /Health:: 5\/5/.test(S.cards.find(c => c.t === 'Fictional Vale').notes) && !S.cards.some(isLog)); await P('Space'); await P('0'); await ev(() => { [['Fictional Atlas', 'Status:: open\nHealth:: 9/9'], ['Fictional Shape', 'Health:: 5/5\n#template'], ['Fictional last', '']].forEach(([t, notes]) => { const c = mk(t, {place: 'drawer', notes}); derive(c); S.cards.push(c); trailAdd(c); }); }); out.ok.onlyTheLastNote = await ev(() => { const a = valueBand('health'); trailAdd(S.cards.find(c => c.t === 'Fictional Shape')); const b = valueBand('health'); trailAdd(S.cards.find(c => c.t === 'Fictional Atlas')); const s = valueBand('status'), h = valueBand('health'); return a === null && b === null && s === null && h && h.t === 'Fictional Atlas'; });
  await P('/'); await page.keyboard.type('vale'); await W(150); out.ok.slashFinds = await page.locator('#quickFind[open]').count() === 1 && /Fictional Vale/.test(await page.innerText('#quickFindlist')); await P('Escape');
  // ===== 10. slips are named while they can be put right, and a value changed on the card itself counts as well as a line in the log
  await cmd('tutor'); await P('1'); { const f = await frame(), go = async n => { for(let i = 0; i < 40; i++){ const x = await at(f); if(x.i >= n) return; await W(60); } }, why = () => page.innerText('.tt-why');
    await press((await at(f)).keys); await go(1); await P('Control+k'); await page.keyboard.type('Fictional rain [[Ash'); await P('Enter'); await W(250); out.ok.slipBracket = /both pairs of brackets/.test(await why()); await P('u'); await W(150); for(let n = 1; n < 6; n++){ await press((await at(f)).keys); await go(n + 1); }
    await P('o'); await page.keyboard.type('Health: 5/5'); await W(250); out.ok.slipColon = /One colon is ordinary text/.test(await why()); await P('Escape'); await P('d'); await P('d'); await press((await at(f)).keys); await go(7);
    await P('0'); await P('f'); await P('5'); await P('r'); await P('3'); await W(300); out.info.inPlace = await at(f); out.ok.editedInPlaceCounts = out.info.inPlace.i === 8; await P('Escape'); await P(':'); await page.keyboard.type('q'); await P('Enter'); }
  out.errs = errs; out.ok.noErrors = !errs.length; out.pass = Object.values(out.ok).every(Boolean); return out;
}
