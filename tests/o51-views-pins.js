async (page, ctx, bn) => {
  // Nov 23 (the owner: filtered views, and pins like Harpoon): a card with a show: line is a view, a structure note whose list the app keeps. ↵ shows its cards in the drawer, i edits it. Space p pins up to four cards to the top left; ' 1–4 opens one.
  const URL = 'file:///workspace/lifeos/DeskNotes.html?demo&now=2026-11-16T08:10', out = {ok: {}, info: {}}, errs = [], W = ms => page.waitForTimeout(ms || 150), ev = (f, a) => page.evaluate(f, a), K = async (...ks) => { for(const k of ks){ await page.keyboard.press(k); await W(70); } };
  page.on('pageerror', e => errs.push(e.message));
  await page.clock.install({time: new Date('2026-11-16T08:10:00')});
  await page.goto(URL); await ev(() => localStorage.clear()); await page.reload(); await W(400);
  // the words of a view, each tested on the demo desk
  const q = await ev(() => { const S = O.S, n = s => viewCards(s, 'x'), all = S.cards.filter(c => c.place !== 'archive');
    return {
      tag: n('#garden').every(c => c.tags.includes('garden')) && n('#garden').length > 0,
      and: n('#garden p2').every(c => c.tags.includes('garden') && c.pri && c.pri <= 2) && n('#garden p2').length < n('#garden').length,
      waiting: n('waiting').length > 0 && n('waiting').every(c => c.wait),
      ref: n('reference').length > 0 && n('reference').every(c => c.isRef),
      someday: n('someday').length > 0 && n('someday').every(c => group(c) === 'someday'),
      due: n('due').length > 0 && n('due').every(c => c.due != null),
      dueBy: n('due +3').every(c => c.due != null && c.due <= S.day + 3) && n('due +3').length <= n('due').length,
      word: n('plumber').length > 0 && n('plumber').every(c => /plumber/i.test(c.t + ' ' + c.notes)),
      noArchive: !n('#garden').some(c => c.place === 'archive') && n('done').every(c => c.place === 'archive'),
      urgentFirst: (() => { const l = n('#home'), bl = backlinks(); return l.every((c, i) => !i || weight(l[i - 1], bl) >= weight(c, bl)); })() };
  });
  out.info.q = q; Object.entries(q).forEach(([k, v]) => out.ok['words_' + k] = v === true);
  // make a view by typing it
  await K('Space', '1'); await W(300); await K('o'); await W(400); await page.keyboard.type('Garden this week'); await K('Enter'); await page.keyboard.insertText('show: #garden due fri'); await W(200);
  await K('Escape'); await W(200);
  const chip = await ev(() => { const e = document.querySelector('#ed .foot .chip.view'); return e && e.textContent; });
  await K('Escape'); await W(300);
  const v = await ev(() => { const c = O.S.cards.find(c => c.t === 'Garden this week'); return {id: c.id, notes: c.notes, show: c.show, tags: c.tags, due: c.due, n: viewCards(c.show, c.id).length}; });
  out.info.v = v; out.ok.chipCounts = chip === `shows ${v.n} card${v.n === 1 ? '' : 's'}`;
  out.ok.showLineStaysRelative = v.notes.split('\n')[0] === 'show: #garden due fri' && v.show === '#garden due fri';
  out.ok.viewIsNotItsOwnFilter = !v.tags.includes('garden') && v.due == null;
  // ↵ shows its list; i edits it
  await K('Space', 'Space'); await W(200); await page.keyboard.type('Garden this week'); await W(250); await K('Enter'); await W(200); await K('Enter'); await W(400);
  const list = await ev(() => ({mode: O.S.mode, tag: O.S.dv.tag, head: (document.querySelector('.dtagh') || {}).textContent || '', ed: !!O.S.ed}));
  out.info.list = list; out.ok.enterShowsList = list.mode === 'drawer' && list.tag === '_v:' + v.id && /Garden this week/.test(list.head) && /show: #garden due fri/.test(list.head) && !list.ed;
  await K('Escape'); await W(200); await K('Escape'); await W(200);
  await K('Space', 'Space'); await W(200); await page.keyboard.type('Garden this week'); await W(250); await K('Enter'); await W(200); await K('i'); await W(400);
  out.ok.iEdits = await ev(id => !!O.S.ed && O.S.ed.id === id, v.id); await K('Escape'); await W(150); await K('Escape'); await W(300);
  // keep leaves the show line alone
  const kept = await ev(id => { O.act(id, 'keep', 'test'); const c = O.byId(id); return {notes: c.notes, ref: c.isRef}; }, v.id);
  out.info.kept = kept; out.ok.keepKeepsShowLine = kept.ref && kept.notes.split('\n')[0] === 'show: #garden due fri';
  // pins
  await K('Space', '1'); await W(300);
  out.ok.noPinsNoRow = await ev(() => document.querySelector('#pins').hidden);
  const ids = await ev(() => O.selList().slice(0, 5));
  await ev(i => { O.S.sel = i; O.renderLayer(); }, ids[0]); await K('Space', 'p'); await W(150);
  await ev(id => { O.S.ed = null; }, null);
  out.ok.pinShows = await ev(i => { const e = document.querySelector('#pins'); return !e.hidden && e.querySelectorAll('.pin').length === 1 && O.S.pins[0] === i; }, ids[0]);
  for(const i of [ids[1], ids[2], v.id]){ await ev(x => { O.S.sel = x; O.renderLayer(); }, i); if(i === v.id) await ev(x => { O.go('drawer'); O.S.sel = x; }, i); await K('Space', 'p'); await W(150); await K('Escape'); await K('Space', '1'); await W(200); }
  out.info.pins = await ev(() => O.S.pins);
  await ev(i => { O.S.sel = i; O.renderLayer(); }, ids[3]); await K('Space', 'p'); await W(150);
  const five = await ev(() => ({n: O.S.pins.length, note: (document.querySelector('#note') || {}).textContent || ''}));
  out.info.five = five; out.ok.fourAtMost = five.n === 4 && /Four pins at most/.test(five.note);
  const viewPin = await ev(i => { const b = document.querySelector('#pins .pin.view'); return !!b && b.dataset.pin === String(O.S.pins.indexOf(i) + 1) && /\d+$/.test(b.textContent); }, v.id);
  out.ok.viewPinShowsCount = viewPin;
  // ' 4 opens the view's list, ' 1 opens a card, a click opens too
  await K("'", '4'); await W(400); out.ok.quoteOpensView = await ev(i => O.S.mode === 'drawer' && O.S.dv.tag === '_v:' + i, v.id);
  await K('Escape'); await W(200); await K('Escape'); await W(200);
  await K("'", '1'); await W(400); out.ok.quoteOpensCard = await ev(i => !!O.S.ed && O.S.ed.id === i, ids[0]); await K('Escape'); await W(300);
  await page.click('#pins [data-pin="2"]'); await W(400); out.ok.clickOpens = await ev(i => !!O.S.ed && O.S.ed.id === i, ids[1]); await K('Escape'); await W(300);
  // Space p again unpins; pins survive a reload; a tossed card leaves the row
  await ev(i => { O.S.sel = i; O.renderLayer(); }, ids[1]); await K('Space', 'p'); await W(150);
  out.ok.unpin = await ev(i => !O.S.pins.includes(i) && O.S.pins.filter(Boolean).length === 3 && O.S.pins[1] === null, ids[1]);   // Dec 5 (speed review): an unpinned slot stays a hole, so ' 3 is still the same note
  const before = await ev(() => O.S.pins.filter(i => O.byId(i) && O.byId(i).t !== 'Garden this week')); await page.reload(); await W(500);   // the demo desk is not saved, so the view made above is gone after a reload
  out.info.reload = {before, after: await ev(() => O.S.pins)};
  out.ok.survivesReload = await ev(b => JSON.stringify(O.S.pins.filter(Boolean)) === JSON.stringify(b) && document.querySelectorAll('#pins .pin').length === b.filter(Boolean).length, before);
  await ev(i => { O.act(i, 'toss', 'test'); render(); }, ids[0]); await W(200);
  out.ok.tossedLeaves = await ev(([i, n]) => !O.S.pins.includes(i) && document.querySelectorAll('#pins .pin').length === n - 1, [ids[0], before.length]);
  await K("'", '9'); await W(100); out.ok.badDigitNotes = await ev(() => /1–4 opens a pin/.test((document.querySelector('#note') || {}).textContent || '') && !O.S.pk.p);
  out.ok.inHelp = await ev(() => /Create a saved view/.test(document.querySelector('#help').textContent) && /show:/.test(document.querySelector('#help').textContent) && O.KEYMAP.some(r => r.ld && r.k === 'Space p' && r.c === 'pin'));   // keymap rows name the whole key now (Dec 7)
  out.errs = errs; out.failed = Object.entries(out.ok).filter(([, v]) => v !== true).map(([k]) => k); out.pass = !out.failed.length && !errs.length; return out; }
