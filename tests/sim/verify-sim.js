// Proves the saved sim copy never touches the real desk. usage: node verify-sim.js <sim.html> <real DeskNotes.html> [chromium,webkit]
// In one browser profile: make a fake "real" desk in the real build (fictional cards), snapshot every storage key, open the sim copy, use it (capture, edit, reload,
// send a zip, a new-day test switch), go back, and require every non-sim key to be byte-identical and the real desk to show only its own cards.
const L = require('./lib'), {fs} = L, [simF, realF, engines = 'chromium,webkit'] = process.argv.slice(2);
(async () => { const res = {};
  for(const en of engines.split(',')){ const b = await L.pw[en].launch(), ctx = await b.newContext({viewport: {width: 1512, height: 982}, acceptDownloads: true}), errs = [];
    await ctx.addInitScript(L.PAGE_HELPERS); const page = await ctx.newPage(); page.on('pageerror', e => errs.push(e.message)); const d = {page};
    const dump = () => page.evaluate(() => { const o = {}; for(let i = 0; i < localStorage.length; i++){ const k = localStorage.key(i); o[k] = localStorage.getItem(k); } return o; });
    await page.goto(L.fileUrl(realF, '?mine')); await page.evaluate(() => localStorage.clear()); await page.reload(); await page.waitForTimeout(300);
    for(const t of ['Fake real card one (fictional)', 'Fake real card two (fictional)']){ await L.K(d, 'Control+k'); await page.keyboard.type(t); await L.K(d, 'Enter'); await page.waitForTimeout(400); }
    await page.evaluate(() => mineSave()); await page.waitForTimeout(200); const before = await dump();
    const idbBefore = await page.evaluate(async () => indexedDB.databases ? (await indexedDB.databases()).map(x => x.name) : null).catch(() => null);
    // the sim copy, used hard
    await page.goto(L.fileUrl(simF)); await page.waitForTimeout(1500);
    const sim = await page.evaluate(() => ({url: location.search, cards: S.cards.filter(c => !c.occOf).length, mine: MINE, fake: S.cards.some(c => /Fake real card/.test(c.t))}));
    await L.K(d, 'Escape'); await L.K(d, 'Control+k'); await page.keyboard.type('Sim-only capture (fictional)'); await L.K(d, 'Enter'); await page.waitForTimeout(600);
    await page.reload(); await page.waitForTimeout(1200); const simAfter = await page.evaluate(() => ({cards: S.cards.filter(c => !c.occOf).length, kept: S.cards.some(c => c.t === 'Sim-only capture (fictional)')}));
    let zip = 0; try{ zip = (await L.sendZip(d)).length; }catch(e){ zip = 'no download: ' + String(e).slice(0, 80); }
    await page.goto(L.fileUrl(simF, '?mine&newdayin=1')); await page.waitForTimeout(3500);
    const keysSeen = await dump();
    // back to the real desk
    await page.goto(L.fileUrl(realF, '?mine')); await page.waitForTimeout(500); const after = await dump();
    const real = await page.evaluate(() => S.cards.filter(c => !c.occOf).map(c => c.t));
    const idbAfter = await page.evaluate(async () => indexedDB.databases ? (await indexedDB.databases()).map(x => x.name) : null).catch(() => null);
    const nonSim = o => Object.fromEntries(Object.entries(o).filter(([k]) => !k.startsWith('sim-year:')));
    const changed = [...new Set([...Object.keys(nonSim(before)), ...Object.keys(nonSim(after))])].filter(k => before[k] !== after[k]);
    res[en] = {sim, simAfter, zip, simKeys: Object.keys(keysSeen).filter(k => k.startsWith('sim-year:')).length, realKeys: Object.keys(nonSim(before)), changedRealKeys: changed, realCards: real, idbBefore, idbAfter, errs,
      pass: sim.cards > 500 && !sim.fake && simAfter.kept && changed.length === 0 && real.length === 2 && real.every(t => /Fake real card/.test(t)) && !errs.length};
    await b.close(); }
  console.log(JSON.stringify(res, null, 1)); })();
