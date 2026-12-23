// Selective copies never call syncMake, share peer inventories or change sync state.
const deskCopy = (()=>{
 const manifest='desknotes-copy.json', max=4*1024*1024, limit=500;
 const encoder=new TextEncoder(), decode=b=>new TextDecoder('utf-8',{fatal:true}).decode(b);
 const bytes=t=>encoder.encode(t), valid=x=>{if(!x)throw Error('Invalid copy')};
 const hash=async t=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes(t))),v=>v.toString(16).padStart(2,'0')).join('');
 const key=t=>t.normalize('NFC').trim().toLowerCase();
 const simple=t=> !/[\p{Cf}\p{Cc}\p{Cs}\u2028\u2029<>\\[\]@\/]|(?:www\.|[\p{L}\d-]+\.[\p{L}]{2,}\b|[a-z]+:\/\/)/iu.test(t);
 const titleOK=t=>t&&t===t.trim()&&t.length<=180&&simple(t)&&!/[|#]/.test(t);
 const web=t=>{
  if(!/^https:\/\//i.test(t))return false;
  try{const u=new URL(t);return u.protocol==='https:'&&!u.username&&!u.password&&!!u.hostname&&t.length<2048&&!/[\s<>()\[\]\\\p{Cf}]/u.test(t)}catch{return false}
 };
 const wiki=/\[\[([^\[\]\n]+)\]\]/g;
 function classify(line){
  if(/^\s*why: linked from /i.test(line))return {type:'held'};
  const m=line.match(/^!?\[[^\]]*\]\(([^)]*)\)$/);
  if(web(line))return {type:'url',text:line};
  if(m&&web(m[1]))return {type:'url',text:m[1]};
  if(m||/files\/|file:\/|[a-z]:\\|\/Users\/|\/home\//i.test(line))return {type:'file'};
  if(!simple(line.replace(wiki,''))||/!\[|<!--|^\s*(?:---|~~~)|\b(?:mailto|data|javascript):/i.test(line))return {type:'held'};
  return {type:'text',text:line}
 }
 function validateNotes(notes){
  valid(notes.length&&notes.length<=limit);
  const titles=new Set(notes.map(c=>key(c.t)));
  valid(titles.size===notes.length);
  for(const c of notes){
   valid(titleOK(c.t)&&typeof c.notes==='string');
   for(const line of c.notes.split('\n')){
    if(web(line))continue;
    valid(classify(line).type==='text');
    for(const [,target] of line.matchAll(wiki))valid(titleOK(target)&&titles.has(key(target)));
   }
  }
 }
 const filename=i=>'note-'+String(i+1).padStart(3,'0')+'.md';
 const body=c=>'# '+c.t+'\n\n'+c.notes;
 async function pack(notes){
  validateNotes(notes);
  const files=notes.map((c,i)=>({name:filename(i),text:body(c)}));
  valid(files.reduce((n,f)=>n+bytes(f.text).length,0)<=max);
  const digests=await Promise.all(files.map(f=>hash(f.text)));
  const zip=zipMake([{name:manifest,text:JSON.stringify({format:'DeskNotes copy 1',digests})},...files],new Date(2000,0,1));
  valid(zip.size<=max);return zip
 }
 function recognizes(buf){
  return new TextDecoder().decode(new Uint8Array(buf,0,Math.min(buf.byteLength,64))).includes(manifest)
 }
 // This format accepts only the deterministic stored ZIP emitted above. No extraction to disk.
 async function unpack(file){
  valid(file.size<=max&&file.size>60);
  const buf=await file.arrayBuffer(),v=new DataView(buf),raw=new Uint8Array(buf);
  let pos=0;
  function entry(name){
   valid(v.getUint32(pos,true)===0x04034b50&&v.getUint16(pos+8,true)===0);
   const len=v.getUint32(pos+18,true),start=pos+30+name.length;
   valid(start+len<=raw.length&&decode(raw.subarray(pos+30,start))===name);
   pos=start+len;return decode(raw.subarray(start,pos))
  }
  const header=entry(manifest);valid(header.length<40000);
  const {digests}=JSON.parse(header);valid(Array.isArray(digests)&&digests.length<=limit);
  const notes=digests.map((_,i)=>{
   const text=entry(filename(i)),end=text.indexOf('\n\n');valid(end>2&&text.startsWith('# '));
   return {t:text.slice(2,end),notes:text.slice(end+2)}
  });
  const exact=new Uint8Array(await (await pack(notes)).arrayBuffer());
  valid(exact.length===raw.length&&exact.every((n,i)=>n===raw[i]));
  return notes
 }
 const el=(tag,text='',cls='')=>{const n=document.createElement(tag);n.className=cls;n.textContent=text;return n};
 const btn=(text,fn,cls='')=>{const b=el('button',text,cls);b.type='button';b.onclick=fn;return b};
 const dlg=el('dialog');dlg.id='copyDesk';dlg.setAttribute('aria-labelledby','copyTitle');document.body.append(dlg);
 let selected,focus,query,step,box,list,pane,foot,status,session=0,locked=false,incoming;
 const message=text=>{status.textContent=text};
 const live=()=>liveCards().filter(c=>!c.trail&&!c.cal&&c.place!=='archive');
 const stamp=c=>JSON.stringify([c.uid,c.t,c.notes]);
 function view(title,sub){
  dlg.replaceChildren();
  const h=el('header'),heading=el('h2',title);heading.id='copyTitle';
  h.append(heading,btn('Close',()=>dlg.close()));
  box=el('div','','copySummary');box.append(el('strong',sub));
  list=el('aside');pane=el('section');pane.tabIndex=0;
  const grid=el('div','','copyGrid');grid.append(list,pane);
  foot=el('footer');status=el('div','','copyStatus');status.setAttribute('role','status');
  dlg.append(h,box,grid,foot,status);
  if(!dlg.open)dlg.showModal()
 }
 function open(receive=false){
  if(locked||dlg.open)return;
  if(S.ed){note('Close the note before transferring copies');return}
  syncClose();session++;selected=new Map();query='';focus=null;
  if(receive){
   step='file';view('Review a copy','Choose a DeskNotes .dncopy.zip file.');
   const input=el('input');input.type='file';input.accept='.zip';input.setAttribute('aria-label','Choose a DeskNotes copy ZIP');input.onchange=()=>{if(input.files.length)read(input.files[0])};
   list.append(input);pane.append(el('p','You can compare notes before importing. Checksums detect corruption. Verify the sender separately.'));input.focus()
  }else pick()
 }
 function choose(c,on){
  if(!on){selected.delete(c.uid);return}
  if(selected.has(c.uid)||!titleOK(c.t)||selected.size>=limit)return;
  selected.set(c.uid,{uid:c.uid,t:c.t,snapshot:stamp(c),lines:c.notes.split('\n').map(s=>{
   const part=classify(s);return {...part,original:s,on:part.type==='text'}
  })})
 }
 function stale(){
  const by=new Map(live().map(c=>[c.uid,stamp(c)]));
  return [...selected.values()].some(s=>by.get(s.uid)!==s.snapshot)
 }
 function stopChanged(){
  selected.clear();pick();message('A selected note changed. Selection cleared. Review again.')
 }
 function output(){
  const titles=new Set([...selected.values()].map(c=>key(c.t)));
  const counts={file:0,url:0,ref:0,held:0,included:0},notes=[];
  for(const s of selected.values()){
   const lines=[];
   for(const l of s.lines){
    if(!l.on){counts[l.type==='text'?'held':l.type]++;continue}
    if(l.type==='url')counts.included++;
    lines.push(l.text.replace(wiki,(whole,t)=>{
     if(titleOK(t)&&titles.has(key(t)))return whole;
     counts.ref++;return ''
    }))
   }
   notes.push({t:s.t,notes:lines.join('\n')})
  }
  return {notes,counts}
 }
 function labelled(text,on,change,disabled=false){
  const label=el('label'),x=el('input');x.type='checkbox';x.checked=on;x.disabled=disabled;x.onchange=()=>change(x.checked);
  label.append(x,el('span',text));return label
 }
 function pick(){
  step='pick';view('Prepare a copy','Choose notes. Review each title and remove any private prose.');
  const q=el('input'),results=el('div','','copyRows'),batch=el('div');
  q.type='search';q.placeholder='Search notes or #tag';q.setAttribute('aria-label','Search notes');q.value=query;
  list.append(q,batch,results);
  const next=btn('Review copy →',review,'main');
  const count=el('strong');foot.append(count,next);
  function update(){count.textContent=selected.size+' selected';next.disabled=!selected.size}
  function edit(c){
   focus=c.uid;pane.replaceChildren(el('h3',c.t));
   for(const item of results.children)item.classList.toggle('current',item.dataset.uid===focus);
   const s=selected.get(focus);
   if(!s){pane.append(el('pre',c.notes),el('p',titleOK(c.t)?'Check the title to include this note.':'This title contains unsupported syntax. It stays here.'));return}
   pane.append(el('small','Uncheck private lines. Review external addresses on the next screen.'));
   for(const l of s.lines){
    if(!l.original)continue;
    if(l.type==='text')pane.append(labelled(l.original,l.on,on=>l.on=on));
    else pane.append(el('p',(l.type==='url'?'Review link · ':'Stays here · ')+l.original,'muted'))
   }
  }
  function draw(){
   query=q.value;const needle=key(query),matches=live().filter(c=>!needle||key(c.t+' '+c.notes).includes(needle));
   results.replaceChildren();batch.replaceChildren();pane.replaceChildren();
   // A generated stub can inherit the source tag. Never bulk-select it.
   const eligible=matches.filter(c=>titleOK(c.t)&&!/^\s*why: linked from /im.test(c.notes));
   if(needle&&eligible.length&&eligible.length<=limit){
    const all=eligible.every(c=>selected.has(c.uid));
    batch.append(btn((all?'Clear ':'Select ')+eligible.length+' matches',()=>{
     if(!all&&new Set([...selected.keys(),...eligible.map(c=>c.uid)]).size>limit)return message('Narrow the selection to 500 notes.');
     for(const c of eligible)choose(c,!all);draw();batch.querySelector('button')?.focus()
    }))
    if(eligible.length<matches.length)batch.append(el('small',' '+(matches.length-eligible.length)+' left out of bulk selection'));
   }else batch.append(el('small',matches.length+' results · up to 500 per copy'));
   for(const c of matches){
    const row=el('div','','copyRow');row.dataset.uid=c.uid;
    const x=el('input');x.type='checkbox';x.checked=selected.has(c.uid);x.disabled=!titleOK(c.t);x.setAttribute('aria-label','Include '+c.t);
    x.onchange=()=>{choose(c,x.checked);x.checked=selected.has(c.uid);edit(c);update();if(selected.size===limit)message('500 notes selected. Remove one to add another.')};
    const b=btn(c.t,()=>edit(c));b.onfocus=()=>edit(c);
    b.onkeydown=e=>{if(e.key===' '){e.preventDefault();x.click()}};
    row.append(x,b);results.append(row)
   }
   const current=matches.find(c=>c.uid===focus)||matches[0];if(current)edit(current);update()
  }
  q.oninput=draw;list.onkeydown=e=>{
   if(e.key==='Escape'&&q.value){
    e.preventDefault();const from=e.target===q;q.value='';draw();
    if(!from)results.querySelector('.current button')?.focus();return
   }
   if(e.key==='ArrowDown'||e.key==='ArrowUp'){
    e.preventDefault();const r=e.target.closest('.copyRow');
    (r?(e.key==='ArrowDown'?r.nextElementSibling:r.previousElementSibling):results.firstElementChild)?.querySelector('button')?.focus()
   }
  };
  draw();q.focus()
 }
 function review(){
  if(stale())return stopChanged();
  step='review';view('Review all text','');
  const bar=el('div','','copyBar'),search=el('input'),hits=el('span'),paper=el('div','','copyPaper');
  search.type='search';search.placeholder='Search all outgoing text';search.setAttribute('aria-label',search.placeholder);
  let marks=[],index=0;
  function jump(delta){
   if(!marks.length)return;
   marks[index].classList.remove('hit');index=(index+delta+marks.length)%marks.length;
   marks[index].classList.add('hit');marks[index].scrollIntoView({block:'nearest'});
   hits.textContent=(index+1)+' / '+marks.length
  }
  function draw(reset=true){
   const {notes,counts:n}=output(),amount=(v,t)=>v+' '+t+(v===1?'':'s');
   box.replaceChildren(el('strong',amount(notes.length,'note')+' · '+amount(n.included,'external link')+' included'),
    el('div','Stays here · '+amount(n.file,'file reference')+' · '+amount(n.url,'URL')+' · '+amount(n.ref,'cross-reference')+' · '+amount(n.held,'other line')),
    el('small','No attachments, history or desk inventory. Only standalone HTTPS links are offered. Check wording for private details.'));
   paper.replaceChildren();marks=[];index=0;
   const term=search.value;
   for(const c of notes){
    const pre=el('pre'),text=body(c);let off=0;
    if(term){
     const pattern=new RegExp(term.replace(/[.*+?^$(){}|[\]\\]/g,'\\$&'),'giu');
     for(const m of text.matchAll(pattern)){
      if(marks.length>=2000)break;
      const mark=el('mark',m[0]);marks.push(mark);pre.append(text.slice(off,m.index),mark);off=m.index+m[0].length
     }
    }
    pre.append(text.slice(off));paper.append(pre)
   }
   hits.textContent=term?'No matches':'';if(marks.length)jump(0);
   if(reset){approve.firstChild.checked=false;create.disabled=true}
  }
  list.append(el('h3','External links'));
  const addresses=new Map();
  for(const s of selected.values())for(const l of s.lines)if(l.type==='url'){
   if(!addresses.has(l.text))addresses.set(l.text,[]);
   addresses.get(l.text).push(l)
  }
  for(const [url,items] of addresses){
   list.append(labelled(url,items.every(x=>x.on),on=>{
    if(stale())return stopChanged();
    items.forEach(x=>x.on=on);draw()
   }))
  }
  if(!addresses.size)list.append(el('small','No eligible links.'));
  list.append(el('h3','Included notes'));
  [...selected.values()].forEach((s,i)=>list.append(btn(s.t,()=>paper.children[i].scrollIntoView({block:'nearest'}),'jump')));
  search.oninput=()=>draw(false);search.onkeydown=e=>{if(e.key==='Enter')jump(e.shiftKey?-1:1);if(e.key==='Escape'&&search.value){e.preventDefault();search.value='';draw(false)}};
  bar.append(search,btn('↑',()=>jump(-1)),btn('↓',()=>jump(1)),hits);pane.append(bar,paper);
  const create=btn('Create ZIP',send,'main'),approve=labelled('I reviewed this text for the recipient',false,on=>create.disabled=!on);
  approve.firstChild.id='copyApprove';
  foot.append(btn('Edit selection',pick),approve,create);draw();search.focus();
  message('Unencrypted ZIP · numbered Markdown files and a SHA-256 manifest. Nothing is sent automatically.')
 }
 async function send(){
  if(locked||step!=='review'||!$('#copyApprove').checked)return;
  if(stale())return stopChanged();
  const token=session;locked=true;dlg.inert=true;
  try{
   const notes=output().notes,zip=await pack(notes);
   if(token!==session||!dlg.open)return;
   if(stale())return stopChanged();
   const a=el('a');a.href=URL.createObjectURL(zip);a.download='DeskNotes.dncopy.zip';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
   message('Download requested · '+notes.length+' notes · '+zip.size.toLocaleString()+' bytes. Nothing sent.')
  }catch{message('Cannot package these notes. Check for duplicate titles, unsupported text or more than 4 MB.')}
  finally{locked=false;dlg.inert=false}
 }
 async function read(file){
  if(locked||dlg.open&&step!=='file')return false;
  if(!dlg.open)open(true);
  if(!dlg.open||step!=='file')return false;
  const token=session;locked=true;
  try{
   const notes=await unpack(file);
   if(!dlg.open||token!==session)return false;
   receive(notes)
  }catch{if(token===session)message('Damaged or unsupported copy. Nothing imported.')}
  finally{locked=false}
  return false
 }
 function receive(notes){
  step='incoming';view('Review incoming notes','');
  const byTitle=new Map();
  for(const c of liveCards()){
   const k=key(c.t);byTitle.set(k,byTitle.has(k)?false:c)
  }
  incoming=notes.map(o=>{
   const c=byTitle.get(key(o.t));
   const blocked=c===false||c&&(c.t!==o.t||c.cal||c.logBy||c.trail||c.place==='archive');
   const same=c&&(c.notes===o.notes||c.hist?.some(v=>v.t===o.t&&v.notes===o.notes));
   return {o,c,was:c&&stamp(c),kind:blocked?'Skip':!c?'New':same?'Unchanged':'Conflict',choice:null}
  });
  const apply=btn('Import notes',commit,'main');foot.append(btn('Cancel',()=>dlg.close()),apply);
  function refresh(){
   const n=k=>incoming.filter(r=>r.kind===k).length;
   const pending=incoming.find(r=>r.kind==='Conflict'&&!r.choice);
   box.replaceChildren(el('strong',n('New')+' new · '+n('Conflict')+' conflicts · '+n('Unchanged')+' unchanged · '+n('Skip')+' skipped'),
     el('div','Checksums verified. Sender unverified. Imported notes follow this desk’s normal sync settings.'));
   apply.textContent=pending?'Resolve conflict →':n('New')+n('Conflict')?'Import notes':'Done';
   apply.onclick=pending?()=>inspect(pending):commit;
   list.replaceChildren();
   for(const r of incoming)list.append(btn(r.o.t+' · '+(r.choice||r.kind),()=>inspect(r),'jump'))
  }
  function inspect(r){
   pane.replaceChildren(el('h3','Incoming'),el('pre',body(r.o)));pane.scrollTop=0;
   if(r.kind==='Skip')pane.append(el('p','Ambiguous or reserved local title. This note will be skipped.'));
   if(r.kind==='Conflict'){
    pane.append(el('h3','On this desk'),el('pre',body(r.c)),el('p','Both wordings will be available in Versions.'));
    for(const option of ['Keep local','Use incoming']){
     const b=btn(option,()=>{r.choice=option;refresh();inspect(r);apply.focus()});
     b.setAttribute('aria-pressed',r.choice===option);pane.append(b)
    }
   }
  }
  function commit(){
   if(incoming.some(r=>r.kind==='Conflict'&&!r.choice))return;
   const current=liveCards();
   for(const r of incoming){
    if(r.kind==='Skip')continue;
    const matches=current.filter(c=>key(c.t)===key(r.o.t));
    if(r.c?matches.length!==1||matches[0]!==r.c||stamp(r.c)!==r.was:matches.length)return receive(notes)
   }
   const changes=incoming.filter(r=>r.kind==='New'||r.kind==='Conflict');
   if(!changes.length){dlg.close();note('No changes');return}
   pushUndo();const now=iso(simNow()),others=[];
   for(const {c,o,choice} of changes){
    if(!c){
     const fresh=mk(o.t,{notes:o.notes,created:now,arrived:S.day,raw:true});fresh.made=true;derive(fresh);S.cards.push(fresh)
    }else{
     const keep=choice==='Keep local';
     const other=keep?{...o,at:now}:verOf(c);
     c.hist=histMerge(c.hist,[other]);
     others.push({other,keep});
     if(!keep){setNotes(c,o.notes);derive(c)}
     touch(c)
    }
   }
   check('import');render();mineSave();
   if(!others.length){dlg.close();note('Imported '+changes.length+' notes · u undo');return}
   step='receipt';
   view('Import complete','Both wordings are available in Versions.');
   pane.append(el('p','Choose a note to read the other wording without changing it.'));
   for(const {other,keep} of others){
    list.append(el('h3',other.t),el('div',keep?'Kept local':'Used incoming'));
    const show=btn('View other version',()=>{
     pane.replaceChildren(el('h3',keep?'Incoming version':'Previous local version'),el('pre',body(other)));
     pane.scrollTop=0;pane.focus()
    });
    show.setAttribute('aria-description',other.t);list.append(show)
   }
   foot.append(el('span','Press u on the board to undo this import.'),btn('Done',()=>dlg.close(),'main'));
   list.querySelector('button').focus()
  }
  refresh();inspect(incoming[0]);apply.focus()
 }
 dlg.addEventListener('keydown',e=>{
  e.stopPropagation();
  if(e.key==='Escape'&&!e.defaultPrevented){e.preventDefault();dlg.close()}
  if((e.key==='/'&&e.target.tagName!=='INPUT')||e.ctrlKey&&e.key==='f'){
   const q=dlg.querySelector('input[type=search]');if(q){e.preventDefault();q.focus();q.select()}
  }
 });
 dlg.addEventListener('click',e=>e.stopPropagation());
 dlg.addEventListener('close',()=>{session++;selected=null;incoming=null;step='';dlg.replaceChildren()});
 for(const type of ['dragover','drop'])dlg.addEventListener(type,e=>{e.preventDefault();e.stopPropagation()});
 document.addEventListener('click',e=>{const b=e.target.closest('#syncp [data-copy]');if(b){e.stopPropagation();open(b.dataset.copy==='in')}},true);
 return {open,read,recognizes}
})();
