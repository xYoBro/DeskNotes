// A simulated person over 365 fictional days. usage: node year.js <outdir> [seed] [keyDays=60] [sampleEvery=10]
// Days 1..keyDays and every sampleEvery-th day after run through real keys (⌘K, / and j, m0-7, Space e, dd, ↵ and vim typing, the [[ slip, Space t, Space r, gf, drops).
// The other days call the page's own functions for the same actions (capClose, keyAct, act, fileKey, setNotes): the same code paths behind the keys, without the typing.
const L = require('./lib'), {fs, path, K, W, Q, home, pick, openCard, closeCard} = L;
const [outDir = '/tmp/year', seedA = '365', keyDaysA = '60', everyA = '10'] = process.argv.slice(2), seed = +seedA, KEYDAYS = +keyDaysA, EVERY = +everyA;
fs.mkdirSync(path.join(outDir, 'shots'), {recursive: true});
const r = L.rng(seed), START = new Date('2027-01-04T08:00:00'), iso = d => { const z = new Date(d); return z.getFullYear() + '-' + String(z.getMonth() + 1).padStart(2, '0') + '-' + String(z.getDate()).padStart(2, '0'); };
// the year's rhythm: 2-3 captures a day, some bursts, three idle weeks; scaled to about 1,000 cards
const idle = new Set(); for(const w of [7 + r.int(10), 20 + r.int(10), 40 + r.int(8)]) for(let i = 0; i < 7; i++) idle.add(w * 7 + i);
let plan = Array.from({length: 365}, (_, d) => idle.has(d) ? 0 : (r.chance(.07) ? 6 + r.int(6) : (new Date(START.getTime() + d * 864e5).getDay() % 6 === 0 ? r.int(3) : 2 + r.int(2))));
const tot = plan.reduce((a, b) => a + b, 0); plan = plan.map(n => Math.round(n * 1000 / tot));
for(let left = 1000 - plan.reduce((a, b) => a + b, 0); left !== 0;){ const i = r.int(365); if(idle.has(i) || (left < 0 && !plan[i])) continue; plan[i] += Math.sign(left); left -= Math.sign(left); }   // exactly 1,000 captures
const metrics = [], timeline = [], keyLog = {keys: 0, keyDays: 0, directDays: 0};
const TIMES = ['@9', '@930', '@10-11', '@2p', '@1p 45m', '@4p', '@830 30m', '@11-12', '@3p-4p', '@7p'];
let made = 0, icsN = 0;
const title = () => { made++; return `${r.pick(L.VERBS)} ${r.pick(L.WORDS)} ${r.pick(L.WORDS)} ${made}`; };
async function measure(d, day, label){ const p = d.page;
  const m = await p.evaluate(() => {
    const live = S.cards.filter(c => !c.occOf && !c.virt), g = {}; live.forEach(c => { const k = group(c); g[k] = (g[k] || 0) + 1; });
    let ls = 0; for(let i = 0; i < localStorage.length; i++){ const k = localStorage.key(i); ls += k.length + (localStorage.getItem(k) || '').length; }
    const today = inGroup('today'), rolled = today.filter(c => c.plan != null && c.plan < S.day).length;
    const staleDeskWide = live.filter(c => c.place !== 'archive' && group(c) !== 'someday' && group(c) !== 'ref' && c.changed && (new Date(iso(simNow()).replace(' ', 'T')) - new Date(String(c.changed).replace(' ', 'T'))) > 30 * 864e5).length;
    let todayStats;
    const missFallback = () => today.filter(c => c.plan != null && c.plan < S.day && c.time != null && (typeof timeOn !== 'function' || timeOn(c, 0) == null)).length;
    const missTotal = typeof todayMissedN === 'function' ? todayMissedN(0) : missFallback();
    const wasFold = S.todayFold;
    S.todayFold = false;
    if(typeof looseBuckets === 'function' && typeof missedSlot === 'function'){
      const b = looseBuckets(0), lo = loose(0), missedVisible = lo.filter(c => missedSlot(c)).length;
      todayStats = {visible: lo.length, arrivedToday: b.today.length, rolled: b.roll.length, staleOnTodayFold: b.stale.length, staleDeskWide, missedTotal: missTotal, missedVisible};
    } else {
      const lo = loose(0);
      const staleOnToday = typeof cardStale === 'function' ? inGroup('today').filter(c => cardStale(c) && timeOn(c, 0) == null && !(c.plan != null && c.plan < S.day && c.time != null)).length : 0;
      todayStats = {visible: lo.length, arrivedToday: lo.filter(c => c.arrived === S.day).length, rolled: today.filter(c => c.plan != null && c.plan < S.day && !(c.time != null && timeOn(c, 0) == null)).length, staleOnTodayFold: staleOnToday, staleDeskWide, missedTotal: missTotal, missedVisible: missFallback()};
    }
    S.todayFold = wasFold;
    const links = live.filter(c => /\[\[/.test(c.notes)).length, tagged = live.filter(c => c.tags && c.tags.length).length, timed = live.filter(c => c.time != null).length;
    return {cards: live.length, groups: g, today: today.length, todayBlocks: blocks(0).length, loose: loose(0).length, rolled, stale: staleDeskWide, links, tagged, timed, lsChars: ls, saveLen: SAVELEN, events: EVS.length, todayStats}; });
  // search: how many letters until a random older card is the first hit, and how long drawerFind takes
  m.find = await p.evaluate(() => { const live = S.cards.filter(c => !c.occOf && !c.virt && c.place !== 'archive'), out = []; let ms = 0, n = 0;
    for(let k = 0; k < 20 && live.length; k++){ const c = live[(k * 7919) % live.length]; let need = null;
      for(let i = 1; i <= c.t.length; i++){ const t0 = performance.now(), res = drawerFind(c.t.slice(0, i)); ms += performance.now() - t0; n++; if(res[0] && res[0].kind === 'card' && res[0].id === c.id){ need = i; break; } } out.push(need); }
    const ok = out.filter(x => x != null); return {lettersAvg: ok.length ? ok.reduce((a, b) => a + b, 0) / ok.length : null, notFound: out.length - ok.length, drawerFindMs: n ? ms / n : 0}; });
  // key-to-paint: keydown to the frame after it
  await p.evaluate(() => { window.__kp = []; if(!window.__kpOn){ window.__kpOn = true; addEventListener('keydown', () => { const t0 = performance.now(); requestAnimationFrame(() => setTimeout(() => window.__kp.push(performance.now() - t0), 0)); }, true); } });
  await home(d); for(const k of ['j', 'j', 'k', 'l', 'h']) await K(d, k); await K(d, 'Space', '2'); await W(d, 80); await K(d, 'Space', '1'); await W(d, 80);
  const nav = await p.evaluate(() => window.__kp.splice(0)); await K(d, '/'); await W(d, 120); await p.evaluate(() => window.__kp.splice(0)); await p.keyboard.type('gar', {delay: 60}); await W(d, 150);
  const fnd = await p.evaluate(() => window.__kp.splice(0)); await home(d);
  const med = xs => { const s = xs.slice().sort((a, b) => a - b); return s.length ? +s[Math.floor(s.length / 2)].toFixed(1) : null; }, mx = xs => xs.length ? +Math.max(...xs).toFixed(1) : null;
  m.keyPaintMs = {median: med(nav), max: mx(nav)}; m.findKeyPaintMs = {median: med(fnd), max: mx(fnd)};
  // the which-key strip: does it cover cards?
  await K(d, 'Space'); await W(d, 700); m.strip = await p.evaluate(() => { const s = document.querySelector('#wk, .wk, #whichkey, .which, #lead, .lead'), cs = [...document.querySelectorAll('#layer .card, #hand .card')];
    if(!s) return {found: false}; const R = s.getBoundingClientRect(); const over = cs.filter(c => { const q = c.getBoundingClientRect(); return q.width && !(q.right < R.left || q.left > R.right || q.bottom < R.top || q.top > R.bottom); }).length;
    return {found: true, sel: s.id || s.className, rect: [R.left, R.top, R.width, R.height].map(Math.round), items: s.querySelectorAll('kbd, .kc, b').length, coversCards: over}; }); await K(d, 'Escape'); await home(d);
  m.day = day; m.label = label;
  if(m.todayStats && m.todayStats.missedTotal !== m.todayStats.missedVisible) m.todayStats.missMismatch = true;
  return m; }
async function sizes(d){ const z = await L.sendZip(d), a = await L.sendAll(d), b = await L.backup(d); return {sendZip: z.length, sendAll: a.length, backup: b.length, backupBuf: b}; }
async function shots(d, day){ const p = d.page, f = n => path.join(outDir, 'shots', `day${String(day).padStart(3, '0')}-${n}.png`);
  await home(d); await p.screenshot({path: f('1-today')});
  await K(d, 'Space', 'c'); await W(d, 300); await p.screenshot({path: f('2-week')}); await home(d);
  await K(d, '/'); await W(d, 300); await K(d, 'Escape'); await W(d, 100); if((await Q(d, 'st')).mode !== 'drawer'){ await K(d, '/'); await W(d, 200); } await p.screenshot({path: f('3-drawer')}); await home(d);
  const hub = await p.evaluate(() => { const n = new Map(); S.cards.forEach(c => (c.notes.match(/\[\[([^\]]+)\]\]/g) || []).forEach(x => { const t = x.slice(2, -2); n.set(t, (n.get(t) || 0) + 1); })); return [...n.entries()].sort((a, b) => b[1] - a[1])[0]; });
  let mapNodes = null; if(hub && await pick(d, hub[0])){ await K(d, 'Space', 'l'); await W(d, 400); mapNodes = await p.evaluate(() => S.mode === 'links' ? document.querySelectorAll('#layer .card, #layer [data-id]').length : null); await p.screenshot({path: f('4-links-map')}); }
  await home(d); await K(d, 'Space', '2'); await W(d, 200); await p.screenshot({path: f('5-tomorrow')}); await home(d); return {hub, mapNodes}; }
function icsFor(day){ icsN++; const s = new Date(START.getTime() + (day + 3 + r.int(10)) * 864e5), len = 1 + r.int(4), e = new Date(s.getTime() + len * 864e5), f = x => iso(x).replace(/-/g, '');
  const nm = r.pick(['Fictional conference', 'Fictional trip', 'Fictional retreat', 'Fictional fair', 'Fictional course']) + ' ' + icsN;
  return {len, nm, text: ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//DeskNotes sim//fictional//EN', 'BEGIN:VEVENT', `UID:sim-${icsN}@desknotes.fixture`, 'DTSTAMP:20270101T000000Z', `DTSTART;VALUE=DATE:${f(s)}`, `DTEND;VALUE=DATE:${f(e)}`, `SUMMARY:${nm}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n')}; }
(async () => { const browser = await L.pw.chromium.launch(), d = await L.openDesk(browser, 'Sim year', {now: iso(START) + 'T08:00'}); const t00 = Date.now();
  const kp = d.page.keyboard, press = d.page.keyboard.press.bind(kp); d.page.keyboard.press = async (...a) => { keyLog.keys++; return press(...a); };
  const typeO = kp.type.bind(kp); d.page.keyboard.type = async (t, o) => { keyLog.keys += t.length; return typeO(t, o); };
  const milestones = new Set([100, 500, 1000]), hit = new Set(), shotDays = new Set([30, 90, 180, 365]);
  for(let day = 0; day < (+process.env.DAYS || 365); day++){ const date = new Date(START.getTime() + day * 864e5), keys = day < KEYDAYS || day % EVERY === 0, k0 = keyLog.keys;
    const tL = Date.now(); await d.page.goto(L.fileUrl(L.BUILD, '?mine&now=' + iso(date) + 'T08:00')); const nav = await d.page.evaluate(() => { const n = performance.getEntriesByType('navigation')[0]; return n ? Math.round(n.loadEventEnd) : null; }); await W(d, 150);
    if(d.errs.length) timeline.push({day, errs: d.errs.splice(0)});
    keys ? keyLog.keyDays++ : keyLog.directDays++;
    const dayRec = {day, date: iso(date), mode: keys ? 'keys' : 'direct', loadMs: nav, captures: plan[day], did: []};
    const live = await Q(d, 'titles'), todayT = await d.page.evaluate(() => inGroup('today').map(c => c.t)), laterT = await d.page.evaluate(() => [...inGroup('later'), ...inGroup('someday'), ...inGroup('d3'), ...inGroup('d4')].map(c => c.t));
    // 1. morning planning: finish 1-3 of Today, toss one now and then, pull 0-2 forward from later, push 0-2 of today to tomorrow
    const doneN = Math.min(todayT.length, plan[day] ? 1 + r.int(3) : 0), tossN = r.chance(.25) ? 1 : 0, pullN = laterT.length ? r.int(3) : 0, pushN = todayT.length > 6 ? 1 + r.int(2) : 0;
    const acts = []; const sh = todayT.slice().sort(() => r() - .5);
    for(let i = 0; i < doneN; i++) acts.push(['done', sh.pop()]); for(let i = 0; i < tossN && sh.length; i++) acts.push(['toss', sh.pop()]); for(let i = 0; i < pushN && sh.length; i++) acts.push(['move', sh.pop(), 2]);
    for(let i = 0; i < pullN; i++) acts.push(['move', r.pick(laterT), r.chance(.5) ? 1 : 2]);
    // 2. captures; ~15% with an @ time, ~30% later get a link, ~60% a #tag
    for(let i = 0; i < plan[day]; i++){ const t = title(); acts.push(['cap', t + (r.chance(.15) ? ' ' + r.pick(TIMES) : '')]);
      const lk = r.chance(.3) && live.length, tg = r.chance(.6); if(lk || tg) acts.push(['edit', t, lk ? r.pick(live) : null, tg ? r.pick(L.TAGS) : null]);
      if(r.chance(.12)) acts.push(['move', t, r.pick([2, 3, 4, 6, 6, 7])]); }
    if(r.chance(.1) && live.length) acts.push(['find', r.pick(live)]);
    if(r.chance(.06)) acts.push(['gf']);
    if(day % 7 === 6) acts.push(['review']);
    if(day % 30 === 10) acts.push(['ics']);
    for(const a of acts){ try{
      if(keys){
        if(a[0] === 'cap'){ await K(d, 'Control+k'); await W(d, 60); await d.page.keyboard.type(a[1]); await K(d, 'Enter'); await W(d, 120); }
        else if(a[0] === 'done' && await pick(d, a[1])){ await K(d, 'Space', 'e'); await W(d, 80); }
        else if(a[0] === 'toss' && await pick(d, a[1])){ await K(d, 'd', 'd'); await W(d, 80); }
        else if(a[0] === 'move' && await pick(d, a[1].replace(/ @.*/, ''))){ await K(d, 'm', String(a[2])); await W(d, 80); if((await Q(d, 'st')).ask) await K(d, 'Enter'); }
        else if(a[0] === 'edit' && await openCard(d, a[1])){ await K(d, 'Escape', 'G', 'o');
          if(a[2]){ await d.page.keyboard.type('See [['); await W(d, 120); await d.page.keyboard.type(a[2].replace(/ \d+$/, '').slice(0, 18)); await W(d, 150);
            const ok = await d.page.evaluate(t => !!S.lp, a[2]); if(ok) await K(d, 'Enter'); else await d.page.keyboard.type(']]'); await W(d, 80); }
          if(a[3]){ if(a[2]) await K(d, 'Enter'); await d.page.keyboard.type('#' + a[3]); } await closeCard(d); }
        else if(a[0] === 'find'){ await home(d); await K(d, '/'); await d.page.keyboard.type(a[1].split(' ').slice(1, 3).join(' ')); await W(d, 120); await K(d, 'Enter'); await W(d, 80); await home(d); }
        else if(a[0] === 'gf'){ const lt = await Q(d, 'linked'); if(lt.length && await openCard(d, r.pick(lt))){ await K(d, 'Escape', 'G', '0', 'f', '[', 'l', 'l', 'g', 'f'); await W(d, 200); await closeCard(d); } }
        else if(a[0] === 'review'){ await home(d); await K(d, 'Space', 'r'); await W(d, 200); if((await Q(d, 'st')).mode === 'review'){ for(let i = 0; i < 5; i++){ const k = r.pick(['l', 'l', 'h', 'dd']); if(k === 'dd') await K(d, 'd', 'd'); else await K(d, k); await W(d, 100); } } await home(d); }
        else if(a[0] === 'ics'){ const ev = icsFor(day); await L.drop(d, 'fictional-sim.ics', Buffer.from(ev.text), 'text/calendar'); }
      } else {
        await d.page.evaluate(([a, rr]) => { const by = t => S.cards.find(c => c.t === t && !c.occOf);
          if(a[0] === 'cap'){ capOpen(); document.querySelector('#capi').value = a[1]; capClose(true); }
          else if(a[0] === 'done'){ const c = by(a[1]); if(c) keyAct('done', c.id); }
          else if(a[0] === 'toss'){ const c = by(a[1]); if(c) act(c.id, 'toss', 'key'); }
          else if(a[0] === 'move'){ const c = by(a[1].replace(/ @.*/, '')); if(c){ if(a[2] === 0) toNow(c.id, 'key'); else fileKey(a[2], c.id); if(S.ask && S.ask.kind === 'swap') swapWith(S.desk[0]); } }
          else if(a[0] === 'edit'){ const c = by(a[1]); if(c){ setNotes(c, c.notes + (a[2] ? '\nSee [[' + a[2] + ']]' : '') + (a[3] ? '\n#' + a[3] : '')); derive(c); touch(c); } }
          else if(a[0] === 'review'){ /* weekly review only on key days */ }
          mineSave(); }, [a, 0]);
        if(a[0] === 'ics'){ const ev = icsFor(day); await L.drop(d, 'fictional-sim.ics', Buffer.from(ev.text), 'text/calendar'); }
      }
      dayRec.did.push(a[0]);
    } catch(e){ timeline.push({day, act: a[0], err: String(e).slice(0, 200)}); await home(d).catch(() => {}); } }
    await d.page.evaluate(() => mineSave()); if(d.errs.length) timeline.push({day, errs: d.errs.splice(0)});
    dayRec.keys = keyLog.keys - k0; const n = (await Q(d, 'uids')).length; dayRec.cards = n;
    for(const ms of milestones) if(n >= ms && !hit.has(ms)){ hit.add(ms); fs.writeFileSync(path.join(outDir, `desk-at-${ms}.json`), JSON.stringify(await d.page.evaluate(() => { const o = {}; for(let i = 0; i < localStorage.length; i++){ const k = localStorage.key(i); o[k] = localStorage.getItem(k); } return o; }))); const m = await measure(d, day, ms + ' cards'); Object.assign(m, await sizes(d)); delete m.backupBuf; metrics.push(m); fs.writeFileSync(path.join(outDir, 'metrics.json'), JSON.stringify(metrics, null, 1)); }
    if(shotDays.has(day + 1)){ const m = await measure(d, day, 'day ' + (day + 1)); const sz = await sizes(d); m.sendZip = sz.sendZip; m.sendAll = sz.sendAll; m.backup = sz.backup; Object.assign(m, await shots(d, day + 1)); metrics.push(m); fs.writeFileSync(path.join(outDir, 'metrics.json'), JSON.stringify(metrics, null, 1)); }
    timeline.push(dayRec); if(day % 10 === 0) process.stdout.write(`day ${day} cards ${n} ${(Date.now() - t00) / 1000 | 0}s\n`);
    fs.writeFileSync(path.join(outDir, 'timeline.json'), JSON.stringify({keyLog, timeline}, null, 0)); }
  // the year's desk, for the saved copy: every desk key, plus a backup zip of the plaintext notes
  const store = await d.page.evaluate(() => { const o = {}; for(let i = 0; i < localStorage.length; i++){ const k = localStorage.key(i); o[k] = localStorage.getItem(k); } return o; });
  fs.writeFileSync(path.join(outDir, 'desk-storage.json'), JSON.stringify(store)); fs.writeFileSync(path.join(outDir, 'desknotes-sim-year.zip'), await L.backup(d));
  fs.writeFileSync(path.join(outDir, 'timeline.json'), JSON.stringify({keyLog, timeline, secs: (Date.now() - t00) / 1000}, null, 0));
  await browser.close(); })();