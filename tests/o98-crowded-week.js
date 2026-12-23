async page => {
  const ok={}, info={}, errors=[];
  page.on('pageerror', e=>errors.push(e.message));
  const keys=async (...ks)=>{for(const k of ks) await page.keyboard.press(k);};
  const capture=async t=>{ await keys('Meta+k'); await page.keyboard.type(t); await keys('Enter'); };
  await page.goto('file:///workspace/lifeos/DeskNotes.html?demo&now=2026-12-19T11:18');
  await page.waitForFunction(()=>window.__deskReady);
  await capture('Protected walk dec 27 @5p-6p');
  await capture('Overlap dec 27 @530p-6p');
  await capture('Unsized plan dec 27');
  for(let i=1;i<=10;i++) await capture('A long fictional report title number '+i+' due dec 27');
  for(const who of ['Rowan','Avery','Kai']) await capture('Await a reply wait '+who+' dec 30');
  await keys('Space','c',']','l');
  info.dense=await page.evaluate(()=>{
    const summary=[...document.querySelectorAll('.wkdue')].find(e=>e.title.includes('number 10'));
    return {summary:summary?.textContent,clipped:summary?.scrollWidth>summary?.clientWidth,
      count:summary?.title.split('Due · ').length-1,block:wkCur(wkBlocks())?.cards.map(c=>c.t),
      waits:[...document.querySelectorAll('.wkflags')].map(e=>e.textContent).join(' '),
      day:isoDay(wkStart()+S.wk.d),date:S.day};
  });
  const d=info.dense;
  ok.allDue = d.count >= 10 && d.summary === d.count+' due' && !d.clipped;
  ok.overlap = d.block?.join() === 'Protected walk,Overlap';
  ok.waitNames = ['Rowan','Avery','Kai'].every(x=>d.waits.includes('Wait · '+x));
  ok.day = d.day==='2026-12-27' && d.date===0;
  await keys('a');
  const agenda=page.getByRole('dialog',{name:'Sun 27 Dec 2026'});
  const lines=await agenda.getByRole('listitem').allInnerTexts();
  ok.agenda=lines.filter(t=>t.includes('A long fictional report')).length===10&&
    ['Protected walk','Overlap','Unsized plan'].every(t=>lines.some(s=>s.includes(t)));
  ok.close=await agenda.getByRole('button',{name:/Close/}).evaluate(el=>el===document.activeElement);
  await keys('Escape');await agenda.waitFor({state:'detached'});
  await keys('Enter','l','Enter');
  ok.secondOpens=await page.evaluate(()=>S.ed && byId(S.ed.id).t==='Overlap');
  await keys('Escape','Escape','[',']');
  ok.unchanged = await page.evaluate(()=> ['Protected walk','Overlap','Unsized plan'].every(t=>isoDay(resolve(t.toLowerCase()).plan)==='2026-12-27') &&
    resolve('unsized plan').time==null && S.day===0);
  ok.noErrors=!errors.length;
  return {pass:Object.values(ok).every(Boolean),ok,info,errors};
}
