async p=>{
 const ev=(f,a)=>p.evaluate(f,a), keys=async(...ks)=>{for(const k of ks)await p.keyboard.press(k);};
 const ok={},info={},errors=[],downloads=[];
 p.on('pageerror',e=>errors.push(e.message));p.on('download',d=>downloads.push(d.suggestedFilename()));
 const fresh=async(open=true)=>{
  await p.goto('file:///workspace/lifeos/DeskNotes.html?demo&now=2026-12-19T09:00');
  if(open)await keys('Enter','l','l');
  return ev(()=>S.ed?.id||current());
 };
 const probe=()=>ev(()=>({id:S.ed?.id,cur:S.ed?.v.cur,band:S.band?.ids,active:document.activeElement.id,
   time:S.tc?.id,note:$('#note').innerText,hint:$('#bandres').innerText,keys:$('#ed [data-ea=time]').textContent}));
 for(const open of [true,false])for(const lead of [true,false])for(const space of [false,true]){
  const id=await fresh(open),name=[open?'editor':'board',lead?'Space':'direct',space?'m @':'m@'].join(' ');
  if(lead){await keys('Space');await p.waitForTimeout(335)}
  await keys('m',...(space?['Space']:[]),'Shift+Digit2');
  const state=await probe();await keys('Enter');const end=await probe();info[name]={state,end};
  ok[name]=state.band?.[0]===id&&state.active==='bandi'&&/↵/.test(state.hint)&&end.time===id;
 }
 const id=await fresh(),before=await probe();
 await keys('Space','m','Shift+Digit2','9','3','Escape');
 const after=await probe();ok.cancel=after.active==='ed-notes'&&after.id===id&&JSON.stringify(before.cur)===JSON.stringify(after.cur)&&!after.band;
 await fresh();await keys('i');await p.keyboard.type(' m @930');ok.insert=await ev(()=>S.ed?.v.m==='i'&&VN().value.includes(' m @930')&&!S.band);
 await p.goto('file:///workspace/lifeos/DeskNotes.html');
 await keys('Meta+k');await p.keyboard.type('Fictional map');await keys('Enter');
 await ev(()=>{
   window.requests=0;window.grant=false;window.syncs=0;
   FS.dir={queryPermission:async()=> 'prompt',requestPermission:async()=>{requests++;return grant?'granted':'denied'}};
   FS.perm='prompt';fsSync=async why=>{if(why==='reconnect')syncs++};bkCheck();
 });
 const bk=p.locator('#bk');
 info.notice=await bk.innerText();
 await bk.click();await p.waitForTimeout(150);
 if(await bk.isVisible()){await bk.focus();await keys('Enter');await p.waitForTimeout(100)}
 if(await bk.isVisible()){await ev(()=>window.grant=true);await bk.focus();await keys('Space');await p.waitForTimeout(150)}
 info.reconnect=await ev(()=>({requests,syncs,hidden:$('#bk').hidden,perm:FS.perm}));
 info.downloads=downloads.slice();
 ok.noUnwantedZip=!downloads.length;
 ok.reconnect=info.reconnect.requests===3&&info.reconnect.syncs===1&&info.reconnect.hidden;
 await ev(()=>{FS.dir=null;FS.perm='';localStorage.setItem(LASTB,'2001-01-01 00:00');bkCheck()});
 const start=downloads.length;
 await bk.click();
 const save=p.locator('#help [data-own=backup]');
 ok.noticeOnly=downloads.length===start && await save.isVisible();
 await save.dblclick();await p.waitForTimeout(250);ok.realBackup=downloads.length===start+1&&await bk.isHidden();
 ok.errors=!errors.length;
 return {ok,info,errors,pass:Object.values(ok).every(Boolean)};
}
