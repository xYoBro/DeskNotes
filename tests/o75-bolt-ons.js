async (page, ctx, bn) => {
  // Nov 30: each of the night's features is a bolt-on (src/mods): one file, its keys and help in one place, no data in the notes. This builds DeskNotes without each one,
  // and with none, and checks that it loads cleanly, its help is whole, its keys are there or gone, and the core still captures, opens a band and logs a value. Fictional cards only.
  const cp = require('child_process'), fs = require('fs'), os = require('os'), path = require('path'), ROOT = path.dirname('/workspace/lifeos/DeskNotes.html');
  const ALL = fs.readFileSync(ROOT + '/src/mods/mods.txt', 'utf8').split('\n').map(l => l.split('#')[0].trim()).filter(Boolean);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'desk-mods-')), out = {ok: {}, info: {mods: ALL}}, W = ms => page.waitForTimeout(ms || 150), ev = (f, a) => page.evaluate(f, a), K = async (...ks) => { for(const k of ks){ await page.keyboard.press(k); await W(60); } };
  const KEYS = {templates: ['template'], handoff: ['ai', 'paste'], stream: ['stream'], sheet: [], ai: []};   // Dec 7: the bolt-ons are commands; stream keeps Space 9
  const variants = [['none', []], ...ALL.map(x => ['no-' + x, ALL.filter(y => y !== x)]), ['ai-alone', ['ai']], ['all', ALL]];
  for(const [name, mods] of variants){ const f = path.join(dir, name + '.html');
    try{ cp.execFileSync('python3', [ROOT + '/src/build.py', '--mods', mods.length ? mods.join(',') : 'none', '--out', f], {encoding: 'utf8'}); }catch(e){ out.ok[name + '_builds'] = false; out.info[name] = String(e.stdout || e.message).slice(0, 200); continue; }
    const errs = []; const onErr = e => errs.push(e.message); page.on('pageerror', onErr);
    await page.goto('file://' + f + '?demo&now=2026-11-16T20:10'); await ev(() => localStorage.clear()); await page.reload(); await W(400);
    await ev(() => { const mkN = (t, notes, extra) => { const c = mk(t, {raw: true, place: 'drawer', created: '2026-11-10 09:00', notes}); Object.assign(c, extra || {}); derive(c); setRef(c); S.cards.push(c); return c; };
      mkN('Fictional Kai', 'Health:: 4/5\n#template'); mkN('Fictional Ironsworn', 'state: [[Fictional Kai]]\n- [[Fictional Kai]]'); CXF++; CXM++; CXT++; render(); });
    const before = await ev(() => S.cards.filter(c => /^Fictional/.test(c.t)).map(c => c.t + '\u0001' + c.notes).join('\u0002'));
    const r = await ev(() => ({mods: Object.keys(MODS), ld: KEYMAP.filter(x => [':template', ':ai', ':paste', 'Space 9'].includes(x.k)).map(x => x.c + (x.run ? '' : '!')).sort().join(','), dead: KEYMAP.filter(x => x.c && !x.run).map(x => x.id)}));
    // the core: ⌘K captures, a band opens, a value logged in it lands on its state note
    await K('Escape', 'Escape', 'Meta+k'); await page.keyboard.type('Fictional captured line', {delay: 3}); await K('Enter'); await W(200);
    const cap = await ev(() => S.cards.some(c => c.t === 'Fictional captured line'));
    await K('Escape', 'Escape', 'Space', 'Space'); await W(120); await page.keyboard.type('Fictional Ironsworn', {delay: 10}); await K('Enter'); await W(120);
    for(let i = 0; i < 6; i++){ if(await ev(() => S.sel && byId(S.sel).t === 'Fictional Ironsworn')) break; await K('j'); } await K('Enter'); await W(300);
    await K('Space', 'o'); await W(200); await page.keyboard.type('Health:: 2'); await K('Enter', 'Escape', 'Escape'); await W(250);
    const logged = await ev(() => fieldVal(S.cards.find(c => c.t === 'Fictional Kai'), 'health') === '2/5');
    // the bolt-ons' keys, pressed where they would act: nothing breaks when one is gone
    await K('Escape'); for(const c of ['template', 'ai', 'paste']){ await page.keyboard.press(':'); await W(60); await page.keyboard.type(c); await K('Enter'); await W(200); await K('Escape', 'Escape'); }
    await K('Space', '9'); await W(200); await K('Escape', 'Escape');
    await K('?'); await W(250); const help = await ev(() => { const h = document.querySelector('#help'); return !!h && h.textContent.length > 500; }); await K('Escape');
    // the state note takes the logged value, as always; nothing else in any note changes
    const after = await ev(() => S.cards.filter(c => /^Fictional/.test(c.t) && !isLog(c) && c.t !== 'Fictional captured line').map(c => c.t + '\u0001' + c.notes).join('\u0002'));
    const want = mods.flatMap(m => KEYS[m] || []).sort().join(',');
    out.info[name] = {mods: r.mods, ld: r.ld, dead: r.dead, cap, logged, help, same: after === before.replace('Health:: 4/5', 'Health:: 2/5'), errs: errs.slice(0, 3)}; if(after !== before.replace('Health:: 4/5', 'Health:: 2/5')) out.info[name].diff = [before.slice(0, 200), after.slice(0, 200)];
    out.ok[name] = r.mods.join(',') === mods.join(',') && r.ld === want && !r.dead.length && cap && logged && help && after === before.replace('Health:: 4/5', 'Health:: 2/5') && !errs.length;
    page.off('pageerror', onErr); }
  try{ fs.rmSync(dir, {recursive: true, force: true}); }catch(_){}
  return out;
}
