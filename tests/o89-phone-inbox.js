async (page, ctx, bn) => {
  // The phone's inbox (the best-of-four design, D-70, 7 Dec 2026). A phone that can only add lines to inbox/phone.txt; each desk files every new line as if typed in ⌘K,
  // once across desks: where reading got to rides in the ledger as "phone: N@H". A half-written last line waits; a trimmed file is found again by its last line read.
  // Fictional lines only.
  if(typeof ctx === 'string') bn = ctx;
  const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('dialog', d => { errs.push('dialog: ' + d.message().slice(0, 60)); d.dismiss(); });
  await page.clock.install({time: new Date('2026-11-16T08:10:00')});
  const NAV = 'file:///workspace/lifeos/DeskNotes.html?seed=navsim&now=2026-11-16T08:10';
  const W = ms => page.waitForTimeout(ms || 90), ev = (f, a) => page.evaluate(f, a);
  const out = {ok: {}, info: {}};
  await page.goto(NAV); await ev(() => localStorage.clear()); await page.reload(); await W(500);
  const has = t => ev(t => S.cards.some(c => c.t === t), t), count = t => ev(t => S.cards.filter(c => c.t === t).length, t);

  let n = await ev(() => phoneTake('buy lamp oil\ncall the ferry office fri\nhalf a thou'));
  out.ok.takesWholeLines = n === 2 && await has('buy lamp oil') && await has('call the ferry office');
  out.ok.halfLineWaits = !(await ev(() => S.cards.some(c => /half a thou/.test(c.t))));
  out.info.dueFri = await ev(() => { const c = S.cards.find(c => c.t === 'call the ferry office'); return c && group(c); });
  out.ok.mWordsWork = /^d\d/.test(out.info.dueFri || '');
  n = await ev(() => phoneTake('buy lamp oil\ncall the ferry office fri\nhalf a thought, now done\n'));
  out.ok.onceOnly = n === 1 && await count('buy lamp oil') === 1 && await has('half a thought, now done');
  const mark = await ev(() => localStorage.getItem(PHK)); out.info.mark = mark;
  out.ok.ledgerCarries = (await ev(() => ledgerOwn())).includes('\nphone: ' + mark + '\n') && (await ev(t => ledgerParse(t).phone, await ev(() => ledgerOwn()))) === mark;
  n = await ev(() => phoneTake('half a thought, now done\nwater the fig\n'));   // the phone trimmed the top
  out.ok.trimmedFoundAgain = n === 1 && await has('water the fig') && await count('half a thought, now done') === 1;
  // another desk read further: its ledger mark wins
  n = await ev(() => { const t = 'half a thought, now done\nwater the fig\nmend the gate\nsharpen the saw\n';
    const peers = deskPeers(); peers.zz9 = {name: 'Shed', at: '2026-11-16 08:00', ord: 'x#1', has: [], phone: (t.indexOf('sharpen')) + '@' + hsh('mend the gate')}; localStorage.setItem(PEERKEY, JSON.stringify(peers));
    return phoneTake(t); });
  out.ok.peerMarkWins = n === 1 && await has('sharpen the saw') && !(await has('mend the gate'));
  n = await ev(() => phoneTake('a new list\n'));   // a replaced file: nothing read before is in it
  out.ok.replacedStartsOver = n === 1 && await has('a new list');

  out.ok.noErrors = !errs.length; out.info.errs = errs.slice(0, 5);
  out.pass = Object.values(out.ok).every(Boolean); return out; }
