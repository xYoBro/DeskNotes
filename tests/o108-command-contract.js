async (p,ctx)=>{
 // Use the running build's advertised commands. A new label without an
 // observable effect fails the contract. Fake files, offline clipboard only.
 const ok={},info={},errors=[],dl=[],pickers=[];
 const ev=(f,a)=>p.evaluate(f,a), key=async(...ks)=>{for(const k of ks)await p.keyboard.press(k)},type=t=>p.keyboard.type(t);
 p.on('pageerror',e=>errors.push(e.message));p.on('download',d=>dl.push(d.suggestedFilename()));p.on('filechooser',async f=>{pickers.push(true);await f.setFiles([])});
 const fresh=async(open=false)=>{
  await p.goto('file:///workspace/lifeos/DeskNotes.html?demo&now=2026-12-19T09:00');
  await ev(()=>{window.clip='';navigator.clipboard.writeText=async t=>window.clip=t;});
  if(open)await key('Enter');
  return ev(()=>S.ed?.id||current());
 };
 await fresh();
 info.map=await ev(()=>KEYMAP.map(r=>r.k));
 ok.handlers=await ev(()=>KEYMAP.filter(r=>r.c).every(r=>typeof r.run==='function'));
 for(const s of info.map.filter(x=>x.startsWith(':')&&x.length>1)){
   const id=await fresh(), count=dl.length, tabs=ctx.pages().length;
   if(s===':links')await ev(id=>{const c=byId(id); setNotes(c,c.notes+'\n[['+byId(S.desk[1]).t+']]');derive(c)},id);
   await type(s);
   const cmd=await ev(()=>S.cmd?.L[S.cmd.i]?.c);
   await key('Enter');await p.waitForTimeout(95);
   const a=await ev(id=>({mode:S.mode,here:here(),ask:S.ask?.kind,cmd:S.cmd&&$('#cmdi').value,kept:byId(id).isRef,
     note:$('#note').textContent,sheet:$('#one-sheet')?.open,one:$('#one-heading')?.innerText,picked:$('#one-sheet header')?.innerText,
     copy:!!window.clip,tutor:typeof TW==='object'&&TW?TW.page:null}),id);
   const checks={':attach':pickers.length===1,':keep':a.kept,':links':a.mode==='links',':archive':a.here==='archive',
     ':tossed':a.here==='drawer'||/tossed/i.test(a.note),':backup':dl.length===count+1&&dl.at(-1).startsWith('desknotes-all-'),
     ':sendall':dl.length===count+1&&dl.at(-1).startsWith('desknotes-desk-'),':name':a.cmd==='name ',
     ':guide':ctx.pages().length>tabs,':ai':a.copy,':paste':a.ask==='take',':template':a.ask==='tpl',
     ':one':a.sheet&&!!a.one,':tutor':a.tutor==='menu',':refresher':a.tutor==='',':pick':a.sheet&&a.picked.includes('Your task')};
   ok[s]=!!checks[s]&&cmd===s.slice(1); if(!ok[s])info[s]={a,cmd};
 }
 const probes=[
  ['@930 45m',c=>c.time===570&&c.end===615],['due fri',c=>c.due===6],['wait Dana',c=>c.wait?.on==='Dana'],
  ['fri',c=>c.plan===6],['+3',c=>c.plan===3],['dec 20',c=>c.plan===1],['#home',c=>c.notes.includes('#home')],
  ['today',c=>c.plan===0&&c.place==='drawer'],['later',c=>c.g==='later'],['someday',c=>c.someday],['kept',c=>c.isRef],
  ['[[Bug Hunt]]',c=>c.banded],['bug',c=>c.banded]
 ];
 for(const [phrase,verify] of probes){
   const id=await fresh(true);
   if(phrase.includes('ug'))await ev(()=>{const b=mk('Bug Hunt',{notes:'[[North gate]]',created:iso(simNow())});b.made=true;S.cards.push(b);derive(b);});
   await key('Space','m');await type(phrase);await key('Enter');
   const c=await ev(id=>{const c=byId(id);return {time:c.time,end:c.end,due:c.due,wait:c.wait,plan:c.plan,place:c.place,g:group(c),isRef:c.isRef,
    notes:c.notes,someday:c.someday,banded:resolve('bug hunt')?.notes.includes('[['+c.t+']]'),msg:$('#note').innerText}},id);
   ok['m '+phrase]=!!verify(c);if(!verify(c))info[phrase]=c;
 }
 for(const n of [0,1,2,3,4,5,6,7,8]){
  const id=await fresh(true);await key('Space','m',String(n));
  ok['digit'+n]=await ev(({id,n})=>{const c=byId(id);return !S.ed && (n===0?c.place==='desk':n===8?c.isRef:group(c)===PLACE_KEYS[n])},{id,n});
 }
 await fresh(true);await key('Space','Shift+Slash');ok.help=await ev(()=>$('#help').classList.contains('on'));
 await fresh();await key('Space','1');
 const pins=await ev(()=>{S.pins=[];return S.cards.filter(c=>c.place!=='archive'&&!c.virt&&!c.occOf&&!c.logBy).slice(0,4).map(c=>c.id)});

 for(let i=1;i<=4;i++){
  const id=pins[i-1];await ev(id=>{S.sel=id;S.zone='pal';render();focusSel()},id);await key('Space','p');await key("'",String(i));
  ok['pin'+i]=!!id&&await ev(({i,id})=>S.ed?.id===id&&S.pins[i-1]===id,{i,id});await key('Escape','j');
 }
 const corrected=await fresh(true);await key('m','Shift+Digit2');await type('93');await key('Enter');
 ok.invalid=await ev(()=>S.ed&&S.band?.mw&&document.activeElement.id==='bandi'&&$('#bandi').value==='@93');
 await key('0','Enter');ok.correct=await ev(id=>!S.ed&&!S.band&&byId(id)?.time===570,corrected);
 ok.noErrors=!errors.length;
 return {pass:Object.values(ok).every(Boolean),ok,errors,info};
}
