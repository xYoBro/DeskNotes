async (page,ctx)=>{
 const info={},ok={},errors=[], ev=(fn,arg)=>page.evaluate(fn,arg);
 const key=async(...keys)=>{for(const k of keys)await page.keyboard.press(k);};
 const type=t=>page.keyboard.type(t);
 const fresh=async()=>{await page.goto('file:///workspace/lifeos/DeskNotes.html?demo&now=2026-12-19T12:22');await page.waitForFunction(()=>window.__deskReady);};
 page.on('pageerror',e=>errors.push(e.message));
 const mira=()=>ev(()=>{const c=resolve('call mira');if(!c)return '';return [isoDay(c.plan),c.time,c.end].join();});
 const row=()=>ev(()=>{const id=S.rvq?.[S.rvi];return {id,idx:S.rvi,why:$('.rvw')?.textContent,count:reviewCount(),focus:document.activeElement===$('.rvcard')};});
 const state=id=>ev(id=>{const c=byId(id);return {plan:c.plan,group:group(c),seen:S.rvSeen[id],record:S.rv[id],log:S.rvLog.length,done:S.rvDone[S.day],reviews:S.m.reviews||0};},id);
 const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 for(const name of ['waiting','later','someday','inbox']){
  await fresh();
  if(name==='inbox') await ev(()=>{
   const c=mk('Inbox draft',{raw:true,place:'drawer',created:'2026-12-18 09:15',notes:'plan Fri 18 Dec 2026'});
   c.made=true;derive(c);setRef(c);S.cards.push(c);render();
  });
  await key('Meta+k');await type('Call Mira dec 28 @930 45m');await key('Enter','Space','c',']','2','l','m');await type('@1030');await key('Enter','Space','r');
  const when=await mira();
  const target=await ev(name=>{
   const choose = c=>name==='later'||name==='someday'?group(c)===name&&!c.wait&&!c.isRef:RVWHY.get(c.id)===name;
   const c=S.cards.find(choose); if(!c) return;
   if(name==='later'||name==='someday'){ S.rv[c.id]={ivl:2,ease:2.5,due:S.day,n:1}; RVWHY.set(c.id,'rv'); }
   if(name!=='waiting'||S.rvq[0]!==c.id){ S.rvq=[c.id,...S.rvq.filter(i=>i!==c.id)];S.rvi=0;renderLayer();focusSel(); }
   return {id:c.id,t:c.t};
  },name);
  if(!target){ok[name+'Exists']=false;continue;}
  const {id,t}=target,before=await row(),previous=await state(id);
  const action=await page.locator('[data-rv="keep"]').innerText();
  ok[name+'Label']=action.includes(({inbox:'file in Later',waiting:'not now',later:'next week',someday:'next month'})[name]);
  await key('j'); const after=await row(),changed=await state(id);
  await key('u');const back=await row(),restored=await state(id),msg=await ev(()=>$('#note').textContent),time=await mira();
  await key('Control+r');const forward=await row(),redone=await state(id);
  info[name]={t,before,after,back,forward,previous,changed,restored,redone,time,msg};
  ok[name+'Move']=when==='2026-12-28,630,675'&&time===when&&await mira()===when;
  ok[name+'Action']=after.id!==id && (name==='waiting'?changed.seen===0:name==='inbox'?changed.group==='later':changed.record?.due>0);
  ok[name+'Undo']=equal(back,before)&&back.focus&&equal(restored,previous)&&msg.includes(t);
  ok[name+'Redo']=equal(forward,after)&&equal(redone,changed)&&await ev(t=>$('#note').textContent.includes(t),t);
  await key('u','u');ok[name+'SecondUndo']=await mira()==='2026-12-28,570,615';
 }
 await fresh();await key('Space','r');const r=await row();await page.locator('[data-rv="keep"]').click();await key('u');ok.click=equal(r,await row());
 await fresh();await key('Space','r');await ev(()=>S.rvq=S.rvq.slice(0,1));const one=await row();await key('j','u');ok.last=equal(one,await row());await key('Control+r');ok.lastRedo=(await row()).id!==one.id;
 ok.noErrors=!errors.length;return {pass:Object.values(ok).every(Boolean),ok,info,errors};
}
