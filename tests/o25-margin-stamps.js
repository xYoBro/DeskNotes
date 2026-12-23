async (page, ctx, bn) => {
  // The faint times in the margin of an open card sit beside the line that earned them, centred on its text. They did not once the action row wrapped (the notes moved down, the times did not):
  // 12 to 16 px high at 1512, more with a third row. Measured per stamp, at three widths, with the Keep button there (a Priority card) and without (a reference), in INSERT and in NORMAL.
  if(typeof ctx === 'string') bn = ctx;
  const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('dialog', d => { errs.push('dialog: ' + d.message().slice(0, 60)); d.dismiss(); });
  const URL = 'file:///workspace/lifeos/DeskNotes.html?demo';   // Nov 23: the bare page is your own desk; the fictional demo needs ?demo
  const W = ms => page.waitForTimeout(ms || 120), P = k => page.keyboard.press(k), T = t => page.keyboard.type(t), ev = (f, a) => page.evaluate(f, a);
  const out = {ok: {}, info: {}, worst: {}};
  const pairs = () => ev(() => { const c = byId(S.ed.id), nL = edParts().rest.split('\n').length, d = [], times = [...document.querySelectorAll('#ed-times time')]; let k = 0;
    [...document.querySelectorAll('#ed-hl .ln:not(.t)')].forEach(sp => { const li = S.noteOrder === 'desc' ? nL - 1 - +sp.dataset.l : +sp.dataset.l; if(!c.stamps[li]) return; const t = times[k++]; if(!t) return; const a = sp.getBoundingClientRect(), b = t.getBoundingClientRect(); d.push(Math.round(((a.top + a.height / 2) - (b.top + b.height / 2)) * 10) / 10); });
    return {d, n: times.length, bar: Math.round(document.querySelector('#ed .tools').offsetHeight), keep: !!document.querySelector('#ed .tools [data-ea="keep"]') && !document.querySelector('#ed .tools [data-ea="keep"]').hidden}; });
  for(const [w, h] of [[1024, 700], [1280, 800], [1512, 982]]){
    await page.setViewportSize({width: w, height: h});
    for(const kind of ['task', 'reference']){
      await page.goto(URL); await ev(() => localStorage.clear()); await page.reload(); await W(450);
      await ev(k => { let id; if(k === 'task') id = S.cards.find(x => x.t === 'Return the library book').id; else { const c = mk('A plain reference', {notes: 'first words', created: iso(simNow())}); c.made = true; S.cards.push(c); derive(c); setRef(c); render(); id = c.id; } openEditor(id, false, {ins: true}); }, kind); await W(300);
      await T('hello'); await P('Enter'); await T('what the heck bro'); await P('Enter'); await T('kj'); await P('Enter'); await W(250);
      // Nov 24: the margin shows one time per sitting, so these lines, typed in the same minute, are set a sitting apart to give each its time to measure
      await ev(() => { const c = byId(S.ed.id), n = c.stamps.length; c.stamps = c.stamps.map((x, i) => x ? iso(new Date(Date.now() - (n - i) * 20 * 60000)) : x); edTimes(); }); await W(100);
      for(const mode of ['INSERT', 'NORMAL']){
        if(mode === 'NORMAL'){ await P('Escape'); await W(150); }
        const r = await pairs(); const key = `${w} ${kind} ${mode}`; const worst = r.d.length ? Math.max(...r.d.map(Math.abs)) : 99;
        out.worst[key] = worst; out.ok['inline: ' + key] = r.d.length >= 3 && worst <= 1.5 && r.keep === (kind === 'task') ? true : JSON.stringify(r);
      }
    }
  }
  out.errs = errs.filter(e => !/^dialog/.test(e)); out.failed = Object.entries(out.ok).filter(([, v]) => v !== true).map(([k, v]) => k + ' → ' + String(v).slice(0, 200)); out.pass = !out.failed.length && !out.errs.length; return out; }
