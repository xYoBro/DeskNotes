async (page, ctx) => {
  // A fresh test context uses the normal file entry and fictional cards only.
  const ok = {}, errors = [], ev = fn => page.evaluate(fn);
  page.on('pageerror', e => errors.push(e.message));
  const keys = async (...ks) => { for(const k of ks) await page.keyboard.press(k); };
  const type = s => page.keyboard.type(s);
  await page.goto('file:///workspace/lifeos/DeskNotes.html');
  await page.waitForFunction(() => window.__deskReady);
  if(!await ev(() => MINE && !S.cards.length && !!document.querySelector('#quickFind'))) return {pass:false, errors:['Expected empty isolated production entry with Find']};
  for(const title of ['Outline', 'Hull ledger', 'Insurance receipt', 'Café Pélago']){
    await keys('Meta+k'); await type(title); await keys('Enter');
  }
  await ev(() => {
    const c = S.cards.find(x => x.t === 'Hull ledger');
    setNotes(c, 'Hull 4/5\nThe spare seal is in locker 17.\n'); derive(c); touch(c);
    const src = S.cards.find(x => x.t === 'Outline');
    setNotes(src, Array.from({length:150}, (_,i) => 'Draft alpha omega '+i).join('\n')+'\n'); derive(src); touch(src);
    mineSave();
  });
  // The app can add one monthly Trail log on first edit. Compare all user card IDs.
  const inventory = () => ev(() => S.cards.filter(c => !c.trail).map(c => c.id).sort().join(','));
  const before = await inventory();
  await page.reload(); await page.waitForFunction(() => window.__deskReady);
  ok.persisted = await ev(() => S.cards.some(c => c.notes.includes('locker 17')));
  await keys('f'); await type('outline'); await keys('Enter');
  await keys('/'); await type('alpha'); await keys('Enter');
  ok.local = await ev(() => S.ed.v.cur.c === 6 && $('#vsi').labels[0].textContent.includes('Find in this note'));
  await keys('i','/'); ok.literal = await ev(() => VN().value.includes('/alpha'));
  const snap = () => ev(() => {const t = VN(); return JSON.stringify([S.ed.id,S.ed.v.m,document.activeElement.id,t.value,t.selectionStart,t.selectionEnd,t.selectionDirection,t.scrollTop]);});
  await ev(() => {
    const t = VN(), at = t.value.indexOf('omega 75');
    t.setRangeText('unsaved ',at,at,'end'); t.setSelectionRange(at+8,at+13,'backward'); t.scrollTop = 2150;
  });
  const original = await snap();
  await keys('Control+f'); await type('hull');
  ok.preview = await ev(() => $('#quickFindpage').textContent.includes('locker 17') && byId(S.ed.id).t === 'Outline');
  await keys('Escape'); ok.close = original === await snap();
  await keys('Control+f'); await type('hull'); await keys('Enter');
  ok.jump = await ev(() => byId(S.ed.id).t === 'Hull ledger');
  await keys('Control+o'); ok.return = original === await snap();
  await type('text here'); ok.insert = await ev(() => VN().value.includes('unsaved text here 75'));
  await keys('Control+f'); await type('pel cafe');
  ok.accent = await ev(() => $('#quickFindpage').textContent.includes('Café Pélago'));
  await keys('Meta+a'); await type('insurnace');
  ok.near = await ev(() => $('#quickFindpage').textContent.includes('Near match'));
  await keys('Meta+a'); await type('zqxw'); await keys('Enter');
  ok.inert = await ev(() => $('#quickFind').open && $('#quickFindopen').disabled);
  await keys('Escape','Escape','Escape');
  await page.waitForTimeout(500); await page.reload(); await page.waitForFunction(() => window.__deskReady);
  ok.noDuplicates = before === await inventory() && await ev(() => S.cards.filter(c => c.trail).length <= 1);
  ok.saved = await ev(() => S.cards.filter(c => c.notes.includes('unsaved text here 75')).length === 1);
  await keys('?');
  const lesson = await ev(() => $('#help .findlesson').textContent);
  const popup = page.waitForEvent('popup');
  await keys('5');
  const guide = await popup;
  await guide.waitForSelector('#s8', {state:'attached', timeout:5000});
  ok.guide = await guide.locator('#s8 .lede').first().textContent() === lesson &&
    ['Find all notes','Find in this note','ctrl+f','ctrl+o','preview'].every(word => lesson.includes(word));
  await guide.close(); await keys('Escape');
  await keys('f'); await type('outline'); await keys('Enter');
  ok.release = await ev(() => {closeEditor(true); return !$('#ed').contains(document.activeElement);});
  return {ok,errors,pass: Object.values(ok).every(Boolean) && !errors.length};
}
