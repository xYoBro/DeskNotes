async (page, ctx, bn) => {
  // Nov 23 (design page §4, PR 7): a quiet card back. At rest only Write… shows (Dec 20: and the first actions, see below); Space shows the actions with their keys lit; the pointer shows them too; Write… opens its tray.
  const URL = 'file:///workspace/lifeos/DeskNotes.html?seed=navsim&now=2026-11-16T08:10', out = {ok: {}, info: {}}, errs = [], W = ms => page.waitForTimeout(ms || 150), ev = (f, a) => page.evaluate(f, a), K = async (...ks) => { for(const k of ks){ await page.keyboard.press(k); await W(70); } };
  page.on('pageerror', e => errs.push(e.message));
  await page.goto(URL); await ev(() => localStorage.clear()); await page.reload(); await W(400);
  await K('Space', '1'); await W(300); await K('Enter'); await W(400);
  // Dec 20 (da47f98, keyboard recovery): the quiet back keeps its first actions, Move… Time grid Done Link note Undo, always in view (Shift+Tab reaches them, guidebook "toolbar");
  // the rest of the actions and Versions stay hidden until Space or the pointer. Opacity is measured as seen: the button's own times its row's.
  const FIRST = ['move', 'time', 'done', 'connect', 'undo'];
  const look = () => ev(FIRST => { const t = document.querySelector('#ed .tools'), op = el => el ? +getComputedStyle(el).opacity : -1, wr = t.querySelector('[data-tool="wr"]'), ea = t.querySelector('.ea');
    const seen = b => op(b) * op(ea), bs = [...ea.querySelectorAll('button[data-ea]')].filter(b => !b.hidden), first = bs.filter(b => FIRST.includes(b.dataset.ea)).map(seen), rest = bs.filter(b => !FIRST.includes(b.dataset.ea)).map(seen);
    return {ed: !!S.ed, m: S.ed && S.ed.v.m, ea: op(ea), first: first.length === FIRST.length ? Math.min(...first) : -1, restMax: rest.length ? Math.max(...rest) : -1, restMin: rest.length ? Math.min(...rest) : -1, ver: op(t.querySelector('[data-ver]')), wr: wr ? wr.getClientRects().length > 0 && op(wr) === 1 : false, lit: [...t.querySelectorAll('.ea i.ld')].filter(i => getComputedStyle(i).backgroundColor !== 'rgba(0, 0, 0, 0)').length}; }, FIRST);
  const rest = await look(); out.info.rest = rest; out.ok.openInNormal = rest.ed && rest.m === 'n';
  out.ok.restIsQuiet = rest.first === 1 && rest.restMax === 0 && rest.ver === 0; out.ok.writeAlwaysThere = rest.wr;
  await page.mouse.move(5, 5); await page.keyboard.press('Space'); await W(450); const lead = await look(); out.info.lead = lead;
  out.ok.spaceShowsTheActions = lead.first === 1 && lead.restMin === 1 && lead.ver === 1 && lead.lit > 0;
  await K('Escape'); await W(250); const after = await look(); out.info.after = after; out.ok.quietAgain = after.ed && after.first === 1 && after.restMax === 0;
  const box = await page.locator('#ed .tools [data-ea="time"]').boundingBox(); await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await W(250); const hov = await look(); out.ok.pointerShowsThem = hov.restMin === 1;
  await page.mouse.move(5, 5); await page.click('#ed .tools [data-tool="wr"]'); await W(200); out.ok.writeOpensItsTray = await ev(() => document.querySelector('#ed').classList.contains('wr') && getComputedStyle(document.querySelector('#ed .tools .wrt')).display !== 'none');
  out.errs = errs; out.failed = Object.entries(out.ok).filter(([, v]) => v !== true).map(([k]) => k); out.pass = !out.failed.length && !errs.length; return out; }
