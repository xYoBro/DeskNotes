// Shared study core: fictional sample data (same as app SAMPLE_FILES, dates as shown on Sun 15 Nov 2026), keyboard and fit.
const TODAY = new Date(2026, 10, 15);
const D = {
  now: [
    {id:'f7m2k', t:'Write a short project outline', next:'sketch the first-run path', note:'Choose the smallest behavior that makes the daily loop feel natural.', tag:'writing'},
    {id:'f3k9c', t:'Return the library book', tag:'home'}
  ],
  landing: [
    {id:'f0k6v', t:'Add a specific resume cue to the outline', by:'DeskNotes suggests', why:'A short resume cue makes the next action easier to see.'},
    {id:'f1n6d', t:'Capture one useful thought', tag:'notes'},
    {id:'f8r4p', t:'Ask Morgan about the seed catalog', tag:'garden'},
    {id:'f6t2w', t:'Sort the paper notes', tag:'notes'},
    {id:'f9c5h', t:'Choose a weekend trail', tag:'outside'},
    {id:'f2d7j', t:'Review the small reading list', tag:'learning'},
    {id:'f5w3b', t:'Replace the porch light', tag:'home'}
  ],
  later: [
    {id:'f4x8m', t:'Finish the seed shelf', due:'2026-11-18', ret:'before the first frost', tag:'garden'},
    {id:'f0b7q', t:'Compare two reading lamps', due:'2026-11-25', ret:'when the measurements arrive', tag:'home'},
    {id:'f6h2n', t:'Send the draft to Morgan', ret:'after the outline is ready', tag:'desknotes'},
    {id:'f3q9d', t:'Walk the riverside loop', ret:'when a free morning appears', tag:'outside'}
  ],
  archive: [ {id:'f2p8c', t:'Put the seed packets in order', done:'2026-11-07', tag:'garden'} ]
};
const HAND_MAX = 3;
const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, r=document) => r.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const DAYS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'], MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const parse = iso => { const [y,m,d] = iso.split('-').map(Number); return new Date(y, m-1, d); };
const daysFrom = iso => Math.round((parse(iso) - TODAY) / 86400000);
const isoPlus = n => { const d = new Date(TODAY); d.setDate(d.getDate()+n); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); };
const dayLabel = iso => { const d = parse(iso); return DAYS[d.getDay()] + ' ' + d.getDate() + ' ' + MONTHS[d.getMonth()]; };
const pileLevel = n => n >= 8 ? 3 : n >= 4 ? 2 : n >= 2 ? 1 : 0;
const laterSorted = () => [...D.later].sort((a,b) => (a.due||'9999').localeCompare(b.due||'9999'));
function fit(){ const st = $('#stage'), s = Math.min(innerWidth/1512, innerHeight/945); st.style.transform = `translate(${(innerWidth-1512*s)/2}px,${(innerHeight-945*s)/2}px) scale(${s})`; }
addEventListener('resize', fit);
function say(msg){ const n = $('#note'); if(n) n.textContent = msg; const l = $('#live'); l.textContent = ''; setTimeout(() => l.textContent = msg, 30); }
function later(fn, ms){ return REDUCE ? fn() : setTimeout(fn, ms); }
