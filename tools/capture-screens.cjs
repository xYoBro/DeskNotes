// Run after building DeskNotes.html. Only a fresh offline demo may supply pictures.
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
const routes={
 priority:[],today:['Space','1'],lookup:['f','library'],compare:['Enter','Sources'],
 find:['Space','Space'],capture:['Meta+k','Check the library hours'],send:['m','f','r','i'],
 card:['Enter'],band:['Starfall'],week:['Space','c'],review:['Space','r'],
 stream:['Space','9'],time:['m','@','Enter'],sync:['Space','s']
};
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
  const p=await b.newPage({offline:true,viewport:{width:1100,height:720}});
  p.setDefaultTimeout(5000);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  fs.mkdirSync('evidence/screens',{recursive:true});
  for(const [id,keys] of Object.entries(routes)){
   const url=require('node:url').pathToFileURL(process.cwd()+'/DeskNotes.html');
   url.search='demo&now=2026-12-19T11:18&screen='+id;
   await p.goto(url.href);
   await p.waitForFunction(()=>window.__deskReady);
   assert(await p.evaluate(()=>!MINE && !document.getElementById('bk').hidden));
   for(const key of keys){
    if(key==='Starfall')await p.evaluate(()=>{
     const c=mk('Starfall',{place:'drawer',raw:true,notes:'next: Repair the mast\n- [[Write a short project outline]]'});
     c.made=true;derive(c);S.cards.push(c);render();openEditor(c.id);
    });
    else if(key==='Sources'){
     await p.click('#sourceToggle');
     await p.keyboard.type('library renewal');
     await p.keyboard.press('Enter');
     await p.waitForSelector('#deskSources section');
    }else if(key.includes(' ')||key==='library')await p.keyboard.type(key);
    else await p.keyboard.press(key);
   }
   await p.evaluate(()=>document.fonts.ready);
   await p.waitForTimeout(550);
   assert.deepEqual(errors,[]);
   await p.screenshot({path:'evidence/screens/'+id+'.jpg',quality:90});
  }
  if(process.argv.includes('--write')){
   const screens=await p.evaluate(()=>screensAll().map(x=>[x.id,screenHTML(x,false)]));
   screens.splice(2,0,
    ['lookup','Find all notes','Press <kbd>f</kbd> on the board or <kbd>ctrl+f</kbd> in a note. Select a result to preview it. <kbd>Esc</kbd> returns to your edit. After opening a result, use <kbd>ctrl+o</kbd> to return.'],
    ['compare','Compare sources','Choose Sources in an open note. Search beside your draft and press <kbd>Enter</kbd> to keep a passage. Check the selection before inserting links.']);
   assert.deepEqual(screens.map(s=>s[0]).sort(),Object.keys(routes).sort());
   const html=screens.map(([id,markup,body])=>{
    const img='<img width="1100" height="720" alt="" data-picture="'+id+'" src="data:image/jpeg;base64,'+fs.readFileSync('evidence/screens/'+id+'.jpg').toString('base64')+'">';
    if(body)return '<section class="scr" data-scr="'+id+'"><div class="s-plate">'+img.replace('alt=""','alt="'+markup+'"')+'</div><div class="s-notes"><h3>'+markup+'</h3><p>'+body+'</p></div></section>';
    return markup.replace(/<img [^>]+>/,img.replace('alt=""','alt="'+markup.match(/<h3>([^<]+)/)[1].trim()+'"'));
   }).join('\n');
   const file='docs/guidebook.html',guide=fs.readFileSync(file,'utf8');
   const start=guide.indexOf('<section class="scr" data-scr='),end=guide.indexOf('\n</div>\n<div class="cols">',start);
   assert(start>0&&end>start&&end<guide.indexOf('<h3>Places</h3>',start));
   const zoom=await p.evaluate(()=>enableScreenZoom.toString());
   const code='<script id="screenZoom">'+zoom+'\ndocument.querySelectorAll("img[data-picture]").forEach(enableScreenZoom);</script>';
   fs.writeFileSync(file,(guide.slice(0,start)+html+guide.slice(end)).replace(/<script id="screenZoom">[\s\S]*?<\/script>/,()=>code));
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
