// o112 (Dec 20, the owner): every key in help has one owner, helpKey.
// An arrow never leaves the tab you are reading; j k scroll the reading from the tab row and from a button in the text;
// ↑ ↓ walk the start page's answers; a board key pressed in help never acts on the board. Runs in Chrome (node tests/run.js
// tests/o112-help-keys.js chromium); in a stand-in DOM with no layout it gives the help card the sizes a 1512 px window has.
async p=>{
 const ok={},errors=[],info={},ev=(f,a)=>p.evaluate(f,a),press=async(...ks)=>{for(const k of ks)await p.keyboard.press(k)};
 p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{ if(!/jsdom/i.test(navigator.userAgent))return;
  const shown=el=>{for(let x=el;x&&x.nodeType===1;x=x.parentElement){if(x.hidden||getComputedStyle(x).display==='none')return false;if(x.tagName==='DIALOG'&&!x.open&&!x.classList.contains('on'))return false;}return true;};
  const inHelp=el=>!!el.closest&&!!el.closest('#help');
  const gcr=Element.prototype.getClientRects;Element.prototype.getClientRects=function(){return inHelp(this)?(shown(this)?[{top:0,left:0,width:100,height:20,bottom:20,right:100}]:[]):gcr.call(this);};
  const d=(name,f)=>{const o=Object.getOwnPropertyDescriptor(Element.prototype,name)||Object.getOwnPropertyDescriptor(HTMLElement.prototype,name);Object.defineProperty(HTMLElement.prototype,name,{configurable:true,get(){const v=inHelp(this)&&shown(this)?f(this):null;return v==null?o.get.call(this):v;},set:o.set?function(v){o.set.call(this,v)}:undefined});};
  d('clientWidth',el=>el.matches('.topicIndex,.reading')?300:null);d('clientHeight',el=>el.matches('.reading')?400:el.id==='help'?800:null);d('scrollHeight',el=>el.matches('.reading')?2400:null);
  const st=new WeakMap();Object.defineProperty(HTMLElement.prototype,'scrollTop',{configurable:true,get(){return st.get(this)||0},set(v){const max=this.matches?.('.reading')?2000:this.id==='help'?0:0;st.set(this,Math.max(0,Math.min(max,+v||0)))}});
  const D=window.HTMLDialogElement&&HTMLDialogElement.prototype;if(D&&!D.close){D.showModal=D.show=function(){this.setAttribute('open','')};D.close=function(){if(!this.hasAttribute('open'))return;this.removeAttribute('open');this.dispatchEvent(new Event('close'))};Object.defineProperty(D,'open',{configurable:true,get(){return this.hasAttribute('open')},set(v){v?this.setAttribute('open',''):this.removeAttribute('open')}});}
  Element.prototype.scrollIntoView=Element.prototype.scrollIntoView||function(){};
 });
 await p.goto('file:///workspace/lifeos/DeskNotes.html?demo&now=2026-12-19T09:00');await p.waitForTimeout(300);
 const st=()=>ev(()=>{const a=document.activeElement,pn=document.querySelectorAll('#help .hp-panel')[S.helpTab],r=pn&&pn.querySelector('.reading');
  return {tab:S.helpTab,on:$('#help').classList.contains('on'),topic:pn&&pn.querySelector('select')?.selectedIndex,top:r?r.scrollTop:null,max:r?r.scrollHeight-r.clientHeight:null,
   at:a===r?'reading':a&&a.closest('.topicIndex')?'index':a&&a.closest('#help .ht')?'tabs':a&&a.closest('#helpResults')?'result':a&&a.id||a&&a.tagName}});
 const before=await ev(()=>({done:S.cards.filter(c=>c.place==='archive').length,mode:S.mode,sel:S.sel,undo:S.undo.length}));
 await press('?','2');let s=await st();ok.opensOnTopics=s.tab===1&&s.at==='index'&&s.topic===0;
 await press('j');s=await st();ok.jPicksTopic=s.topic===1&&s.at==='index';
 await press('ArrowLeft');s=await st();ok.leftOnTopicsStays=s.tab===1&&s.at==='index';info.left=s;
 await press('ArrowRight');s=await st();ok.rightReads=s.tab===1&&s.at==='reading';
 await press('ArrowRight');s=await st();ok.rightInReadingStays=s.tab===1&&s.at==='reading';info.right=s;
 await press('j','j');s=await st();ok.jScrolls=s.top===96&&s.tab===1;
 await press('G');s=await st();ok.GEnd=s.max>100&&Math.abs(s.top-s.max)<2;await press('g');s=await st();ok.gTop=s.top===0;
 await press('ArrowLeft');s=await st();ok.leftBack=s.at==='index'&&s.topic===1;
 await ev(()=>document.querySelector('#help .ht [data-ht="1"]').focus());await press('j');s=await st();ok.jFromTabRow=s.at==='reading'&&s.top===48&&s.tab===1;info.tabrow=s;
 await ev(()=>document.querySelector('#help .ht [data-ht="1"]').focus());await press('ArrowRight');s=await st();ok.arrowOnTabRowSwitches=s.tab===2;
 await press('l');s=await st();ok.lNext=s.tab===3;await press('h','h');s=await st();ok.hBack=s.tab===1;
 await press('2','j','j');s=await st();const t2=s.topic;await press('3','2');s=await st();ok.tabKeepsTopic=s.tab===1&&s.topic===t2&&t2>0;info.kept=[t2,s];   // Dec 21: coming back to a tab keeps its topic
 await press('Escape','?','2');s=await st();ok.newHelpStartsFresh=s.topic===0;
 await press('4');const inner=await ev(()=>{const b=document.querySelector('#help .hp-panel:not([hidden]) .reading button');if(b)b.focus();return !!b;});
 if(inner){await press('ArrowRight');s=await st();ok.arrowOnButtonInTextStays=s.tab===3;info.inner=s;await press('j');s=await st();ok.jFromButtonInText=s.at==='reading'&&s.top===Math.min(48,s.max);}
 await press('x','d','d','u','Space','2');
 ok.boardUntouched=await ev(b=>S.cards.filter(c=>c.place==='archive').length===b.done&&S.mode===b.mode&&S.undo.length===b.undo&&!S.pk.p&&!S.pk.n,before);
 await press('Escape');s=await st();ok.escCloses=!s.on;
 await press('?');await p.keyboard.type('time');s=await st();ok.typed=await ev(()=>$('#helpQuery').value==='time');
 const n=await ev(()=>$('#helpResults').querySelectorAll(':scope>article,:scope>button').length);info.results=n;
 await press('ArrowDown');s=await st();ok.downToResult=s.at==='result';
 if(n>1){await press('ArrowDown');ok.downNext=await ev(()=>document.activeElement===$('#helpResults').querySelectorAll(':scope>article,:scope>button')[1]);await press('k');}
 await press('ArrowUp');ok.upToQuery=await ev(()=>document.activeElement.id==='helpQuery');
 await press('j');ok.jTypes=await ev(()=>$('#helpQuery').value==='timej');
 await press('Escape');ok.closed=await ev(()=>!$('#help').classList.contains('on'));
 const pass=Object.values(ok).every(Boolean)&&!errors.length;return {pass,ok,info,errors:errors.slice(0,5)};
}
