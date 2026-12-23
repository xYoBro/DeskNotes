const {chromium}=require('./chrome.cjs'),assert=require('node:assert/strict'),fs=require('fs');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
 const p=await b.newPage({offline:true,viewport:{width:1280,height:800}});
 p.setDefaultTimeout(4500);fs.mkdirSync('evidence',{recursive:true});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 const key=k=>p.keyboard.press(k),active=()=>p.evaluate(()=>document.activeElement.textContent.slice(0,60));
 const file=n=>require('url').pathToFileURL(process.cwd()+'/'+n).href;
 await p.goto(file('DeskNotes.html')+'?demo');await p.waitForFunction(()=>window.__deskReady);
 await key('?');
 for(const num of ['1','2','3','4']){
  await key(num);
  const panel=p.locator('.hp-panel:visible'),items=panel.locator('.topicIndex button');
  const names=await items.allTextContents();console.log(num,names.join(' | '));
  assert(names.length>1);
  for(let i=0;i<names.length;i++){
   if(i)await key(i%2?'ArrowDown':'j');
   assert.equal(await active(),names[i]);
   assert.equal(await items.nth(i).getAttribute('aria-current'),'page');
   if(num==='1'){
    const img=panel.locator('.reading>article:not([hidden]) img');
    await img.evaluate(el=>el.decode());
    assert.equal(await img.evaluate(el=>el.naturalWidth),1100);
    if(i===3||i===names.length-1)await p.screenshot({path:'evidence/Help-'+i+'.png'});
   }
  }
  await key('k');assert.equal(await active(),names.at(-2));
  await key('Home');assert.equal(await active(),names[0]);
  await key('End');assert.equal(await active(),names.at(-1));
  await key('Tab');assert(await p.evaluate(()=>document.activeElement.matches('.reading')));
  await key('Shift+Tab');assert.equal(await active(),names.at(-1));
 }
 await key('1');await key('Home');await key('ArrowDown');await key('ArrowUp');assert.equal(await active(),'Priority');   // a tab you come back to keeps its topic, so Home first
 await key('Tab');await key('Tab');assert(await p.evaluate(()=>document.activeElement.matches('button:has(img)')));
 await key('Enter');await p.waitForSelector('dialog[open] img:not([data-picture])');
 await key('Escape');await p.waitForSelector('dialog[open] img:not([data-picture])',{state:'detached'});
 assert(await p.evaluate(()=>document.activeElement.matches('button:has(img)')));
 await key('Shift+Tab');await key('Shift+Tab');assert.equal(await active(),'Priority');
 const pics=await p.locator('#help img[data-picture]').evaluateAll(xs=>Object.fromEntries(xs.map(x=>[x.dataset.picture,x.src])));
 assert.equal(Object.keys(pics).length,14);
 const [g]=await Promise.all([p.context().waitForEvent('page'),key('5')]);g.setDefaultTimeout(4000);
 for(const page of [g,await b.newPage({offline:true})]){
  if(page!==g)await page.goto(file('docs/guidebook.html'));
  await page.waitForSelector('#bc');await page.locator('#bc').focus();await page.keyboard.press('Enter');
  await page.keyboard.press('Home');await page.keyboard.press('j');
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.i),'1');
  await page.keyboard.press('Escape');
  await page.evaluate(()=>document.querySelector('a[href="#s11-reference"]').click());   // a link in the book, as a reader opens it
  await page.waitForSelector('#s11.reference .scr img');
  assert.deepEqual(await page.locator('.scr img').evaluateAll(async xs=>{await Promise.all(xs.map(x=>x.decode()));return Object.fromEntries(xs.map(x=>[x.dataset.picture,x.src]))}),pics);
  const zoom=page.locator('.scr button:has(img)').first();await zoom.focus();await page.keyboard.press('Enter');
  await page.waitForSelector('dialog[open] img');await page.keyboard.press('Escape');
  await page.waitForSelector('dialog[open]',{state:'detached'});
  assert(await zoom.evaluate(el=>el===document.activeElement));
  await page.screenshot({path:'evidence/guide.png'});
 }
 await key('Escape');await key('Space');await key('1');await key('?');await key('1');assert.equal(await active(),'Today');
 await p.setViewportSize({width:740,height:720});await key('2');
 assert.equal(await p.evaluate(()=>document.activeElement.tagName),'SELECT');
 await key('ArrowDown');assert.equal(await p.evaluate(()=>document.activeElement.selectedIndex),1);
 assert.deepEqual(errors,[]);console.log('PASS');
 }finally{await b.close()}
})().then(()=>console.log('PASS all')).catch(e=>{console.error(e.message.slice(0,350),e.stack.split('\n').slice(-2));process.exitCode=1})
