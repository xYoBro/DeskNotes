const {chromium}=require('./chrome.cjs'),assert=require('node:assert/strict'),fs=require('fs');
(async()=>{
 require('child_process').execFileSync('python3',[require('path').join(__dirname,'copy-practice.py')]);   // makes evidence/Sender.html and Receiver.html
 const b=await chromium.launch({channel:'chrome'});
 try{
 const p=await b.newPage({offline:true,viewport:{width:1240,height:820}}), errors=[];
 p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(6000);
 const key=k=>p.keyboard.press(k), click=name=>p.locator('#copyDesk').getByRole('button',{name,exact:true}).click();
 async function open(n,which){
  await p.goto(require('url').pathToFileURL(process.cwd()+'/evidence/'+n+'.html').href);await p.waitForFunction(()=>window.__deskReady);
  await key('Space');await key('s');await p.locator('[data-copy='+which+']').click()
 }
 await p.goto(require('url').pathToFileURL(process.cwd()+'/DeskNotes.html').href+'?demo');
 await p.waitForFunction(()=>window.__deskReady);
 await key('?');
 for(const term of ['sync','email','transfer']){
  await p.fill('#helpQuery',term);
  assert.match(await p.innerText('#helpResults'),/Sync or transfer notes/);
 }
 await p.screenshot({path:'evidence/Help-transfer.png'});
 await key('Escape');
 const guide=require('zlib').gunzipSync(Buffer.from(await p.textContent('#guidebook'),'base64')).toString();
 for(const text of [guide,fs.readFileSync('docs/guidebook.html','utf8')]){
  assert.match(text,/Transfer selected notes/);assert.match(text,/View other version/);
 }
 await open('Sender','out');
 await p.locator('#copyDesk input[type=search]').fill('#beacon');await click('Select 20 matches');await click('Pier inspection');
 await p.locator('#copyDesk section label').filter({hasText:'birthday'}).locator('input').uncheck();await click('Review copy →');
 const approve=p.locator('#copyApprove');await approve.check();
 await p.locator('#copyDesk aside label').filter({hasText:'landing.pdf'}).locator('input').check();
 assert(!(await approve.isChecked()));await approve.check();
 for(const [width,height] of [[900,700],[1280,720],[1440,900],[1240,820]]){
  await p.setViewportSize({width,height});
  const fit=await p.evaluate(()=>[...document.querySelectorAll('#copyDesk,#copyDesk aside,#copyDesk section,#copyDesk footer,#copyDesk .copyBar')].every(e=>e.scrollWidth<=e.clientWidth+1&&e.getBoundingClientRect().bottom<=innerHeight));
  assert(fit,'Review fits '+width);
  await p.screenshot({path:'evidence/Review-'+width+'.png'});
 }
 await p.screenshot({path:'evidence/Practice.png'});
 const [d]=await Promise.all([p.waitForEvent('download'),click('Create ZIP')]);
 const buffer=fs.readFileSync(await d.path());
 for(const m of ['birthday','supplier.pdf','brief.pdf','Private budget'])assert(!buffer.includes(Buffer.from(m)));
 assert(buffer.includes(Buffer.from('landing.pdf')));
 await open('Receiver','in');
 await p.locator('#copyDesk input[type=file]').setInputFiles({name:'DeskNotes.dncopy.zip',mimeType:'application/zip',buffer});
 await click('Resolve conflict →');await click('Keep local');await click('Import notes');
 assert.equal(await p.evaluate(()=>document.activeElement.textContent),'View other version');
 await key('Enter');assert.match(await p.locator('#copyDesk pre').innerText(),/08:15/);
 await p.screenshot({path:'evidence/Other-version.png'});await key('Escape');
 assert.equal(await p.evaluate(()=>liveCards().filter(c=>!c.trail).length),20);
 assert.deepEqual(errors,[]);console.log('PASS practice pages, pointer entry, exclusions, approval reset, transfer and conflict')
 }finally{await b.close()}
})().then(()=>console.log('PASS all')).catch(e=>{console.error(e);process.exitCode=1})
