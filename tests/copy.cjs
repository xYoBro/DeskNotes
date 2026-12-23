const {chromium}=require('./chrome.cjs'),assert=require('node:assert/strict'),fs=require('fs');
(async()=>{
const b=await chromium.launch({channel:'chrome'}),errors=[];
try{
const url=require('url').pathToFileURL(process.cwd()+'/DeskNotes.html').href;
async function page(){
 const p=await b.newPage({offline:true,viewport:{width:1380,height:890}});p.setDefaultTimeout(4200);
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,140))});
 p.on('request',r=>{if(/^http/.test(r.url()))errors.push(r.url())});
 await p.goto(url);await p.waitForFunction(()=>window.__deskReady);await p.waitForTimeout(450);return p
}
const a=await page(),r=await page();
const key=(p,k)=>p.keyboard.press(k),click=(p,name)=>p.locator('#copyDesk').getByRole('button',{name,exact:true}).click();
async function add(p,t,text){
 await key(p,'o');await p.keyboard.type(t);await key(p,'Enter');await p.keyboard.insertText(text);await key(p,'Escape');await key(p,'Escape');await p.waitForTimeout(300)
}
await add(a,'Maple second','Check the cobalt flag. #maple');
await add(a,'Maple first','Gate opens at nine. #maple\nMeet at the private chapel\n[[Maple second]] [[Hidden vault]]\n[SECRET_LABEL](https://example.org/map.pdf)\n[Private](files/hidden.pdf)\n/Users/Fiction/secret\nhttps://intranet.invalid/private\n<!-- omitted -->');
await add(r,'Maple second','Local briefing');
await a.evaluate(()=>{
 for(let i=0;i<1997;i++){
  const c=mk(i<18?'Maple extra '+i:'Hidden vault '+i,{notes:i<18?'Fictional passage '+i+' #maple':'INVENTORY_PRIVATE '+i});
  c.hist=[{t:'Secret',notes:'HISTORY_PRIVATE',at:'2026-11-01 01:00'}];derive(c);S.cards.push(c)
 }
 mineSave();render()
});
async function enter(p,k){
 await key(p,'Space');await key(p,'s');await p.waitForSelector('#syncp');await key(p,k);await p.waitForSelector('#copyDesk[open]')
}
await enter(a,'p');
const q=a.locator('#copyDesk input[type=search]'),paper=a.locator('.copyPaper pre');
await q.fill('#maple');await key(a,'ArrowDown');await key(a,'Space');await key(a,'Escape');
assert(await a.locator('.copyRow input:checked').count()===1);assert.equal(await q.inputValue(),'');
await q.fill('#maple');await click(a,'Select 20 matches');
assert(!await a.getByRole('checkbox',{name:'Include Hidden vault',exact:true}).isChecked());await click(a,'Maple first');
await a.locator('#copyDesk section label').filter({hasText:'private chapel'}).locator('input').uncheck();
await click(a,'Review copy →');
await a.locator('#copyDesk aside label').filter({hasText:'map.pdf'}).locator('input').check();
await q.fill('cobalt');assert.equal(await a.locator('#copyDesk mark').count(),1);await key(a,'Enter');
await key(a,'Escape');assert.equal(await q.inputValue(),'');
await a.screenshot({path:'evidence/review.png'});
const exact=await paper.allTextContents();assert.equal(exact.length,20);fs.writeFileSync('evidence/preview.json',JSON.stringify(exact));
await a.locator('#copyApprove').check();const [d]=await Promise.all([a.waitForEvent('download'),click(a,'Create ZIP')]);await d.saveAs('evidence/test.dncopy.zip');
const zip=fs.readFileSync('evidence/test.dncopy.zip');console.log('ZIP',zip.length);
async function receive(data){
 await enter(r,'r');await r.locator('#copyDesk input[type=file]').setInputFiles({name:'transfer.dncopy.zip',mimeType:'application/zip',buffer:data})
}
const broken=Buffer.from(zip);broken[broken.indexOf('cobalt')]=88;
for(const data of [broken,zip.subarray(0,-1),Buffer.concat([zip,Buffer.from('extra')])]){
 await receive(data);await r.locator('#copyDesk').getByText(/Damaged/).waitFor();await click(r,'Close');await r.waitForTimeout(100)
}
await receive(zip);await click(r,'Cancel');await r.waitForTimeout(150);
assert.equal(await r.evaluate(()=>liveCards().filter(c=>!c.trail).length),1);
await receive(zip);await click(r,'Resolve conflict →');await r.screenshot({path:'evidence/conflict.png'});await click(r,'Keep local');await click(r,'Import notes');await r.waitForTimeout(750);
await r.reload();await r.waitForFunction(()=>window.__deskReady);await r.waitForTimeout(400);
const state=await r.evaluate(()=>liveCards().filter(c=>!c.trail).map(c=>[c.t,c.notes,c.hist]));
assert.equal(state.length,20);const second=state.find(c=>c[0]==='Maple second');assert(second[1].includes('Local briefing')&&second[2].some(h=>h.notes.includes('cobalt')));
await receive(zip);await click(r,'Done');
await a.evaluate(()=>{S.cards.find(c=>c.t==='Maple first').notes+='stale'});
await click(a,'Create ZIP');await a.locator('#copyDesk').getByText(/Selection cleared/).waitFor();
const third=await page();
await add(third,'Maple second','Original text');
await key(third,'Space');await key(third,'s');await third.click('[data-copy=in]');
await third.locator('#copyDesk input[type=file]').setInputFiles('evidence/test.dncopy.zip');
await click(third,'Resolve conflict →');await click(third,'Use incoming');await click(third,'Import notes');
await click(third,'View other version');assert.match(await third.locator('#copyDesk pre').innerText(),/Original text/);
await click(third,'Done');
await third.waitForTimeout(600);
assert(await third.evaluate(()=>S.cards.some(c=>c.t==='Maple second'&&c.notes.includes('cobalt')&&c.hist.some(h=>h.notes.includes('Original text')))));
await key(third,'u');await third.waitForTimeout(300);
assert.equal(await third.evaluate(()=>liveCards().filter(c=>!c.trail).length),1);
assert.deepEqual(errors,[]);console.log(String(require('child_process').execFileSync('python3',[require('path').join(__dirname,'audit-copy.py')])));   // the zip, read by something that is not DeskNotes
console.log('PASS cancel, conflict and Versions, reload, repeat, stale, corruption, keyboard')
}finally{await b.close()}
})().then(()=>console.log('PASS all')).catch(e=>{console.error(e);process.exitCode=1})
