async (page, ctx, bn) => {
  // Dec 7 (the owner's screenshot, three next: lines alike, the next said again in a strip above, due 0930 silently plain, the band listed twice in the rail).
  // Each part of a card has one job and one place: the name is only the name (⌘K takes next: off it), the next line in force is marked and older ones read as history, a log says
  // whose log it is and does not list its band again, a due line that isn't a day says so, and the rail's button says what it opens. Fictional cards only.
  const URL = 'file:///workspace/lifeos/DeskNotes.html?demo&now=2026-12-06T22:10', out = {ok: {}, info: {}}, errs = [], W = ms => page.waitForTimeout(ms || 150), ev = (f, a) => page.evaluate(f, a), K = async (...ks) => { for(const k of ks){ await page.keyboard.press(k); await W(70); } };
  page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if(/cix stale/.test(m.text())) errs.push(m.text().slice(0, 160)); });
  await page.goto(URL); await ev(() => localStorage.clear()); await page.reload(); await W(400);
  // ===== 1. ⌘K: the name is the name; next: becomes the next line
  await page.keyboard.down('Meta'); await page.keyboard.press('k'); await page.keyboard.up('Meta'); await W(200);
  await page.keyboard.type('Fictional Hello next: ask Riley'); await K('Enter'); await W(300);
  out.info.cap = await ev(() => { const c = S.cards.find(c => /^Fictional Hello/.test(c.t)); return c && {t: c.t, notes: c.notes, next: c.next}; });
  out.ok.nameIsTheName = !!out.info.cap && out.info.cap.t === 'Fictional Hello' && /^next: ask Riley$/m.test(out.info.cap.notes);
  // ===== 2. the log: written from the card, whose log it says, no strip, the band not listed again
  await ev(() => openEditor(S.cards.find(c => c.t === 'Fictional Hello').id)); await W(250);
  await K('Space', 'o'); await W(300);
  for(const l of ['next: hello', "next: I don't know what this is", 'next: do you?', 'due 0930']){ await page.keyboard.type(l); await K('Enter'); }
  await K('Escape'); await W(250);
  out.info.log = await ev(() => { const c = byId(S.ed.id); return {t: c.t, chips: $('#ed .foot').textContent, strip: $('#ed .turn').classList.contains('on'), rail: [...document.querySelectorAll('#conn .cl')].map(b => b.textContent), spread: ($('#conn .cspread') || {}).textContent || null,
    ox: [...document.querySelectorAll('#ed-hl .ln.ox')].map(x => x.textContent), cur: [...document.querySelectorAll('#ed-hl mark.next')].map(x => x.textContent)}; });
  const L = out.info.log;
  out.ok.logTitleClean = L.t === 'Fictional Hello 2026-12';
  out.ok.saysWhoseLog = /Fictional Hello’s log/.test(L.chips) && !/Reference/.test(L.chips);
  out.ok.noStripInLog = !L.strip;
  out.ok.bandNotListedAgain = !L.rail.some(t => /^Fictional Hello$/.test(t.trim()));
  out.ok.olderNextFaded = L.ox.length === 2 && /hello/.test(L.ox[0]) && /don't know/.test(L.ox[1]) && L.cur.some(t => /do you\?/.test(t));
  out.ok.dueSaysWhy = /due 0930 isn’t a day/.test(L.chips);
  // ===== 3. the band still shows its next line on top, and the rail button says what it opens
  await K('Escape'); await W(300); await K('Escape'); await W(200);
  await ev(() => openEditor(S.cards.find(c => c.t === 'Fictional Hello').id)); await W(300);
  out.info.band = await ev(() => ({strip: $('#ed .turn').classList.contains('on') ? $('#ed .turn').textContent : null, spread: ($('#conn .cspread') || {}).textContent || null}));
  out.ok.bandStrip = /do you\?/.test(out.info.band.strip || '');
  out.ok.spreadSaysWhat = !out.info.band.spread || /^Map · \d+ links:links$/.test(out.info.band.spread);   // Dec 20 (da47f98): the rail's button says what it opens, the map of N links, with its command
  out.errs = errs; out.ok.noErrors = errs.length === 0;
  out.pass = Object.values(out.ok).every(Boolean); return out;
}
