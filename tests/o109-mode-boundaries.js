async p=>{
 const ok={},errors=[],info={},ev=(f,a)=>p.evaluate(f,a);
 p.on('pageerror',e=>errors.push(e.message));
 const press=async(...keys)=>{for(const k of keys)await p.keyboard.press(k)};
 const fresh=async()=>{
  await p.goto('file:///workspace/lifeos/DeskNotes.html?demo&now=2026-12-19T09:00');
  await press('Enter');
  return ev(()=>S.ed.id);
 };
 for(const [k,check] of Object.entries({
  p:id=>S.ed?.id===id&&S.pins.includes(id),
  c:()=>S.mode==='week'&&!S.ed,s:()=>!!S.syncp&&!S.ed,
  r:()=>S.mode==='review'||!!S.offer||$('#note').innerText.includes('Nothing to review'),
  o:()=>!!S.ed&&isLog(byId(S.ed.id))&&S.ed.v.m==='i',
  '9':()=>document.activeElement.id==='stream',
  Space:()=>S.mode==='drawer'&&!!S.find,
  'Shift+Slash':()=>$('#help').classList.contains('on')
 })){
  const id=await fresh();await press('Space',k);ok['open Space '+k]=await ev(check,id);
 }
 await fresh(); await press('Space','m','Shift+Digit2','9');
 await press('Meta+k');await p.keyboard.type('Fictional interruption');await press('Enter');
 ok.captureBack=await ev(()=>document.activeElement.id==='bandi'&&$('#bandi').value==='@9');
 await press('Escape');ok.cancel=await ev(()=>!!S.ed&&!S.band&&!S.tc&&document.activeElement.id==='ed-notes');
 await press('m','Escape');ok.prefix=await ev(()=>!!S.ed&&!S.ed.v.pk&&!$('#wk').classList.contains('on'));
 await press('Space','m','Escape');ok.prefixSpace=await ev(()=>!!S.ed&&!S.ed.v.pk&&!$('#wk').classList.contains('on'));
 await press('Escape','3','K','Escape');ok.peekCount=await ev(()=>!S.peek&&!S.pk.n);
 await fresh();await press('Space');await p.waitForTimeout(360);
 ok.timeHint=await ev(()=>/m@.*↵/.test($('#ed [data-ea=time]').textContent));
 await p.locator('#ed [data-ea=time]').click();
 ok.mouseTime=await ev(()=>!!S.tc&&!S.ed&&!S.pk.p&&!$('#wk').classList.contains('on'));
 await press('Escape');ok.clear=await ev(()=>!S.tc&&!S.band&&!S.pk.p);
 const actions=[
  ['l X','lpha beta'],['l C Z Escape','aZ'],['s Z Escape','Zlpha beta'],['S Z Escape','Z'],
  ['c i w Z Escape','Z beta'],['y y j P','alpha beta','alpha beta'],['d 2 j','fourth'],
  ['O Z Escape','Z','alpha beta'],['A Z Escape','alpha betaZ'],['I Z Escape','Zalpha beta'],
  ['x u Control+r','lpha beta'],['x .','pha beta']
 ];
 for(const [keys,first,second] of actions){
   await ev(()=>{const c=byId(S.desk[0]);setNotes(c,'alpha beta\nsecond\nthird\nfourth');derive(c);openEditor(c.id);vplace({l:1,c:0},'n')});
   await press(...keys.split(' '));const result=await ev(()=>vbuf().slice(1,3));
   ok[keys]=result[0]===first&&(!second||second===result[1]);if(!ok[keys])info[keys]=result;
   await press('Escape');
 }
 await fresh();await press('/');await p.keyboard.type('the');await press('Enter');
 const pos=()=>ev(()=>JSON.stringify(S.ed.v.cur));const before=await pos();await press('n');const next=await pos();await press('N');ok.search=before!==next&&before===await pos();
 await fresh();await press('Space','m','Shift+Digit2','Enter');
 const span=()=>ev(()=>S.tc?.s);const initial=await span();
 await press('j');ok.later=await span()===initial+15;await press('k');ok.earlier=await span()===initial;
 await press('l','h');ok.both=await span()===initial;
 await press('9','3','0','Space','4','5','m');ok.phrase=await ev(()=>S.tc?.s===570&&S.tc.e===615);
 await press('Enter');ok.set=await ev(()=>!S.tc&&S.cards.some(c=>c.time===570&&c.end===615));
 await fresh();
 ok.release=await ev(()=>{closeEditor(true);return !$('#ed').contains(document.activeElement)});
 await press('Enter');ok.immediateReturn=await ev(()=>!!S.ed&&document.activeElement.id==='ed-notes');
 ok.errors=!errors.length;
 return {ok,errors,info,pass:Object.values(ok).every(Boolean)};
}
