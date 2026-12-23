// Read-only access to the same local cards at narrow launch widths.
(() => {
  function makeReader(){
    const pane=document.createElement('dialog');
    pane.id='desk-reader';
    pane.setAttribute('aria-label','DeskNotes');
    pane.innerHTML='<header><button hidden>← Back</button><strong tabindex="-1" autofocus>DeskNotes</strong><button aria-label="Reader help" aria-expanded="false">?</button><button>Find</button></header>' +
      '<div hidden class="readHelp">This view is read-only. Choose a title to read it. Back returns to the list or previous note. Find searches titles and text. Widen the desktop window to edit. <button>Guidebook ↗</button></div>'+
      '<div class="readerState">Read only · widen the window to edit</div><input hidden type="search" aria-label="Find in notes" placeholder="Find in notes"><section></section>';
    const [prev,help,find,guide]=pane.querySelectorAll('button'), search=pane.querySelector('input'), body=pane.querySelector('section');
    const hint=pane.querySelector('.readHelp');
    help.onclick=()=>{hint.hidden=!hint.hidden;help.setAttribute('aria-expanded',String(!hint.hidden));};
    guide.onclick=guideOpen;
    const stack=[];
    let page=null, limit=24;
    const readable=c=>c && !c.virt && !c.occOf && !c.trail && !c.arch && c.place!=='archive';
    const row=c=>'<button data-read="'+esc(c.id)+'">'+esc(c.t)+'</button>';
    function linkedText(c){
      const titles=titleMap();
      return c.notes.split(/(\[\[[^\]\n]+\]\])/g).map((part,i)=>{
        if(i%2===0)return esc(part);
        const name=linkT(part.slice(2,-2)).toLowerCase();   // Dec 23: [[Ves|the boat]] and [[Kai#Health]] are links to Ves and Kai, as everywhere else
        const target=resolve(name,titles);
        return readable(target)&&target.id!==c.id
          ? '<button class="inlineRef" data-read="'+esc(target.id)+'">'+esc(part)+'</button>'
          : esc(part);
      }).join('');
    }
    let lastQ='', lastHits=null, lastCx=null, lastN=0; const changed=cxSet();   // Dec 23: a longer query narrows the last one's matches, so a letter typed in Find reads those, not every note again (fast at 1,000,000)
    function list(){   // the last matches hold only while the notes do: a note changed or added since is read again, and a note removed (or a list replaced) reads them all
      const q=search.value.trim().toLowerCase(), same=!!lastHits && lastCx===CXM-CXPU && S.cards.length>=lastN;
      let from=S.cards; if(q && same && lastQ && q.startsWith(lastQ)){ const have=new Set(lastHits), more=[...changed, ...S.cards.slice(lastN)].filter(c=>!have.has(c) && byId(c.id)===c && (have.add(c), true)); from=more.length ? lastHits.concat(more) : lastHits; }
      changed.clear();
      const hits=q ? from.filter(c=>readable(c) && (c.t+'\n'+c.notes).toLowerCase().includes(q)) : null; lastQ=q; lastHits=hits; lastCx=CXM-CXPU; lastN=S.cards.length;
      const cards=(hits || S.cards.filter(readable)).filter(c=>c.place!=='desk').sort(recent);
      const top=S.desk.map(byId).filter(c=>readable(c) && (!q || (c.t+'\n'+c.notes).toLowerCase().includes(q)));
      body.innerHTML=(top.length?'<div class="priority"><h2>Priority</h2>'+top.map(row).join('')+'</div>':'')+
        (cards.length?'<h2>'+(q?'Matches':'Recent')+'</h2>'+cards.slice(0,limit).map(row).join(''):'')+
        (cards.length>limit?'<button data-more>Show more</button>':'')+
        (cards.length || top.length?'':'<p>'+(q?'No matching notes':'No notes on this device')+'</p>');
    }
    function render(scroll=0){
      const c=page && byId(page.id);
      if(!readable(c)){ page=null; stack.length=0; }
      prev.hidden=!page;find.hidden=!!page;search.hidden=!!page || !search.value;
      if(page){
        const links=linksOut(c).map(x=>x.c).filter(readable);
        body.innerHTML='<h1 tabindex="-1">'+esc(c.t)+'</h1>'+

          '<article>'+linkedText(c)+'</article>'+(links.length?'<h2>Linked notes</h2>'+links.map(row).join(''):'');
      }else list();
      (body.querySelector('h1')||pane.querySelector('strong')).focus({preventScroll:true});
      pane.scrollTop=scroll;
    }
    function readCard(c){
      if(!readable(c)) return;
      if(page?.id!==c.id) stack.push({page,scroll:pane.scrollTop});
      page={id:c.id}; render();
    }
    function pop(){
      if(!stack.length) return;
      const last=stack.pop(); page=last.page; render(last.scroll);
    }
    prev.onclick=pop;
    find.onclick=()=>{search.hidden=false;search.focus();search.select();};
    search.oninput=()=>{limit=24;list();};
    body.onclick=e=>{
      if(e.target.hasAttribute('data-more')){limit+=24;list();}
      if(e.target.dataset.read) readCard(byId(e.target.dataset.read));
    };
    pane.oncancel=e=>{e.preventDefault();if(!hint.hidden){help.click();help.focus();}else if(page) pop();else {search.value="";render();}};
    pane.onclick=e=>e.stopPropagation();
    pane.onkeydown=e=>{
      e.stopPropagation();
      if(e.key==="?" && e.target!==search){ e.preventDefault(); help.click();help.focus(); }
      if(!page && e.target!==search && e.key==='f' && !e.metaKey && !e.ctrlKey && !e.altKey){
        e.preventDefault(); find.click();
      }
    };
    document.body.append(pane); pane.showModal();render();
    pane.reading=()=>page&&readable(byId(page.id))?page.id:null;
    pane.done=()=>{ const i=CXSETS.indexOf(changed); if(i>=0) CXSETS.splice(i,1); };   // the reader closed: its list of changed notes is kept no more
    if(S.ed && readable(byId(S.ed.id)))readCard(byId(S.ed.id));
    return pane;
  }
  function ready(){
    const narrow=matchMedia('(max-width:650px)');
    let pane=null, origin=null, focus=null;
    function resize(){
      if(narrow.matches){
        if(/[?&]tutor=desk\b/.test(location.search)||pane||document.querySelector('dialog[open]')||S.band||S.ask||S.cmd||S.tc||S.lp||$('#cap').classList.contains('on'))return;
        focus=document.activeElement;origin=editPoint();
        pane=makeReader();return;
      }
      if(!pane)return;
      const query=pane.querySelector('input').value, id=pane.reading();
      pane.done();pane.close();pane.remove();pane=null;
      fit();renderBar();barShow();
      if(origin&&S.ed?.id===origin.id){
        restoreEditPoint(origin);
        if(id&&id!==origin.id)traverse(id);
        return;
      }
      if(id&&!S.ed){openEditor(id,false,{spot:true});return;}
      else if(focus?.isConnected&&focus!==document.body)focus.focus({preventScroll:true});
      else $('#hand .primary')?.focus({preventScroll:true});
      if(query.trim()&&!origin)quickFindShow(query);
    }
    narrow.addEventListener('change',resize);
    const watch=new MutationObserver(()=>{if(!pane&&narrow.matches)resize()});
    for(const node of document.querySelectorAll('dialog,#cap,#ask,#band,#cmd,#ed .slip')){
      watch.observe(node,{attributes:true,attributeFilter:['open','class']});
    }
    resize();
  }
  mod('reader',{deskReady:ready});
})();
