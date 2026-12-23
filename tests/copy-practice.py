from pathlib import Path
import json,re
s=Path('DeskNotes.html').read_text()
a=s.index('<script>/* Boot:')
b=s.index('</script>',a)
s=s[:a]+'''<script>
window.DESKBOOT={};
function tempStore(){const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),clear:()=>m.clear()}}
window.scratch=tempStore();window.scratchTab=tempStore();
const payload=document.querySelector('#desk-main'), script=document.createElement('script');
script.textContent=payload.textContent;payload.replaceWith(script);window.__deskReady=true;
'''+s[b:]
s=re.sub(r'^const MINE = .*?MINE_KEY = ','const MINE = false, MINE_KEY = ',s,flags=re.M)
s=s.replace('localStorage','scratch').replace('sessionStorage','scratchTab').replace('indexedDB.open(', 'Object.freeze({}).disabled(')
assert 'const MINE = false,' in s and not any(k in s for k in ['indexedDB','localStorage','sessionStorage'])
anchor='const S = {day: 0, cards: CARDS,'
for name in ['Sender','Receiver']:
 cards=[['Pier inspection','Local check at 07:30. Retain the blue marker.']]
 if name=='Sender':
  cards=[['Island opening','Check the tide before landing. #beacon\n[[Pier inspection]] [[Private budget]]\n[Landing map](https://example.org/landing.pdf)\n[Brief](files/brief.pdf)'],['Pier inspection','Inspect at 08:15. #beacon\nhttps://example.org/supplier.pdf\nPrivate remark about a surprise birthday.'],['Private budget','Do not distribute.']]
  cards+=[['Station '+str(i),'Check beacon '+str(i)+' before dusk. #beacon'] for i in range(1,19)]
  cards+=[['Archive '+str(i),'Local weather log.'] for i in range(1979)]
 code="""CARDS.length=0; ARRIVALS.length=0; CXM++; CXT++; CXF++; SEQ=0;
for(const [i,[title,text]] of DATA.entries())CARDS.push(mk(title,{place:i<2?'desk':'drawer',notes:text+'\\n',created:stampAt(-1-i%16,480+i)}));
""".replace('DATA',json.dumps(cards,ensure_ascii=False))
 page=s.replace(anchor,code+anchor).replace('<div id="stage">','<div id="stage"><div style="position:absolute;top:15px;left:24px;color:#534e42;font:500 14px system-ui">'+name+' · fictional desk · resets on reload</div>')
 Path('evidence/'+name+'.html').write_text(page)
