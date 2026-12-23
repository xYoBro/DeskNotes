async (page, ctx, bn) => {
  // Keymap integrity: the vim keys the brief names still do what they did, on an open card (Normal) and in a place. Table driven, real key presses, one fresh page per case.
  // Written against main's build and checked there first (it passes on main), so a pass on a later build means nothing was shadowed: gf, CTRL-] and Space k are the only new keys.
  // Keys: a name is pressed (Esc, Ret, Spc, C-r, C-o, C-d, C-u), anything else is a single key; "text" in quotes is typed.
  if(typeof ctx === 'string') bn = ctx;
  const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('dialog', d => { errs.push('dialog: ' + d.message().slice(0, 60)); d.dismiss(); });
  await page.clock.install({time: new Date('2026-11-16T08:10:00')});
  const NAV = 'file:///workspace/lifeos/DeskNotes.html?seed=navsim&now=2026-11-16T08:10';
  const W = ms => page.waitForTimeout(ms || 60), P = k => page.keyboard.press(k), T = t => page.keyboard.type(t), ev = (f, a) => page.evaluate(f, a);
  const NAME = {Esc: 'Escape', Ret: 'Enter', Spc: 'Space', 'C-r': 'Control+r', 'C-o': 'Control+o', 'C-d': 'Control+d', 'C-u': 'Control+u'};
  const run = async keys => { for(const k of keys.match(/"[^"]*"|\S+/g)){ if(k[0] === '"') await T(k.slice(1, -1)); else await P(NAME[k] || k); await W(35); } await W(120); };
  const out = {ok: {}, info: {}, got: {}};
  const NOTES = ['alpha beta gamma', 'second line here', 'third', 'fo fo fo'];

  // ---- on an open card, Normal. cur is [line, col] in the buffer (line 0 is the title); l1.. are the notes lines
  const CARD = [
    ['l', 'l', {cur: [1, 1]}], ['3l', '3 l', {cur: [1, 3]}], ['$', '$', {cur: [1, 15]}], ['0', '$ 0', {cur: [1, 0]}], ['^', 'l l ^', {cur: [1, 0]}],
    ['w', 'w', {cur: [1, 6]}], ['2w', '2 w', {cur: [1, 11]}], ['e', 'e', {cur: [1, 4]}], ['b', 'w b', {cur: [1, 0]}], ['j', 'j', {cur: [2, 0]}], ['2j', '2 j', {cur: [3, 0]}],
    ['G', 'G', {last: true}], ['gg', 'G g g', {cur: [0, 0]}],
    ['fe', 'f e', {cur: [1, 7]}], ['fa ; ,', 'f a ; ,', {cur: [1, 4]}], ['f a ;', 'f a ;', {cur: [1, 9]}], ['ta', 't a', {cur: [1, 3]}], ['f o ; ; on line 4', 'j j j f o ; ;', {cur: [4, 7]}],
    ['x', 'x', {l1: 'lpha beta gamma'}], ['3x', '3 x', {l1: 'ha beta gamma'}], ['dw', 'd w', {l1: 'beta gamma'}], ['d$', 'd $', {l1: ''}], ['d0', 'l l d 0', {l1: 'pha beta gamma'}], ['dfe', 'd f e', {l1: 'ta gamma'}],
    ['dd', 'd d', {l1: 'second line here'}], ['2dd', '2 d d', {l1: 'third'}], ['D', 'D', {l1: ''}], ['ddp', 'd d p', {l1: 'second line here', l2: 'alpha beta gamma'}], ['yyp', 'y y p', {l1: 'alpha beta gamma', l2: 'alpha beta gamma'}],
    ['cw', 'c w X Y Esc', {l1: 'XY beta gamma'}], ['A', 'A ! Esc', {l1: 'alpha beta gamma!'}], ['I', 'I > Esc', {l1: '>alpha beta gamma'}], ['o', 'o x Esc', {l1: 'alpha beta gamma', l2: 'x'}], ['O', 'O y Esc', {l1: 'y', l2: 'alpha beta gamma'}], ['i', 'i Z Esc', {l1: 'Zalpha beta gamma'}],
    ['a', 'a Z Esc', {l1: 'aZlpha beta gamma'}], ['J', 'J', {l1: 'alpha beta gamma second line here'}], ['~', '~', {l1: 'Alpha beta gamma'}], ['r', 'r Z', {l1: 'Zlpha beta gamma'}],
    ['x u', 'x u', {l1: 'alpha beta gamma'}], ['x u C-r', 'x u C-r', {l1: 'lpha beta gamma'}], ['x .', 'x .', {l1: 'pha beta gamma'}],
    ['/ gam', '/ "gam" Ret', {cur: [1, 11]}], [': opens', ':', {cmd: true}], [': Esc keeps the card', ': Esc', {cmd: false}],
    ['Spc Esc keeps the card', 'Spc Esc', {pk: ''}], ['V does nothing', 'V', {l1: 'alpha beta gamma'}], ['K does nothing', 'K', {l1: 'alpha beta gamma'}], ['C-o with no trail', 'C-o', {note: /where you started|Nothing opened yet/}],
    ['m3 files it', 'm 3', {closed: true, plan: 2}], ['ZZ closes', 'Z Z', {closed: true}], ['Esc closes', 'Esc', {closed: true}],
  ];
  for(const [label, keys, exp] of CARD){
    await page.goto(NAV); await ev(() => localStorage.clear()); await page.reload(); await W(350);
    const id = await ev(n => { const c = mk('Keymap probe', {notes: n.join('\n'), created: iso(simNow())}); c.made = true; S.cards.push(c); writePlan(c, 'plan', S.day, null); derive(c); setRef(c); render(); go('today'); S.sel = c.id; S.zone = 'pal'; renderLayer(); openEditor(c.id, false, {ins: true}); return c.id; }, NOTES);   // dated, so m3 has somewhere to go (a reference asks first) await W(220);
    await P('Escape'); await W(80); await ev(() => vplace({l: 1, c: 0}, 'n')); await W(60);
    await run(keys);
    const s = await ev(id => ({ed: !!S.ed, m: S.ed && S.ed.v.m, cur: S.ed ? [S.ed.v.cur.l, S.ed.v.cur.c] : null, B: S.ed ? vbuf() : null, pk: S.ed ? (S.ed.v.leader ? '␣' : S.ed.v.pk) : null, cmd: !!S.cmd, plan: byId(id).plan - S.day, note: document.querySelector('#note').textContent}), id);
    let ok = true; const why = [];
    if(exp.closed){ ok = !s.ed; if(!ok) why.push('still open'); if(exp.plan != null && s.plan !== exp.plan){ ok = false; why.push('plan ' + s.plan); } }
    else { if(!s.ed){ ok = false; why.push('closed'); } else { if(s.m !== 'n'){ ok = false; why.push('mode ' + s.m); }
      if(exp.cur && (s.cur[0] !== exp.cur[0] || s.cur[1] !== exp.cur[1])){ ok = false; why.push('cur ' + s.cur); }
      if(exp.last && s.cur[0] !== s.B.length - 1){ ok = false; why.push('not last: ' + s.cur); }
      for(const k of ['l1', 'l2']) if(exp[k] != null && s.B[+k[1]] !== exp[k]){ ok = false; why.push(k + ' = ' + JSON.stringify(s.B[+k[1]])); }
      if(exp.cmd != null && s.cmd !== exp.cmd){ ok = false; why.push('cmd ' + s.cmd); }
      if(exp.pk != null && s.pk !== exp.pk){ ok = false; why.push('pk ' + JSON.stringify(s.pk)); }
      if(exp.note && !exp.note.test(s.note)){ ok = false; why.push('note ' + s.note); } } }
    out.ok['card: ' + label] = ok || why.join('; ');
  }

  // ---- in a place (Later's list)
  const LIST = [
    ['j', 'j', s => s.sel === s.l[1]], ['3j', '3 j', s => s.sel === s.l[3]], ['G', 'G', s => s.sel === s.l[s.l.length - 1]], ['gg', 'G g g', s => s.sel === s.l[0]], ['k at the top stays', 'k', s => s.sel === s.l[0]],
    ['dd tosses', 'd d', s => s.first.place === 'archive' && s.first.arch === 'tossed'], ['dd u', 'd d u', s => s.first.place === 'drawer'], ['2dd', '2 d d', s => s.first.arch === 'tossed' && s.second.arch === 'tossed'], ['dd .', 'd d .', s => s.first.arch === 'tossed' && s.second.arch === 'tossed'],
    ['m2', 'm 2', s => s.first.plan === s.day + 1 && s.first.place === 'drawer'], ['m7', 'm 7', s => s.first.someday === true], ['m0', 'm 0', s => s.first.place === 'desk'],
    ['K peeks', 'K', s => s.peek], ['K Esc', 'K Esc', s => !s.peek && s.mode === 'pile'], ['V j j', 'V j j', s => s.vis === 3], ['V j Esc', 'V j Esc', s => s.vis === 0 && s.mode === 'pile'],
    ['x is done', 'x', s => s.first.arch === 'done'], ['Spc 1 goes to Today', 'Spc 1', s => s.mode === 'today'], ['Spc Spc opens the finder', 'Spc Spc', s => s.mode === 'drawer'],
    ['u undoes', 'x u', s => s.first.place === 'drawer'], ['e means nothing', 'e', s => s.sel === s.l[0] && s.first.place === 'drawer'], ['C-d pages', 'C-d', s => s.sel !== s.l[0] || s.l.length < 3],
    [': then Esc', ': Esc', s => !s.cmd && s.mode === 'pile'], ['Spc Esc', 'Spc Esc', s => s.pk === '' && s.mode === 'pile'], ['f is no key now', 'f', s => !s.hint && s.mode === 'pile' && s.sel === s.l[0]],
  ];
  for(const [label, keys, test] of LIST){
    await page.goto(NAV); await ev(() => localStorage.clear()); await page.reload(); await W(350);
    await ev(() => { go('later'); const l = selList(); S.sel = l[0]; renderLayer(); window.__ids = l.slice(0, 2); }); await W(180);
    await run(keys);
    const s = await ev(() => { const l = selList(); return {l, sel: S.sel, mode: S.mode, peek: S.peek != null && !!document.querySelector('#peek'), vis: S.vis ? visIds().length : 0, cmd: !!S.cmd, pk: S.pk.p, hint: !!S.hint, day: S.day,
      first: (c => ({place: c.place, arch: c.arch, plan: c.plan, someday: c.someday}))(byId(window.__ids[0])), second: (c => ({place: c.place, arch: c.arch}))(byId(window.__ids[1]))}; });
    out.ok['place: ' + label] = test(s) || JSON.stringify({sel: s.sel === s.l[0] ? 'first' : s.l.indexOf(s.sel), mode: s.mode, first: s.first, vis: s.vis});
  }
  out.ok['no Space+Shift chord in the key table'] = await ev(() => KEYMAP.filter(r => r.ld && ldk(r) !== ldk(r).toLowerCase()).map(r => r.k).join() === '' || KEYMAP.filter(r => r.ld && ldk(r) !== ldk(r).toLowerCase()).map(r => r.k).join());   // The owner ruled them out (Nov 18)
  out.errs = errs.filter(e => !/^dialog/.test(e)); out.failed = Object.entries(out.ok).filter(([, v]) => v !== true).map(([k, v]) => k + ' → ' + v); out.pass = !out.failed.length && !out.errs.length; out.info.cases = Object.keys(out.ok).length; return out; }
