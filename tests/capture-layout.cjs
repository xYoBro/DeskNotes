const {chromium}=require('./chrome.cjs'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
 const p=await browser.newPage({offline:true});p.setDefaultTimeout(3500);
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 const key=k=>p.keyboard.press(k), resize=async(w,h=800)=>{await p.setViewportSize({width:w,height:h});await p.waitForTimeout(180)};
 const measure=()=>p.evaluate(()=>{
   const box=id=>document.querySelector(id).getBoundingClientRect(),field=box('#capi'),banner=box('#bk'),b=document.querySelector('#bk');
   const nn=box('#newNote');
   return {width:innerWidth,bk:[banner.left,banner.right,b.scrollWidth,b.clientWidth,b.textContent],newNote:[nn.left,nn.width],reader:!!document.querySelector('#desk-reader[open]'),field:Math.round(field.width),
    bannerFits:b.hidden||b.scrollWidth<=b.clientWidth+1&&banner.left>=0&&(!box('#newNote').width||banner.right+4<=box('#newNote').left),
    fits:['#cap','#capi','#cap i','#cap button:last-child'].every(id=>box(id).left>=0&&box(id).right<=innerWidth&&box(id).bottom<=innerHeight),
    height:Math.round(field.height),lines:Math.round(field.height/(parseFloat(getComputedStyle(document.querySelector('#capi')).lineHeight)*S.s))};
 });
 for(const file of ['DeskNotes.html?demo',...(process.argv.includes('--sample')?['Sample.html']:[])]){
  await resize(1280);await p.goto(require('url').pathToFileURL(path.resolve(file.split('?')[0])).href+(file.includes('?')?'?demo':''));
  await p.waitForFunction(()=>window.__deskReady);
  for(const w of [612,638,650,651,680,800,909,1024,1440]){
   await resize(w);
   const board=await measure();
   if(w<=650){assert(board.reader);continue}
   await key('Meta+k');await p.waitForTimeout(100);const cap=await measure();
   console.log(file,w,JSON.stringify(board),cap.field,cap.lines);
   if(!process.argv.includes('before')){
    assert(board.bannerFits&&cap.fits&&cap.field>=300&&cap.lines<=1);
    await p.keyboard.type('Bring a paper compass');await key('Shift+Enter');await p.keyboard.type('Second line');
    assert((await measure()).height>cap.height);
   }
   await key('Escape');await p.waitForTimeout(70);
   await p.reload();await p.waitForFunction(()=>window.__deskReady);
  }
  await resize(800);await key('Enter');await key('i');await key('Meta+k');await resize(612);
  const small=await measure();console.log(file,'held',small);
  await p.screenshot({path:'evidence/'+(process.argv.includes('before')?'before':'after')+'-capture.png'});
  if(!process.argv.includes('before')){
   assert(small.bannerFits&&small.fits&&small.field>=300&&small.lines<=1);
   await p.keyboard.type('Bring a paper compass');await key('Enter');await resize(900);
   assert(await p.evaluate(()=>S.cards.filter(c=>c.t==='Bring a paper compass').length===1&&S.ed?.v.m==='i'&&document.activeElement.id==='ed-notes'));
  }
 }
 assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().then(()=>console.log('PASS all'));
