/* Bolt-on: the stream (Dec 7, the best-of-four design). Space 9: everything you wrote this month, newest first, in the order you wrote it. Each row names its band in a
   fixed column; your four pins that are bands run down the left as rails, in their fixed lanes ('1 leftmost), and a rail ends after its band's last line. A filled dot is
   a line in that band, an open dot a line that links to it, tied to the filled one. The selected line lights every name that shares a band with it, so a switch of thought
   shows as the name changing. j k move, gg now, G the start of the month, ↵ opens the line in its band, K peeks its band, ] [ the next or last line of its band, / filters,
   m gives a card with no band one. Built from the notes each time it opens: it keeps nothing, and without this file Space 9 is simply not a key */
const SR = {on: false, rows: [], i: 0, q: '', typing: false, sig: ''};
const srMonth = () => { const n = simNow(); return iso(new Date(n.getFullYear(), n.getMonth(), 1)).slice(0, 10); };
const srBandOf = c => { const s = c && stopOf(c); return s && isBand(s) ? s : null; };
function srLinks(text, tm, home){ const out = []; const re = /\[\[([^\]\n]+)\]\]/g; let m; while((m = re.exec(text))){ const t = linkT(m[1]); if(!t) continue; let c = resolve(t.toLowerCase(), tm); if(c && isLog(c)) c = logBandOf(c); if(c && !isBand(c)) c = srBandOf(c); if(c && c !== home && !out.includes(c)) out.push(c); } return out; }
function srBuild(){ const from = srMonth(), rows = [], tm = titleMap();
  for(const c of S.cards){ if(c.occOf || c.trail || isLog(c) || (c.created || '') < from) continue; if(c.place === 'archive' && c.arch !== 'done') continue;   // a tossed card stays out; a done one is ticked
    if(isBand(c) && !c.notes.trim()) continue; const home = srBandOf(c); rows.push({at: c.created, t: c.t, home, other: srLinks(c.notes, tm, home), done: c.place === 'archive', id: c.id, ln: null, card: true}); }
  bandLogs().forEach((logs, b) => { for(const L of logs){ const ls = L.notes.split('\n'); let at = L.created || '';
    for(let i = 1; i < ls.length; i++){ if(L.stamps[i]) at = L.stamps[i]; if(at < from) continue; let l = noLid(ls[i].replace(STAMP_END, '')).trim(); if(!l || KEEP_LINE.test(l) || /^(\s*\[\[[^\]\n]+\]\]\s*)+$/.test(l)) continue;   // a line that only names a card is that card, which has its own row
      const done = /^~~.*~~$/.test(l); if(done) l = l.slice(2, -2); rows.push({at, t: l, home: b, other: srLinks(l, tm, b), done, id: L.id, ln: i, card: false}); } } });
  return rows.sort((a, b) => a.at < b.at ? 1 : a.at > b.at ? -1 : 0); }
const srPins = () => [0, 1, 2, 3].map(i => { const c = S.pins[i] && byId(S.pins[i]); return c ? (isBand(c) ? c : srBandOf(c)) : null; });
const srShown = () => SR.q ? SR.rows.filter(r => (r.t + ' ' + (r.home ? r.home.t : '')).toLowerCase().includes(SR.q.toLowerCase())) : SR.rows;
const srBands = r => r ? [r.home, ...r.other].filter(Boolean) : [];
function srHTML(){ const rows = srShown(), pins = srPins(), sel = rows[SR.i], hb = new Set(srBands(sel)), span = pins.map(b => { if(!b) return null; let a = -1, z = -1; rows.forEach((r, i) => { if(srBands(r).includes(b)){ if(a < 0) a = i; z = i; } }); return a < 0 ? null : [a, z]; });
  const W0 = Math.max(0, SR.i - 12), vis = rows.slice(W0, W0 + 26);
  let h = `<div class="srh"><b>Stream</b><span>${rows.length} line${rows.length === 1 ? '' : 's'} this month${SR.q ? ' holding “' + esc(SR.q) + '”' : ''}</span><span class="srp">${pins.map((b, i) => b ? `<i class="p${i + 1}">'${i + 1} ${esc(b.t)}</i>` : '').join('')}</span></div><div class="srl">`;
  vis.forEach((r, k) => { const i = W0 + k, bs = srBands(r), on = i === SR.i, lit = !on && bs.some(b => hb.has(b)), tie = [];
    const rails = pins.map((b, p) => { const sp = span[p], inR = sp && i >= sp[0] && i <= sp[1], d = b && r.home === b ? 'f' : b && r.other.includes(b) ? 'o' : ''; if(d) tie.push(p); return `<i class="rl p${p + 1}${inR ? ' in' : ''}${d ? ' ' + d : ''}"></i>`; }).join('');
    const hid = r.other.filter(b => !pins.includes(b)), shareHid = lit && !(r.home && hb.has(r.home)) ? hid.find(b => hb.has(b)) : null;
    const name = !bs.length ? '<span class="nb">▫</span>' : shareHid ? esc(shareHid.t) : esc(r.home ? r.home.t : hid[0].t) + (hid.length - (r.home ? 0 : 1) > 0 ? ` <em>+${hid.length - (r.home ? 0 : 1)}</em>` : '');
    h += `<div class="srr${on ? ' on' : ''}${lit ? ' lit' : ''}${r.done ? ' dn' : ''}" data-sri="${i}"><span class="rls${tie.length > 1 ? ' tie t' + tie[0] + tie[tie.length - 1] : ''}">${rails}</span><span class="srn">${name}</span><span class="srt">${esc(stampShort(r.at))}</span><span class="srx">${r.done ? '✓ ' : ''}${r.card ? '<u>' + esc(r.t) + '</u>' : esc(r.t.replace(/\[\[([^\]|#\n]+)[^\]\n]*\]\]/g, '$1'))}</span></div>`; });
  if(!rows.length) h += `<p class="sre">${SR.q ? 'No line this month holds that · Esc clears it' : 'Nothing written this month yet · ⌘K starts it'}</p>`;
  return h + `</div><div class="srf">${SR.typing ? `<b>/</b>${esc(SR.q)}<i>▏</i> · ↵ keeps it · Esc clears` : '<b>j k</b> move · <b>]</b> <b>[</b> along its band · <b>↵</b> open · <b>K</b> peek · <b>m</b> a band · <b>/</b> filter · <b>Esc</b>'}</div>`; }
function srDraw(){ let el = $('#stream'); if(!el){ el = document.createElement('div'); el.id = 'stream'; el.tabIndex = -1; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Stream'); $('#stage').appendChild(el); } el.innerHTML = srHTML(); el.classList.add('on'); el.focus({preventScroll:true}); }
function srSync(){ const sig = CXM + '.' + CXF + '.' + CXT; if(sig !== SR.sig){ const cur = srShown()[SR.i]; SR.rows = srBuild(); SR.sig = sig; if(cur){ const j = srShown().findIndex(r => r.id === cur.id && r.ln === cur.ln); if(j >= 0) SR.i = j; } } }
function openStream(){ if(S.cmd) closeCmd(); S.tc = null; S.hf = null; peekClose(); leaveForSearch(); SR.on = true; SR.q = ''; SR.typing = false; SR.sig = ''; SR.i = 0; srSync(); srDraw(); }
function srClose(){ peekClose(); SR.on = false; SR.typing = false; $('#stream')?.classList.remove('on'); render(); }
function srAlong(d){ const rows = srShown(), bs = srBands(rows[SR.i]); if(!bs.length){ note('This line has no band · m gives it one'); return; } for(let i = SR.i + d; i >= 0 && i < rows.length; i += d) if(srBands(rows[i]).some(b => bs.includes(b))){ SR.i = i; srDraw(); return; } note(d > 0 ? 'No earlier line in its band this month' : 'No newer line in its band'); }
function srOpen(r){ if(!r) return; srClose(); if(r.ln == null) openCard(r.id); else lineGo(r.id, r.ln); }
let SRN = '', SRG = false;
addEventListener('keydown', e => { if(!SR.on || e.isComposing) return; const tg = e.target; if(tg && tg.closest && tg.closest('input, textarea')) return; if($('#help').classList.contains('on')) return;
  if((e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === 'K')) return;   // ⌘K still captures from here
  e.preventDefault(); e.stopImmediatePropagation(); srSync(); const k = e.key, rows = srShown(), n = Math.max(1, +SRN || 1);
  if(['Shift','Meta','Control','Alt'].includes(k)) return;
  if(S.peek != null){
    peekClose(); $('#stream').focus({preventScroll:true});
    if(k === 'Escape' || k === 'K' || (k === '[' && e.ctrlKey)) return;
  }
  if(SR.typing){ if(k === 'Escape'){ SR.typing = false; SR.q = ''; SR.i = 0; } else if(k === 'Enter') SR.typing = false; else if(k === 'Backspace'){ SR.q = SR.q.slice(0, -1); SR.i = 0; } else if(k.length === 1 && !e.ctrlKey){ SR.q += k; SR.i = 0; } srDraw(); return; }
  if(/^[0-9]$/.test(k) && (SRN || k !== '0')){ SRN += k; return; } const g = SRG; SRG = false; SRN = '';
  const mv = i => { SR.i = Math.max(0, Math.min(rows.length - 1, i)); srDraw(); };
  if(k === 'Escape' || (k === '[' && e.ctrlKey)){ if(SR.q){ SR.q = ''; SR.i = 0; srDraw(); } else srClose(); return; }
  if(k === 'j' || k === 'ArrowDown') return mv(SR.i + n); if(k === 'k' || k === 'ArrowUp') return mv(SR.i - n);
  if(e.ctrlKey && (k === 'd' || k === 'u')) return mv(SR.i + (k === 'd' ? 13 : -13)); if(k === 'G') return mv(rows.length - 1); if(k === 'g'){ if(g) mv(0); else SRG = true; return; }
  if(k === ']' || k === '['){ for(let x = 0; x < n; x++) srAlong(k === ']' ? 1 : -1); return; }
  if(k === 'Enter' || k === 'i') return srOpen(rows[SR.i]); if(k === '/'){ SR.typing = true; SR.q = ''; srDraw(); return; }
  if(k === 'K'){ const r = rows[SR.i], c = r && (r.home || byId(r.id)); if(c){ S.peek = c.id; peekDraw(c); const peek = $('#peek'); peek.tabIndex = -1; peek.focus({preventScroll:true}); } return; }
  if(k === 'm'){ const r = rows[SR.i]; if(!r || !r.card){ note(r ? 'A line in a log is in its band already · ↵ opens it there' : ''); return; } S.sel = r.id; mOpen([r.id], ''); return; }
  if(k === '.' && S.rep){ const r = rows[SR.i]; if(r && r.card){ S.sel = r.id; if(S.rep.k === 'mw') mwRun([r.id], S.rep, 'key'); else note('. here repeats m on the line you are on'); srSync(); srDraw(); } return; }   // Dec 23: on the line's own card (doRep acts on the card the board has, which under the stream is another one)
  if(k === 'u' || (e.ctrlKey && k === 'r')){ for(let x = 0; x < n; x++) k === 'u' ? undo() : redo(); SR.sig = ''; srSync(); srDraw(); return; }   // m and . here say u undoes
  if(k === ' '){ srClose(); key('<Space>'); return; } if(k === ':'){ srClose(); key(':'); return; }   /* Dec 23: : opens the command line, as from anywhere (it used to do nothing, and the command's letters ran as stream keys) */ if(k === '?'){ srClose(); toggleHelp(true); return; }   // Space starts the leader: the next key is the command   // Space and ? leave the stream; the next key is the command
}, true);
document.addEventListener('focusin', e => { if(SR.on && e.target === document.body) srDraw(); });
$('#band') && new MutationObserver(() => { if(SR.on && !$('#band').classList.contains('on')){ SR.sig = ''; srSync(); srDraw(); } }).observe($('#band'), {attributes: true, attributeFilter: ['class']});   // after m: the row names its new band
/* its screen in ? 1: rails, the name column and the lines, in sample notes */
const SR_SCREEN = {id: 'stream', name: 'The stream', keys: 'Space 9', after: 'review',
  notes: `<p>Read this month’s lines and cards, newest first. Use <b>j</b> and <b>k</b> to move, <b>/</b> to filter and <b>Enter</b> to open a source.</p>`};
mod('stream', {run: {stream: openStream}, screen: SR_SCREEN,
  faq: {Find: "<dt>See where my thoughts went today</dt><dd><b>Space 9</b>, the stream: this month's lines and cards, newest first, named by band. The line you are on lights its band; <b>]</b> and <b>[</b> follow it. Pinned bands run down the left.</dd>"}});
document.addEventListener('mousedown', e => { if(SR.on && !e.target.closest('#stream, #band, #peek')) srClose(); }, true);
document.addEventListener('click', e => { const r = SR.on && e.target.closest('#stream [data-sri]'); if(r){ SR.i = +r.dataset.sri; srDraw(); if(e.detail > 1) srOpen(srShown()[SR.i]); } });
