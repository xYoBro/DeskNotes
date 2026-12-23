/* Bolt-on: the hand-off (Nov 29–30). DeskNotes and an AI meet in plain lines: Name:: value, [[Note#Name]]:: value, next: …, and any other line.
   Out, :ai: the band as plain text, with how to answer. The first hand-off in a session is the whole band (its state notes, the turn, what changed,
   its recent log); the next one, within two hours, is only what is new since then (new log lines, values that moved, the turn), since the AI already
   has the rest. :ai again at once copies the whole band.
   In, :paste: a box takes the answer (paste, type, or the system's dictation) and shows where each line lands before anything changes; ↵ files them
   in this desk's log for the band, as if typed there, and u takes them back. Only what is inside a ```text block, when there is one.
   The two seams: briefText (out) and takeParse/takeFill (in). An AI that runs beside DeskNotes plugs in there (the ai bolt-on); nothing else changes.
   Keeps no data in the notes: when each band was last handed off is a note to itself in this browser (desknotes-handoff), for the "what is new" copy */
const HANDKEY = 'desknotes-handoff';
function handGet(){ try{ return JSON.parse(localStorage.getItem(HANDKEY) || '{}') || {}; }catch(_){ return {}; } }
function handSet(id, v){ const h = handGet(); h[id] = v; for(const k of Object.keys(h)) if(simNow().getTime() - (h[k].ms || 0) > 7 * 864e5) delete h[k]; try{ localStorage.setItem(HANDKEY, JSON.stringify(h)); }catch(_){} }
const handVals = sh => { const v = {}; if(sh) for(const n of sh.notes) for(const g of n.groups) for(const f of g.f) v[n.tg.t + '#' + f.name] = logV(f.v); return v; };
const ANSWER_HOW = 'Put all of them in one ```text block: I take in what is inside it and leave the rest.';
function briefText(c, h){ const s = c && stopOf(c), band = s && isBand(s) ? s : null, x = band || c; if(!x) return '';
  const strip = l => noLid(l.replace(STAMP_END, '')).replace(/\s+$/, ''), body = n => n.notes.split('\n').map(strip).join('\n').replace(/^\n+|\n+$/g, ''), fence = t => '```text\n' + t + '\n```';
  const when = d => DAYS[d.getDay()] + ' ' + d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear() + ' ' + d.getHours() + ':' + pad(d.getMinutes()), hhmm = ms => { const d = new Date(ms); return d.getHours() + ':' + pad(d.getMinutes()); };
  const at = s => { const d = new Date(stMs(s)), n = simNow(); return d.toDateString() === n.toDateString() ? 'today ' + hhmm(stMs(s)) : stampShort(s); };   // the AI reads it later and elsewhere: no "now"
  const delta = !!(h && band), out = delta ? [`# ${x.t}, new since ${hhmm(h.ms)}`, `From DeskNotes, ${when(simNow())}. Only what is new since my last hand-off at ${hhmm(h.ms)}; the rest is as I sent it then.`]
    : [`# ${x.t}`, `From DeskNotes, ${when(simNow())}. Plain text: a line with two colons (Health:: 3) is a value, a line that starts next: is the next move.`];
  const t = band ? turnOf(band) : stopTurn(x); if(t && (t.next || t.last)){ out.push(''); if(t.next) out.push(`${t.next.kind === 'waiting on' ? 'Waiting on' : 'Next'}: ${t.next.t}`); if(t.last) out.push(`Last: ${t.last.t}${t.last.at ? ' (' + at(t.last.at) + ')' : ''}`); }
  const sh = band && sheetOf(band); let news = 0;
  if(sh && !delta){ for(const n of sh.notes){ out.push('', `## ${n.tg.t}${n.tg === sh.st ? ' (the state: Name:: value lines in the log set it)' : ''}`, fence(body(n.tg))); }
    const ch = sh.notes.flatMap(n => n.groups.flatMap(g => g.f.filter(f => f.chg).map(f => `- ${sh.notes.length > 1 ? n.tg.t + ' ' : ''}${f.name}: ${f.isNew ? 'new, ' : f.was != null ? f.was + ' → ' : ''}${logV(f.v)}`)));
    if(ch.length) out.push('', `## Changed since ${sinceLabel(sh.t0)}`, ...ch); }
  if(sh && delta){ const now = handVals(sh), was = h.vals || {}, many = sh.notes.length > 1;
    const ch = Object.keys(now).filter(k => now[k] !== was[k]).map(k => { const [nt, nm] = [k.slice(0, k.lastIndexOf('#')), k.slice(k.lastIndexOf('#') + 1)]; return `- ${many ? nt + ' ' : ''}${nm}: ${was[k] == null ? 'new, ' : was[k] + ' → '}${now[k]}`; });
    if(ch.length){ news += ch.length; out.push('', `## Values that moved since ${hhmm(h.ms)}`, ...ch); } }
  if(!delta && band && body(band)) out.push('', `## ${band.t} (the band)`, fence(body(band))); else if(!band && body(x)) out.push('', '## The note', fence(body(x)));
  if(band){ const lines = []; for(const L of bandLogs().get(band) || []){ const ls = L.notes.split('\n'); let sAt = L.created || ''; for(let i = 1; i < ls.length; i++){ if(L.stamps[i]) sAt = L.stamps[i]; const l = strip(ls[i]).trim(); if(l) lines.push({ms: stMs(sAt), c: L.created || '', i, t: (sAt ? at(sAt) + '  ' : '') + l}); } }
    lines.sort((p, q) => p.ms - q.ms || (p.c < q.c ? -1 : p.c > q.c ? 1 : p.i - q.i));
    if(delta){ const nw = lines.filter(l => l.ms > h.ms); news += nw.length; if(nw.length) out.push('', `## New in the log`, fence(nw.map(l => l.t).join('\n'))); }
    else { const last = lines.slice(-40); if(last.length) out.push('', `## The log${lines.length > last.length ? `, last ${last.length} of ${lines.length} lines` : ''}`, fence(last.map(l => l.t).join('\n'))); } }
  if(delta && !news) return '';
  const tg = sh && sh.st, ex = sh && sh.notes[0].tg === tg ? sh.notes[0].groups[0].f[0] : null;
  if(delta) out.push('', '## How to answer', 'As before: `Name:: value`, `[[Note#Name]]:: value`, `next: …` or plain lines, one thing per line. Leave out lines the log already has. ' + ANSWER_HOW);
  else out.push('', '## How to answer', 'Answer with lines I can put into this log as they are, one thing per line:',
    tg ? `- \`Name:: value\` sets a field on ${tg.t}${ex ? `, as \`${ex.name}:: ${logV(ex.v)}\`` : ''}` : '- `Name:: value` records a value',
    '- `[[Note#Name]]:: value` sets a field on another note', '- `next: …` is the next move', '- any other line is a plain line in the log', 'Leave out lines the log already has. ' + ANSWER_HOW);
  return out.join('\n') + '\n'; }
async function clipWrite(t){ try { await navigator.clipboard.writeText(t); return true; } catch(_){ const a = document.createElement('textarea'); a.value = t; a.setAttribute('readonly', ''); a.style.cssText = 'position:fixed;left:-9999px;top:0'; document.body.appendChild(a); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch(_){} a.remove(); if(S.ed && S.ed.v && S.ed.v.m === 'i') $('#ed-notes').focus(); return ok; } }
const briefFrom = () => S.ed ? byId(S.ed.id) : current() ? byId(current()) : WHERE.band && S.cards.includes(WHERE.band) ? WHERE.band : null;
async function briefCopy(o){ const c = briefFrom();
  if(!c){ note('Select a note first · :ai hands its band to an AI, or anyone, as plain text'); return; } if(!(o && o.hand) && modsFirst('handOut', c)) return;   // an AI beside DeskNotes answers in place of the copy
  const st = stopOf(c) || c, band = isBand(st) ? st : null, now = simNow().getTime();
  const h0 = band && handGet()[band.id], again = S.lastY && S.lastY.id === st.id && S.lastY.delta && performance.now() - S.lastY.t < 10000, h = h0 && now - h0.ms < SESSION_GAP && !again ? h0 : null;
  let t = briefText(c, h); const hm = h && new Date(h.ms), at = hm && hm.getHours() + ':' + pad(hm.getMinutes());
  if(h && !t){ S.lastY = {id: st.id, delta: true, t: performance.now()}; note(`Nothing new in ${st.t} since your last hand-off at ${at} · :ai again copies the whole band`); return; }
  const n = t.split('\n').length, ok = await clipWrite(t);
  S.lastBrief = t; S.m.briefs = (S.m.briefs || 0) + 1; S.lastY = {id: st.id, delta: !!h, t: performance.now()};
  if(ok && band) handSet(band.id, {ms: now, vals: handVals(sheetOf(band))});
  note(!ok ? 'This browser would not copy · nothing was copied' : h ? `Copied what is new in ${st.t} since ${at} (${n} lines) · :ai again copies the whole band · :paste takes the answer back` : `Copied ${st.t} as plain text (${n} lines) · paste it into an AI; :paste takes its answer back`); }
/* :paste: take an answer back. A box takes the paste (⌘V, or typing, or the system's dictation); each line shows where it lands before anything changes.
   Lines go into this desk's log for the band, one by one, as if typed there: values set the sheet, next: is the next move, u takes them all back.
   Inside a ```text block only, when the answer has one; a line the log already has, or the same line twice, is left out */
function takeIn(o){ const from = briefFrom(), st = from ? stopOf(from) || from : null;
  if(!st){ note('Select a note first · :paste takes an answer into its band’s log'); return; }
  if(from && isTrail(from)){ note('The trail keeps itself · :paste in a band takes an answer into its log'); return; }
  const back = S.ed ? S.ed.id : null; if(S.ed) closeEditor(true);
  S.ask = {kind: 'take', wide: true, st: st.id, back, rows: [], phase: o && o.ai ? 'ask' : 'paste', ai: o && o.ai || null, q: '', err: ''}; renderAsk(); }
/* an answer that arrived by itself (the ai bolt-on): it fills the box as if pasted, so the same preview and the same ↵ file it */
function takeFill(a, text){ if(S.ask !== a) return; a.phase = 'answer'; a.err = ''; a.text = text; renderAsk(); const ta = $('#takei'); if(ta){ ta.value = text; } const st = byId(a.st); a.rows = st ? takeParse(text, st) : []; takeShow(); }
function takeFail(a, msg){ if(S.ask !== a) return; a.phase = 'ask'; a.err = msg; renderAsk(); }
function takeRender(el, a){ const st = byId(a.st), nm = st ? esc(st.t) : '', who = a.ai ? esc(a.ai.model || aiHostOf(a.ai.url)) : '';
  const head = a.phase === 'ask' ? `Ask <b>${who}</b> about <b>${nm}</b><button data-tkask="1">Ask <span class="k">↵</span></button><button class="no" data-tkcopy="1">Copy instead</button>`
    : a.phase === 'wait' ? `Asking <b>${who}</b> about <b>${nm}</b>…`
    : `${a.phase === 'answer' ? `<b>${who}</b> answered for <b>${nm}</b>` : `Answer for <b>${nm}</b>`}<button data-tk="1" disabled>File them <span class="k">↵</span></button>`;
  const ph = a.phase === 'ask' ? 'Your question, typed or dictated · ↵ asks · empty asks what comes next' : 'Paste the AI’s answer here (⌘V), or type or dictate lines';
  el.innerHTML = `<div class="tkt">${head}<button class="no" data-n="1">Cancel <span class="k">Esc</span></button></div>${a.phase !== 'ask' && a.phase !== 'wait' ? '<div id="takekeys">Shift-Enter adds a line · Enter files</div>' : ''}<textarea id="takei" aria-describedby="takekeys"  rows="3" spellcheck="false" placeholder="${ph}" aria-label="${a.phase === 'ask' ? 'Your question' : 'The answer to take in'}"${a.phase === 'wait' ? ' disabled' : ''}></textarea>${a.err ? `<div class="tkerr" role="alert">${esc(a.err)}</div>` : ''}<div id="takep" aria-live="polite"></div>`;
  const ta = $('#takei'); ta.value = (a.phase === 'ask' || a.phase === 'wait' ? a.q : a.text) || '';   /* Dec 23: a redraw (a ⌘K line logged meanwhile) keeps what was pasted or typed */ if(a.phase !== 'wait'){ ta.focus(); ta.selectionStart = ta.selectionEnd = ta.value.length; } takeShow(); }
const aiHostOf = u => { try{ return new URL(u).host; }catch(_){ return String(u || ''); } };
function takeAsk(){ const a = S.ask; if(!a || a.kind !== 'take' || a.phase !== 'ask') return; const ta = $('#takei'); a.q = ta ? ta.value.trim() : ''; a.phase = 'wait'; a.err = ''; renderAsk();
  if(!modsFirst('aiSend', a, briefText(byId(a.st), null), a.q)) takeFail(a, 'No AI is set · :ai sets one'); }
function takeParse(text, st){ const ls = String(text || '').replace(/\r\n?/g, '\n').split('\n'), rows = [], seen = new Set(), FEN = /^\s*```/;
  const inBlock = []; let on = false, any = false; for(const l of ls){ if(FEN.test(l)){ on = !on; any = true; continue; } inBlock.push(on); }
  const body = ls.filter(l => !FEN.test(l)), clock = l => l.replace(CLOCK_LEAD.test(l) ? /^\s*\d{1,2}[:.]\d\d\s*([ap]m?)?\s+/i : /^$/, '').trim();
  const stN = isBand(st) ? stateOfBand(st) : null, lk = stN ? new Set(fieldsNow(stN).keys()) : null;   // Dec 23: Health: 2 with one colon is a value too in this log, when the state note has Health, so the look says so
  const have = new Set(); for(const L of (isBand(st) ? bandLogs().get(st) || [] : [deskNote(st, false)].filter(Boolean))) L.notes.split('\n').slice(1).forEach(l => { const k = clock(noLid(l.replace(STAMP_END, ''))).toLowerCase(); if(k) have.add(k); });
  body.forEach((l0, i) => { let l = l0.replace(/\s+$/, ''); if(!l.trim()) return; if(any && !inBlock[i]){ rows.push({t: l.trim(), out: 'outside the block'}); return; }
    let m = /^\s*(?:[-*•]\s+)?`([^`]+)`\s*$/.exec(l); if(m) l = m[1]; else { m = /^\s*[-*•]\s+(.*)$/.exec(l); if(m && (fieldIn(m[1]) || NEXT_LINE.test(m[1]) || WAIT_LINE.test(m[1]))) l = m[1]; }
    l = l.trim(); const k = clock(l).toLowerCase(); if(seen.has(k)){ rows.push({t: l, out: 'twice'}); return; } seen.add(k);
    const f = fieldIn(l) || (lk ? fieldLoose(l, lk) : null); if(f){ const tg = f.to ? resolve(f.to.toLowerCase()) : stN, was = tg ? fieldVal(tg, f.k) : null;
      if(was != null && was !== '' && logV(was) === logV(f.v)){ rows.push({t: l, out: 'already so'}); return; }   // a value counts by what it is now: Health:: 5 again, after a 4, is news
      rows.push({t: l, kind: 'value', what: `${tg ? (f.to ? tg.t + ' ' : '') : ''}${f.name}: ${was != null && was !== '' ? logV(was) + ' → ' : ''}${logV(f.v)}`}); return; }
    if(have.has(k)){ rows.push({t: l, out: 'the log has it'}); return; }
    if(NEXT_LINE.test(l) || WAIT_LINE.test(l)){ rows.push({t: l, kind: 'next', what: 'the next move'}); return; }
    rows.push({t: l, kind: 'line'}); });
  return rows; }
function takeFile(){ const a = S.ask; if(!a || a.kind !== 'take') return; const st = byId(a.st), keep = (a.rows || []).filter(r => r.kind);
  if(!st || !keep.length){ note(a.rows && a.rows.length ? 'Nothing new to file · Esc closes' : 'Paste the answer first (⌘V)'); return; }
  if(a.q && a.phase === 'answer') keep.unshift({t: 'Asked the AI: ' + a.q.replace(/\s+/g, ' '), kind: 'line'});   // the question goes in the record with its answer
  pushUndo(); const Ls = new Set(); for(const r of keep){ const L = logAppend(st, r.t), i = L.notes.split('\n').length - 1; Ls.add(L); if(CLOCK_LEAD.test(r.t)) stampsFromClock(L); if(r.kind === 'value') fieldTook(L, i, true); }
  const made = [...Ls].flatMap(L => settleEdit(L));   // Dec 23: a [[name]] in the answer that is no note yet becomes a reference card, as a line typed in the log does when it closes
  stateSyncAll(); S.m.takeIns = (S.m.takeIns || 0) + 1; const back = a.back, vals = keep.filter(r => r.kind === 'value').length, left = a.rows.length - keep.length;
  S.ask = null; renderAsk(); if(back && byId(back)){ const s0 = S.undo.at(-1); openEditor(back); if(S.ed) S.ed.appS = s0; } else { render(); focusSel(); }   // Dec 23: the note it came from opens again, and u there takes the lines back, as the note says
  note(`Filed ${keep.length} line${keep.length > 1 ? 's' : ''} in ${st.t}’s log${vals ? ` (${vals} value${vals > 1 ? 's' : ''})` : ''}${left ? ` · left out ${left}` : ''} · u takes them back${made.length ? '. ' + made.join('. ') : ''}`); }
function takeShow(){ const a = S.ask, el = $('#takep'); if(!a || a.kind !== 'take' || !el) return; if(a.phase === 'ask' || a.phase === 'wait'){ el.innerHTML = ''; return; } const rows = a.rows || [], keep = rows.filter(r => r.kind), left = rows.length - keep.length;
  el.innerHTML = !rows.length ? '' : `<div class="tkh">${keep.length ? `${keep.length} line${keep.length > 1 ? 's' : ''} into the log` : 'Nothing new'}${left ? ` · ${left} left out` : ''}</div>` + rows.slice(0, 12).map(r => `<div class="tkr${r.kind ? '' : ' out'}"><code>${esc(r.t)}</code><span>${esc(r.kind ? r.what || '' : r.out)}</span></div>`).join('') + (rows.length > 12 ? `<div class="tkr out"><span>and ${rows.length - 12} more</span></div>` : '');
  const b = $('#ask [data-tk]'); if(b) b.disabled = !keep.length; }
mod('handoff', {
  run: {ai: () => briefCopy(), paste: () => takeIn()},
  ask: {take: {render: takeRender, key: (k, a) => { if(k === '<CR>'){ if(a.phase === 'ask') takeAsk(); else if(a.phase !== 'wait') takeFile(); } else { const ta = $('#takei'); if(ta && !ta.disabled) ta.focus(); } return true; }}},
  faq: {Capture: '<dt>Hand a band to an AI and take its answer back</dt><dd><b>:ai</b> copies the band (the next time, only what is new). Paste it into any AI. <b>:paste</b>, paste its answer, see where each line goes, <b>↵</b>.</dd>'}});
$('#ask').addEventListener('input', e => { if(e.target.id !== 'takei' || !S.ask || S.ask.kind !== 'take') return; if(S.ask.phase === 'ask'){ S.ask.q = e.target.value; return; }
  S.ask.text = e.target.value; const st = byId(S.ask.st); S.ask.rows = st ? takeParse(e.target.value, st) : []; takeShow(); }, true);
$('#ask').addEventListener('keydown', e => { if(e.target.id !== 'takei') return; e.stopPropagation(); if(e.isComposing) return; const a = S.ask;
  if(e.key === 'Enter' && !e.shiftKey){ e.preventDefault(); if(a && a.phase === 'ask') takeAsk(); else takeFile(); } else if(e.key === 'Escape' || (e.ctrlKey && e.key === '[')){ e.preventDefault(); closeTop(); } }, true);
$('#ask').addEventListener('click', e => { if(!S.ask || S.ask.kind !== 'take') return; if(e.target.closest('[data-tk]')) takeFile(); else if(e.target.closest('[data-tkask]')) takeAsk(); else if(e.target.closest('[data-tkcopy]')){ const bk = S.ask.back; if(typeof S.ask.stop === 'function') S.ask.stop(); S.ask = null;   /* Dec 23: a question still out to the AI is called off, as Esc does */ renderAsk(); if(bk && byId(bk)) openEditor(bk); briefCopy({hand: true}); } });
