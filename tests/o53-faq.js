async (page, ctx, bn) => {
  // Nov 23 (the owner): the ? help has a "How do I" page: the questions people ask, each answered in a line, keys in bold.
  const URL = 'file:///workspace/lifeos/DeskNotes.html?demo&now=2026-11-16T08:10', out = {ok: {}, info: {}}, errs = [], W = ms => page.waitForTimeout(ms || 150), ev = (f, a) => page.evaluate(f, a), K = async (...ks) => { for(const k of ks){ await page.keyboard.press(k); await W(70); } };
  page.on('pageerror', e => errs.push(e.message));
  for(const [w, h, tag] of [[911, 474, 'small'], [1512, 982, 'big']]){
    await page.setViewportSize({width: w, height: h}); await page.goto(URL); await ev(() => localStorage.clear()); await page.reload(); await W(400);
    // Dec 20 (da47f98): ? opens a start page with search; 2 is "Questions by topic", each question an article with an h4 (it was a dt/dd list); h and l step the tabs (Tab now moves focus, helpKey)
    await page.keyboard.type('?'); await W(200); await K('2'); await W(200);
    const r = await ev(() => { const ps = [...document.querySelectorAll('#help .hp-panel')], p = ps[1], arts = [...p.querySelectorAll('article')].filter(a => a.firstElementChild && a.firstElementChild.tagName === 'H4'), qs = arts.map(a => a.firstElementChild.textContent), as = arts.map(a => a.textContent.slice(a.firstElementChild.textContent.length).trim()), h = document.querySelector('#help');
      const long = arts.filter((a, i) => as[i].length > 170).map(a => a.firstElementChild.textContent);
      return {tab: O.S.helpTab, shown: ps.map(e => !e.hidden), title: (p.querySelector('nav.topicIndex') || {}).ariaLabel || p.querySelector('nav.topicIndex')?.getAttribute('aria-label'), qs, longest: Math.max(...as.map(a => a.length)), long, groups: [...p.querySelectorAll('h3')].map(e => e.textContent), overflowX: h.scrollWidth > h.clientWidth + 1}; });
    await page.screenshot({path: (process.env.O_SHOTS || '/tmp') + `/o53-faq-${tag}.png`});
    await K('l'); const t3 = await ev(() => O.S.helpTab); await K('Escape'); await W(150);
    out.info[tag] = {...r, qs: r.qs.length, t3};
    out.ok[tag + 'SecondTab'] = r.tab === 1 && r.shown.join() === 'false,true,false,false' && t3 === 2;
    // the big ones, as worded since Dec 19-20: Connect two notes is now the essentials' "Link two notes" (buildReference drops the old one), Find a card is "Find a missing note" (bb11968, da47f98)
    out.ok[tag + 'AsksTheBigOnes'] = ['Create a saved view', 'Link two notes', 'See everything linked to a note', 'Undo', 'Find a missing note'].every(q => r.qs.some(x => x.startsWith(q)));
    // da47f98 words the essentials as questions ("How do I edit and save?"); every other entry is still a task in the imperative. Answers stay one line (170 characters)
    out.ok[tag + 'OneLineAnswers'] = r.qs.length >= 20 && r.longest <= 170 && r.qs.every(q => /^[A-Z][^?]+$/.test(q) || /^How do I [^?]+\?$/.test(q));
    out.ok[tag + 'Fits'] = !r.overflowX;
  }
  out.ok.noErrors = !errs.length; out.info.errs = errs;
  out.failed = Object.entries(out.ok).filter(([, v]) => v !== true).map(([k]) => k); out.pass = !out.failed.length && !errs.length; return out;
}
