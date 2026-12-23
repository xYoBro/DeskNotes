async (page, ctx, bn) => {
  // Nov 24 (the owner): a structure note is a plain note that lists its cards as [[links]]. Dec 7 (D-65): Space g and Space b retire into m:
  // a V range or one card, m and the band's name; a new name makes the band, and . bands the next card.
  // K shows which structure notes a card is part of. The margin shows one time per sitting, not one per line. Fictional demo desk only.
  const URL = 'file:///workspace/lifeos/DeskNotes.html?demo&now=2026-11-16T08:10', out = {ok: {}, info: {}}, errs = [], W = ms => page.waitForTimeout(ms || 150), ev = (f, a) => page.evaluate(f, a), K = async (...ks) => { for(const k of ks){ await page.keyboard.press(k); await W(70); } };
  const noteTx = () => ev(() => (document.querySelector('#note') || {}).textContent || '');
  page.on('pageerror', e => errs.push(e.message));
  await page.clock.install({time: new Date('2026-11-16T08:10:00')});
  await page.goto(URL); await ev(() => localStorage.clear()); await page.reload(); await W(400);
  await K('Space', '1'); await W(300);
  const ids = await ev(() => O.selList().slice(0, 4)), T = await ev(a => a.map(i => O.S.cards.find(c => c.id === i).t), ids);
  out.info.titles = T;
  const sel = async i => { await ev(x => { O.S.zone = 'pal'; O.S.sel = x; O.renderLayer(); }, i); };
  const box = () => ev(() => ({on: document.querySelector('#band').classList.contains('on'), h: document.querySelector('#bandh').textContent, res: document.querySelector('#bandres').textContent, act: document.activeElement.id}));
  // Dec 7 (D-65): Space g and Space b retire into m. A V range, then m and a new name, bands them into a new structure note
  await sel(ids[0]); await K('V', 'l', 'l'); out.ok.gatheredThree = await ev(a => O.visIds().join() === a.join(), ids.slice(0, 3));
  await K('m'); await page.keyboard.type('Fictional garden map'); await W(250); const b1 = await box(); out.info.box = b1;
  out.ok.bandOpens = b1.on && /3 cards/.test(b1.h) && b1.act === 'bandi';
  out.ok.offersNew = /New band “Fictional garden map”/.test(b1.res);
  await K('Enter'); await W(500);
  const made = await ev(() => { const c = O.S.cards.find(x => x.t === 'Fictional garden map'); return c && {notes: c.notes, ref: c.isRef, open: !!O.S.ed, vis: !!O.S.vis, id: c.id}; });
  out.info.made = made;
  out.ok.newNoteListsThem = !!made && made.notes.trim() === T.slice(0, 3).map(t => '- [[' + t + ']]').join('\n');
  out.ok.newNoteIsReference = !!made && made.ref === true;
  out.ok.noteSaysBand = /new band “Fictional garden map” · 3 cards/.test(await noteTx());
  out.ok.rangeEnds = !!made && !made.vis && !made.open;
  // K shows Part of
  await K('Space', '1'); await W(300); await sel(ids[1]); await K('K'); await W(250);
  out.ok.peekPartOf = await ev(() => { const p = document.querySelector('#peek'); return !!p && /Part of/.test(p.textContent) && /Fictional garden map/.test(p.textContent); });
  out.ok.notTwiceInPeek = await ev(() => { const p = document.querySelector('#peek'); return (p.textContent.match(/Fictional garden map/g) || []).length === 1; });
  await K('Escape'); await W(150);
  // m and part of a band's name adds one card to it: the band comes first, a new one after
  const t4 = await ev(i => O.byId(i).t, ids[3]);
  await sel(ids[3]); await K('m'); await page.keyboard.type('Fictional garden'); await W(250); const b2 = await box(); out.info.box2 = b2;
  out.ok.offersBandFirst = /band “Fictional garden map”/.test(b2.res) && b2.res.indexOf('Fictional garden map') < b2.res.indexOf('New band');
  await K('Enter'); await W(400);
  const four = await ev(() => O.S.cards.find(x => x.t === 'Fictional garden map').notes.split('\n'));
  out.ok.addToExisting = four.length === 4 && four[3] === '- [[' + t4 + ']]' && /band “Fictional garden map”/.test(await noteTx()) && await ev(() => !O.S.ed);
  await sel(ids[3]); await K('m'); await page.keyboard.type('Fictional garden'); await K('Enter'); await W(300);
  out.ok.noDoubles = /Already in/.test(await noteTx()) && await ev(() => O.S.cards.find(x => x.t === 'Fictional garden map').notes.split('\n').length === 4);
  await K('u'); await W(300);
  out.ok.undoBand = await ev(() => O.S.cards.find(x => x.t === 'Fictional garden map').notes.split('\n').length === 3);
  // Esc closes m's box and changes nothing
  await sel(ids[3]); await K('m'); await page.keyboard.type('Fic'); await W(150); await K('Escape'); await W(150);
  out.ok.escCloses = await ev(() => !document.querySelector('#band').classList.contains('on') && !O.S.band && O.S.cards.find(x => x.t === 'Fictional garden map').notes.split('\n').length === 3);
  // the retired keys say the new way for a month
  await sel(ids[3]); await K('Space', 'g'); await W(150); out.ok.spaceGSaysM = /now: m and a band’s name/.test(await noteTx()) && await ev(() => !O.S.band);
  // one time per sitting
  const sid = await ev(() => { const c = O.S.cards.find(x => x.t === 'Fictional garden map'); c.notes = 'a\nb\nc\nd\ne'; c.stamps = ['2026-11-16 07:00', '2026-11-16 07:04', '2026-11-16 07:10', '2026-11-16 07:40', '2026-11-16 07:41']; return c.id; });
  await ev(i => O.openEditor(i), sid); await W(400);
  out.info.times = await ev(() => [...document.querySelectorAll('#ed-times time')].map(t => t.title));
  out.ok.oneTimePerSitting = out.info.times.join() === '2026-11-16 07:00,2026-11-16 07:40';
  await K('Escape'); await W(300);
  // help says how
  await K('?'); await W(200); await K('2'); await W(200);
  out.ok.helpHowTo = await ev(() => /Make a band, or add to one/.test(document.querySelector('#help').textContent) && /m bug hunt/.test(document.querySelector('#help').textContent));
  await K('3'); await W(200);
  out.ok.helpKeys = await ev(() => O.KEYMAP.some(r => r.k === '[[Bug Hunt]] · bug' && r.d === 'a band') && !/Space g|gather/.test(document.querySelector('#help').textContent));
  await K('Escape');
  out.errs = errs; out.ok.noErrors = !errs.length;
  out.pass = Object.values(out.ok).every(Boolean);
  return out;
}
