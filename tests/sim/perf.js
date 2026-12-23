// Speed on the year's desk at 100, 500 and 1,000 cards, on a quiet machine. usage: node perf.js <dir with desk-at-N.json> [chromium,webkit]
// Each desk is loaded into a fresh profile (fictional data), then: page load, key-to-paint for moving and switching places, typing in /, the week, the links map.
const L = require('./lib'), {fs, path, K, W} = L, [dir, engines = 'chromium,webkit'] = process.argv.slice(2);
const med = xs => { const s = xs.filter(x => x != null).sort((a, b) => a - b); return s.length ? +s[Math.floor(s.length / 2)].toFixed(1) : null; }, p95 = xs => { const s = xs.filter(x => x != null).sort((a, b) => a - b); return s.length ? +s[Math.min(s.length - 1, Math.floor(s.length * .95))].toFixed(1) : null; };
(async () => { const out = [];
  for(const en of engines.split(',')){ const b = await L.pw[en].launch();
    for(const n of [100, 500, 1000]){ const f = path.join(dir, `desk-at-${n}.json`); if(!fs.existsSync(f)) continue; const store = JSON.parse(fs.readFileSync(f, 'utf8')), base = JSON.parse(store['desk.mine.v1']).base.slice(0, 10);
      const ctx = await b.newContext({viewport: {width: 1512, height: 982}}), page = await ctx.newPage(), d = {page}, url = L.fileUrl(L.BUILD, `?mine&now=${base}T09:00`);
      await page.goto(url); await page.evaluate(s => { localStorage.clear(); for(const k in s) localStorage.setItem(k, s[k]); }, store);
      const loads = []; for(let i = 0; i < 5; i++){ await page.reload(); await page.waitForTimeout(200); loads.push(await page.evaluate(() => performance.getEntriesByType('navigation')[0].loadEventEnd)); }
      await page.evaluate(() => { window.__kp = []; addEventListener('keydown', e => { const t0 = performance.now(), k = e.key; requestAnimationFrame(() => setTimeout(() => window.__kp.push([k, performance.now() - t0]), 0)); }, true); });
      const take = () => page.evaluate(() => window.__kp.splice(0).map(x => x[1]));
      await K(d, 'Space', '1'); await W(d, 200); await take(); for(let i = 0; i < 12; i++){ await K(d, i % 3 === 2 ? 'k' : 'j'); await W(d, 60); } const move = await take();
      for(let i = 0; i < 6; i++){ await K(d, 'Space', String(1 + i % 3)); await W(d, 120); } const place = (await take()).filter((_, i) => i % 2 === 1);
      await K(d, 'Escape'); await K(d, 'Space', '1'); await W(d, 150); await take(); await K(d, '/'); await W(d, 300); const slash = await take(); await page.keyboard.type('gard', {delay: 80}); await W(d, 300); const typing = await take();
      const findMs = await page.evaluate(() => { const qs = ['g', 'ga', 'gar', 'garden', 'call', 'k', 'zz']; const t0 = performance.now(); for(let i = 0; i < 5; i++) qs.forEach(q => drawerFind(q)); return (performance.now() - t0) / (5 * qs.length); });
      await K(d, 'Escape', 'Escape'); await K(d, 'Space', '1'); await W(d, 150); await take(); await K(d, 'Space', 'c'); await W(d, 400); const week = (await take()).slice(-1);
      await K(d, 'Escape'); await W(d, 150); await take();
      out.push({engine: en, cards: n, loadMs: med(loads), moveKeyPaintMs: {median: med(move), p95: p95(move)}, placeSwitchMs: med(place), slashOpenMs: med(slash), findTypingMs: {median: med(typing), max: Math.max(...typing).toFixed(1)}, drawerFindMs: +findMs.toFixed(2), weekOpenMs: med(week)});
      await ctx.close(); }
    await b.close(); }
  fs.writeFileSync(path.join(dir, 'perf.json'), JSON.stringify(out, null, 1)); console.log(JSON.stringify(out, null, 1)); })();
