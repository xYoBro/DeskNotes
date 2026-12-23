// o115 (Dec 20, the Dec 20 bug sweep, card editor): a click into the text drops a pending operator or count; cw at a word's end, on a one-letter
// word and on blanks; t and T stop before an adjacent letter; the Versions panel and the Connected rail take their own keys and Esc; the find bar
// goes with its card; `.` keeps the count; counts don't leak or multiply wrong; a paste in Normal goes in at the cursor. Runs in Chrome.
async (page, ctx, browserName) => {
  const ok = {}, info = {}, errors = [], ev = (f, a) => page.evaluate(f, a); page.on('pageerror', e => errors.push(e.message));
  const press = async (...ks) => { for(const k of ks) await page.keyboard.press(k); };
  await page.addInitScript(() => { if(!/jsdom/i.test(navigator.userAgent)) return;   // a stand-in DOM has no execCommand: insertText puts the text in at the caret, as Chrome does
    if(!document.execCommand) document.execCommand = function(cmd, ui, text){ const el = document.activeElement; if(cmd !== 'insertText' || !el || el.setRangeText == null) return false; el.setRangeText(text, el.selectionStart, el.selectionEnd, 'end'); el.dispatchEvent(new InputEvent('input', {bubbles: true, inputType: 'insertText', data: text})); return true; };
  });
  await page.goto('file:///workspace/lifeos/DeskNotes.html?demo&now=2026-12-19T09:00'); await page.waitForTimeout(300);
  const setup = (notes, at) => ev(([n, at]) => { if(S.ed) closeEditor(); const c = byId(S.desk[0]); c.t = 'Title here'; setNotes(c, n); derive(c); openEditor(c.id); vplace(at || {l: 1, c: 0}, 'n'); }, [notes, at]);
  const run = async (keys, notes, at) => { await setup(notes, at); for(const k of keys.split(' ')) await press(k); return ev(() => ({b: vbuf().slice(1).join('|').replace(/\|+$/, ''), c: S.ed && S.ed.v.cur.c, m: S.ed && S.ed.v.m})); };
  const click = () => ev(() => { const t = $('#ed-notes'); t.dispatchEvent(new MouseEvent('mousedown', {bubbles: true})); t.focus(); t.setSelectionRange(0, 0); });

  // 1. a pending d, or a count, does not survive a click into the text
  await setup('one\ntwo\nthree\nfour'); await press('d'); await click();
  const op = await ev(() => S.ed.v.op); await press('Escape', 'j');
  const a1 = await ev(() => vbuf().slice(1).join('|').replace(/\|+$/, '')); info.clickOp = {op, a1};
  ok.clickDropsOperator = op === '' && a1 === 'one|two|three|four';
  await setup('one\ntwo\nthree\nfour'); await press('3'); await click(); await press('Escape', 'x');
  const a2 = await ev(() => vbuf()[1]); info.clickCount = a2;
  ok.clickDropsCount = a2 === 'ne';
  await setup('one\ntwo\nthree\nfour'); await press('d'); await ev(() => $('#ed .vmode').click()); await press('Escape', 'j');
  ok.modeButtonDropsOperator = (await ev(() => vbuf().slice(1).join('|').replace(/\|+$/, ''))) === 'one|two|three|four';

  // 2. cw: on a word's last letter it changes that letter only; a one-letter word; blanks; the last word keeps the next line; punctuation ends the word
  const cw = {end: await run('c w Z Escape', 'alpha beta gamma', {l: 1, c: 4}), last: await run('c w Z Escape', 'alpha beta\nnext', {l: 1, c: 9}), punct: await run('c w Z Escape', 'foo.bar', {l: 1, c: 3}),
    one: await run('c w Z Escape', 'a beta gamma'), blanks: await run('c w Z Escape', 'alpha   beta', {l: 1, c: 5}), empty: await run('c w Z Escape', '\nx'), dot: await run('c w Z Escape w .', 'a b c')}; info.cw = cw;
  ok.cwAtWordEnd = cw.end.b === 'alphZ beta gamma' && cw.last.b === 'alpha betZ|next' && cw.punct.b === 'fooZbar';
  ok.cwOneLetter = cw.one.b === 'Z beta gamma';
  ok.cwOnBlanks = cw.blanks.b === 'alphaZbeta' && cw.empty.b === 'Z|x';
  ok.cwDotRepeats = cw.dot.b === 'Z Z c';

  // 3. t and T: a target right next to the cursor stops there; counts count; ; and , skip the one you are next to
  const tt = {dt: await run('d t )', 'foo(x) bar', {l: 1, c: 4}), t: await run('t ,', 'a,b,c'), t2: await run('2 t ,', 'a,b,c'), semi: await run('t , ;', 'a,b,c,d'), d2t: await run('d 2 t ,', 'a,b,c,d')}; info.t = tt;
  ok.tAdjacentStays = tt.dt.b === 'foo() bar' && tt.t.c === 0;
  ok.tCounts = tt.t2.c === 2 && tt.d2t.b === ',c,d';
  ok.tSemicolonMoves = tt.semi.c === 2;

  // 4. the Versions panel: ↵ on a version previews it, j stays in the list, Esc closes the panel and goes back to the text
  await ev(() => { if(S.ed) closeEditor(); }); await press('Enter');
  await ev(() => { const c = byId(S.ed.id); c.hist = [{at: '2026-12-01 10:00:00', t: c.t, notes: 'old version line'}]; $('#ed .tools [data-ver]').click(); });
  await ev(() => $('#verp .vrow').focus()); await press('Enter');
  const v1 = await ev(() => ({hidden: $('#verp').hidden, pre: !!$('#verp .vpre'), row: !!document.activeElement.closest('#verp .vrow'), ed: !!S.ed}));
  await ev(() => $('#verp .vrow').focus()); await press('j');
  const v2 = await ev(() => !!document.activeElement.closest('#verp'));
  await ev(() => $('#verp .vrow').focus()); await press('Escape');
  const v3 = await ev(() => ({hidden: $('#verp').hidden, ed: !!S.ed, act: document.activeElement.id, m: S.ed && S.ed.v.m})); info.versions = {v1, v2, v3};
  ok.versionsEnterPreviews = !v1.hidden && v1.pre && v1.row && v1.ed;
  ok.versionsJStays = v2;
  ok.versionsEscBack = v3.hidden && v3.ed && v3.act === 'ed-notes' && v3.m === 'n';

  // 5. the Connected rail: Esc goes back to the text and keeps the card open; ↵ on a mention makes it a link
  await ev(() => { if(S.ed) closeEditor(); });
  const cs = await ev(() => S.cards.filter(x => !x.occOf).slice(5, 7).map(x => x.id));
  await ev(cs => { const a = byId(S.desk[0]), b = byId(cs[0]); a.t = 'Alpha card'; setNotes(b, 'we discussed Alpha card today'); [a, b].forEach(derive); openEditor(a.id); $('#conn .cm .cl').focus(); }, cs);
  await press('Escape'); const r1 = await ev(() => ({ed: !!S.ed, act: document.activeElement.id}));
  await ev(() => { if(!S.ed) openEditor(byId(S.desk[0]).id); $('#conn .ma').focus(); });
  await press('Enter'); const r2 = await ev(cs => ({notes: byId(cs[0]).notes, ed: !!S.ed}), cs); info.rail = {r1, r2};
  ok.railEscBack = r1.ed && r1.act === 'ed-notes';
  ok.railEnterLinks = r2.ed && /\[\[Alpha card\]\]/.test(r2.notes);
  await ev(() => { if(S.ed) closeEditor(); });

  // 6. the find bar closes with its card, and the next card opens without it, also when the card closes by a click outside
  await press('Enter', '/'); await page.keyboard.type('abc');
  const f0 = await ev(() => $('#ed .vsrch').classList.contains('on'));
  await click(); await press('Escape', 'Escape');
  const f1 = await ev(() => ({ed: !!S.ed, on: $('#ed .vsrch').classList.contains('on')}));
  await press('l', 'Enter'); const f2 = await ev(() => ({ed: !!S.ed, on: $('#ed .vsrch').classList.contains('on')}));
  await press('/'); await ev(() => $('#scrim').click()); const f3 = await ev(() => ({ed: !!S.ed, on: $('#ed .vsrch').classList.contains('on')})); info.find = {f0, f1, f2, f3};
  ok.findBarGoesWithCard = f0 && !f1.ed && !f1.on && f2.ed && !f2.on;
  ok.findBarGoesOnClickOutside = !f3.ed && !f3.on;

  // 7. `.` repeats a counted change with its count
  const dot = {x: await run('2 x .', 'abcdefgh'), dd: await run('2 d d .', '1\n2\n3\n4\n5\n6'), dw: await run('d 2 w .', 'a b c d e f g')}; info.dot = dot;
  ok.dotKeepsCount = dot.x.b === 'efgh' && dot.dd.b === '5|6' && dot.dw.b === 'e f g';

  // 8. a count before Space and Esc is dropped; 2d3w deletes six words, not twenty-three
  const lk = await run('3 Space Escape x', 'abcdefgh\nline2'), mul = await run('2 d 3 w', 'a b c d e f g h i j k l m n o p q r s t u v w x y z'); info.counts = {lk, mul};
  ok.countDropsAfterLeader = lk.b.split('|')[0] === 'bcdefgh';
  ok.countsMultiply = mul.b === 'g h i j k l m n o p q r s t u v w x y z';

  // 9. a paste in Normal goes in at the cursor and switches to Typing
  await ev(() => { if(S.ed) closeEditor(); }); await press('Enter', 'k');
  const ps = await ev(() => { const t = $('#ed-notes'); t.focus(); const e = new InputEvent('beforeinput', {inputType: 'insertFromPaste', data: 'Pasted words', bubbles: true, cancelable: true}); t.dispatchEvent(e); return {prevented: e.defaultPrevented, m: S.ed.v.m, has: t.value.includes('Pasted words')}; }); info.paste = ps;
  ok.pasteInNormalTypes = ps.prevented && ps.m === 'i' && ps.has;
  await press('Escape', 'Escape');

  const pass = Object.values(ok).every(Boolean) && !errors.length;
  return {pass, ok, info, errors: errors.slice(0, 5)};
}
