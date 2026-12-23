// o116 (Dec 20, the owner): in the guidebook, j k scroll,
// CTRL-D CTRL-U scroll half a window, g G go to the top and the end, and h l still turn pages. Typing in Find still types.
async p=>{
 const ok={},errors=[],ev=(f,a)=>p.evaluate(f,a),press=async(...ks)=>{for(const k of ks)await p.keyboard.press(k)};
 p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{ window.__sc=[]; const sb=window.scrollBy.bind(window), st=window.scrollTo.bind(window);
  window.scrollBy=(x,y)=>{window.__sc.push(['by',typeof x==='object'?x.top:y]);try{sb(x,y)}catch(_){}};
  window.scrollTo=(x,y)=>{window.__sc.push(['to',typeof x==='object'?x.top:y]);try{st(x,y)}catch(_){}}; });
 await p.goto('file:///workspace/lifeos/docs/guidebook.html#s1');await p.waitForTimeout(200);
 const last=()=>ev(()=>window.__sc.at(-1)), page=()=>ev(()=>document.querySelector('.spread.on').id);
 await ev(()=>{window.__sc=[]});
 await press('j');ok.jDown=(await last())?.[1]>0;
 await press('k');ok.kUp=(await last())?.[1]<0;
 await press('Control+d');ok.ctrlD=(await last())?.[1]>0;
 await press('Control+u');ok.ctrlU=(await last())?.[1]<0;
 await press('G');{const l=await last(),h=await ev(()=>document.documentElement.scrollHeight);ok.GEnd=l?.[0]==='to'&&l[1]===h;}   // the page's full height (0 in a stand-in DOM with no layout)
 await press('g');ok.gTop=JSON.stringify(await last())==='["to",0]';
 const a=await page();await press('l');const b=await page();ok.lTurns=a!==b;await press('h');ok.hBack=(await page())===a;
 await press('/');await p.keyboard.type('jk');ok.findTypes=await ev(()=>document.getElementById('q').value==='jk');
 const pass=Object.values(ok).every(Boolean)&&!errors.length;return {pass,ok,errors:errors.slice(0,5)};
}
