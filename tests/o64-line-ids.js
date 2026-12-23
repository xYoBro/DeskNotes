async (page, ctx, bn) => {
  // Nov 28 (Core and Rings, step 6): a link names a part of a note, and a line keeps an id once it is linked. [[Kai#Health]] opens Kai at its field; Card# in the link picker
  // lists that card's lines, and linking one writes ^id at its end (after the stamp in the file, where Obsidian reads it), so a line inserted above can't break the link.
  // A line in another desk's log is linked by the id it will get; that desk writes it in. Related notes show quietly as you write; Space r offers bands. Fictional cards only.
  const URL = 'file:///workspace/lifeos/DeskNotes.html?demo&now=2026-11-16T08:10&cixcheck', out = {ok: {}, info: {}}, errs = [], W = ms => page.waitForTimeout(ms || 150), ev = (f, a) => page.evaluate(f, a), K = async (...ks) => { for(const k of ks){ await page.keyboard.press(k); await W(70); } };
  page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if(/cix stale/.test(m.text())) errs.push(m.text().slice(0, 160)); });
  await page.clock.install({time: new Date('2026-11-16T08:10:00')});
  await page.goto(URL); await ev(() => localStorage.clear()); await page.reload(); await W(400);
  await ev(() => { const mkN = (t, notes, o) => { const c = mk(t, {raw: true, place: 'drawer', created: iso(simNow()), notes, ...(o || {})}); derive(c); setRef(c); S.cards.push(c); return c; };
    mkN('Fictional Kai', 'A ranger.\nHealth:: 2/5\nSpirit:: 3/5\n## Vows\n| Ves | 2 | debt |');
    const b = mkN('Fictional Ironsworn', 'state: [[Fictional Kai]]');
    const L = mkN('Fictional Ironsworn 2026-11', '[[Fictional Ironsworn]]\nA hooded figure at the ford.\nThe ferryman won\'t say who crossed.\nSame hood at the mill.'); L.logBy = deskMe().id; L.stamps = [null, '2026-11-16 07:19:00', '2026-11-16 07:31:05', '2026-11-16 08:02:41']; derive(L);
    mkN('Fictional Elena', 'Asks about the ford.'); render(); });
  const openT = async t => { await K('Escape', 'Escape', 'Space', 'Space'); await W(120); await page.keyboard.type(t, {delay: 15}); await K('Enter'); await W(120);
    for(let i = 0; i < 6; i++){ if(await ev(t => S.sel && byId(S.sel) && byId(S.sel).t === t, t)) break; await K('j'); } await K('Enter'); await W(250); return ev(t => !!S.ed && byId(S.ed.id).t === t, t); };
  const notes = t => ev(t => { const c = S.cards.find(x => x.t === t); return c ? c.notes : null; }, t);
  const curLine = () => ev(() => vbuf()[S.ed.v.cur.l]);
  const toLink = sub => ev(sub => { const B = vbuf(), l = B.findIndex((x, k) => k && x.includes(sub)); if(l < 1) return false; toNormal(); vplace({l, c: B[l].indexOf(sub) + 2}, 'n'); return true; }, sub);
  // ===== 1. a link's part: the title alone is the link; [[Kai#Health]] opens at its field
  out.ok.refsTitleOnly = await ev(() => JSON.stringify(parseNotes('[[Fictional Kai#Health]] and [[Fictional Kai|the ranger]] and [[Fictional Ironsworn 2026-11#^abc]]', 0).refs) === JSON.stringify(['fictional kai', 'fictional ironsworn 2026-11']));
  await ev(() => { const e = S.cards.find(x => x.t === 'Fictional Elena'); setNotes(e, e.notes + '\nCheck [[Fictional Kai#Health]] first.'); derive(e); });
  await openT('Fictional Elena'); await toLink('[[Fictional Kai#'); await W(80);
  await K('g', 'f'); await W(300); out.info.atField = await curLine(); out.info.dbg1 = await ev(() => ({t: byId(S.ed.id).t, cur: S.ed.v.cur, B: vbuf(), pl: partLine(byId(S.ed.id), 'Health')})); out.ok.openAtField = await ev(() => byId(S.ed.id).t === 'Fictional Kai') && out.info.atField === 'Health:: 2/5' && await ev(() => S.ed.v.m === 'n');
  await K('Control+o'); await W(250); out.ok.noBogusRef = await ev(() => !S.cards.some(c => /#/.test(c.t)));
  // a heading and a table row by name
  out.ok.partHeading = await ev(() => partLine(S.cards.find(c => c.t === 'Fictional Kai'), 'Vows') === 3);
  out.ok.partRow = await ev(() => partLine(S.cards.find(c => c.t === 'Fictional Kai'), 'ves') === 4);
  // ===== 2. Card# lists the card's lines; linking one writes its id at its end
  await K('Escape'); await openT('Fictional Elena'); await K('G', 'o'); await page.keyboard.type('Saw it: [['); await W(200);
  await page.keyboard.type('Fictional Ironsworn 2026-11#hood', {delay: 15}); await W(250);
  out.info.lines = await ev(() => [...document.querySelectorAll('#lkres .lkr .lt')].map(x => x.textContent));
  out.ok.pickerLines = JSON.stringify(out.info.lines) === JSON.stringify(['Same hood at the mill.', 'A hooded figure at the ford.']);   // newest first in a log
  await K('ArrowDown', 'Enter'); await W(200);
  const L2 = await notes('Fictional Ironsworn 2026-11'), id = (/A hooded figure at the ford\. \^([a-z0-9]+)$/m.exec(L2) || [])[1]; out.info.L2 = L2; out.info.id = id;
  out.ok.idWritten = !!id && id.length === 3;
  out.info.elena = await notes('Fictional Elena'); out.ok.linkHasId = out.info.elena.includes('Saw it: [[Fictional Ironsworn 2026-11#^' + id + ']]');
  out.ok.stampKept = await ev(() => S.cards.find(c => c.t === 'Fictional Ironsworn 2026-11').stamps[1] === '2026-11-16 07:19:00');
  // the file puts the id after the stamp, and reads it back
  out.info.md = await ev(() => mdOf(S.cards.find(c => c.t === 'Fictional Ironsworn 2026-11')).split('\n').filter(l => /hooded/.test(l))[0]);
  out.ok.mdIdLast = out.info.md === 'A hooded figure at the ford.  {2026-11-16 07:19:00} ^' + id;
  out.ok.mdRoundTrip = await ev(() => { const c = S.cards.find(c => c.t === 'Fictional Ironsworn 2026-11'), x = mdParse(mdOf(c), c.t + '.md'); return !!x && x.notes === c.notes && JSON.stringify(x.stamps) === JSON.stringify(c.stamps); });
  // ===== 3. a line inserted above, then gf: the link still opens that line, with the id faded
  await ev(() => { const L = S.cards.find(c => c.t === 'Fictional Ironsworn 2026-11'), ls = L.notes.split('\n'); ls.splice(1, 0, 'Fictional rain all night.'); L.notes = ls.join('\n'); L.stamps = [null, '2026-11-16 07:00:00', ...L.stamps.slice(1)]; derive(L); });
  await K('Escape'); await toLink('[[Fictional Ironsworn 2026-11#'); await K('g', 'f'); await W(300); out.info.atId = await curLine(); out.ok.openAtId = out.info.atId === 'A hooded figure at the ford. ^' + id;
  out.ok.idFaded = await ev(() => { const m = document.querySelector('#ed-hl mark.lid'); return !!m && m.textContent.startsWith('^') && +getComputedStyle(m).opacity < 0.6; });
  out.ok.turnNoId = await ev(() => { const t = turnOf(S.cards.find(c => c.t === 'Fictional Ironsworn')); return !!t.last && !/\^/.test(t.last.t); });
  await K('Escape');
  // ===== 4. a field line in a state note links by its name; renaming keeps the part
  await openT('Fictional Elena'); await K('G', 'o'); await page.keyboard.type('[['); await W(150); await page.keyboard.type('Fictional Kai#spir', {delay: 15}); await W(250); await K('Enter'); await W(150);
  out.ok.fieldByName = (await notes('Fictional Elena')).includes('[[Fictional Kai#Spirit]]') && (await notes('Fictional Kai')) === 'A ranger.\nHealth:: 2/5\nSpirit:: 3/5\n## Vows\n| Ves | 2 | debt |';
  await K('Escape', 'Escape'); await W(200);
  await ev(() => { const c = S.cards.find(c => c.t === 'Fictional Kai'), t0 = c.t; c.t = 'Fictional Kai Rowan'; settleEdit(c, t0); });
  out.info.renamed = await notes('Fictional Elena'); out.ok.renameKeepsPart = out.info.renamed.includes('[[Fictional Kai Rowan#Health]]') && out.info.renamed.includes('[[Fictional Kai Rowan#Spirit]]');
  // ===== 5. another desk's log: linked by the id it will get, and that desk writes it in
  const other = await ev(() => { const c = mk('Fictional Ironsworn 2026-11 Laptop', {raw: true, place: 'drawer', created: iso(simNow()), notes: '[[Fictional Ironsworn]]\nThe hood is Ves, a debt collector.'}); c.logBy = 'desk-laptop-x'; c.stamps = [null, '2026-11-16 08:05:12']; derive(c); setRef(c); S.cards.push(c);
    const id = lineIdFor(c, 1), ok = c.notes === '[[Fictional Ironsworn]]\nThe hood is Ves, a debt collector.' && partLine(c, '^' + id) === 1;
    const n = idsSettle(); return {id, ok, untouched: c.notes.indexOf('^') < 0 && n === 0}; });
  out.info.other = other; out.ok.otherDeskId = other.ok && other.untouched;
  out.ok.ownerWritesIn = await ev(id => { const c = S.cards.find(x => x.t === 'Fictional Ironsworn 2026-11 Laptop'), e = S.cards.find(x => x.t === 'Fictional Elena'); setNotes(e, e.notes + '\nVes: [[Fictional Ironsworn 2026-11 Laptop#^' + id + ']]'); derive(e);
    c.logBy = deskMe().id; idsSettle(); return c.notes === '[[Fictional Ironsworn]]\nThe hood is Ves, a debt collector. ^' + id; }, other.id);
  // ===== 6. related notes show quietly as you write: a rare word or a shared link; a linked note is left out
  await ev(() => { const c = mk('Fictional ferry crossing', {raw: true, place: 'drawer', created: iso(simNow()), notes: 'The ferryman wants silver.'}); derive(c); setRef(c); S.cards.push(c); wixSync(); });
  await K('Escape', 'Escape'); await openT('Fictional Elena'); await K('G', 'o'); await page.keyboard.type('Ask the ferryman tonight', {delay: 10}); await W(700);
  out.info.rel = await ev(() => [...document.querySelectorAll('#conn .cl.rel')].map(x => x.innerText.replace(/\n/g, ' · ')));
  out.ok.relatedShows = out.info.rel.length >= 1 && out.info.rel.length <= 3 && out.info.rel.some(x => /^Fictional ferry crossing · ferryman$/.test(x));
  out.ok.relatedQuiet = await ev(() => S.ed.v.m === 'i' && document.activeElement === document.querySelector('#ed-notes'));
  out.ok.relatedSkipsLinked = !out.info.rel.some(x => /Ironsworn 2026-11/.test(x)); await page.screenshot({path: '/workspace/review-scratch/o64-related.png'});
  await K('Escape', 'Escape'); await W(200);
  // ===== 7. Space r offers bands from the last week's lines that share a rare word or a link, one at a time, no count; y makes the band, n says no, Esc stops
  await ev(() => { const b = mk('Fictional Launch', {raw: true, place: 'drawer', created: iso(simNow()), notes: 'The launch.'}); derive(b); setRef(b); S.cards.push(b);
    const L = mk('Fictional Launch 2026-11', {raw: true, place: 'drawer', created: '2026-11-01T09:00', notes: '[[Fictional Launch]]\nZephyrco was late once before.\nZephyrco slips the contract a week.\nLegal wants the Zephyrco insurance letter.\nQuillpad order placed.\nThe Quillpad arrives Friday.\nLaunch moves to Oct 21, Zephyrco again.'});
    L.logBy = deskMe().id; L.stamps = [null, '2026-11-01 09:00:00', '2026-11-16 07:40:00', '2026-11-16 07:45:10', '2026-11-16 07:50:00', '2026-11-16 07:55:30', '2026-11-16 08:01:00']; derive(L); setRef(L); S.cards.push(L); render(); });
  await K('Escape', 'Escape', 'Space', 'r'); await W(300);
  for(let i = 0; i < 40 && !(await ev(() => !!S.offer)); i++){ await K('j'); await W(60); }
  const offer = () => ev(() => { const c = document.querySelector('#layer .rvcard.offer'); return c ? {name: c.querySelector('.rvt').textContent, rows: [...c.querySelectorAll('.ol .ot')].map(x => x.textContent), text: document.querySelector('#layer').innerText} : null; });
  const o1 = await offer(); out.info.o1 = o1; out.ok.offerShown = !!o1;
  out.ok.noCount = !!o1 && !/\d+\s+of\s+\d+|\bwaiting\b/i.test(o1.text);
  const seen = []; let zep = null;
  for(let i = 0; i < 6; i++){ const o = await offer(); if(!o) break; seen.push(o.name); if(o.name === 'Zephyrco'){ zep = o; break; } await K('n'); await W(150); }
  out.info.seen = seen; out.info.zep = zep;
  out.ok.offerFromWord = !!zep && JSON.stringify(zep.rows) === JSON.stringify(['Zephyrco slips the contract a week.', 'Legal wants the Zephyrco insurance letter.', 'Launch moves to Oct 21, Zephyrco again.']);   // the line from two weeks ago is not offered
  await K('y'); await W(250);
  out.info.band = await notes('Zephyrco'); out.info.log = await notes('Fictional Launch 2026-11');
  const ids = [...(out.info.log || '').matchAll(/ \^([a-z0-9]+)$/gm)].map(m => m[1]);
  out.ok.bandMade = !!out.info.band && ids.length === 3 && out.info.band === '\n' + ids.map(id => '[[Fictional Launch 2026-11#^' + id + ']]').join('\n') && !/Zephyrco was late once before\. \^/.test(out.info.log);
  const o3 = await offer(); out.info.o3 = o3 && o3.name; out.info.o3rows = o3 && o3.rows; out.ok.zepNotAgain = !o3 || o3.name !== 'Zephyrco';
  await page.screenshot({path: '/workspace/review-scratch/o64-offer.png'});
  // a no is kept: the declined offer does not come back
  if(o3){ await K('n'); await W(200); } out.ok.noKept = !!o3 && await ev(n => !offersAll().some(o => o.name === n), o3.name);
  if(await offer()){ await K('Escape'); await W(250); } out.ok.escStops = await ev(() => S.mode !== 'review' && !S.offer);
  out.ok.noErrors = !errs.length; out.info.errs = errs;
  await page.screenshot({path: '/workspace/review-scratch/o64-line-ids.png'});
  return out; }
