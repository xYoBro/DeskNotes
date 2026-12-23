// Dec 23: two folder-sync slips found in review of PR 134. All data fictional.
// 1. A sync that gives a card a smaller uid must not leave the old uid pointing at the card once it is removed.
// 2. A removal record for a calendar card on Priority takes it off Priority too, so the board still draws.
async (page, ctx, browserName) => {
  const ok = {oldUidForgottenAfterRemoval: false, removedCalendarCardLeavesPriority: false}, info = {}, errs = [];
  page.on('pageerror', e => errs.push(e.message));
  const ev = (f, a) => page.evaluate(f, a), W = ms => page.waitForTimeout(ms || 40);
  await page.goto('file:///workspace/lifeos/DeskNotes.html?demo&now=2026-12-19T09:00&cixcheck'); await W(400);
  info.uid = await ev(() => { const out = {};
    const A = mk('Fictional Event', {raw: true, place: 'drawer', created: '2026-12-15 09:00', notes: ''}); A.uid = 'zzzzfictional1'; A.cal = {keys: ['fev1|'], from: 'cal', t: 'Fictional Event'}; derive(A); S.cards.push(A);
    cxUids(); const fake = {...A, uid: 'aaaafictional1', notes: 'brought over', stamps: [null], changed: '2026-12-19 08:00', cal: {...A.cal}};
    ownImportFiles([{name: 'aaaafictional1-x.md', text: mdOf(fake)}], true);
    out.uidNow = A.uid; out.newMapped = cxUids().get('aaaafictional1') === A; out.oldMappedBefore = cxUids().get('zzzzfictional1') === A;
    goneApply([{c: A, keep: false}]); out.inList = S.cards.includes(A); out.oldStill = cxUids().get('zzzzfictional1') === A; out.newStill = cxUids().get('aaaafictional1') === A; return out; });
  ok.oldUidForgottenAfterRemoval = info.uid.uidNow === 'aaaafictional1' && info.uid.newMapped && !info.uid.oldMappedBefore && !info.uid.inList && !info.uid.oldStill && !info.uid.newStill;
  await page.goto('file:///workspace/lifeos/DeskNotes.html?demo&now=2026-12-19T09:00'); await W(400);
  info.desk = await ev(() => { const A = mk('Fictional Desk Event', {raw: true, place: 'drawer', created: '2026-12-15 09:00', notes: ''}); A.cal = {keys: ['fdev|'], from: 'cal', t: 'Fictional Desk Event'}; derive(A); S.cards.push(A); render();
    act(A.id, 'desk'); const onDesk = S.desk.includes(A.id); let err = null;
    try { goneAdopt([{uid: A.uid, keys: ['fdev|'], at: '2026-12-19 08:59:00', t: A.t}]); render(); } catch(e){ err = String(e).slice(0, 150); }
    return {onDesk, inList: S.cards.includes(A), deskHas: S.desk.includes(A.id), err}; });
  ok.removedCalendarCardLeavesPriority = info.desk.onDesk && !info.desk.inList && !info.desk.deskHas && !info.desk.err;
  return {ok, info, errs};
}
