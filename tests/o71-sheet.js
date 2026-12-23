async (page, ctx, bn) => {
  // Nov 29: the sheet and Space y. While you are in a band, the top of the right rail lays its state note out like a character sheet: fields in the note's own order under its headings,
  // marked when the band's last session changed them (with what they were); read only, a click on a field starts a value line in the log. Space y copies the band as plain text for an AI,
  // and the AI's lines paste back into the log with Space o. A TTRPG character and a kitchen remodel (fictional cards only).
  const URL = 'file:///workspace/lifeos/DeskNotes.html?demo&now=2026-11-16T20:10&cixcheck', out = {ok: {}, info: {}}, errs = [], W = ms => page.waitForTimeout(ms || 150), ev = (f, a) => page.evaluate(f, a), K = async (...ks) => { for(const k of ks){ await page.keyboard.press(k); await W(70); } };
  const cmd = async c => { await page.keyboard.press(':'); await W(80); await page.keyboard.type(c); await W(80); await page.keyboard.press('Enter'); await W(260); };   // Dec 7: the bolt-ons are commands (:ai :paste :template)
  page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if(/cix stale/.test(m.text())) errs.push(m.text().slice(0, 160)); });
  try { await ctx.grantPermissions(['clipboard-read', 'clipboard-write']); } catch(_){}
  await page.clock.install({time: new Date('2026-11-16T20:10:00')});
  await page.goto(URL); await ev(() => localStorage.clear()); await page.reload(); await W(400);
  await ev(() => { const mkN = (t, notes, extra) => { const c = mk(t, {raw: true, place: 'drawer', created: '2026-11-10 09:00', notes}); Object.assign(c, extra || {}); derive(c); setRef(c); S.cards.push(c); return c; };
    mkN('Fictional Kai', 'Kai, an Ironsworn\n## Stats\nEdge:: 2\nHeart:: 1\nIron:: 3\nShadow:: 2\nWits:: 1\n## Meters\nHealth:: 4/5\nSpirit:: 3/5\nSupply:: 4/5\nMomentum:: 2/10\nLocation:: Deepwood\n## Vows\n- Find my brother (dangerous)');
    mkN('Fictional Ves', 'a smuggler\nHealth:: 3/3'); mkN('Fictional Ironsworn', 'state: [[Fictional Kai]]\n- [[Fictional Kai]]\n- [[Fictional Ves]]');
    const L = mkN('Fictional Ironsworn 2026-11', '[[Fictional Ironsworn]]\nHealth:: 5\nReached the river ford\nHealth:: 4\nnext: cross before dark', {logBy: deskMe().id, made: true}); L.stamps = [null, '2026-11-15 19:02:00', '2026-11-15 19:40:00', '2026-11-15 20:30:00', '2026-11-15 21:15:00']; derive(L);
    mkN('Fictional Kitchen status', 'Budget spent:: 18400/25000\nPhase:: cabinets\nContractor:: Dana at Ortiz Build\nInspection:: Fri 4 Dec');
    mkN('Fictional Kitchen remodel', 'state: [[Fictional Kitchen status]]\n- [[Fictional Kitchen status]]');
    mkN('Fictional Quiet band', '- [[Fictional Ves]]'); mkN('Fictional Loose note', 'Budget:: 3\nnext: ask about the grant');
    CXF++; CXM++; CXT++; render(); });
  const openT = async t => { await K('Escape', 'Escape', 'Space', 'Space'); await W(120); await page.keyboard.type(t, {delay: 15}); await K('Enter'); await W(120);
    for(let i = 0; i < 8; i++){ if(await ev(t => S.sel && byId(S.sel) && byId(S.sel).t === t, t)) break; await K('j'); } await K('Enter'); await W(300); return ev(t => !!S.ed && byId(S.ed.id).t === t, t); };
  const sheet = () => ev(() => { const v = document.querySelector('#conn .sheet-v'); if(!v || v.closest('[hidden]') || !v.offsetParent || v.getBoundingClientRect().width < 100) return null; return {
    names: [...v.querySelectorAll('.shn')].map(x => x.textContent), heads: [...v.querySelectorAll('h4')].map(x => x.textContent), since: (v.querySelector('.shh h3 span') || {}).textContent || '',
    tiles: [...v.querySelectorAll('.sht')].map(x => x.querySelector('i').textContent + '=' + x.querySelector('b').textContent),
    rows: [...v.querySelectorAll('.shr')].map(x => x.querySelector('i').firstChild.textContent + '=' + x.querySelector('b').textContent + (x.querySelector('em') ? ' ' + x.querySelector('em').textContent : '') + (x.classList.contains('chg') ? ' *' : '') + (x.classList.contains('now') ? ' !' : '')),
    bars: v.querySelectorAll('.bar').length, inputs: v.querySelectorAll('input, textarea, [contenteditable]').length }; });
  const kai = () => ev(() => S.cards.find(c => c.t === 'Fictional Kai').notes);
  // ===== 1. the band opens with the sheet: Kai's fields in Kai's order, under Kai's headings; last session's change marked
  out.ok.bandOpens = await openT('Fictional Ironsworn'); out.info.s1 = await sheet();
  out.ok.sheetShows = !!out.info.s1 && out.info.s1.names[0] === 'Fictional Kai' && out.info.s1.heads.join(',') === 'Stats,Meters';
  out.ok.tilesAndRows = !!out.info.s1 && out.info.s1.tiles.join(',') === 'Edge=2,Heart=1,Iron=3,Shadow=2,Wits=1' && out.info.s1.rows.slice(0, 5).map(r => r.split(' ')[0]).join(',') === 'Health=4/5,Spirit=3/5,Supply=4/5,Momentum=2/10,Location=Deepwood' && out.info.s1.bars === 4;
  out.ok.lastSession = !!out.info.s1 && /^Health=4\/5 was 5 \*/.test(out.info.s1.rows[0]) && !/\*/.test(out.info.s1.rows[1]) && /Sun 19:02/.test(out.info.s1.since);
  out.ok.readOnly = !!out.info.s1 && out.info.s1.inputs === 0;
  out.ok.vowsNotFields = !!out.info.s1 && !out.info.s1.rows.some(r => /Vows|brother/.test(r));
  // ===== 2. a value logged now lands on the sheet at once, marked with what it was, shown once
  await K('Space', 'o'); await W(200); await page.keyboard.type('Face danger, a weak hit'); await K('Enter'); await page.keyboard.type('Health:: 2'); await K('Enter'); await W(250);
  out.info.s2 = await sheet();
  out.ok.landsAtOnce = !!out.info.s2 && /^Health=2\/5 was 4 \* !$/.test(out.info.s2.rows[0]) && /20:1/.test(out.info.s2.since);
  out.ok.othersQuiet = !!out.info.s2 && !/!/.test(out.info.s2.rows.slice(1).join(','));
  await K('Escape', 'Escape'); await W(200); if(await ev(() => document.querySelector('#cap').classList.contains('on'))) await K('Escape');
  // ===== 3. ⌘K [[Ves#Health]]:: 1 sets another note: it joins the sheet under its own name
  await openT('Fictional Ironsworn'); await K('Meta+k'); await W(150); await page.keyboard.type('[[Fictional Ves#Health]]:: 1', {delay: 5}); await K('Enter'); await W(300);
  if(!(await ev(() => !!S.ed))) await openT('Fictional Ironsworn');
  out.info.s3 = await sheet(); out.ok.otherNote = !!out.info.s3 && out.info.s3.names.join(',') === 'Fictional Kai,Fictional Ves' && out.info.s3.rows.some(r => /^Health=1\/3 was 3/.test(r));
  await page.screenshot({path: '/workspace/review-scratch/o71-kai.png'});
  // ===== 4. a click on a field starts the line in the log: Spirit:: typed for you, in INSERT
  await ev(() => [...document.querySelectorAll('#conn .shr')].find(x => /Spirit/.test(x.textContent)).click()); await W(300);
  out.info.after4 = await ev(() => ({t: S.ed && byId(S.ed.id).t, m: S.ed && S.ed.v && S.ed.v.m, line: (() => { const t = document.querySelector('#ed-notes'); return t.value.slice(0, t.selectionStart).split('\n').at(-1); })()}));
  out.ok.clickStartsLine = out.info.after4.t === 'Fictional Ironsworn 2026-11' && out.info.after4.m === 'i' && out.info.after4.line === 'Spirit:: ';
  await page.keyboard.type('2'); await K('Enter'); await W(200); out.ok.clickLogged = /^Spirit:: 2\/5$/m.test(await kai());
  await K('Escape'); await W(100);
  // ===== 5. Space y copies the band as plain text: state, turn, what changed, the log, how to answer
  await cmd('ai'); await W(400);
  out.info.brief = await ev(() => S.lastBrief || ''); out.info.clip = await ev(async () => { try { return await navigator.clipboard.readText(); } catch(e){ return 'unreadable: ' + e.message; } });
  const B = out.info.brief;
  out.ok.briefHasState = /^# Fictional Ironsworn$/m.test(B) && /## Fictional Kai \(the state/.test(B) && /^Health:: 2\/5$/m.test(B) && /^Spirit:: 2\/5$/m.test(B) && /## Fictional Ves/.test(B);
  out.ok.briefHasTurn = /^Next: cross before dark$/m.test(B) && /^Last: /m.test(B);
  out.ok.briefHasChanges = /^- Fictional Kai Health: 4 → 2$/m.test(B) && /^- Fictional Ves Health: 3 → 1$/m.test(B);
  out.ok.briefHasLog = /## The log/.test(B) && /Face danger, a weak hit/.test(B) && /Reached the river ford/.test(B);
  out.ok.briefHasHow = /## How to answer/.test(B) && /`Name:: value` sets a field on Fictional Kai/.test(B) && /`next: …` is the next move/.test(B);
  out.ok.briefNoIds = !/\^[a-z0-9]{3}\b|\{2026-/.test(B);
  out.ok.clipboard = out.info.clip === B || /unreadable/.test(out.info.clip);
  out.ok.saysCopied = /Copied Fictional Ironsworn as plain text/.test(await ev(() => document.querySelector('#note').textContent));
  // ===== 6. an AI's answer pastes back into the log: values set the state, next: becomes the next move
  await K('Escape', 'Escape'); await W(150); if(await ev(() => document.querySelector('#cap').classList.contains('on'))) await K('Escape');
  await openT('Fictional Ironsworn'); await K('Space', 'o'); await W(250);
  await ev(async () => { await navigator.clipboard.writeText('Supply:: 3\nMet a trader on the road\nnext: find the smith in Ironhold').catch(() => {}); });
  await page.keyboard.press('Control+v'); await W(150);
  if(!(await ev(() => /find the smith/.test(document.querySelector('#ed-notes').value)))){ out.info.pasteVia = 'insertText'; await page.keyboard.insertText('Supply:: 3\nMet a trader on the road\nnext: find the smith in Ironhold'); await W(150); }
  await K('Escape', 'Escape'); await W(300); if(await ev(() => document.querySelector('#cap').classList.contains('on'))) await K('Escape');
  out.info.k6 = await kai(); out.ok.pasteSets = /^Supply:: 3\/5$/m.test(out.info.k6);
  out.info.turn6 = await ev(() => { const b = S.cards.find(c => c.t === 'Fictional Ironsworn'); const t = turnOf(b); return {next: t.next && t.next.t, last: t.last && t.last.t}; });
  out.ok.pasteNext = out.info.turn6.next === 'find the smith in Ironhold';
  out.ok.pasteStamped = await ev(() => { const L = S.cards.find(c => c.t === 'Fictional Ironsworn 2026-11'), ls = L.notes.split('\n'), i = ls.findIndex(l => /Met a trader/.test(l)); return i > 0 && !!L.stamps[i]; });
  // ===== 7. the state note itself shows the sheet too; a note in a band with no state note shows none; a note in no band shows none
  await openT('Fictional Kai'); out.info.s7 = await sheet(); out.ok.onStateNote = !!out.info.s7 && out.info.s7.names[0] === 'Fictional Kai';
  await openT('Fictional Quiet band'); out.ok.noStateNoSheet = (await sheet()) === null;
  await openT('Fictional Loose note'); out.ok.looseNoSheet = (await sheet()) === null;
  await cmd('ai'); await W(300); out.info.brief7 = await ev(() => S.lastBrief || '');
  out.ok.looseBrief = /^# Fictional Loose note$/m.test(out.info.brief7) && /## The note/.test(out.info.brief7) && /^Next: ask about the grant$/m.test(out.info.brief7);
  // ===== 8. not a game: a kitchen remodel. Words on a line, money with a bar, a phase change marked
  await openT('Fictional Kitchen remodel'); await K('Space', 'o'); await W(200); await page.keyboard.type('Phase:: countertops'); await K('Enter'); await page.keyboard.type('Budget spent:: 21900'); await K('Enter'); await W(250);
  out.info.s8 = await sheet();
  out.ok.kitchen = !!out.info.s8 && out.info.s8.names[0] === 'Fictional Kitchen status' && out.info.s8.rows.some(r => /^Phase=countertops was cabinets \*/.test(r)) && out.info.s8.rows.some(r => /^Budget spent=21900\/25000 was 18400 \*/.test(r)) && out.info.s8.rows.some(r => /^Contractor=Dana at Ortiz Build$/.test(r)) && out.info.s8.bars === 1 && await ev(() => document.querySelector('#conn').classList.contains('on'));
  await page.screenshot({path: '/workspace/review-scratch/o71-kitchen.png'});
  // ===== 9. u in the log takes the value back, and the sheet follows
  await K('Escape', 'u'); await W(250); out.info.s9 = await sheet(); out.ok.undoFollows = !!out.info.s9 && out.info.s9.rows.some(r => /^Budget spent=18400\/25000/.test(r));
  // ===== 10. typing a plain line does not redraw the sheet
  await K('o'); await W(100); const n0 = await ev(() => S.ed.shs); await page.keyboard.type('called the plumber about the sink'); await W(150); out.ok.typingQuiet = await ev(n0 => S.ed.shs === n0, n0);
  await K('Escape', 'Escape'); await W(200); if(await ev(() => document.querySelector('#cap').classList.contains('on'))) await K('Escape');
  // ===== 11. help knows Space y and the sheet
  out.ok.inHelp = await ev(() => KEYMAP.some(r => r.k === ':ai' && /copies it as plain text/.test(r.d)) && /sheet/i.test(faqHTML()) && /:ai/.test(faqHTML()));
  out.ok.noErrors = errs.length === 0; if(errs.length) out.info.errs = errs;
  return out;
}
