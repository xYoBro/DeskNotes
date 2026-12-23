const {chromium}=require('./chrome.cjs'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
 for(const width of [1440,900]){
  const p=await b.newPage({offline:true,viewport:{width,height:850}});p.setDefaultTimeout(4000);
  const key=k=>p.keyboard.press(k),type=t=>p.keyboard.type(t),ev=f=>p.evaluate(f),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto('file://'+process.cwd()+'/DeskNotes.html?mine');await p.waitForFunction(()=>window.__deskReady);
  for(const [title,body] of [['Plan a weekend walk','Meet at the library steps.'],['Pack the picnic','Bring a blanket.']]){
    await key('o');await type(title);await key('Enter');await type(body);await key('Escape');await key('Escape');
  }
  const point=()=>ev(()=>{const t=document.activeElement;return [S.ed?.id,S.ed?.v.m,t.id,t.value,t.selectionStart,t.selectionEnd,t.selectionDirection,t.scrollTop]});
  const active=()=>ev(()=>document.activeElement.dataset.ea||document.activeElement.id);
  await key('f');await type('blanket');await key('Enter');
  const reading=await point();console.log('start',reading);assert.equal(reading[1],'n');
  await key('Shift+Tab');assert.equal(await active(),'move');await key('ArrowRight');await key('Escape');assert.deepEqual(await point(),reading);
  await key('i');await key('Shift+Tab');await key('Shift+Tab');assert.equal(await active(),'ed-title');
  await key('Meta+ArrowLeft');await key('Shift+ArrowRight');await key('Shift+ArrowRight');const title=await point();
  assert.equal(title[5]-title[4],2);await key('Tab');await key('ArrowRight');await key('Escape');assert.deepEqual(await point(),title);
  await key('Tab');await key('Tab');assert.equal(await active(),'ed-notes');
  await key('Meta+ArrowDown');await key('Enter');await p.keyboard.insertText('route\n'.repeat(85)+'Bring a blue folder today');
  for(let n=0;n<6;n++)await key('ArrowLeft');
  for(let n=0;n<11;n++)await key('Shift+ArrowLeft');
  const before=await point();assert.equal(before[3].slice(before[4],before[5]),'blue folder');assert(before[7]>0);
  await key('Shift+Tab');assert.equal(await active(),'connect');await key('Enter');await type('walk');await key('Escape');
  assert.deepEqual(await point(),before);await type('red bag');assert.match((await point())[3],/Bring a red bag today/);
  await key('Meta+ArrowDown');await key('Shift+Tab');await key('Space');await type('walk');await key('Enter');
  const linked=await point();assert.equal(linked[3].split('[[Plan a weekend walk]]').length,2);
  await type('[[');await key('Escape');assert.deepEqual((await point()).slice(0,6),linked.slice(0,6));
  for(let i=0;i<20 && await active()!=='helpbtn';i++)await key('Tab');
  assert.equal(await active(),'helpbtn');await key('Enter');await type('toolbar');assert.match(await p.innerText('#helpResults'),/Shift\+Tab/);await key('Escape');
  console.log(width,'PASS Normal, title range, long note, selected words, link insertion, typed [[ cancel, Help',errors);
  assert.deepEqual(errors,[]);await p.close();
 }
 }finally{await b.close()}
})().then(()=>console.log('PASS all'));
