/* Bolt-on: an AI beside DeskNotes (Nov 30). Off until you give it an address; with none, the hand-off works by hand (:ai, paste, :paste).
   :ai http://localhost:11434 llama3.2   sets the address of a chat server on this network and the model to ask (any server that speaks the common
                                          OpenAI-style chat API: llama.cpp, Ollama, LM Studio, vLLM, or one at work)
   :ai key …   a key, when the server wants one     :ai off   back to by hand     :ai   says what is set
   Then :ai asks it in place of copying: type or dictate a question (or none: what comes next), ↵ sends the band and the question, and the answer
   lands in the same box :paste shows, each line with where it goes; ↵ files them, u takes them back. Nothing is sent but on that ↵, and nothing is
   filed but on the second. It needs the hand-off bolt-on (briefText, takeIn, takeFill), and does nothing without it.
   For Claude, Codex or Gemini on a subscription: tools/ai-bridge.py on the Mac answers this same request by running that AI's own command.
   Keeps no data in the notes: the address, model and key are a note to itself in this browser (desknotes-ai); they never go in a note or a zip */
const AIKEY = 'desknotes-ai';
function aiGet(){ try{ const v = JSON.parse(localStorage.getItem(AIKEY) || 'null'); return v && v.url ? v : null; }catch(_){ return null; } }
function aiSet(v){ try{ if(v) localStorage.setItem(AIKEY, JSON.stringify(v)); else localStorage.removeItem(AIKEY); }catch(_){} }
/* a bare address gets the usual path: http://host:port → …/v1/chat/completions; …/v1 → …/v1/chat/completions; one that already ends in a chat path is kept */
function aiURL(u){ u = String(u || '').trim(); if(!/^https?:\/\//i.test(u)) u = 'http://' + u; let x; try{ x = new URL(u); }catch(_){ return null; }
  if(/\/(chat\/completions|api\/chat)\/?$/.test(x.pathname)) return x.href.replace(/\/$/, '');
  return x.origin + x.pathname.replace(/\/+$/, '').replace(/\/v1$/, '') + '/v1/chat/completions'; }
const AI_HOW = 'You are helping in DeskNotes, a plain-text notebook. Answer only with lines that can go into its log as they are, all of them in one ```text block: `Name:: value` sets a value, `[[Note#Name]]:: value` sets one on another note, `next: …` is the next move, any other line is a plain line. Leave out lines the log already has. Keep anything else you want to say short, outside the block.';
function aiCmd(v){ const m = /^ai\b\s*(.*)$/i.exec(v); if(!m) return false; const arg = m[1].trim(), cur = aiGet();
  if(!arg) return false;   // Dec 7: :ai alone hands the band off (the hand-off bolt-on), which asks this AI when one is set; :ai ? says which
  if(arg === '?'){ note(cur ? `The AI is ${cur.model || 'the server'} at ${aiHostOf(cur.url)}${cur.key ? ', with a key' : ''} · :ai asks it · :ai off goes back to by hand` : 'No AI is set: :ai copies, :paste takes the answer back · :ai http://… model sets one on this network'); return true; }
  if(/^off$/i.test(arg)){ aiSet(null); note('The AI is off · :ai copies the band again, :paste takes the answer back'); return true; }
  const k = /^key\s+(\S+)$/i.exec(arg); if(k){ if(!cur){ note('Set the address first: :ai http://… model'); return true; } aiSet({...cur, key: k[1]}); note(`Key set for ${aiHostOf(cur.url)} · it stays in this browser, never in a note`); return true; }
  const [u, ...rest] = arg.split(/\s+/), url = aiURL(u); if(!url){ note('Not an address · try :ai http://localhost:11434 llama3.2'); return true; }
  const keep = cur && new URL(cur.url).host === new URL(url).host ? cur.key : undefined;   // a key goes with its server, never to a new one
  aiSet({url, model: rest.join(' ') || (cur && new URL(cur.url).host === new URL(url).host ? cur.model : ''), key: keep});
  note(`:ai now asks ${rest.join(' ') || 'the AI'} at ${new URL(url).host} · nothing is sent until you press ↵ · :ai off goes back to by hand`); return true; }
/* ↵ in the box: one request, the whole band each time (the server keeps nothing between asks), then the answer goes into the box for a look */
function aiSend(a, brief, q){ const cfg = a.ai; if(!cfg || !cfg.url) return false;
  const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 120000), hd = {'Content-Type': 'application/json'}; if(cfg.key) hd.Authorization = 'Bearer ' + cfg.key;
  const body = {model: cfg.model || undefined, stream: false, messages: [{role: 'system', content: AI_HOW}, {role: 'user', content: brief + '\n## My question\n' + (q || 'What comes next?') + '\n'}]};
  a.stop = () => ctl.abort(); S.m.aiAsks = (S.m.aiAsks || 0) + 1;
  fetch(cfg.url, {method: 'POST', headers: hd, body: JSON.stringify(body), signal: ctl.signal}).then(async r => {
    const txt = await r.text(); if(!r.ok){ let m = ''; try{ const e = JSON.parse(txt).error; m = typeof e === 'string' ? e : e && e.message || ''; }catch(_){}   // the bridge and most servers say why in error.message
      throw new Error(m ? m.replace(/\s+/g, ' ').slice(0, 240) : `the server said ${r.status}${txt ? ': ' + txt.replace(/\s+/g, ' ').slice(0, 90) : ''}`); }
    let j; try{ j = JSON.parse(txt); }catch(_){ throw new Error('the answer was not the chat API’s'); }
    const out = j && (j.choices && j.choices[0] && (j.choices[0].message ? j.choices[0].message.content : j.choices[0].text) || j.message && j.message.content || j.response);
    if(!out || !String(out).trim()) throw new Error('the answer was empty'); takeFill(a, String(out)); })
  .catch(e => takeFail(a, e && e.name === 'AbortError' ? (S.ask === a ? 'No answer in two minutes · ↵ asks again, Copy instead does it by hand' : '') : `Could not ask ${aiHostOf(cfg.url)}: ${e instanceof TypeError ? (/^(localhost|127\.0\.0\.1)(:|$)/.test(new URL(cfg.url).host) ? 'nothing answered on this Mac; is the server or the AI bridge running? (python3 tools/ai-bridge.py; Ollama needs OLLAMA_ORIGINS=*)' : 'no answer to this page; is the server running, and does it take pages opened from a file? (Ollama: set OLLAMA_ORIGINS=*)') : e && e.message || e} · ↵ asks again, or Copy instead`))
  .finally(() => clearTimeout(tm)); return true; }
mod('ai', {
  cmd: aiCmd,
  handOut: () => { const cfg = aiGet(); if(!cfg || typeof takeIn !== 'function') return false; takeIn({ai: cfg}); return true; },
  aiSend,
  faq: {Capture: '<dt>Ask an AI on this network from DeskNotes</dt><dd>Once: <b>:ai http://… model</b>. Then <b>:ai</b>, say or type a question, <b>↵</b>; its lines show where they go; <b>↵</b> files them. <b>:ai off</b> stops it.</dd>'
    + '<dt>Ask Claude, Codex or Gemini on my plan</dt><dd>In Terminal on your Mac: <b>python3 tools/ai-bridge.py</b>. Type the two lines it prints. <b>:ai http://localhost:8484 codex</b> or <b>gemini</b> switches. Only on that Mac.</dd>'}});
