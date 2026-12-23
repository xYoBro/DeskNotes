async (a, ctx) => {
  // Run via tests/run.js in a disposable offline context.
  const b = await ctx.newPage(), url = 'file:///workspace/lifeos/DeskNotes.html?mine';
  const errors = [];
  for(const p of [a,b]) p.on('pageerror', e => errors.push(e.message));
  const open = async p => {
    await p.waitForTimeout(600);
    await p.keyboard.press('f');
    await p.keyboard.type('shared');
    await p.keyboard.press('Enter');
    await p.waitForSelector('#ed.on',{timeout:4000});
  };
  const saved = (p, word) => p.waitForFunction(async w => {
    const d = await deskSaved();
    return d.cards.some(c => c.notes.startsWith(w));
  }, word, {timeout:6000});
  await a.goto(url);
  await a.waitForFunction(() => STORE === 'idb');
  await a.waitForTimeout(600);
  await a.keyboard.press('o');
  await a.keyboard.type('Fictional shared');
  await a.keyboard.press('Enter');
  await a.keyboard.type('shared base');
  await a.keyboard.press('Escape');
  await a.keyboard.press('Escape');
  await saved(a,'shared base');
  const uid = await a.evaluate(()=>S.cards.find(c=>c.t==='Fictional shared').uid);
  await a.waitForTimeout(600);
  await b.goto(url);
  for(const p of [a,b]){
    await open(p);
    await p.keyboard.press('i');
    await p.locator('#ed-notes').focus();
    await p.keyboard.press('Home');
  }
  const ok = {};
  await a.keyboard.type('alpha ');
  await b.waitForFunction(() => S.cards.some(c=>c.notes.startsWith('alpha shared')), null, {timeout:6000});
  ok.stillEditing = await b.evaluate(() => document.activeElement.id === 'ed-notes' && document.activeElement.value === 'shared base\n' && document.activeElement.selectionStart === 0);
  const notice=b.locator('#tabNotice');
  const visible=async text=>notice.evaluate((el,text)=>{
    const r=el.getBoundingClientRect(), hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
    return el.textContent.includes(text) && r.width>0 && r.height>0 && el.contains(hit) && r.bottom<=document.querySelector('#ed-title').getBoundingClientRect().top+2;
  },text);
  await b.waitForTimeout(3500);
  ok.persistent=await visible('Updated in another tab');
  await notice.click({timeout:3500});
  ok.incoming=(await b.innerText('#verp .vpre')).includes('alpha shared base');
  await b.keyboard.press('Escape');
  ok.returned=await b.evaluate(()=>document.activeElement.id==='ed-notes' && document.activeElement.selectionStart===0 && document.querySelector('#verp').hidden);
  await b.keyboard.type('beta ');
  await saved(b,'beta shared');
  await b.waitForTimeout(500);
  ok.confirmed=await visible('Both versions saved');
  await b.keyboard.press('Shift+Tab');
  await b.keyboard.press('End');
  ok.keyboard=await b.evaluate(()=>document.activeElement.id==='tabNotice');
  if(ok.keyboard)await b.keyboard.press('Enter');else await notice.click();
  ok.history=(await b.innerText('#verp .vpre',{timeout:3000})).includes('alpha shared base');
  await b.click('#verp [data-verx]');
  ok.afterClose=await b.evaluate(()=>document.activeElement.id==='ed-notes' && document.activeElement.selectionStart===5);
  await b.waitForTimeout(500);
  await b.reload();
  const state = () => b.evaluate(() => S.cards.filter(c=>!c.trail).map(c => ({uid:c.uid,t:c.t, notes:c.notes, history:(c.hist||[]).map(v=>v.notes)})));
  const after = await state();
  ok.oneCard = after.length === 1 && after[0].uid === uid && after[0].t === 'Fictional shared';
  ok.latest = after[0].notes.startsWith('beta shared base');
  ok.earlier = after[0].history.filter(n=>n.startsWith('alpha shared base')).length === 1;
  await open(b);
  ok.reset=await notice.isHidden();
  await b.click('#ed [data-ver]');
  await b.locator('#verp .vrow').filter({hasText:'alpha shared base'}).click({timeout:4000});
  ok.preview = (await b.innerText('#verp .vpre')).includes('alpha shared base');
  await b.click('#verp [data-verr]');
  await saved(b,'alpha shared');
  await b.waitForTimeout(500);
  await b.reload();
  const restored = await state();
  ok.restored = restored.length === 1 && restored[0].uid === uid && restored[0].notes.startsWith('alpha shared base') && restored[0].history.some(n=>n.startsWith('beta shared base'));
  return {ok,after,restored,errors,pass:!errors.length && Object.values(ok).every(Boolean)};
}
