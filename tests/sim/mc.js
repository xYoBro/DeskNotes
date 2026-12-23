// Monte Carlo over the real page. usage: node mc.js <chromium|webkit> <firstSeed> <count> <steps> <out.jsonl> [solo|sync|both]
// Each seed is one sequence on a fresh fictional desk; every action goes through keys, clicks or real drop events. After each step the invariants are checked.
// A failing sequence is shrunk by replaying shorter action lists (the actions are recorded, so a replay needs no randomness).
const L = require('./lib'), {fs, K, W, Q, home, pick, openCard, closeCard} = L;
const [engine = 'chromium', s0 = '1', cnt = '10', stepsArg = '12', outF = '/tmp/mc.jsonl', mode = 'solo'] = process.argv.slice(2);
const TIMES = ['@930', '@2p', '@10-11', '@930 45m', '@8p-7p', '@11p 2h', '@1158p', '@93', '@9.30', '@7a', '@5', '@1150p', '@10p-1a', ''];
const PHRASES = ['930', '2p', '90m', '9-1030', '930 45m', '1h', '10p-1a', '11p 2h', '8p-7p', '93', 'xyz', '1158p'];
const MUT = new Set(['cap', 'move', 'done', 'toss', 'edit', 'link', 'tag', 'spacet']);
let uniq = 0;
function gen(r, titles, linked){ const any = () => titles.length ? r.pick(titles) : 'nothing', w = () => r.pick(L.WORDS);
  const x = r(); uniq++;
  if(x < .20 || !titles.length) return {a: 'cap', text: `${r.pick(L.VERBS)} ${w()} ${w()} ${r.int(1000)}` + (r.chance(.4) ? ' ' + r.pick(TIMES) : '')};
  if(x < .30) return {a: 'move', t: any(), to: r.int(8)};
  if(x < .36) return {a: 'done', t: any()};
  if(x < .41) return {a: 'toss', t: any()};
  if(x < .49) return {a: 'edit', t: any(), line: `${w()} ${w()} note ${r.int(100)}`};
  if(x < .56) return {a: 'link', t: any(), to: any()};
  if(x < .62) return {a: 'tag', t: any(), tag: r.pick(L.TAGS)};
  if(x < .68) return {a: 'spacet', t: any(), ph: r.pick(PHRASES)};
  if(x < .72) return {a: 'find', q: r.chance(.7) ? any().slice(0, 3 + r.int(8)) : w()};
  if(x < .76) return {a: 'gf', t: linked.length ? r.pick(linked) : any()};
  if(x < .80) return {a: 'view', how: r.pick(['click', 'spacec']), keys: Array.from({length: r.int(4)}, () => r.pick(['h', 'j', 'k', 'l']))};
  if(x < .85) return {a: 'esc', open: r.pick(['/', ':', '?', 'Space', 'Control+k', 'f', 'Space t', 'm', 'Enter', 'K', 'Space l']), n: 1 + r.int(3)};
  if(x < .89) return {a: 'undo'};
  if(x < .92) return {a: 'redo'};
  if(x < .96) return {a: 'reloadEdit', t: any(), word: 'zz' + w() + r.int(1000)};
  return {a: 'newday'}; }
async function exec(d, s){
  switch(s.a){
    case 'cap': await K(d, 'Control+k'); await W(d, 80); await d.page.keyboard.type(s.text); await K(d, 'Enter'); await W(d, 150); return;
    case 'move': if(await pick(d, s.t)){ await K(d, 'm', String(s.to)); await W(d, 120); if((await Q(d, 'st')).ask) await K(d, 'Enter'); } return;
    case 'done': if(await pick(d, s.t)){ await K(d, 'Space', 'e'); await W(d, 120); } return;
    case 'toss': if(await pick(d, s.t)){ await K(d, 'd', 'd'); await W(d, 120); } return;
    case 'edit': case 'tag': if(await openCard(d, s.t)){ await K(d, 'Escape', 'G', 'o'); await d.page.keyboard.type(s.a === 'tag' ? '#' + s.tag : s.line); await closeCard(d); } else await home(d); return;
    case 'link': if(await openCard(d, s.t)){ await K(d, 'Escape', 'G', 'o'); await d.page.keyboard.type('See [['); await W(d, 150); await d.page.keyboard.type(s.to.slice(0, 14)); await W(d, 200); await K(d, 'Enter'); await W(d, 100); await closeCard(d); } else await home(d); return;
    case 'spacet': if(await pick(d, s.t)){ await K(d, 'Space', 't'); await W(d, 100); await d.page.keyboard.type(s.ph); await K(d, 'Enter'); await W(d, 120); if((await Q(d, 'st')).tc) await K(d, 'Escape'); } return;
    case 'find': await home(d); await K(d, '/'); await d.page.keyboard.type(s.q); await W(d, 100); await K(d, 'Enter'); await W(d, 80); await home(d); return;
    case 'gf': if(await openCard(d, s.t)){ await K(d, 'Escape', 'G', '0', 'f', '[', 'l', 'l', 'g', 'f'); await W(d, 200); await closeCard(d); } else await home(d); return;
    case 'view': await home(d); if(s.how === 'click') await d.page.click('#layer .dview [data-dview="week"]').catch(() => {}); else await K(d, 'Space', 'c'); await W(d, 150); for(const k of s.keys) await K(d, k); await home(d); return;
    case 'esc': for(const k of s.open.split(' ')) await K(d, k); await W(d, 120); for(let i = 0; i < s.n; i++) await K(d, 'Escape'); await home(d); return;
    case 'undo': await home(d); await K(d, 'u'); await W(d, 120); return;
    case 'redo': await home(d); await K(d, 'Control+r'); await W(d, 120); return;
    case 'reloadEdit': { if(!await openCard(d, s.t)){ await home(d); return; } await d.page.keyboard.type(' ' + s.word); await W(d, 50); await d.page.reload(); await W(d, 400);
      const kept = await d.page.evaluate(w => S.cards.some(c => c.notes.includes(w) || c.t.includes(w)), s.word); s.kept = kept; return; }
    case 'newday': { const p2 = await d.ctx.newPage(); d.hook(p2); await p2.goto(d.url.replace(/&now=[^&]*/, '') + '&newdayin=2'); const t0 = Date.now(); let ok = false;
      while(Date.now() - t0 < 9000){ await p2.waitForTimeout(250); const n = await p2.evaluate(() => (document.querySelector('#note') || {}).textContent || '').catch(() => ''); if(/A new day/.test(n)){ ok = true; break; } }
      await d.page.close(); d.page = p2; s.reloaded = ok; await W(d, 200); return; }
  } }
async function check(d, s, pre, post, fails){
  const f = (inv, info) => fails.push({inv, step: s, info});
  if(d.errs.length){ f('pageError', d.errs.splice(0)); }
  const u = post.uids, set = new Set(u); if(set.size !== u.length) f('duplicate', u.filter((x, i) => u.indexOf(x) !== i));
  const gone = pre.uids.filter(x => !set.has(x)), added = u.filter(x => !pre.uids.includes(x));
  if(gone.length && !['toss', 'undo', 'redo'].includes(s.a)) f('lost', gone);
  if(added.length && !['cap', 'link', 'gf', 'undo', 'redo'].includes(s.a)) f('appeared', added);
  if(post.st.desk > 3) f('priorityOver3', post.st.desk);
  if(s.a === 'reloadEdit' && s.kept === false) f('editLostOnReload', s.word);
  if(s.a === 'newday' && !s.reloaded) f('newDayNoReload', null); }
async function state(d){ return {uids: await Q(d, 'uids'), snap: await Q(d, 'snap'), st: await Q(d, 'st')}; }
function diff(a, b){ const A = JSON.parse(a), B = JSON.parse(b), out = []; if(JSON.stringify(A.desk) !== JSON.stringify(B.desk)) out.push('desk');
  const m = new Map(B.cards.map(c => [c.id, c])); for(const c of A.cards){ const o = m.get(c.id); if(!o){ out.push(c.id + ':missing'); continue; } for(const k in c) if(JSON.stringify(c[k]) !== JSON.stringify(o[k])) out.push(c.id + '.' + k + ': ' + JSON.stringify(c[k]).slice(0, 80) + ' -> ' + JSON.stringify(o[k]).slice(0, 80)); }
  if(B.cards.length !== A.cards.length) out.push('count ' + A.cards.length + ' -> ' + B.cards.length); return out.slice(0, 8); }
// run one action list on a fresh desk; returns failures
async function run(browser, acts, opt){ opt = opt || {}; const d = await L.openDesk(browser, null), fails = [], r = opt.r; const log = [];
  try{
    for(let i = 0; i < (acts ? acts.length : opt.steps); i++){
      const s = acts ? JSON.parse(JSON.stringify(acts[i])) : gen(r, await Q(d, 'titles'), await Q(d, 'linked'));
      const pre = await state(d); await exec(d, s); await home(d); const post = await state(d);
      await check(d, s, pre, post, fails);
      if(MUT.has(s.a) && post.snap !== pre.snap){ await K(d, 'u'); await W(d, 150); const back = await Q(d, 'snap');
        if(back !== pre.snap) fails.push({inv: 'undoNotExact', step: s, info: diff(pre.snap, back)});
        await K(d, 'Control+r'); await W(d, 150); const again = await Q(d, 'snap'); if(again !== post.snap) fails.push({inv: 'redoNotExact', step: s, info: diff(post.snap, again)}); }
      log.push(s); if(fails.length && opt.stopAtFail) break; }
    if(opt.end){ await home(d); await K(d, '?'); await W(d, 200); const h = await Q(d, 'help'); if(h.length !== L.helpWant.length || L.helpWant.some((x, i) => h[i] !== x)) fails.push({inv: 'helpVsKeymap', info: h.length}); await K(d, 'Escape'); }
    if(opt.roundtrip){ const z1 = await L.backup(d), d2 = await L.openDesk(browser, null); await L.drop(d2, 'backup.zip', z1, 'application/zip'); const z2 = await L.backup(d2);
      const e1 = L.unzip(z1), e2 = L.unzip(z2), bad = [...new Set([...Object.keys(e1), ...Object.keys(e2)])].filter(k => !e1[k] || !e2[k] || !e1[k].equals(e2[k]));
      if(bad.length) fails.push({inv: 'roundtripNotByteEqual', info: {entries: Object.keys(e1).length, differ: bad.slice(0, 6), sample: bad[0] && e1[bad[0]] && e2[bad[0]] ? [e1[bad[0]].toString().slice(0, 300), e2[bad[0]].toString().slice(0, 300)] : null}}); await d2.ctx.close(); }
    fails.push(...d.errs.splice(0).map(e => ({inv: 'pageError', info: e})));
  } catch(e){ fails.push({inv: 'harness', info: String(e).slice(0, 300)}); }
  await d.ctx.close(); return {fails, log}; }
// shrink: drop chunks while the same invariant still fails (ddmin, bounded)
async function shrink(browser, acts, inv){ let cur = acts.slice(), n = 2, tries = 0;
  const still = async xs => { tries++; const {fails} = await run(browser, xs, {stopAtFail: true}); return fails.some(f => f.inv === inv); };
  while(cur.length > 1 && tries < 40){ const sz = Math.ceil(cur.length / n); let cut = false;
    for(let i = 0; i < cur.length && tries < 40; i += sz){ const cand = cur.slice(0, i).concat(cur.slice(i + sz)); if(cand.length && await still(cand)){ cur = cand; n = Math.max(2, n - 1); cut = true; break; } }
    if(!cut){ if(sz <= 1) break; n = Math.min(cur.length, n * 2); } }
  return {acts: cur, tries}; }
// sync: 3 desks, random sends arriving out of order, doubled, dropped or damaged; then everyone sends everything and the desks must agree
async function sync(browser, r, rounds){ const names = ['Laptop', 'Phone', 'Desktop'], D = [], fails = [], pool = [], ev = [];
  for(const n of names) D.push(await L.openDesk(browser, n));
  try{
    for(let k = 0; k < rounds; k++){ const d = r.pick(D);
      for(let j = 0, m = 1 + r.int(3); j < m; j++){ const s = gen(r, await Q(d, 'titles'), []); if(['cap', 'edit', 'move', 'done', 'toss', 'tag', 'link'].includes(s.a)){ await exec(d, s); await home(d); ev.push(d.name + ':' + s.a); } }
      pool.push({from: d.name, z: await L.sendZip(d)});
      const x = r();
      if(x < .15 && pool.length > 1) pool.splice(r.int(pool.length), 1), ev.push('drop');
      const deliveries = 1 + r.int(2);
      for(let j = 0; j < deliveries && pool.length; j++){ const i = r.int(pool.length), msg = pool[i], to = r.pick(D.filter(z => z.name !== msg.from)); let z = msg.z, tag = 'deliver';
        if(r.chance(.12)){ const dm = L.damage(z, r); z = dm.buf; tag = 'damaged'; } if(!r.chance(.2)) pool.splice(i, 1); else tag += '+keep(dup later)';
        const line = await L.drop(to, 'desknotes-desk.zip', z, 'application/zip'); ev.push(`${msg.from}->${to.name} ${tag}`); if(tag.startsWith('damaged') && !/could not read/.test(line)) fails.push({inv: 'damagedNotNamed', info: line.slice(0, 200)}); } }
    for(let pass = 0; pass < 2; pass++) for(const a of D){ const z = await L.sendAll(a); for(const b of D) if(b !== a) await L.drop(b, 'all.zip', z, 'application/zip'); }
    const sums = []; for(const d of D) sums.push(await Q(d, 'sums'));
    const all = new Set(sums.flatMap(s => Object.keys(s))), differ = [...all].filter(u => !(sums[0][u] === sums[1][u] && sums[1][u] === sums[2][u]));
    if(differ.length){ const det = []; for(const u of differ.slice(0, 3)) for(const d of D) det.push(d.name + ' ' + JSON.stringify(await d.page.evaluate(u => { const c = S.cards.find(x => x.uid === u); return c && {t: c.t, place: c.place, arch: c.arch, notes: c.notes.slice(0, 80)}; }, u)));
      fails.push({inv: 'desksDisagree', info: {n: differ.length, of: all.size, det}}); }
    for(const d of D) if(d.errs.length) fails.push({inv: 'pageError', info: d.errs.splice(0)});
  } catch(e){ fails.push({inv: 'harness', info: String(e).slice(0, 300)}); }
  for(const d of D) await d.ctx.close(); return {fails, ev}; }
(async () => { if(process.env.REPLAY){ const browser = await L.pw[engine].launch(), out = [];   // replay every shrunk repro in a results file against this build
    for(const l of fs.readFileSync(process.env.REPLAY, 'utf8').split('\n').filter(Boolean)){ const r = JSON.parse(l); if(!r.shrunk) continue; const {fails} = await run(browser, r.shrunk.acts, {}); out.push({seed: r.seed, inv: r.shrunk.inv, acts: r.shrunk.acts.length, stillFails: fails.filter(f => f.inv === r.shrunk.inv).length > 0, other: fails.map(f => f.inv)}); }
    fs.appendFileSync(outF, JSON.stringify({kind: 'replay', engine, from: process.env.REPLAY, out}) + '\n'); await browser.close(); return; }
  const browser = await L.pw[engine].launch(), first = +s0, steps = +stepsArg;
  for(let seed = first; seed < first + +cnt; seed++){ const t0 = Date.now();
    if(mode !== 'sync'){ const r = L.rng(seed); const res = await run(browser, null, {r, steps, end: true, roundtrip: seed % 10 === 0});
      const rec = {kind: 'solo', engine, seed, steps: res.log.length, ms: Date.now() - t0, fails: res.fails.map(f => ({inv: f.inv, info: f.info, step: f.step}))};
      const firstBad = res.fails.find(f => f.step && !['editLostOnReload'].includes(f.inv));
      if(firstBad && process.env.SHRINK !== '0'){ const idx = res.log.findIndex(x => JSON.stringify(x.a) === JSON.stringify(firstBad.step.a) && x.t === firstBad.step.t && x.text === firstBad.step.text); const upto = res.log.slice(0, idx >= 0 ? idx + 1 : res.log.length);
        rec.shrunk = await shrink(browser, upto, firstBad.inv); rec.shrunk.inv = firstBad.inv; }
      fs.appendFileSync(outF, JSON.stringify(rec) + '\n'); }
    if(mode !== 'solo'){ const r = L.rng(seed * 7919); const t1 = Date.now(), res = await sync(browser, r, steps); fs.appendFileSync(outF, JSON.stringify({kind: 'sync', engine, seed, rounds: steps, ms: Date.now() - t1, fails: res.fails, ev: res.ev}) + '\n'); } }
  await browser.close(); })();
