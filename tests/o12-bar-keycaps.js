async (page, bn) => {
  // t83u: every bottom-row tile shows its key (0–7, /, r) inside its own tile: text not empty, the cap inside its tile and every clipping ancestor,
  // no overlap with another tile, readable contrast (measured from pixels: 4.5 at rest and while Space waits). 1024, 1440, 1512 and 2560 wide
  // The week's c sat on the Today tile (t89u) until 22 Nov 2026, when the owner moved it into the View control; o13 checks it there. at rest every cap is a light tint and outline, and while Space waits it is solid, clearly stronger
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.clock.install({time: new Date('2026-11-16T08:10:00')});
  const URL = 'file:///workspace/lifeos/DeskNotes.html?seed=navsim&now=2026-11-16T08:10';
  const W = ms => page.waitForTimeout(ms || 60), P = k => page.keyboard.press(k);
  const sizes = [[1024, 768], [1440, 900], [1512, 982], [2560, 1440]];
  const out = {rows: [], bad: [], ok: {}};
  const geo = () => page.evaluate(() => { const tiles = [...document.querySelectorAll('#bar .pile')], R = e => e.getBoundingClientRect(), td = document.querySelector('#bar .dk-today');
    const alpha = c => { const m = /\/\s*([\d.]+)\s*\)$/.exec(c) || /rgba\([^)]*,\s*([\d.]+)\)$/.exec(c); return m ? +m[1] : /transparent/.test(c) ? 0 : 1; };
    const items = [...tiles.map(t => [t, t.querySelector('.dkc > .kk') || t.querySelector('.kk'), t.dataset.g]), ];   // the week's c moved off the Today tile into the View control (22 Nov 2026); o13 checks it there
    return items.map(([t, k, gname], i) => { const tr = R(t); if(!k) return {g: gname, missing: true}; 
      const kr = R(k), inside = (a, b) => a.left >= b.left - .5 && a.right <= b.right + .5 && a.top >= b.top - .5 && a.bottom <= b.bottom + .5, hit = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
      const clips = []; for(let e = k.parentElement; e && e !== document.body; e = e.parentElement){ const cs = getComputedStyle(e); if(cs.overflow !== 'visible' || cs.overflowX !== 'visible' || cs.overflowY !== 'visible'){ if(!inside(kr, R(e))) clips.push(e.id || e.className); } }
      const others = tiles.filter(x => x !== t && hit(kr, R(x))).map(x => x.dataset.g), cs = getComputedStyle(k);
      return {g: gname, bgA: alpha(cs.backgroundColor), bdA: alpha(cs.borderTopColor), text: k.textContent.trim(), vis: cs.visibility === 'visible' && cs.display !== 'none' && +cs.opacity > .9, inTile: inside(kr, tr), clips, others, rect: [kr.left, kr.top, kr.width, kr.height].map(v => Math.round(v * 10) / 10), shape: kr.height <= 2.4 * parseFloat(cs.fontSize) * (kr.height / k.offsetHeight || 1) && kr.width <= (k.textContent.trim().length > 1 ? 5 : 4) * parseFloat(cs.fontSize) * (kr.height / k.offsetHeight || 1), onScreen: kr.top >= 0 && kr.bottom <= innerHeight && kr.left >= 0 && kr.right <= innerWidth}; }); });
  // contrast from pixels: the cap's border box, text pixels against the cap's background
  const contrast = async (rect) => { const [x, y, w, h] = rect; const buf = await page.screenshot({clip: {x: x + 1.5, y: y + 1.5, width: Math.max(1, w - 3), height: Math.max(1, h - 3)}});
    return page.evaluate(async b64 => { const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode(); const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data;
      const L = (r, gg, bb) => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(r) + .7152 * f(gg) + .0722 * f(bb); };
      const ls = []; for(let i = 0; i < d.length; i += 4) ls.push(L(d[i], d[i + 1], d[i + 2])); const s = [...ls].sort((a, b) => a - b), bg = s[Math.floor(s.length / 2)];
      const far = ls.reduce((m, v) => Math.abs(v - bg) > Math.abs(m - bg) ? v : m, bg); const hi = Math.max(bg, far), lo = Math.min(bg, far); return +((hi + .05) / (lo + .05)).toFixed(2); }, buf.toString('base64')); };
  for(const [w, h] of sizes){ await page.setViewportSize({width: w, height: h}); await page.goto(URL); await page.evaluate(() => localStorage.clear()); await page.reload(); await W(400);
    for(const state of ['today', 'priority here', 'space waits']){
      if(state === 'today'){ await P('Space'); await P('1'); await W(400); }
      if(state === 'priority here'){ await P('Space'); await P('0'); await W(400); }
      if(state === 'space waits'){ await P('Space'); await P('1'); await W(400); await P('Space'); await W(450); }
      const g = await geo();
      for(const r of g){ const row = {size: w, state, ...r}; if(!r.missing) row.contrast = await contrast(r.rect); out.rows.push(row);
        const why = r.missing ? ['no cap'] : [!r.text && 'empty', !r.vis && 'hidden', !r.inTile && 'outside its tile', r.clips.length && 'clipped by ' + r.clips.join(','), r.others.length && 'overlaps ' + r.others.join(','), !r.onScreen && 'off screen', !r.shape && 'misshapen ' + r.rect.slice(2).join('x'), row.contrast < 4.5 && 'contrast ' + row.contrast].filter(Boolean);
        if(why.length) out.bad.push(`${w} ${state} ${r.g}: ${why.join('; ')}`); }
      if(state === 'space waits'){ await P('Escape'); await W(200); } } }
  out.ok.keys = ['0 1 2 3 4 5 6 7 Space r'].includes(   /* Browse's cap reads Space (Space Space finds, 76d8d24, Dec 6), not / */ out.rows.filter(r => r.size === 1512 && r.state === 'today').map(r => r.text).join(' '));
  out.ok.noBad = !out.bad.length; out.ok.states = out.rows.length === 4 * 3 * 10;
  const lit = r => r.g !== 'drawer';   // Browse's cap (Space, for Space Space) is left out here as / was before 76d8d24
  out.ok.lightAtRest = out.rows.filter(r => r.state !== 'space waits' && !r.missing).every(r => r.bgA <= .15 && r.bdA <= .4);
  out.ok.solidWhileSpace = out.rows.filter(r => r.state === 'space waits' && !r.missing && lit(r)).every(r => r.bgA >= .99);
  out.info = {restAlpha: [...new Set(out.rows.filter(r => r.state !== 'space waits').map(r => r.bgA + '/' + r.bdA))]};
  out.minContrast = Math.min(...out.rows.map(r => r.contrast || 99));
  // t133u: j below the dial (or past a list's last row) puts focus on the bar; h/l move the highlight, Enter opens that place, k/Esc leave
  await page.setViewportSize({width: 1512, height: 982}); await page.goto('file:///workspace/lifeos/DeskNotes.html?seed=navsim'); await page.waitForTimeout(400);
  const bf = () => page.evaluate(() => { const t = document.querySelector('#bar .pile.bf'); return {f: O.S.barF, g: t && t.dataset.g, mode: O.S.mode, pile: O.S.pile}; });
  await page.evaluate(() => O.go('today')); await page.waitForTimeout(300);
  for(let i = 0; i < 4; i++){ await page.keyboard.press('j'); await page.waitForTimeout(60); }
  const b0 = await bf(); await page.keyboard.press('l'); await page.waitForTimeout(80); const b1 = await bf(); await page.keyboard.press('l'); await page.keyboard.press('h'); await page.waitForTimeout(80); const b2 = await bf();
  await page.keyboard.press('Enter'); await page.waitForTimeout(300); const b3 = await bf();
  const last = await page.evaluate(() => { const l = O.dayEntries(O.S.pile); return l.length; }); for(let i = 0; i < last + 1; i++){ await page.keyboard.press('j'); await page.waitForTimeout(40); } const b4 = await bf();
  await page.keyboard.press('Escape'); await page.waitForTimeout(80); const b5 = await bf();
  out.barNav = {b0, b1, b2, b3, b4, b5};
  out.ok.barNav = b0.f != null && b0.g === 'today' && b1.g !== b0.g && b2.g === b1.g && b3.f == null && b3.mode === 'pile' && b3.pile === b1.g && b4.f != null && b5.f == null;
  out.errs = errs; out.failed = Object.entries(out.ok).filter(([, v]) => v !== true).map(([k]) => k); out.pass = !out.failed.length && !errs.length; delete out.rows; return out; }
