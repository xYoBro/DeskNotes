async (page, bn) => {
  const FILE = 'DeskNotes.html?now=2026-11-15T07:30';
  const audit = async (label) => { await page.evaluate(() => Promise.race([Promise.all(document.getAnimations().filter(a => a.effect?.getTiming().iterations !== Infinity).map(a => a.finished.catch(() => {}))), new Promise(r => setTimeout(r, 1500))])); return page.evaluate((label) => {   // sizes are read once a card has finished turning over
   
    const vis = e => { for (let x = e; x && x.nodeType === 1; x = x.parentElement) { const cs = getComputedStyle(x); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < .05) return false; } const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth; };
    const scaleOf = e => { if (e instanceof SVGElement) { const m = e.getScreenCTM(); return m ? Math.hypot(m.a, m.b) : 1; } let a = e; while (a && (a.offsetWidth < 100 || getComputedStyle(a).display === 'inline')) a = a.parentElement; if (!a) return 1; return a.getBoundingClientRect().width / a.offsetWidth; };
    const name = e => (e.id ? '#' + e.id : e.tagName.toLowerCase()) + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).join('.') : '') ;
    const path = e => { const p = []; for (let x = e; x && p.length < 3; x = x.parentElement) p.unshift(name(x)); return p.join(' > '); };
    const small = [], tiny = [];
    document.querySelectorAll('body *').forEach(e => { if (e.closest('[aria-hidden="true"]') && !e.closest('#dial')) {} const txt = [...e.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join('').trim(); if (!txt) return; if (!vis(e)) return; if (e.closest('#ed-hl')) return;
      if (e.closest('[aria-hidden="true"]') && !e.closest('#dial')) return; const fs = parseFloat(getComputedStyle(e).fontSize) * scaleOf(e); if (fs < 10.95) small.push({p: path(e), t: txt.slice(0, 24), fs: +fs.toFixed(1)}); });
    document.querySelectorAll('button, a[href], [role=button], [role=option], [role=slider], input, select, summary, .cc, .card.side, [data-tag], [data-k]').forEach(e => { if (!vis(e)) return; const r = e.getBoundingClientRect(); if (r.width < 23.95 || r.height < 23.95) tiny.push({p: path(e), t: (e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 20), w: +r.width.toFixed(1), h: +r.height.toFixed(1)}); });
    const uniq = a => { const m = new Map(); a.forEach(x => { const k = x.p.replace(/\.(sel|on|over|front)\b/g, ''); if (!m.has(k)) m.set(k, {...x, n: 0}); m.get(k).n++; }); return [...m.values()]; };
    return {label, s: +(document.querySelector('#stage').getBoundingClientRect().width / 1440).toFixed(3), small: uniq(small), tiny: uniq(tiny)};
  }, label); };
  const out = [], P = k => page.keyboard.press(k), T = t => page.keyboard.type(t), W = ms => page.waitForTimeout(ms || 150), L = (s) => P(' ').then(() => T(s));
  const home = async () => { for(let i = 0; i < 8; i++) await P('Escape'); await W(80); };
  for (const [w,h] of [[1024,768],[1512,982],[2560,1440]]) {
    await page.setViewportSize({width:w, height:h});
    await page.goto('file:///workspace/lifeos/' + FILE); await page.evaluate(() => localStorage.clear()); await page.reload(); await W(400);
    const st = await page.evaluate(() => { const r = document.querySelector('#hand .primary').getBoundingClientRect(); return {x: r.x + r.width/2, y: r.y + r.height/2}; });
    await page.mouse.move(st.x, st.y); await W(250); out.push(await audit(w + ' rest-hover'));
    await page.mouse.move(w/2, h/3); await W(100);
    await P(' '); await W(450); out.push(await audit(w + ' which-key')); await T('1'); await W(300); out.push(await audit(w + ' today-palette'));
    await T('j'); await W(); out.push(await audit(w + ' today-dial')); await P('Enter'); await W(250); out.push(await audit(w + ' today-fan')); await P('Escape'); await P('Escape');
    await T('k'); await L('t'); await W(); out.push(await audit(w + ' time-cursor')); await T('930 45m'); await W(); out.push(await audit(w + ' time-typed')); await P('Enter'); await W();   // one stage now: the cursor, then the widest thing it shows (a typed phrase), then ↵ sets it
    await T('m'); await W(); out.push(await audit(w + ' m-strip')); await P('Escape');
    await home();
    await T(':'); await T('to'); await W(); out.push(await audit(w + ' command-line')); await P('Escape');
    await L('2'); await W(300); await T('j'); await W(); out.push(await audit(w + ' pile'));
    await home(); await L(' '); await W(300); out.push(await audit(w + ' drawer-find')); await T('gar'); await W(); await P('ArrowDown'); await W(); out.push(await audit(w + ' drawer-results'));
    await home(); await L(' '); await P('Escape'); await W(250); out.push(await audit(w + ' drawer-shelf')); await P('Enter'); await W(250); out.push(await audit(w + ' drawer-recent')); await home(); await T('/'); await T('garden'); await P('Enter'); await W(250); out.push(await audit(w + ' drawer-tag'));
    for(const k of ['6','7']){ await home(); await L(k); await W(250); out.push(await audit(w + ' list-' + k)); }
    await home(); await page.evaluate(() => { O.S.rvInit = false; }); await L('r'); await W(250); out.push(await audit(w + ' review'));
    await home(); await P('Enter'); await W(800); out.push(await audit(w + ' editor-insert')); await P('Escape'); await W(); out.push(await audit(w + ' editor-normal')); await T('/'); await W(); out.push(await audit(w + ' editor-search')); await P('Escape'); await P('Escape');
    await home(); await T('?'); await W(700); out.push(await audit(w + ' help')); await P('Escape');
    await page.evaluate(() => { O.openLinks(O.S.cards.find(c => c.t === 'Draft the garden plan').id); }); await W(250); out.push(await audit(w + ' links'));
    await home(); await page.evaluate(() => O.S.desk.length >= 3 || true); await L('0'); await P('m'); await W(); await T('wait [[gar');   /* Dec 7: waiting is m wait */ await W(); out.push(await audit(w + ' wait-card'));
    await home(); await page.evaluate(() => { O.openEditor(O.S.cards.find(c => c.t === 'Draft the garden plan').id, false, {ins: true}); }); await W(800); out.push(await audit(w + ' editor-conn'));
    await page.keyboard.type(' [['); await page.keyboard.type('se'); await W(); out.push(await audit(w + ' picker')); await home();
  }
  // t91u: with the week open and a card open over it (NORMAL, INSERT, Space waiting), no overlay control is clipped or overlapping, at 1024, 1440, 1512 and 2560;
  // and the card's body never shows a plan or time line (plan/fixed/cal/appt + date): those live in its field
  const overlayAudit = (label) => page.evaluate((label) => { const R = e => e.getBoundingClientRect(), bad = [], vis = e => { if(!e) return false; const cs = getComputedStyle(e), r = R(e); return cs.display !== 'none' && cs.visibility !== 'hidden' && +cs.opacity > .05 && r.width > 0 && r.height > 0; };
    const hit = (a, b) => a.left < b.right - .5 && b.left < a.right - .5 && a.top < b.bottom - .5 && b.top < a.bottom - .5, inside = (a, b) => a.left >= b.left - .5 && a.right <= b.right + .5 && a.top >= b.top - .5 && a.bottom <= b.bottom + .5;
    const ed = document.querySelector('#ed'), er = R(ed), tools = ed.querySelector('.tools'), tr = R(tools);
    [...tools.querySelectorAll('button, .eh')].filter(vis).forEach(b => { const r = R(b); if(!inside(r, er)) bad.push(label + ' action outside the card: ' + b.textContent.trim()); if(!inside(r, tr)) bad.push(label + ' action outside its row: ' + b.textContent.trim()); if(b.scrollWidth > b.clientWidth + 1) bad.push(label + ' action text cut: ' + b.textContent.trim()); });
    const vm = ed.querySelector('.vmode'); if(vis(vm) && [...tools.querySelectorAll('button, .eh')].filter(vis).some(b => hit(R(b), R(vm)))) bad.push(label + ' action row over the mode badge');
    if(tools.scrollWidth > tools.clientWidth + 1) bad.push(label + ' action row overflows ' + tools.scrollWidth + '>' + tools.clientWidth);
    const title = ed.querySelector('#ed-title'); if(vis(title)){ const t = R(title), fs = parseFloat(getComputedStyle(title).fontSize) * (t.width / title.offsetWidth), glyph = {left: t.left, right: t.right, top: t.top + (t.height - fs) / 2, bottom: t.top + (t.height + fs) / 2};   /* the title's text, not its 56 px line box */
      if([...tools.querySelectorAll('button')].filter(vis).some(b => hit(R(b), glyph))) bad.push(label + ' action row over the title'); }
    const wk = document.querySelector('#wk'), vl = document.querySelector('#vl .pend');
    if(vis(wk)){ const w = R(wk); if(hit(w, er)) bad.push(label + ' Space strip over the card'); if(w.left < 0 || w.right > innerWidth || w.bottom > innerHeight) bad.push(label + ' Space strip off screen');
      [...wk.children].filter(vis).forEach(e => { if(!inside(R(e), w)) bad.push(label + ' strip item clipped: ' + e.textContent.trim()); });
      if(vl && vl.textContent && vis(vl) && hit(R(vl), w)) bad.push(label + ' Space… badge over the strip'); }
    if(vl && vl.textContent && vis(vl) && hit(R(vl), er)) bad.push(label + ' Space… badge over the card');
    const body = document.querySelector('#ed-notes').value; if(/^\s*(plan(ned)?|fixed|cal|appt)\s+\S+\s+\d/im.test(body)) bad.push(label + ' plan line in the body: ' + body.split('\n').find(l => /^\s*(plan|fixed|cal|appt)/i.test(l)));
    return bad; }, label);
  const overlay = [];
  for(const [w, h] of [[1024, 768], [1440, 900], [1512, 982], [2560, 1440]]){ await page.setViewportSize({width: w, height: h});
    await page.goto('file:///workspace/lifeos/DeskNotes.html?seed=navsim&now=2026-11-16T08:10'); await page.evaluate(() => localStorage.clear()); await page.reload(); await page.waitForTimeout(500);
    for(const [col, name] of [[0, 'Lunch'], [5, 'Book club'], [2, 'fan']]){ await page.keyboard.press(' '); await page.keyboard.press('c'); await page.waitForTimeout(150); for(let i = 0; i < col; i++) await page.keyboard.press('l');
      await page.keyboard.press('Enter'); await page.waitForTimeout(120); await page.keyboard.press('Enter'); await page.waitForTimeout(450);
      overlay.push(...await overlayAudit(`${w} ${name} insert`)); await page.keyboard.press('Escape'); await page.waitForTimeout(200); overlay.push(...await overlayAudit(`${w} ${name} normal`));
      await page.keyboard.press(' '); await page.waitForTimeout(500); overlay.push(...await overlayAudit(`${w} ${name} space waits`)); await page.keyboard.press('Escape'); await page.waitForTimeout(150);
      for(let i = 0; i < 4; i++){ await page.keyboard.press('Escape'); await page.waitForTimeout(80); } } }
  const bad = out.filter(x => x.small.length || x.tiny.length);
  return {states: out.length, bad: bad.length + overlay.length, detail: bad, overlay, ok: {everyStateMeasured: out.length === 78, textAndTargetsAreBigEnough: !bad.length, nothingCovered: !overlay.length}, pass: out.length === 78 && !bad.length && !overlay.length};
}
