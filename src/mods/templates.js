/* Bolt-on: templates (Nov 29–30). :template: a new note from a template, from anywhere. A template is any note with #template in it: a meeting's headings, a weekly review's checklist,
   a character sheet's fields. On a template, :template copies it at once; anywhere else it lists your templates, the last used first (j k, 1–9, ↵), and the note
   you are on last, so any note can still be copied. The copy takes the text (fields at the values the template gives them, headings, lines, a checklist
   unticked), never its times, line ids, history or place; #template stays behind. Its title is the template's name and today's date, selected: type a name,
   or keep the date (a meeting, a review). Esc straight away keeps nothing, as with Space n. No new kind of note: a template is a note you copy.
   Keeps no data in the notes: which template was used last is a note to itself in this browser (desknotes-template-use), for the order of the list */
const isTpl = c => !!(c && c.tags && c.tags.includes('template') && !isLog(c) && c.place !== 'archive');
const TPLKEY = 'desknotes-template-use';
function tplUse(){ try{ return JSON.parse(localStorage.getItem(TPLKEY) || '{}') || {}; }catch(e){ return {}; } }
function tplUsed(id){ const u = tplUse(); u[id] = Date.now(); try{ localStorage.setItem(TPLKEY, JSON.stringify(u)); }catch(e){} }
function tplList(){ const u = tplUse(); return S.cards.filter(isTpl).sort((a, b) => (u[b.id] || 0) - (u[a.id] || 0) || String(b.changed || '').localeCompare(String(a.changed || '')) || a.t.localeCompare(b.t)); }
const tplName = c => c.t.replace(/[\s:·-]*template$/i, '').trim() || c.t;
function newFrom(){ const src = S.ed ? byId(S.ed.id) : current() && byId(current());
  if(isTpl(src)){ copyFrom(src); return; }
  const list = tplList(), here = src && !isLog(src) ? src : null;
  if(!list.length && !here){ note('No templates yet · put #template in any note and :template starts new ones from it'); return; }
  const back = S.ed ? S.ed.id : null; if(S.ed) closeEditor(true);
  S.ask = {kind: 'tpl', ids: list.map(c => c.id).concat(here ? [here.id] : []), here: here ? here.id : null, back, i: 0}; renderAsk(); }
function copyFrom(src){ const d = simNow(), day = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const notes = src.notes.split('\n').map(l => { const n = noLid(l.replace(STAMP_END, '')).replace(/(^|\s)#template\b/gi, '$1').replace(/^(\s*[-*+]\s+\[)[xX](\])/, '$1 $2').replace(/\s+$/, ''); return {n, gone: n === '' && l.trim() !== ''}; }).filter(x => !x.gone).map(x => x.n).join('\n').replace(/^\n+|\n+$/g, '');
  if(isTpl(src)) tplUsed(src.id); S.ask = null; if(S.ed) closeEditor(true); newCard({t: tplName(src) + ' ' + day, notes, src: src.t}); S.m.newFrom = (S.m.newFrom || 0) + 1; }
function tplPick(i){ const a = S.ask; if(!a || a.kind !== 'tpl') return; const c = byId(a.ids[i ?? a.i]); if(c) copyFrom(c); }
function tplRender(el, a){ const n = a.ids.length, w0 = Math.max(0, Math.min(a.i - 2, n - 6)), vis = a.ids.slice(w0, w0 + 6);
  el.innerHTML = `New from` + (w0 ? '<span class="k">…</span>' : '') + vis.map((id, j) => { const i = w0 + j, c = byId(id), mine = id === a.here; return `<button class="sw ${i === a.i ? 'sel' : ''} ${mine ? 'no' : ''}" data-tp="${i}" aria-pressed="${i === a.i}">${mine ? 'this note: ' : ''}${esc(mine ? c.t : tplName(c))} <span class="k">${i === a.i ? '↵' : i < 9 ? i + 1 : ''}</span></button>`; }).join('') + (w0 + 6 < n ? '<span class="k">…</span>' : '') + `<span class="k">j k</span><button class="no" data-n="1">Cancel <span class="k">Esc</span></button>`; }
function tplKey(k, a){ const n = a.ids.length; if(k === 'j' || k === 'l'){ a.i = (a.i + 1) % n; renderAsk(); } else if(k === 'k' || k === 'h'){ a.i = (a.i + n - 1) % n; renderAsk(); } else if(/^[1-9]$/.test(k) && +k <= n) tplPick(+k - 1); else if(k === '<CR>') tplPick(); return true; }
mod('templates', {
  run: {template: () => newFrom()},
  copy: c => { if(!isTpl(c)) return false; copyFrom(c); return true; },   // yy p on a template: a fresh note, opened to type
  ask: {tpl: {render: tplRender, key: tplKey}},
  edOpen: c => { S.ed.tpl0 = isTpl(c); },
  /* a note that becomes a template in Today moves to the drawer when it closes, as a state note does: a template is not a task */
  leavesToday: (c, ed) => !ed.tpl0 && isTpl(c) ? `${c.t} is a template, so it moved to the drawer · :template starts new notes from it · u puts it back` : null,
  faq: {Capture: '<dt>Start a note from a template</dt><dd>Put <i>#template</i> in any note: a meeting, a weekly review, a character sheet. Then <b>yy p</b> on it, or <b>:template</b> from anywhere and pick it.</dd>'}});
$('#ask').addEventListener('click', e => { const tp = e.target.closest('[data-tp]'); if(tp && S.ask && S.ask.kind === 'tpl'){ e.stopImmediatePropagation(); tplPick(+tp.dataset.tp); } }, true);
