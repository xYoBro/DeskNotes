const {chromium}=require('./chrome.cjs'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
 const p=await b.newPage({offline:true});const errors=[];p.on('pageerror',e=>errors.push(e.message));
 const key=k=>p.keyboard.press(k),tick=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true)))));
 const file=require('url').pathToFileURL(process.cwd()+'/DeskNotes.html').href;
 await p.goto(file+'?demo');await p.waitForFunction(()=>window.__deskReady);
 await key('?');
 for(const [width,height] of [[1274,816],[900,600],[700,550],[1440,900]]){
  await p.setViewportSize({width,height});await tick();let count=0,long=0;
  for(const section of ['2','1','3','4']){
   await key(section);await key('Home');   // Dec 21: a tab you come back to keeps its topic while help stays open, so each pass starts from the first
   const panel=p.locator('.hp-panel:visible'),text=panel.locator('.reading'),nav=panel.locator('.topicIndex');
   const n=await nav.locator('button').count();
   for(let i=0;i<n;i++){
    if(i)await key('ArrowDown');
    await tick();
    const check=()=>text.evaluate(el=>{
      const h=document.querySelector('#help'),a=el.querySelector(':scope>article:not([hidden])'),r=el.getBoundingClientRect(),g=h.getBoundingClientRect();
      return {name:el.getAttribute('aria-label'),focus:el===document.activeElement,top:el.scrollTop,
       visible:r.bottom<=g.bottom+1&&r.top>=g.top&&r.height>75,overflow:el.scrollHeight>el.clientHeight+1,
       cue:!el.nextElementSibling.querySelector('button').hidden,bottom:a.getBoundingClientRect().bottom-r.bottom,
       index:el.parentElement.querySelector('select').selectedIndex,outer:h.scrollTop};
    });
    let x=await check();assert(x.index===i&&x.visible&&x.overflow===x.cue&&x.top===0&&x.outer===0,JSON.stringify(x));
    if(i===2&&section==='2'&&width===1274)await p.screenshot({path:'evidence/read.png'});
    await key(width>760&&i%2===0?'ArrowRight':'Tab');await tick();
    x=await check();assert(x.focus&&x.top===0,JSON.stringify(x));
    if(x.overflow){
      long++;await key('j');assert((await check()).top>0);
      await key('Home');await key('PageDown');assert((await check()).top>0);
      await key('End');await tick();x=await check();
      assert(x.bottom<=1&&x.outer===0&&x.visible&&x.focus,JSON.stringify(x));
      if(i===2&&section==='2'&&width===1274)await p.screenshot({path:'evidence/end.png'});
    }
    await key(i%2?'Shift+Tab':'ArrowLeft');
    assert(await p.evaluate(()=>document.activeElement.matches('select,.topicIndex [aria-current=page]')));
    count++;
   }
  }
  console.log(width,count,long);assert.equal(count,33);
 }
 await key('2');await key('j');await key('j');await key('PageDown');await tick();
 assert(await p.evaluate(()=>document.activeElement.matches('.reading')&&document.activeElement.scrollTop>0));
 await key('Home');await tick();await p.locator('.readHint button:visible').click();
 assert(await p.evaluate(()=>document.activeElement.matches('.reading')&&document.activeElement.scrollTop>0));
 await key('End');await tick();await p.locator('.readHint button:visible').click();await tick();
 const reading=p.locator('.reading:visible');
 assert.equal(await reading.evaluate(e=>e.scrollTop),0);
 await reading.hover();await p.mouse.wheel(0,280);
 await p.waitForFunction(()=>document.querySelector('.hp-panel:not([hidden]) .reading').scrollTop>0);
 await key('ArrowLeft');await key('Enter');await tick();
 assert(await reading.evaluate(e=>e===document.activeElement));
 await key('Escape');assert.deepEqual(errors,[]);console.log('PASS');
 }finally{await b.close()}
})().then(()=>console.log('PASS all'));
