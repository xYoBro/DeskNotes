async(page,ctx)=>{
 const info={},ok={},errors=[],ev=(fn,arg)=>page.evaluate(fn,arg);
 const key=async(...keys)=>{for(const k of keys)await page.keyboard.press(k);},type=t=>page.keyboard.type(t);
 const fresh=async()=>{await page.goto('file:///workspace/lifeos/DeskNotes.html?demo&now=2026-12-19T12:30');await page.waitForFunction(()=>window.__deskReady);};
 const find=async t=>{await key('Space','Space');await type(t);await key('ArrowDown','Enter');};
 const capture=async t=>{await key('Meta+k');await type(t);await key('Enter');};
 const here=()=>ev(()=>[S.ed && byId(S.ed.id).t,S.ed?.v.m,VN().selectionStart,document.activeElement.id]);
 page.on('pageerror',e=>errors.push(e.message));await fresh();
 await ev(()=>{
  for(const t of ['Vendor weeks','Engineer permit','Power approval','Lumen','Tower','Wharf']){
   const notes=t==='Lumen'?'[[Vendor weeks]]\n[[Engineer permit]]\n[[Power approval]]':'A fictional line';
   const c=mk(t,{raw:true,place:'drawer',created:iso(simNow()),notes});c.made=true;derive(c);setRef(c);S.cards.push(c);
  }
  for(const t of ['lumen','tower','wharf'])trailAdd(resolve(t));render();
 });
 await key('Space','Space');
 const click=async (i,fn)=>{const el=page.locator('.tr.drow').nth(i);const target=await el.locator('.t').innerText();await fn(el);
  const focused=await ev(()=>[!S.find.on,document.activeElement===$('.tr.sel'),byId(S.sel)?.t]);
  await key('Enter');const dest=await here();await key('Escape');
  const back=await ev(()=>[document.activeElement===$('.tr.sel'),byId(S.sel)?.t]);
  return {target,focused,dest,back,pass:focused[0]&&focused[1]&&focused[2]===target&&dest[0]===target&&back[0]&&back[1]===target};};
 info.pointer=await click(2,el=>el.click());ok.pointer=info.pointer.pass;
 await key('/');info.keyboard=await click(1,()=>key('ArrowDown','ArrowDown'));ok.keyboard=info.keyboard.pass;
 await key('Escape','Escape','Escape');await find('Lumen');await key('Space','o');await type('Recommend ten weeks for permits.');
 await key('ArrowLeft','ArrowLeft');const caret=await here();await key('Escape','Space','Space','Escape','Escape','Escape');
 for(const source of ['Vendor weeks','Engineer permit','Power approval']){await find(source);await key('Escape','Escape','Escape');}
 await key('Space','Space','ArrowDown');info.trail=await ev(()=>[byId(S.sel)?.t,$('[data-resume]')?.textContent]);
 await type(':resume');await key('Enter');info.resumed=await here();
 ok.caret=caret.join()===info.resumed.join() && caret[1]==='i';
 await type('XYZ');ok.suffix=await ev(()=>resolve('lumen 2026-12')?.notes.includes('permitXYZs.'));
 await key('Escape','Space','Space','1');ok.open=(await here()).slice(0,2).join()==='Lumen,n';
 if(await page.locator('#ed [data-resume]').count()){await page.locator('#ed [data-resume]').click();ok.button=(await here())[2]===caret[2]+3;}else ok.button=false;
 await key('Escape','Space','Space','1','Space','o');ok.append=await ev(()=>S.ed?.v.m==='i'&&VN().selectionStart===VN().value.length);
 await fresh();await page.setViewportSize({width:900,height:540});
 const long='A long approval request for a replacement kitchen window with a very narrow frame';
 for(const t of ['Early call dec 27 @5a-6a','Late call dec 27 @10p-11p','Prepare cards dec 27',long+' due dec 27','Return quote wait Mira dec 27'])await capture(t);
 await key('Space','c',']','l');info.indicators=[await page.locator('.wkoff').allInnerTexts()];
 await key('G');info.indicators.push(await page.locator('.wkoff').allInnerTexts());
 ok.bounds=info.indicators.flat().join().includes('later')&&info.indicators.flat().join().includes('earlier');
 const pos=()=>ev(()=>[S.wk.d,S.wk.i,S.wk.offset,S.day]);
 const at=await pos();await key('a');
 if(await page.locator('#agenda').count()){
  info.agenda=await page.locator('#agenda').innerText();
  ok.titles=[long,'Early call','Late call','5:00','22:00','Prepare cards','Waiting on Mira'].every(x=>info.agenda.includes(x));
  ok.focus=await ev(()=>$('#agenda').contains(document.activeElement)&&$('#agenda').scrollWidth<=$('#agenda').clientWidth);
  await key('Escape');await page.waitForTimeout(80);ok.back=(await pos()).join()===at.join()&&!await page.locator('#agenda').count();
  await page.locator('[data-agenda]').click({timeout:2000});ok.mouse=!!await page.locator('#agenda').count();await key('Escape');
 }else ok.titles=false;
 ok.noErrors=!errors.length;return {pass:Object.values(ok).every(Boolean),ok,info,errors};
}
