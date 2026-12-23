const {chromium}=require('./chrome.cjs'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
 const p=await browser.newPage({offline:true});
 p.setDefaultTimeout(3200);
 const errors=[],fail=[];
 p.on('pageerror',e=>errors.push(e.message));
 const url=require('url').pathToFileURL(process.cwd()+'/DeskNotes.html').href;
 const keys=async(...ks)=>{for(const k of ks)await p.keyboard.press(k)};
 const size=async width=>{await p.setViewportSize({width,height:800});await p.waitForTimeout(350)};
 const state=()=>p.evaluate(()=>[S.ed?.id,S.ed?.v.m,document.activeElement.id,VN().value,VN().selectionStart,VN().selectionEnd]);
 const test=async (name,run)=>{
  try{
   await size(1280);await p.goto(url+'?demo&now=2026-12-19T11:18&test='+name);await p.waitForFunction(()=>window.__deskReady);
   await run();console.log('PASS',name);
  }catch(e){console.error(name,e.message.slice(0,350));fail.push(name)}
 };
 await test('sync',async()=>{
   await keys('Space','s','Tab');
   assert.equal(await p.evaluate(()=>document.activeElement.dataset.copy),'in');
   await keys('Shift+Tab','Enter');assert(await p.locator('#copyDesk').isVisible());
   await keys('Escape');assert.deepEqual(await p.evaluate(()=>[S.p,!!S.ed]),[0,false]);
   await keys('Space','s','z','Escape');assert.equal(await p.evaluate(()=>document.activeElement.closest('#hand')!==null),true);
 });
 await test('week',async()=>{
   await keys('Space','c');
   assert(await p.evaluate(()=>!!document.activeElement.closest('#layer')));
   const block=p.locator('.wb[data-ids*=" "]').first();await block.click();
   const before=await p.evaluate(()=>S.cards.map(c=>[c.id,c.notes]));
   const intended=await p.evaluate(()=>wkCur(wkBlocks()).cards[1].id);
   await keys('m');await p.keyboard.type('mon @2p');await keys('Enter');
   assert(await p.locator('#chooseMove').isVisible());
   await keys('Escape');assert.deepEqual(await p.evaluate(()=>S.cards.map(c=>[c.id,c.notes])),before);
   for(const k of ['m','ArrowDown','Enter','2']){
    await keys(k);
   }
   assert.equal(await p.evaluate(()=>S.cards.length),before.length);
   assert(await p.evaluate(id=>byId(id).plan===S.day+1,intended));
   await keys('u');assert.deepEqual(await p.evaluate(()=>S.cards.map(c=>[c.id,c.notes])),before);
 });
 await test('resize',async()=>{
   await keys('Enter','i');await p.click('#sourceToggle');await p.locator('#ed-notes').focus();
   await p.evaluate(()=>VN().setSelectionRange(5,10,'backward'));
   const start=await state();await size(456);
   await p.locator('#desk-reader header button').first().click();await keys('f');await p.keyboard.type('Dentist');
   await p.locator('#desk-reader [data-read]').first().click();const name=await p.locator('#desk-reader h1').textContent();
   assert.match(name,/Dentist/);await size(1180);
   assert.equal(await p.inputValue('#ed-title'),name);await keys('Control+o');assert.deepEqual(await state(),start);
 });
 await test('inline',async()=>{
   await size(390);await keys('f');await p.keyboard.type('Beds by the fence');await p.locator('#desk-reader [data-read]').first().click();
   const origin=await p.locator('#desk-reader h1').textContent();const link=p.locator('#desk-reader .inlineRef').first();await link.click();assert.match(await p.locator('#desk-reader h1').innerText(),/Sort the seed shelf/i);
   await keys('Escape');assert.equal(await p.locator('#desk-reader h1').innerText(),origin);
 });
 await test('help',async()=>{
   await keys('?');await p.fill('#helpQuery','interruption');
   assert.match(await p.innerText('#helpResults'),/ctrl\+o/i);
   const next=p.waitForEvent('popup');await p.locator('#helpResults article button').first().click();const guide=await next;
   await guide.waitForURL(/#s9$/);await guide.waitForSelector('#s9 h2');await guide.close();
 });
 await test('review',async()=>{
   await keys('Space','r','Tab');assert(await p.evaluate(()=>!!document.activeElement.closest('[data-rv]')));
   await keys('Shift+Tab');assert(await p.evaluate(()=>document.activeElement.matches('.rvcard')));
 });
 await test('local',async()=>{
   await keys('Enter','/','Tab','Escape');assert.equal((await state())[2],'ed-notes');
 });
 await test('rapid edits',async()=>{
   await keys('Enter','i');await p.keyboard.type('first revision');
   await keys('Escape','a');await p.keyboard.type('second revision');await keys('Escape','Meta+z');
   assert.match(await p.inputValue('#ed-notes'),/first revision/);
   assert.doesNotMatch(await p.inputValue('#ed-notes'),/second revision/);
   await keys('Meta+Shift+z');assert.match(await p.inputValue('#ed-notes'),/second revision/);
 });
 await test('layout',async()=>{
  for(const w of [651,700,768,800,900,950,1024,1440]){
   await size(w);
   const bad=await p.evaluate(()=>Array.from(document.querySelectorAll('.dk')).filter(el=>{
     const r=el.getBoundingClientRect();return r.left<0||r.right>innerWidth||r.bottom>innerHeight||r.height<24||r.top<innerHeight-100||!el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
   }).map(el=>el.innerText));
   console.log(w,bad);await p.screenshot({path:'evidence/board-'+w+'.png'});if(bad.length)fail.push(w);
  }
 });
 assert.deepEqual(errors,[]);assert.deepEqual(fail,[]);
 }finally{await browser.close()}
})().then(()=>console.log('PASS all'));
