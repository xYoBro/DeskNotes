async (page, ctx, bn) => {
  // Nov 23 (the owner: seeing a note finished took Esc, Esc, then K, and the peek looked plain): the open card reads as the finished note; only the line the cursor is on, or the lines a selection covers, show their Markdown.
  const URL = 'file:///workspace/lifeos/DeskNotes.html?demo&now=2026-11-16T08:10', out = {ok: {}, info: {}}, errs = [], W = ms => page.waitForTimeout(ms || 150), ev = (f, a) => page.evaluate(f, a), K = async (...ks) => { for(const k of ks){ await page.keyboard.press(k); await W(60); } };
  page.on('pageerror', e => errs.push(e.message));
  const look = () => ev(() => { const prs = [...document.querySelectorAll('#ed-pv .pr')], raw = [...document.querySelectorAll('#ed-hl .ln:not(.pvh)')].map(e => +e.dataset.l), hl = document.querySelector('#ed-hl');
    return {raw, n: prs.length, cls: prs.map(e => e.className.replace('pr', '').trim()), text: prs.map(e => e.innerText), h1: prs.find(e => e.classList.contains('h1')) && getComputedStyle(prs.find(e => e.classList.contains('h1'))).fontSize,
      tops: prs.map(e => parseInt(e.style.top)), heights: prs.map(e => parseInt(e.style.height)), lnTops: [...hl.querySelectorAll('.ln')].map(e => Math.floor((e.offsetTop + 2) / 30) * 30), m: O.S.ed.v.m}; });
  await page.setViewportSize({width: 1512, height: 982}); await page.goto(URL); await ev(() => localStorage.clear()); await page.reload(); await W(400);
  await K('Space', '1'); await W(300); await K('o'); await W(400); await page.keyboard.type('Trip plan'); await K('Enter');
  await page.keyboard.insertText('# Lisbon in March\nnext: book the flight\n- passports\n- [ ] book **hotel** near *Alfama*\n- [x] ask Sam\n> pack light\n---\nA long plain line that goes on for a while so that it has to wrap across the ruled lines of the card at this width, and then a little further still.\n');
  await W(200); await K('Escape'); await W(200);
  const a = await look();   // the cursor sits on the last, empty line: everything written reads finished
  out.info.a = a;
  out.ok.allFinishedAwayFromCursor = a.n === 8 && a.raw.length === 1 && !a.text.some(t => /^#|\*\*|^>/m.test(t));
  out.ok.headingBigger = a.cls[0] === 'h h1' && a.h1 === '25px';
  out.ok.kinds = ['ul', 'task', 'task done', 'q', 'hr'].every(k => a.cls.includes(k));
  out.ok.onTheirRows = a.tops.every((t, k) => t === a.lnTops[[0, 1, 2, 3, 4, 5, 6, 7][k]]);
  out.ok.wrapKeepsRows = a.heights[7] === 60;
  await K('g', 'g', 'j'); await W(200);
  const b = await look(); out.info.b = b;
  out.ok.cursorLineRaw = b.raw.join() === '0' && b.n === 7 && b.m === 'n';
  await ev(() => { const n = document.querySelector('#ed-notes'), v = n.value; n.setSelectionRange(3, v.indexOf('\n- [ ]') - 2); }); await W(200);   // a drag across three lines
  const c = await look(); out.info.c = c;
  out.ok.selectionRaw = c.raw.join() === '0,1,2';
  await K('g', 'g', 'j', 'j', 'j', 'j', 'A'); await W(150); await page.keyboard.type(' now'); await W(200);
  const d = await look(); out.info.d = d;
  out.ok.insertSameRule = d.m === 'i' && d.raw.join() === '3' && d.n === 7;
  await K('Escape'); await W(100); await page.evaluate(() => document.querySelector('#ed-title').focus()); await W(200);
  const e = await look(); out.info.e = e;
  out.ok.titleFocusAllFinished = e.raw.length === 0 || (e.raw.length === 1 && e.raw[0] === 8);
  // the links panel and the peek say a line without its Markdown
  await K('Escape'); await W(300);
  const p = await ev(() => { const c = O.S.cards.find(x => x.t === 'Trip plan'); O.S.peek = c.id; peekDraw(c); const pk = document.querySelector('#peek'); return {h1: !!pk.querySelector('.pn p.h1'), boxes: pk.querySelectorAll('.pn .cb').length, raw: /\*\*|\[ \]|^#/m.test(pk.querySelector('.pn').innerText)}; });
  out.info.p = p; out.ok.peekRendered = p.h1 && p.boxes === 2 && !p.raw;
  out.ok.noErrors = !errs.length; out.info.errs = errs;
  out.failed = Object.entries(out.ok).filter(([, v]) => v !== true).map(([k]) => k); out.pass = !out.failed.length && !errs.length; return out;
}
