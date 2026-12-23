async (page0, ctx, bn) => {
  // Dec 23: :tutor (src/mods/tutor.js). Every step of the run is typed here with real keys, read from the step itself, for every use, one page each at the same time:
  // a key that changes fails this test, so the lesson can't go stale. o129 to o131 hold the refresher, Shift →, the ways in and out, and that it keeps to itself. Made-up notes only.
  const one = async (page, u) => {
  const URL = 'file:///workspace/lifeos/DeskNotes.html', errs = [], W = ms => page.waitForTimeout(ms || 60), ev = (f, a) => page.evaluate(f, a);
  page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if(m.type() === 'error' && !/Blocked autofocus/.test(m.text())) errs.push(m.text().slice(0, 200)); });
  page.setDefaultTimeout(8000);
  const P = k => page.keyboard.press(k), KEY = {'↵': 'Enter', Esc: 'Escape', '⌘K': 'Control+k', 'CTRL-A': 'Control+a', 'CTRL-X': 'Control+x'};
  const fresh = async (q = '') => { await page.goto(URL + q); await page.waitForFunction(() => window.__deskReady); await ev(() => { localStorage.clear(); }); await page.goto(URL + q); await page.waitForFunction(() => window.__deskReady); await W(300); };
  const cmd = async c => { await P(':'); await page.keyboard.type(c); await P('Enter'); await page.waitForSelector('#tutor[open]'); };
  const frame = async () => { for(let i = 0; i < 80; i++){ const f = page.frames().find(f => /tutor=desk/.test(f.url())); if(f && await f.evaluate(() => typeof T === 'object' && T.steps.length > 0).catch(() => false)) return f; await W(100); } throw new Error('no practice desk'); };
  const at = f => f.evaluate(() => { const x = T.steps[T.i]; return x ? {i: T.i, n: T.steps.length, go: ttSay(x.go, x), keys: ttSplit(ttSay(x.keys, x)), raw: ttSay(x.keys, x), again: !!x.again} : {end: true}; });
  const press = async keys => { for(const k of keys){ if(k.t != null) await page.keyboard.type(k.t); else await P(KEY[k.k] || k.k); await W(25); } };
  const walk = async (f, label, each) => { const seen = [], bad = []; for(let s = 0; s < 60; s++){ const x = await at(f); if(x.end) break; seen.push(x.go); if(each) await each(x); await press(x.keys);
      let moved = false; for(let i = 0; i < 25 && !moved; i++){ await W(60); const y = await at(f); moved = y.end || y.i > x.i; } if(!moved){ bad.push(`${label} ${x.i + 1}: ${x.go} [${x.raw}] ` + await f.evaluate(() => JSON.stringify({mode: S.mode, ed: S.ed && byId(S.ed.id).t, m: S.ed && S.ed.v && S.ed.v.m, note: document.querySelector('#note').textContent, sel: S.sel && byId(S.sel) && byId(S.sel).t}))); break; } }
    return {seen, bad}; };

  const ended = () => page.waitForSelector('.tt-page:not([hidden]) h1', {timeout: 3000}).then(() => true, () => { errs.push('no end page'); return false; });
  // the invitation on an empty desk, then the whole run typed as shown for this use; the practice desk's own checks stay clean, and your own desk holds nothing from it
  await fresh(); if(!/Know vim\? :tutor/.test(await page.innerText('#stage'))) errs.push('no invitation');
  await cmd('tutor'); await W(200); await P(String(u + 1)); const f = await frame(), r = await walk(f, 'use ' + (u + 1)); errs.push(...r.bad); if(r.seen.length !== 23) errs.push('steps: ' + r.seen.length);
  const fails = await f.evaluate(() => [S.m.fails, S.m.linkFails, S.m.modelFails || 0, T.looked.size]).catch(e => [String(e)]); if(fails.some(Boolean)) errs.push('invariants or look-ups ' + fails);
  await ended(); const h = await page.innerText('.tt-page h1').catch(() => ''); if(!/You have the keys · \d:\d\d/.test(h)) errs.push('no end: ' + h); await P('Enter'); await W(150); if(await page.locator('#tutor').count()) errs.push('did not close');
  if(!await ev(() => S.cards.length === 0 && S.pins.length === 0 && S.undo.length === 0)) errs.push('your own desk was touched'); if(/Know vim\?/.test(await page.innerText('#stage'))) errs.push('the invitation stayed');
  return errs; };
  const N = 6, out = {ok: {}, info: {}}, iso8 = async u => { const c = await ctx.browser().newContext({viewport: {width: 1440, height: 900}}), p = await c.newPage(); try { return await one(p, u); } catch(e) { return [String(e).slice(0, 300)]; } finally { await c.close(); } };
  for(let a = 0; a < N; a += 3) await Promise.all([0, 1, 2].map(async k => { const r = await iso8(a + k); out.info[a + k + 1] = r; out.ok['use' + (a + k + 1)] = !r.length; }));
  out.pass = Object.values(out.ok).every(Boolean); return out;
}
