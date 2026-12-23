async (page, ctx, bn) => {
  // Dec 23: the practice desk's :refresher, from memory and by looking things up; :q leaves it, and in a note closes the note (src/mods/tutor.js; o128 types the whole run). Made-up notes only.
  const URL = 'file:///workspace/lifeos/DeskNotes.html', out = {ok: {}, info: {}}, errs = [], W = ms => page.waitForTimeout(ms || 60), ev = (f, a) => page.evaluate(f, a);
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

  await fresh();
  // ===== 1. the refresher from memory: nothing shown, nothing looked up, then your own desk
  await cmd('refresher'); { const f = await frame(); await W(300); out.ok.keysHidden = /shows the keys/.test(await page.innerText('.tt-keys')) && !(await page.locator('.tt-keys code').count());
    const r = await walk(f, 'refresher'); out.info.refresher = r; await ended(); out.ok.refresher = !r.bad.length && r.seen.length === 10 && /didn’t look anything up/.test(await page.innerText('.tt-page')); await P('Enter'); await W(150); }
  // ===== 2. looked up with ?: marked, and asked once more at the end with another value
  await cmd('refresher'); { const f = await frame(); let first = true; const r = await walk(f, 'looked up', async x => { if(x.i < 2 && !x.again){ await P('Escape'); await P('Escape'); if(x.i === 1){ await P('Space'); await P('Space'); await P('1'); } await P('?'); await W(120); if(first){ first = false; out.ok.qShows = await page.locator('.tt-keys kbd').count() >= 3; } } });
    out.info.look = r; await ended(); out.ok.comesRoundAgain = !r.bad.length && r.seen.length === 12; out.ok.marked = await page.locator('.tt-row.look').count() === 2; await P('a'); await W(400); out.ok.again = !(await page.locator('.tt-page:not([hidden])').count()); }
  // ===== 3. :q on the practice board leaves; in a note it closes the note, as ever
  { const f = await frame(); await W(300); await P('Space'); await P('Space'); await P('1'); await W(200); await P(':'); await page.keyboard.type('q'); await P('Enter'); await W(200); out.ok.qClosesNote = await page.locator('#tutor').count() === 1 && await f.evaluate(() => !S.ed);
    await P(':'); await page.keyboard.type('q'); await P('Enter'); await W(300); out.ok.qLeaves = await page.locator('#tutor').count() === 0; }
  out.errs = errs; out.ok.noErrors = !errs.length; out.pass = Object.values(out.ok).every(Boolean); return out;
}
