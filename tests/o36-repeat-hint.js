async (page, ctx, bn) => {
  // Queue item 10: the stuck ". = m7" hint. The token at the lower right says what "." will repeat. It stayed up where "." repeats nothing
  // (an open card, where "." is vim's own dot; Find; the time cursor; a question), it crossed into the week and Review,
  // which open without go(), so "." there filed a card from a stale m7, and it never left on its own. Now it shows only while "." repeats,
  // the week and Review forget it as a place change does, and (the owner, 18 Nov) it leaves 4 s after an action and comes back for 4 s on each ".".
  if(typeof ctx === 'string') bn = ctx;
  const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('dialog', d => { errs.push('dialog: ' + d.message().slice(0, 60)); d.dismiss(); });
  await page.clock.install({time: new Date('2026-11-16T08:10:00')});
  const NAV = 'file:///workspace/lifeos/DeskNotes.html?seed=navsim&now=2026-11-16T08:10';
  const W = ms => page.waitForTimeout(ms || 90), P = k => page.keyboard.press(k), ev = (f, a) => page.evaluate(f, a);
  const keys = async s => { for(const k of s.split(' ')){ await P(k); await W(120); } await W(250); };
  const REP = () => ev(() => document.querySelector('#vl .rep')?.textContent || ''), U = () => ev(() => O.S.undo.length), NOTE = () => ev(() => document.querySelector('#note')?.textContent || '');
  const again = async () => { await keys('.'); };   // a '.' shows the token for another 4 s
  const fresh = async () => { await page.goto(NAV); await ev(() => localStorage.clear()); await page.reload(); await W(500); await keys('Space 1'); };   // Today, a card selected
  const out = {ok: {}, info: {}};

  // 1. as before: the action shows what "." repeats, in its own place, and "." repeats it
  await fresh(); out.ok.noHintBeforeAnyAction = (await REP()) === '';
  await keys('m 7'); out.ok.m7ShowsTheHint = (await REP()) === '. = m7';
  const u1 = await U(); await keys('.'); out.ok.dotRepeatsIt = (await U()) === u1 + 1 && (await REP()) === '. = m7';
  await W(1800); out.ok.stillThereAt2s = (await REP()) === '. = m7';
  await W(2600); out.ok.goneAfter4s = (await REP()) === '' && !!(await ev(() => O.S.rep));   // the token leaves; the repeat itself is kept
  const u1b = await U(); await keys('.'); out.ok.dotStillWorksUnseen = (await U()) === u1b + 1;
  out.ok.dotBringsItBack = (await REP()) === '. = m7';
  await W(1800); out.ok.andItStaysFor4sAgain = (await REP()) === '. = m7';
  await W(2600); out.ok.thenLeavesAgain = (await REP()) === '';

  // 2. an open card: "." is vim's dot there, so the token goes, and comes back when the card closes
  await again(); await keys('i'); out.info.editorOpen = await ev(() => !!O.S.ed); out.ok.hiddenInAnOpenCard = out.info.editorOpen && (await REP()) === '';
  await keys('Escape'); out.ok.hiddenInNormalToo = (await ev(() => !!O.S.ed)) && (await REP()) === '';
  await keys('Escape'); out.ok.backWhenTheCardCloses = !(await ev(() => !!O.S.ed)) && (await REP()) === '. = m7';
  const u2 = await U(); await keys('.'); out.ok.dotStillRepeatsAfterTheCard = (await U()) === u2 + 1;

  // 3. the f hint letters, the time cursor and a question take the key themselves
  await again(); await keys('f'); out.ok.hiddenWhileHinting = (await ev(() => document.querySelector('#quickFind').open)) && (await REP()) === '';
  await keys('Escape'); out.ok.backAfterHints = !(await ev(() => document.querySelector('#quickFind').open)) && (await REP()) === '. = m7';
  await again(); await keys('m'); await page.keyboard.type('@'); await keys('Enter'); out.ok.hiddenInTheTimeCursor = (await ev(() => !!O.S.tc)) && (await REP()) === '';
  await keys('Escape'); out.ok.backAfterTheTimeCursor = !(await ev(() => !!O.S.tc)) && (await REP()) === '. = m7';
  await again(); await keys('m'); await page.keyboard.type('wait'); await W(200); out.ok.hiddenUnderAQuestion = (await ev(() => !!O.S.band)) && (await REP()) === '';   // the m box is the question now (Space w retired Dec 7)
  await keys('Escape'); out.ok.backAfterTheQuestion = !(await ev(() => !!O.S.band)) && (await REP()) === '. = m7';

  // 4. the week opens without go(): it must forget "." too, or "." there files a card from a stale m7
  await again(); await keys('Space c'); out.ok.weekForgetsIt = (await ev(() => O.S.mode)) === 'week' && (await REP()) === '' && !(await ev(() => !!O.S.rep));
  const u3 = await U(); await keys('.'); out.ok.dotInTheWeekChangesNothing = (await U()) === u3 && /Nothing to repeat/.test(await NOTE());
  await keys('m 7'); out.ok.theWeeksOwnActionShowsIt = (await REP()) === '. = m7';
  await keys('Escape'); out.ok.leavingTheWeekForgetsIt = (await ev(() => O.S.mode)) === 'today' && (await REP()) === '';

  // 5. Review, the same
  await fresh(); await keys('m 7'); await keys('Space r'); out.ok.reviewForgetsIt = (await ev(() => O.S.mode)) === 'review' && (await REP()) === '' && !(await ev(() => !!O.S.rep));
  const u4 = await U(), q4 = await ev(() => O.S.rvi); await keys('.'); out.ok.dotInReviewChangesNothing = (await U()) === u4 && (await ev(() => O.S.rvi)) === q4 && /Nothing to repeat/.test(await NOTE());
  await keys('m 7'); out.ok.reviewsOwnActionShowsIt = (await REP()) === '. = m7';
  await keys('Escape'); out.ok.leavingReviewForgetsIt = (await ev(() => O.S.mode)) === 'today' && (await REP()) === '';

  // 6. the old rule holds: a plain place change forgets it (o10 repForgets), and a stale dd cannot toss anything
  await fresh(); await keys('d d'); out.ok.ddShowsIt = (await REP()) === '. = dd';
  await keys('Space 6'); out.ok.placeChangeStillForgets = (await REP()) === '' && !(await ev(() => !!O.S.rep));
  out.errs = errs.filter(e => !/^dialog/.test(e)); out.failed = Object.entries(out.ok).filter(([, v]) => v !== true).map(([k, v]) => k + ' → ' + v); out.pass = !out.failed.length && !out.errs.length; return out; }
