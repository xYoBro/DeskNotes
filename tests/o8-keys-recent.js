async (page, bn) => {
  // (1) every action on a card shows its key; m0 m7 and Space d work on an open card. (2) Recent, now the trail once you have typed (Nov 28): first seat in the drawer, newest first, hjkl, ↵ opens, fast
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  const URL = 'file:///workspace/lifeos/DeskNotes.html?seed=navsim&now=2026-11-16T08:10';
  const ev = (f, a) => page.evaluate(f, a), P = k => page.keyboard.press(k), T = t => page.keyboard.type(t), W = ms => page.waitForTimeout(ms || 60), L = async k => { await P(' '); await T(k); await W(150); };
  const fresh = async () => { await page.goto(URL); await page.evaluate(() => localStorage.clear()); await page.reload(); await W(300); };
  const out = {ok: {}};
  await fresh();
  out.faces = await ev(() => [...document.querySelectorAll('#hand .card.primary .ckeys b')].map(b => [b.textContent.trim(), b.classList.contains('ld')]));   // Nov 23 (PR 6): no buttons on a face; its keys light on Space
  out.ok.faceKeys = out.faces.length === 0 && await ev(() => !document.querySelector('#hand .card button'));   // Dec 7 (best of four): a face shows no keys; the card keys are the same everywhere (x, m, dd)
  await L('1'); await W(200); await P('Enter'); await W(300);
  out.tools = await ev(() => [...document.querySelectorAll('#ed .tools .ea button')].filter(b => !b.hidden).map(b => ({t: b.textContent.trim(), k: (b.querySelector('i') || {}).textContent || '', ld: !!b.querySelector('i.ld'), ea: b.dataset.ea}))); out.escLabel = await ev(() => (document.querySelector('#ed .tools .ea .eh') || {}).textContent);
  const tk = Object.fromEntries(out.tools.map(x => [x.ea[0].toUpperCase() + x.ea.slice(1), x]));
  // Dec 20 (da47f98, the toolbar's first actions): Move… opens its own box and Link note inserts a link, so they carry no key; Time grid is m@ ↵ and Done is Esc x; Toss says dd in its title
  out.tossTitle = await ev(() => (document.querySelector('#ed .tools [data-ea="toss"]') || {}).title || '');
  out.ok.toolKeys = out.tools.filter(x => !['links', 'move', 'connect', 'toss'].includes(x.ea)).every(x => x.k) && tk.Priority && tk.Priority.k === 'm0' && tk.Someday && tk.Someday.k === 'm7' && tk.Toss && /dd tosses it/.test(out.tossTitle) && tk.Time.k === 'm@ ↵' && tk.Done.k === 'Esc x' && /Esc/.test(out.escLabel || '');   // the card keys, after Esc
  // the keys do what they say, from NORMAL in the card (it opens in NORMAL: design page, PR 4)
  const id0 = await ev(() => O.S.ed.id); await T('m7'); await W(150); out.m7 = await ev(id => ({ed: !!O.S.ed, g: O.group(O.byId(id))}), id0); out.ok.m7 = !out.m7.ed && out.m7.g === 'someday';
  await fresh(); await L('1'); await W(200); await P('Enter'); await W(300); const id1 = await ev(() => O.S.ed.id); await T('m2'); await W(150); out.m2 = await ev(id => ({ed: !!O.S.ed, g: O.group(O.byId(id))}), id1); out.ok.m2 = !out.m2.ed && out.m2.g === 'd1';
  await fresh(); await L('1'); await W(200); await P('Enter'); await W(300); const id2 = await ev(() => O.S.ed.id); await P('Escape'); await W(150); await T('dd'); await W(150); out.toss = await ev(id => ({ed: !!O.S.ed, p: O.byId(id).place, a: O.byId(id).arch}), id2); out.ok.spaceD = !out.toss.ed && out.toss.p === 'archive' && out.toss.a === 'tossed';   // Esc, then dd tosses the card (Space d retired)
  await fresh(); await L('1'); await W(200); await P('Enter'); await W(300); const b0 = await ev(() => O.vbuf().length); await T('dd'); await W(); out.ddLine = await ev(() => ({ed: !!O.S.ed, n: O.vbuf().length})); out.ok.ddStaysVim = out.ddLine.ed && out.ddLine.n <= b0;
  out.helpHas = await ev(() => { const t = document.querySelector('#help').textContent; return ['Close the card before using x for Done or dd for Toss', 'On an open card, Esc first', 'toss the card'].filter(s => !t.includes(s));   /* Dec 7: card keys are the same everywhere; an open card takes Esc first (Dec 20, da47f98: ? 3 says it as "Close the card before using x for Done or dd for Toss") */ }); out.ok.help = !out.helpHas.length;
  // Recent
  await fresh(); await L('1'); await W(200); await T('i'); await W(300); await T(' edited now'); await P('Escape'); await P('Escape'); await W(150); const edited = await ev(() => O.S.sel && O.byId(O.S.sel).t);
  await T('o'); await W(200); await T('Fresh idea'); await P('Escape'); await P('Escape'); await W(150);
  for(let i = 0; i < 4; i++){ await P('Escape'); await W(40); }
  await P('Space'); await W(40); await P('Space'); await W(250); await P('Escape'); await W(150);
  out.seat0 = await ev(() => { const it = O.overItems(); return {first: it[0] && it[0].tag, f: O.S.dv.f, sel: document.querySelector('#layer .dtag.sel b')?.textContent, sub: document.querySelector('#layer .dtag.seat .rcs')?.textContent}; });
  out.seat0.view = await ev(() => O.S.dv.view + ':' + O.S.dv.tag); out.seat0.row0 = await ev(() => (document.querySelector('#layer .drow .t') || {}).textContent); out.ok.recentFirst = out.seat0.first === '_trail' && out.seat0.view === 'tag:_trail' && out.seat0.row0 === 'Fresh idea';   // Dec 7: Space Space opens straight on the trail, newest first, before you type   // Nov 28 (step 5): once you have typed somewhere, the trail takes Recent's seat (o63 checks Recent before that)
  await P('Enter'); await W(250);
  out.list = await ev(() => [...document.querySelectorAll('#layer .drow')].slice(0, 5).map(r => [r.querySelector('.t').textContent, (r.querySelector('.rcn') || {}).textContent]));
  out.ok.order = out.list[0] && out.list[0][0] === 'Fresh idea' && out.list[1][0] === edited;
  out.ok.sorted = await ev(() => { const r = O.recentCards(), k = c => (c.changed > c.created ? c.changed : c.created); return r.every((c, i) => !i || k(r[i - 1]) >= k(c)) && r.length <= 30 && r.every(c => c.place !== 'archive'); });
  await T('j'); await W(250); const s1 = await ev(() => O.S.sel && O.byId(O.S.sel).t); await T('j'); await W(250); const s2 = await ev(() => O.S.sel && O.byId(O.S.sel).t); await T('k'); await W(250); const s3 = await ev(() => O.S.sel && O.byId(O.S.sel).t);
  out.nav = [s1, s2, s3]; out.ok.hjkl = s1 === out.list[0][0] && s2 === out.list[1][0] && s3 === s1;
  await P('Enter'); await W(300); out.opened = await ev(() => O.S.ed && O.byId(O.S.ed.id).t); out.ok.enterOpens = out.opened === s3;
  await P('Escape'); await W(150); out.back = await ev(() => O.S.mode + ':' + O.S.dv.view + ':' + O.S.dv.tag); out.ok.backToRecent = out.back === 'drawer:tag:_trail';
  // fast: 2000 cards, Recent list and drawer render
  out.perf = await ev(() => { const S = O.S, base = S.cards.slice(), extra = []; for(let i = 0; i < 2000; i++){ const c = {...base[i % base.length], id: 'p' + i, created: '2026-11-0' + (1 + i % 9) + ' 0' + (i % 10) + ':00', changed: '2026-11-0' + (1 + i % 9) + ' 0' + (i % 10) + ':30'}; extra.push(c); }
    S.cards = base.concat(extra); let t = performance.now(); for(let i = 0; i < 20; i++) O.recentCards(); const rc = (performance.now() - t) / 20; S.cards = base; return {recentMs: +rc.toFixed(2)}; });
  out.ok.fast = out.perf.recentMs < 8;
  out.errs = errs; out.failed = Object.entries(out.ok).filter(([, v]) => !v).map(([k]) => k); out.pass = !out.failed.length && !errs.length; return out; }
