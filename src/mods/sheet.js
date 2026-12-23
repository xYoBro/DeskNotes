/* Bolt-on: the sheet (Nov 29). While you are in a band (the band, its log, its state note or a note in it), the top of the right rail lays its state out
   like a character sheet: the fields in the note's own order, under its own headings; short numbers side by side, a number out of a max with a bar,
   words on a line. A field the band's last session changed (its log lines back from the newest, with no gap of 2 hours) shows what it was, and a value
   that changes while you look flashes once. Other notes this band's logs set ([[Ves#Hull]]:: 3) follow, each under its name.
   Read only: a value changes by a line in the log, and a click on a field starts that line, so "log it, always" holds and nothing new is stored.
   The values come from the core's state view (sheetOf); this file only draws them. Remove it and the rail simply has no sheet */
const SHNUM = /^[+-]?\d+(?:\.\d+)?$/;
const sheetBand = () => { const c = S.ed && byId(S.ed.id); if(!c) return null; const s = stopOf(c); return s && isBand(s) ? s : null; };
function sheetHTML(sh){ if(!sh) return ''; const since = sh.any && sh.t0 != null ? sinceLabel(sh.t0) : '', prev = S.ed.shv || new Map(), seen = new Map(), live = !!S.ed.shv && S.ed.shb === sh.b.id;
  const val = (n, f) => { const key = n.tg.id + '\u0001' + f.k; seen.set(key, nv(f.v)); const now = live && prev.has(key) && prev.get(key) !== nv(f.v) || live && !prev.has(key);
    const was = f.chg ? `<em>${f.isNew ? 'new' : f.was != null ? 'was ' + (nv(f.was) ? esc(f.was) : '–') : 'set'}</em>` : '', m = NUMMAX.exec(nv(f.v)), mx = m ? +m[2].replace(/[\s\/]/g, '') : 0;
    const bar = m && mx > 0 ? `<span class="bar"><span style="width:${Math.max(0, Math.min(100, Math.round(+m[1] / mx * 100)))}%"></span></span>` : '';
    const tip = f.set ? `${f.name}:: ${f.set.v} · ${f.set.at} in ${f.set.L.t}, line ${f.set.i + 1} · click to log a new value` : `Click to log a new ${f.name}`;
    return {cls: (f.chg ? ' chg' : '') + (now ? ' now' : '') + (nv(f.v) ? '' : ' nil'), attrs: `data-shf="${esc(n.tg.id)}" data-shn="${esc(f.name)}" title="${esc(tip)}" aria-description="${esc(tip)}"`, was, bar, v: nv(f.v) ? esc(f.v) : '–'}; };   // a field with no value yet (a fresh sheet from a template) shows a dash: click it to log the first one
  let h = `<section class="sheet-v" aria-label="Sheet"><div class="shh"><h3>Sheet${since ? `<span title="Marked: changed in the last session, since ${esc(since)}">since ${esc(since)}</span>` : ''}</h3></div>`;   // Dec 23: no Hand off button: it called a command gone since :ai (Dec 7), and the guidebook hands a band off with :ai
  for(const n of sh.notes){ h += `<button class="shn" data-go="${n.tg.id}">${esc(n.tg.t)}</button>`;
    for(const g of n.groups){ if(g.h) h += `<h4>${esc(g.h)}</h4>`; let tiles = '';
      const flush = () => { if(tiles){ h += `<div class="shg">${tiles}</div>`; tiles = ''; } };
      for(const f of g.f){ const x = val(n, f); if(SHNUM.test(nv(f.v)) && f.name.length <= 9){ tiles += `<button class="sht${x.cls}" ${x.attrs}><i>${esc(f.name)}</i><b>${x.v}</b>${x.was}</button>`; continue; }
        flush(); const wide = f.name.length + (f.chg ? 4 + String(f.was == null ? '' : f.was).length : 0) + nv(f.v).length > 24; h += `<button class="shr${x.cls}${x.bar ? ' m' : ''}${wide ? ' w' : ''}" ${x.attrs}><i>${esc(f.name)}${x.was}</i><b>${x.v}</b>${x.bar}</button>`; }
      flush(); } }
  S.ed.shv = seen; S.ed.shb = sh.b.id; return h + '</section>'; }
/* the sheet follows the notes behind it: re-drawn only when their text changes, so typing costs nothing */
function sheetSig(){ const b = sheetBand(); if(!b) return ''; const logs = bandLogs().get(b) || [], st = stateOfBand(b); return b.id + '\u0002' + (st ? st.notes : '') + '\u0002' + logs.map(L => L.stamps.join(',') + '\u0003' + logRows(L).map(r => (r.f.to || '') + '#' + r.f.k + '=' + r.f.v + '@' + r.at).join('\u0004')).join('\u0002') + '\u0002' + (S.ed.shx || []).map(id => { const c = byId(id); return c ? c.notes : ''; }).join('\u0002'); }
function sheetRender(force){ const el = $('#conn .modw[data-mod="sheet"]'); if(!el || !S.ed) return; const sig = sheetSig(); if(!force && sig === S.ed.shs) return; S.ed.shs = sig;
  const sh = sheetOf(sheetBand()); S.ed.shx = sh ? sh.notes.map(n => n.tg.id) : []; el.innerHTML = sheetHTML(sh); el.hidden = !sh; $('#conn').classList.toggle('on', !!S.ed.connRest || !!sh); }
/* a click on a field: a new line in the band's log, typing, with the field's name written: Health:: */
function sheetWrite(tgId, name){ const b = sheetBand(), tg = byId(tgId) || byId(+tgId); if(!b || !tg) return; const pre = (stateOfBand(b) === tg ? name : `[[${tg.t}#${name}]]`) + ':: ';
  logKey(); if(!S.ed || !isLog(byId(S.ed.id))) return; const t = $('#ed-notes'); t.focus(); document.execCommand('insertText', false, pre); }
mod('sheet', {rail: true,
  views: () => sheetRender(),
  edited: c => { if(S.ed && S.ed.shx && S.ed.shx.includes(c.id)) sheetRender(); },
  faq: {Capture: "<dt>See a band's values at a glance</dt><dd>Open any note in a band with a state note: the sheet, top right, shows its values, and what changed this session shows what it was. Click one to log a new value.</dd>"}});
$('#conn').addEventListener('click', e => { const sf = e.target.closest('[data-shf]'); if(sf){ sheetWrite(sf.dataset.shf, sf.dataset.shn); return; } });
