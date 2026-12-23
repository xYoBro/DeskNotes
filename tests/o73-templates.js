async (page, ctx, bn) => {
  // Nov 30: templates for any note, friction free. #template in any note makes it one; Space f from anywhere lists them, the last used first, with the note you
  // are on last; on a template it copies at once. A copy takes the text with its checklist unticked, and its title is the name and today's date. A note that
  // becomes a template in Today moves to the drawer, as a state note does. Fictional, non-game cards only.
  const URL = 'file:///workspace/lifeos/DeskNotes.html?demo&now=2026-11-16T20:10&cixcheck', out = {ok: {}, info: {}}, errs = [], W = ms => page.waitForTimeout(ms || 150), ev = (f, a) => page.evaluate(f, a), K = async (...ks) => { for(const k of ks){ await page.keyboard.press(k); await W(70); } };
  const cmd = async c => { await page.keyboard.press(':'); await W(80); await page.keyboard.type(c); await W(80); await page.keyboard.press('Enter'); await W(260); };   // Dec 7: the bolt-ons are commands (:ai :paste :template)
  page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if(/cix stale/.test(m.text())) errs.push(m.text().slice(0, 160)); });
  await page.clock.install({time: new Date('2026-11-16T20:10:00')});
  await page.goto(URL); await ev(() => localStorage.clear()); await page.reload(); await W(400);
  await ev(() => { const mkN = (t, notes, ch) => { const c = mk(t, {raw: true, place: 'drawer', created: '2026-11-10 09:00', notes}); derive(c); setRef(c); S.cards.push(c); c.changed = ch; return c; };
    mkN('Fictional Weekly review template', '#template\n## Look back\n- [x] Clear the inbox\n- [X] Read last week’s log\n- [ ] Note three wins\n## Look ahead\n- [ ] Pick next week’s one thing  {2026-11-09 18:00}', '2026-11-09 18:00');
    mkN('Fictional Meeting notes template', 'Who:\n## Agenda\n## Decisions\n- [ ] Send the notes\n#template', '2026-11-12 10:00');
    CXF++; CXM++; CXT++; render(); });
  const noteTxt = () => ev(() => (document.querySelector('#note') || {}).textContent || '');
  const count = () => ev(() => S.cards.filter(c => !/^Trail /.test(c.t)).length);
  const where = t => ev(t => { const c = S.cards.find(x => x.t === t); return c ? group(c) : null; }, t);
  const ask = () => ev(() => S.ask && S.ask.kind === 'tpl' ? {ids: S.ask.ids.map(id => byId(id).t), i: S.ask.i, btn: [...document.querySelectorAll('#ask [data-tp]')].map(b => b.textContent.trim())} : null);
  const selT = async t => { await K('Escape', 'Escape', 'Space', 'Space'); await W(120); await page.keyboard.type(t, {delay: 15}); await K('Enter'); await W(150);
    for(let i = 0; i < 8; i++){ if(await ev(t => S.sel && byId(S.sel) && byId(S.sel).t === t, t)) break; await K('j'); } return ev(t => S.sel && byId(S.sel) && byId(S.sel).t === t, t); };
  const openT = async t => { await selT(t); await K('Enter'); await W(300); return ev(t => !!S.ed && byId(S.ed.id).t === t, t); };

  // a plain note in Today to stand on
  await K('Escape', 'Escape'); await K('Meta+k'); await page.keyboard.type('Fictional Standup', {delay: 5}); await K('Enter'); await W(250);
  out.ok.standupInToday = (await where('Fictional Standup')) === 'today';
  const n0 = await count();

  // ===== 1. from a plain note: Space f lists the templates (newest changed first while none is used yet) and the note itself, last
  out.ok.selects = await selT('Fictional Standup');
  await cmd('template'); await W(250); out.info.a1 = await ask();
  out.ok.picker = !!out.info.a1 && out.info.a1.ids.join('|') === 'Fictional Meeting notes template|Fictional Weekly review template|Fictional Standup' && out.info.a1.i === 0;
  out.ok.labels = !!out.info.a1 && /^Fictional Meeting notes ↵$/.test(out.info.a1.btn[0]) && /^Fictional Weekly review 2$/.test(out.info.a1.btn[1]) && /^this note: Fictional Standup 3$/.test(out.info.a1.btn[2]);
  await K('j'); out.ok.jMoves = (await ask() || {}).i === 1; await K('k', 'k'); out.ok.kWraps = (await ask() || {}).i === 2;
  await K('Escape'); await W(150);
  out.ok.escCancels = !(await ev(() => S.ask)) && (await count()) === n0 && !(await ev(() => S.ed));

  // ===== 2. a digit picks: the weekly review, checklist unticked, the tag left behind, titled with today's date
  await cmd('template'); await W(200); await K('2'); await W(400);
  out.info.fresh = await ev(() => S.ed && {t: $('#ed-title').value, sel: $('#ed-title').selectionEnd - $('#ed-title').selectionStart, notes: byId(S.ed.id).notes, note: ($('#note') || {}).textContent || ''});
  out.ok.datedTitle = !!out.info.fresh && out.info.fresh.t === 'Fictional Weekly review 2026-11-16' && out.info.fresh.sel === out.info.fresh.t.length;
  out.ok.unticked = !!out.info.fresh && /^- \[ \] Clear the inbox$/m.test(out.info.fresh.notes) && /^- \[ \] Read last week’s log$/m.test(out.info.fresh.notes) && !/\[[xX]\]/.test(out.info.fresh.notes);
  out.ok.cleaned = !!out.info.fresh && !/#template/.test(out.info.fresh.notes) && !/\{2026/.test(out.info.fresh.notes) && /^## Look back$/m.test(out.info.fresh.notes.split('\n')[0]) && /^- \[ \] Pick next week’s one thing$/m.test(out.info.fresh.notes);
  await page.keyboard.type('Fictional Week 47 review'); await K('Escape', 'Escape'); await W(300);
  out.ok.kept = (await count()) === n0 + 1 && await ev(() => S.cards.some(c => c.t === 'Fictional Week 47 review'));
  out.ok.templateUntouched = await ev(() => /- \[x\] Clear the inbox/.test(S.cards.find(c => c.t === 'Fictional Weekly review template').notes));

  // ===== 3. the last used comes first now
  await selT('Fictional Standup'); await cmd('template'); await W(200); out.info.a3 = await ask();
  out.ok.lastUsedFirst = !!out.info.a3 && out.info.a3.ids[0] === 'Fictional Weekly review template';
  // ↵ picks the lit one; k from the top reaches "this note", which copies a plain note too
  await K('k', 'Enter'); await W(400);
  out.ok.thisNoteCopies = await ev(() => !!S.ed && $('#ed-title').value === 'Fictional Standup 2026-11-16');
  await K('Escape', 'Escape'); await W(250); out.ok.untouchedCopyGone = (await count()) === n0 + 1;

  // ===== 4. from an open note: Space f closes it for the list; Esc goes back to it
  out.ok.opensStandup = await openT('Fictional Standup');
  await cmd('template'); await W(250);
  out.ok.pickerFromEditor = !!(await ask()) && !(await ev(() => S.ed));
  await K('Escape'); await W(300);
  out.ok.escBackToNote = await ev(() => !!S.ed && byId(S.ed.id).t === 'Fictional Standup');
  // a click picks too
  await K('Escape'); await W(150); await cmd('template'); await W(250);
  await page.click('#ask [data-tp="1"]'); await W(400);
  out.ok.clickPicks = await ev(() => !!S.ed && /^Fictional (Weekly review|Meeting notes) 2026-11-16$/.test($('#ed-title').value));
  await K('Escape', 'Escape'); await W(250);

  // ===== 5. one step to make one: type #template in a note; it leaves Today for the drawer, and Space f lists it
  await openT('Fictional Standup'); await K('G', 'o'); await page.keyboard.insertText('#template'); await W(100); await K('Escape', 'Escape'); await W(300);
  out.info.n5 = await noteTxt(); out.info.w5 = await where('Fictional Standup');
  out.ok.leavesToday = out.info.w5 !== 'today' && /Fictional Standup is a template, so it moved to the drawer · :template starts new notes from it · u puts it back/.test(out.info.n5);
  await K('Escape'); await K('u'); await W(250); out.ok.uPutsBack = (await where('Fictional Standup')) === 'today';
  await K('Escape'); await cmd('template'); await W(250); out.info.a5 = await ask();
  out.ok.newTemplateListed = !!out.info.a5 && out.info.a5.ids.includes('Fictional Standup') && out.info.a5.ids.filter(t => t === 'Fictional Standup').length === 1;
  await K('Escape');
  // on a template, Space f copies at once, no list
  await selT('Fictional Meeting notes template'); await cmd('template'); await W(400);
  out.ok.directOnTemplate = await ev(() => !S.ask && !!S.ed && $('#ed-title').value === 'Fictional Meeting notes 2026-11-16' && /^Who:$/m.test(byId(S.ed.id).notes) && !/#template/.test(byId(S.ed.id).notes));
  await K('Escape', 'Escape'); await W(200);
  await page.screenshot({path: '/workspace/review-scratch/o73-templates.png'});

  // ===== 6. nothing to copy: no templates and no note says how to make one
  out.info.none = await ev(() => { const keep = S.cards.filter(isTpl); keep.forEach(c => { c.tags = c.tags.filter(t => t !== 'template'); }); const cur0 = window.current; window.current = () => null;
    newFrom(); const r = {ask: !!S.ask, note: ($('#note') || {}).textContent || ''}; window.current = cur0; keep.forEach(c => derive(c)); return r; });
  out.ok.noneSaysHow = !out.info.none.ask && /No templates yet · put #template in any note/.test(out.info.none.note);

  // ===== 7. help says it
  out.ok.inHelp = await ev(() => KEYMAP.some(r => r.k === ':template' && /from a template/.test(r.d)) && /Start a note from a template/.test(faqHTML()) && /meeting/.test(faqHTML()));
  out.ok.noErrors = errs.length === 0; out.info.errs = errs.slice(0, 5);
  return out;
}
