async (page, ctx, bn) => {
  // Nov 23 (design page §4, PR 6): one face everywhere a card shows: title, urgency and one status line. No buttons on a face; t and e light on the Priority card while Space waits, and a click opens it.
  const URL = 'file:///workspace/lifeos/DeskNotes.html?seed=navsim&now=2026-11-16T08:10', out = {ok: {}, info: {}}, errs = [], W = ms => page.waitForTimeout(ms || 150), ev = (f, a) => page.evaluate(f, a), K = async (...ks) => { for(const k of ks){ await page.keyboard.press(k); await W(70); } };
  page.on('pageerror', e => errs.push(e.message));
  await page.goto(URL); await ev(() => localStorage.clear()); await page.reload(); await W(400);
  await K('Space', '0'); await W(300);
  // the Priority card: no buttons, one status line at most, no next, why, tags or fold
  const pri = await ev(() => { const c = document.querySelector('#hand .card.primary'); return c && {id: c.dataset.id, buttons: c.querySelectorAll('button').length, when: c.querySelectorAll('.when').length, extra: c.querySelectorAll('.next, .why, .tags, .fold, .acts').length, title: c.querySelector('.title').innerText, status: (c.querySelector('.when') || {}).innerText || '', face: faceLine(faceStatus(O.byId(c.dataset.id))), keysOp: c.querySelectorAll('.ckeys').length}; });
  out.info.pri = pri; out.ok.priorityHasNoButtons = !!pri && pri.buttons === 0 && pri.extra === 0 && pri.when <= 1;
  out.ok.priorityStatusIsTheFace = !!pri && pri.status.replace(/\s+/g, ' ').trim() === pri.face.trim();
  out.ok.keysHiddenAtRest = !!pri && pri.keysOp === 0;
  // Dec 7: t and e are gone (m and x work on any card, not after Space), so the Priority card carries no key hint at all
  await page.keyboard.press('Space'); await W(450); const lit = await ev(() => document.querySelectorAll('#hand .card.primary .ckeys').length); await K('Escape');
  out.info.lit = lit; out.ok.noKeyHintOnTheFace = lit === 0;
  // a click on the face opens the card
  const box = await page.locator('#hand .card.primary .title').boundingBox(); await page.mouse.click(box.x + 20, box.y + box.height / 2); await W(300);
  out.ok.clickOpens = await ev(id => !!S.ed && S.ed.id === id, pri.id); await K('Escape'); await W(200);
  // a list row and the peek use the same title and status
  await K('Space', '1'); await W(300);
  const row = await ev(() => { const r = document.querySelector('#layer .cc.front, #layer .cc'); if(!r) return null; const c = O.byId(r.dataset.id); return {t: r.querySelector('.t').innerText, title: c.t, w: (r.querySelector('.w') || {}).innerText || '', face: cardLbl(faceStatus(c), c).replace(/<[^>]+>/g, '')}; });
  out.info.row = row; out.ok.rowUsesTheFace = !!row && row.t.includes(row.title) && (!row.w || row.w === row.face);
  await K('K'); await W(200); const pk = await ev(() => { const e = document.querySelector('#peek'); return e && {buttons: e.querySelectorAll('button').length, h: e.querySelector('h4').innerHTML, face: faceTitle(O.byId(S.peek)) + URG(O.byId(S.peek))}; }); await K('Escape');
  out.info.pk = pk; out.ok.peekUsesTheFace = !!pk && pk.h === pk.face && pk.buttons === 0;
  // the review card: where it sits, the title and urgency, nothing else
  await ev(() => { rvSync(); Object.keys(S.rv).slice(0, 3).forEach(id => { S.rv[id].due = S.day; }); RVGEN++; render(); });
  await K('Space', 'r'); await W(300);
  // Dec 20 (da47f98): the review key line is a row of buttons, one per verb with its key; nothing else on the card is a button (the undo receipt is empty on a first card)
  const rv = await ev(() => { const c = document.querySelector('#layer .rvcard'); return c && {buttons: c.querySelectorAll('button').length, keyButtons: c.querySelectorAll('.rvk > button[data-rv]').length, extra: c.querySelectorAll('.rvs, .rvg').length, t: c.querySelector('.rvt').innerHTML, face: faceTitle(O.byId(S.rvq[S.rvi])) + URG(O.byId(S.rvq[S.rvi]))}; }); await K('Escape');
  out.info.rv = rv; out.ok.reviewUsesTheFace = !!rv && rv.keyButtons >= 6 && rv.buttons === rv.keyButtons && rv.extra === 0 && rv.t === rv.face;
  // urgency shows on every face that has it
  const urg = await ev(() => { const c = S.cards.find(x => x.place !== 'archive' && !x.isRef); c.pri = 1; return {t: faceTitle(c) + URG(c), lbl: c.t}; });
  out.ok.urgencyOnTheFace = /!!!/.test(urg.t);
  out.errs = errs; out.failed = Object.entries(out.ok).filter(([, v]) => v !== true).map(([k]) => k); out.pass = !out.failed.length && !errs.length; return out; }
