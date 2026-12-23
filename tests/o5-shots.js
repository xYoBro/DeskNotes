async (page, bn) => {
  const D = '/workspace/lifeos/tests/shots/', P = k => page.keyboard.press(k), T = t => page.keyboard.type(t), W = ms => page.waitForTimeout(ms || 200);
  const done = [];
  for(const [w, h] of [[1024, 768], [1512, 982], [2560, 1440]]){
    await page.setViewportSize({width: w, height: h});
    await page.goto('file:///workspace/lifeos/DeskNotes.html?seed=navsim&now=2026-11-16T08:10'); await page.evaluate(() => localStorage.clear()); await page.reload(); await W(400);
    const shot = async n => { await page.screenshot({path: D + `O-${w}-${n}.png`}); done.push(`${w}-${n}`); };
    await shot('desk'); await P(' '); await W(450); await shot('which-key'); await T('1'); await W(300); await shot('today');
    await T('m2m0m7'); await T('l'); await P(' '); await T('t'); await T('3j'); await W(); await shot('time-start'); await P('Enter'); await T('3j'); await W(); await shot('time-end'); await P('Enter'); await W(); await shot('today-after');
    await T('m'); await W(); await shot('m-strip'); await P('Escape'); await T('/'); await T('call'); await W(); await shot('find');
    await P('Escape'); await T(':'); await T('t'); await W(); await shot('cmd'); await P('Escape');
    await P('Enter'); await W(400); await shot('card-insert'); await P('Escape'); await W(); await shot('card-normal'); await P('Escape');
    await T('?'); await W(300); await shot('help'); await P('Escape');
    await P(' '); await T('6'); await W(300); await T('j'); await shot('later'); await P(' '); await T('r'); await W(300); await shot('review');
  }
  return done;
}
