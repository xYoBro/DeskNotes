async (page, ctx, bn) => {
  // Nov 23 (the owner's screenshot): a reference's foot never reads "undefined"; the action row starts after NORMAL and stops before Write…, at any window size; on an empty line Normal still shows a block, as vim does.
  const URL = 'file:///workspace/lifeos/DeskNotes.html?demo&now=2026-11-16T08:10', out = {ok: {}, info: {}}, errs = [], W = ms => page.waitForTimeout(ms || 150), ev = (f, a) => page.evaluate(f, a), K = async (...ks) => { for(const k of ks){ await page.keyboard.press(k); await W(70); } };
  page.on('pageerror', e => errs.push(e.message));
  for(const [w, h, tag] of [[911, 474, 'small'], [1512, 982, 'big']]){
    await page.setViewportSize({width: w, height: h}); await page.goto(URL); await ev(() => localStorage.clear()); await page.reload(); await W(400);
    await K('Space', 'Space'); await page.keyboard.type('Seed swap rules'); await W(300); await K('Enter'); await W(150); await K('Enter'); await W(400);
    const r = await ev(() => { const box = s => document.querySelector(s).getBoundingClientRect(), t = box('#ed .tools'), vm = box('#ed .vmode'), wr = box('#ed .tools [data-tool="wr"]'), bs = [...document.querySelectorAll('#ed .tools .ea button')].map(b => b.getBoundingClientRect()).filter(b => b.width);
      return {ref: O.byId(O.S.ed.id).isRef, foot: document.querySelector('#ed .foot').textContent, afterBadge: bs.every(b => b.left >= vm.right || b.top >= vm.bottom), clearOfWrite: bs.every(b => b.right <= wr.left || b.top >= wr.bottom || b.bottom <= wr.top)}; });
    await page.keyboard.down(' '); await W(600);
    const sp = await ev(() => { const vm = document.querySelector('#ed .vmode').getBoundingClientRect(), wr = document.querySelector('#ed .tools [data-tool="wr"]').getBoundingClientRect(), bs = [...document.querySelectorAll('#ed .tools .ea button')].map(b => b.getBoundingClientRect()).filter(b => b.width);
      return {afterBadge: bs.every(b => b.left >= vm.right || b.top >= vm.bottom), clearOfWrite: bs.every(b => b.right <= wr.left || b.top >= wr.bottom || b.bottom <= wr.top)}; });
    await page.keyboard.up(' '); await K('Escape'); await W(150);
    out.info[tag] = {r, sp};
    out.ok[tag + 'FootNoUndefined'] = r.ref && !/undefined/.test(r.foot) && /^Reference/.test(r.foot);
    out.ok[tag + 'RowAfterBadge'] = r.afterBadge && sp.afterBadge;
    out.ok[tag + 'RowClearOfWrite'] = r.clearOfWrite && sp.clearOfWrite;
    await ev(() => { O.S.ed || null; }); await K('Escape'); await W(300);
  }
  // the block on an empty line
  await page.setViewportSize({width: 1512, height: 982}); await page.goto(URL); await W(400);
  await K('Space', '1'); await W(300); await K('o'); await W(400); await page.keyboard.type('Block test'); await K('Enter'); await page.keyboard.insertText('first line\n'); await W(100); await K('Escape'); await W(200);
  const b1 = await ev(() => { const b = document.querySelector('#ed-blk'), ln = document.querySelector('#ed-hl .ln[data-l="1"]').getBoundingClientRect(), r = b.getBoundingClientRect();
    return {m: O.S.ed.v.m, l: O.S.ed.v.cur.l, shown: !b.hidden, caret: getComputedStyle(document.querySelector('#ed-notes')).caretColor, dy: Math.abs(r.top - ln.top), dx: Math.abs(r.left - ln.left)}; });
  out.info.b1 = b1; out.ok.blockOnEmptyLine = b1.m === 'n' && b1.shown && b1.caret === 'rgba(0, 0, 0, 0)' && b1.dy < 8 && b1.dx < 2;
  await K('k'); await W(100); out.ok.noBlockOnText = await ev(() => document.querySelector('#ed-blk').hidden && document.querySelector('#ed-notes').selectionEnd - document.querySelector('#ed-notes').selectionStart === 1);
  await K('j'); await W(100); await K('i'); await W(150);
  out.ok.noBlockInInsert = await ev(() => O.S.ed.v.m === 'i' && document.querySelector('#ed-blk').hidden && getComputedStyle(document.querySelector('#ed-notes')).caretColor !== 'rgba(0, 0, 0, 0)');
  out.errs = errs; out.failed = Object.entries(out.ok).filter(([, v]) => v !== true).map(([k]) => k); out.pass = !out.failed.length && !errs.length; return out; }
