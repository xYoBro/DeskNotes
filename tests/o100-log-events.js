async(page,ctx)=>{
 const info={},ok={},errors=[],ev=(fn,arg)=>page.evaluate(fn,arg);
 const key=async(...keys)=>{for(const k of keys)await page.keyboard.press(k);}, type=t=>page.keyboard.type(t);
 const read=()=>ev(()=>{const l=resolve('tower scene 2026-12'),b=resolve('tower scene'),x=stateVals().get(b)?.cur.get('health');
  return {v:fieldVal(b,'health'),sheet:$('.sheet-v [data-shn="Health"] b')?.textContent,source:x?.L.t,time:x?.at,line:x?.i,rows:l?.notes.split('\n').map((t,i)=>[t,l.stamps[i]])};});
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto('file:///workspace/lifeos/DeskNotes.html?demo&now=2026-12-19T12:23');
 await page.waitForFunction(()=>window.__deskReady);
 await ev(()=>{const c=mk('Tower scene',{place:'drawer',raw:true,notes:'Ivo: Keeper\nHealth:: 5/5',created:iso(simNow())});c.made=true;derive(c);setRef(c);S.cards.push(c);render();});
 await key('Space','Space');await type('Tower scene');await key('ArrowDown','Enter','Space','o');
 await type('Ivo rings the bell.');await key('Enter');await type('Health:: 4/5');await key('Enter');await type('Health:: 3/5');await key('Escape');
 info.original=await read();await key('u','u');info.undone=await read();await key('Control+r');info.redone=await read();
 await key('G','o');await type('Correction: Ivo lost only one Health.');await key('Enter');await type('Health:: 4/5');await key('Escape');info.fixed=await read();
 await page.waitForTimeout(1150);await key('Escape');info.closed=await read();
 ok.undo=info.undone.v==='5/5';ok.redo=info.original.v==='3/5'&&info.redone.v==='3/5'&&info.redone.sheet==='3/5'&&info.redone.time===info.original.time;
 ok.committed=info.fixed.v==='4/5'&&info.closed.v==='4/5'&&info.closed.line===5;
 await key('Escape','Space','Space');await type('Tower scene 2026-12');await key('ArrowDown','Enter');
 ok.source=await ev(()=>$('.sheet-v [data-shn="Health"]')?.title.includes(stateVals().get(resolve('tower scene')).cur.get('health').at));
 await key('g','g','j','j','j','f','4','r','2');info.edit=await read();
 ok.editKeepsTime=info.edit.rows[2][1]===info.original.rows[2][1] && info.edit.v==='4/5';
 await key('u');ok.undoEdit=(await read()).rows[2][0]==='Health:: 4/5';
 await key('Escape');
 // Restore the actual corrected export in a new browser store with no Tower cards.
 await key('Escape','Escape');await type(':backup');
 const [dl]=await Promise.all([page.waitForEvent('download',{timeout:5000}),key('Enter')]);
 const fresh=await ctx.browser().newContext({offline:true});
 try{
  const other=await fresh.newPage();other.on('pageerror',e=>errors.push(e.message));
  await other.goto('file:///workspace/lifeos/DeskNotes.html?demo&now=2026-12-19T12:31');await other.waitForFunction(()=>window.__deskReady);
  ok.clean=await other.evaluate(()=>!resolve('tower scene'));
  await other.keyboard.press('?');await other.keyboard.press('4');
  await other.locator('#ownfile').setInputFiles({name:'tower.zip',mimeType:'application/zip',buffer:require('fs').readFileSync(await dl.path())});
  await other.waitForFunction(()=>!!resolve('tower scene'),null,{timeout:5000});await other.keyboard.press('Escape');
  await other.keyboard.press('Space');await other.keyboard.press('Space');await other.keyboard.type('Tower scene 2026-12');
  await other.keyboard.press('ArrowDown');await other.keyboard.press('Enter');
  info.restore=await other.evaluate(()=>{const b=resolve('tower scene'),x=stateVals().get(b)?.cur.get('health');
   return [fieldVal(b,'health'),$('.sheet-v [data-shn="Health"] b')?.textContent,x?.i,x?.at];});
  ok.restore=info.restore.join()===['4/5','4/5',5,info.fixed.time].join();
 }finally{await fresh.close();}
 info.sources=await ev(()=>{
   const make=(t,notes,stamps,logBy)=>{
    const c=mk(t,{raw:true,place:'drawer',created:'2026-12-19 08:00',notes});c.stamps=stamps;c.logBy=logBy;c.made=true;derive(c);setRef(c);S.cards.push(c);return c;
   };
   const a='2026-12-19 11:00:00',b='2026-12-19 11:00:01';
   const band=make('Mixed','- [[Entry]]\nHealth:: 5/5',[null,a]);
   const member=make('Entry','Health:: 2/5',[b]);
   const log=make('Mixed 2026-12','[[Mixed]]\nHealth:: 1/5\nHealth:: 3/5\nHealth:: 4/5',[null,a,a,'2026-12-18 09:00:00'],'desk-A');
   const check=()=>{CXF++;CXM++;CXT++;stateSyncAll();const x=stateVals().get(band)?.cur.get('health');return [fieldVal(band,'health'),x?.L.t,x?.i,sheetOf(band)?.notes[0].groups[0].f[0].set?.L.t];};
   const result=[check()];member.stamps=[a];result.push(check());
   const second=make('Mixed second log','[[Mixed]]\nHealth:: 5/5',[null,a],'desk-B');
   second.uid='zz-last';result.push(check());S.cards.reverse();result.push(check());return result;
 });
 const [member,tie,other,reverse]=info.sources;
 ok.member=member.join()==='2/5,Entry,0,Entry';
 ok.backdateAndTie=tie.join()==='3/5,Mixed 2026-12,2,Mixed 2026-12';
 ok.deterministic=other.join()===reverse.join()&&other[0]==='5/5';
 ok.noErrors=!errors.length;return {pass:Object.values(ok).every(Boolean),ok,info,errors};
}
