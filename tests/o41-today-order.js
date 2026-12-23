async (page, ctx, bn) => {
  // Fictional cards only: Today order (new first, rolled, stale fold), arrived in export/import, missed times on Today and in the week.
  const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('dialog', d => d.dismiss());
  const BASE = 'file:///workspace/lifeos/DeskNotes.html', W = ms => page.waitForTimeout(ms || 120), ev = (f, a) => page.evaluate(f, a);
  const out = {ok: {}, info: {}};
  await page.clock.install({time: new Date('2027-06-15T09:00:00')});
  await page.goto(BASE + '?mine&now=2027-06-15T09:00'); await ev(() => localStorage.clear()); await page.reload(); await W(400);

  const seed = await ev(() => {
    let seq = 0;
    const add = (t, o) => { const c = {id: 't' + (++seq), uid: 'u' + seq, t, notes: o.notes || '', stamps: [null], place: o.place || 'drawer', someday: false, wait: null, plan: o.plan ?? null, time: o.time ?? null, end: o.end ?? null, appt: false, arrived: o.arrived ?? -1, back: null, arch: null, created: o.created || O.iso(O.simNow()), changed: o.changed || o.created || O.iso(O.simNow()), ts: o.ts || seq}; if(o.writePlan) O.writePlan(c, 'plan', o.writePlan.day, o.writePlan.time, o.writePlan.end); else O.derive(c); O.S.cards.push(c); return c; };
    O.S.cards.length = 0; O.S.desk = []; O.S.todayFold = false;
    add('Fictional stale alpha', {arrived: -40, plan: O.S.day, created: '2027-03-01 10:00', changed: '2027-03-01 10:00', ts: 1});
    add('Fictional rolled beta', {arrived: -5, plan: O.S.day - 3, created: '2027-06-01 10:00', changed: '2027-06-14 10:00', ts: 2});
    add('Fictional new gamma', {arrived: O.S.day, plan: O.S.day, created: '2027-06-15 09:05', changed: '2027-06-15 09:05', ts: 3});
    add('Fictional missed dental', {arrived: -2, created: '2027-06-13 10:00', changed: '2027-06-14 08:00', ts: 4, writePlan: {day: O.S.day - 1, time: 9 * 60, end: 10 * 60}});
    add('Fictional fresh capture', {arrived: O.S.day, plan: O.S.day, created: '2027-06-15 09:10', changed: '2027-06-15 09:10', ts: 5});
    O.go('today'); O.S.zone = 'pal'; O.render();
    const b = O.looseBuckets(), ids = O.loose().map(c => c.t), staleN = O.looseStaleN();
    const bar = document.querySelector('#bar .dksn')?.textContent || '';
    const head = document.querySelector('#layer .dayhead.one span')?.textContent || '';
    const dent = O.S.cards.find(c => c.t === 'Fictional missed dental');
    const w = document.querySelector(`.cc[data-id="${dent.id}"] .w`)?.textContent || '';
    const missN = O.todayMissedN();
    return {ids, buckets: {today: b.today.length, miss: b.miss.length, roll: b.roll.length, stale: b.stale.length}, staleN, bar, head, missN, missVisible: O.loose().filter(c => O.missedSlot(c)).length, missWhy: w, miss: O.missedSlot(dent)};
  });
  out.info.seed = seed;
  out.ok.newBeforeRolled = seed.ids.indexOf('Fictional new gamma') >= 0 && seed.ids.indexOf('Fictional fresh capture') >= 0
    && seed.ids.indexOf('Fictional new gamma') < seed.ids.indexOf('Fictional rolled beta')
    && seed.ids.indexOf('Fictional fresh capture') < seed.ids.indexOf('Fictional rolled beta');
  out.ok.missBeforeRolled = seed.ids.indexOf('Fictional missed dental') >= 0 && seed.ids.indexOf('Fictional missed dental') < seed.ids.indexOf('Fictional rolled beta');
  out.ok.missedCountsAlign = seed.missN === 1 && seed.missN === seed.missVisible && seed.missN === seed.buckets.miss
    && new RegExp(seed.missN + ' missed').test(seed.head) && new RegExp(seed.missN + ' missed').test(seed.bar);
  out.ok.staleFolded = seed.staleN === 1 && !seed.ids.includes('Fictional stale alpha');
  out.ok.foldLineVisible = await ev(() => /1 older · open/.test(document.querySelector('#layer')?.innerText || ''));
  await page.click('#layer .palfold'); await W(200);
  const open = await ev(() => ({fold: O.S.todayFold, ids: O.loose().map(c => c.t), text: document.querySelector('#layer .palfold')?.textContent || ''}));
  out.info.open = open;
  out.ok.staleOpens = open.fold && open.ids.includes('Fictional stale alpha') && /fold/.test(open.text);
  out.ok.barNotNoTimes = !/No times/.test(seed.bar) && /missed/i.test(seed.bar);
  out.ok.missedSlot = seed.miss;
  out.ok.missedLabelOnCard = /missed 9:00/i.test(seed.missWhy);
  out.ok.headCountsMissed = /1 missed/.test(seed.head) && /3 no time/.test(seed.head) && !/4 no time/.test(seed.head);

  await ev(() => O.openWeek()); await W(300);
  const wk = await ev(() => ({n: O.wkCards().length, blocks: O.wkBlocks().reduce((a, c) => a + c.length, 0), hasMiss: !!document.querySelector('#layer')?.innerText.match(/Missed 9:00/)}));
  out.info.week = wk;
  out.ok.weekShowsMissed = wk.n >= 1 && wk.blocks >= 1 && wk.hasMiss;

  const pack = await ev(async () => {
    const c = O.S.cards.find(x => x.t === 'Fictional new gamma');
    c.arrived = 7;
    O.mineSave(); const saved = await deskSaved();
    const fs = O.ownFiles('all').fs;
    const md = fs.find(f => f.name.startsWith(c.uid));
    const buf = await O.zipMake(fs).arrayBuffer();
    const u8 = new Uint8Array(buf);
    let b64 = '';
    for (let i = 0; i < u8.length; i += 0x8000) b64 += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
    return {uid: c.uid, want: 7, nFiles: fs.length, arrivedMd: O.mdParse(md.text).arrived, saved: saved.cards.find(x => x.uid === c.uid).arrived, b64: btoa(b64)};
  });
  await page.goto(BASE + '?mine&now=2027-06-15T09:00');
  await ev(() => { O.S.cards.length = 0; O.S.desk = []; localStorage.clear(); });
  await page.reload(); await W(400);
  const pre = await ev(() => O.S.cards.filter(c => !c.occOf && !c.virt).length);
  const imp = await ev(async b64 => { const u = Uint8Array.from(atob(b64), ch => ch.charCodeAt(0)); return O.ownImport(u.buffer); }, pack.b64);
  const after = await ev(u => { const c = O.S.cards.find(x => x.uid === u); return {arrived: c && c.arrived, arrDay: c && O.arrDay(c), t: c && c.t, n: O.S.cards.filter(x => !x.occOf && !x.virt).length}; }, pack.uid);
  out.info.arrived = {pre, pack, imp, after};
  out.ok.arrivedInExport = pack.arrivedMd === pack.want && pack.saved === pack.want && pack.nFiles >= 5;
  out.ok.arrivedSurvivesImport = pre === 0 && !!imp && imp.added >= 1 && after.arrived === pack.want && after.t === 'Fictional new gamma';

  out.errs = errs; out.failed = Object.entries(out.ok).filter(([, v]) => v !== true).map(([k]) => k); out.pass = !out.failed.length && !errs.length; return out; }