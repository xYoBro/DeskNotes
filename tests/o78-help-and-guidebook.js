// o78 (Nov 30): the ? help, redesigned (again 7 Dec, as the design page's The screens: tab 1 is Screens). Five keys: 1–4 the tabs, 5 the guidebook, which is inside the page and opens with no network.
// Checks: every tab draws with no page error, one article for each topic in its list; All keys has a row for every key; Your notes keeps its buttons; 5, the Guidebook button and :guide each open the book in a new tab,
// offline, at the edition the page says, read as UTF-8 in standards mode with no garbled text and its own fonts with no network; the book in the page is docs/guidebook.html word for word.
async (page, ctx) => {
  const URL = 'file:///workspace/lifeos/DeskNotes.html?demo&now=2026-11-16T08:10', W = ms => page.waitForTimeout(ms || 200);
  const out = {ok: {}, failed: []}, errs = []; page.on('pageerror', e => errs.push(e.message));
  const web = []; if(ctx && ctx.route) await ctx.route('**/*', r => { const u = r.request().url(); if(/^(file|blob|data|about):/.test(u)) return r.continue(); web.push(u); return r.abort(); });   // offline: nothing leaves the machine
  await page.goto(URL); await W(400);
  await page.keyboard.type('?'); await W(250);
  // each tab opens on its own panel: a list of topics beside the page you read. What the topics say is for o112, help-reading and help-screens; here every tab draws, and nothing is left out of it
  const tab = async n => { await page.keyboard.press(String(n)); await W(150); return page.evaluate(() => { const h = document.getElementById('help'), ps = [...h.querySelectorAll('.hp-panel')].filter(x => !x.hidden), p = ps[0]; return {on: h.classList.contains('on') && ps.length === 1, sel: h.querySelector('.ht .on')?.textContent.trim() || '', topics: [...p.querySelectorAll('.topicIndex button')].map(b => b.textContent), arts: p.querySelectorAll('.reading > article').length, text: p.textContent}; }); };
  const whole = t => t.on && t.topics.length > 3 && t.arts === t.topics.length;
  const t1 = await tab(1); out.ok.here = whole(t1) && /^Screens/.test(t1.sel) && t1.topics[0] === 'Priority';   // the screen you were on comes first
  const t2 = await tab(2); out.ok.howdo = whole(t2) && /^How do I/.test(t2.sel);
  const t3 = await tab(3); out.ok.keys = whole(t3) && /^All keys/.test(t3.sel) && ['On an open card', 'The time cursor', 'Review'].every(g => t3.topics.includes(g)) && /930 45m/.test(t3.text) && /its next look/.test(t3.text);
  out.ok.everyRow = await page.evaluate(() => KEYMAP.every((r, i) => { const e = document.querySelector(`#help [data-km="${i}"]`); return e && e.firstChild.textContent === r.d && (!r.x || e.querySelector('small').textContent === r.x); }));
  const t4 = await tab(4); out.ok.notes = whole(t4) && /^Your notes/.test(t4.sel) && /Last export/.test(t4.text) && await page.evaluate(() => ['backup', 'all', 'today', 'week', 'since', 'import'].every(k => document.querySelectorAll(`#help [data-own="${k}"]`).length === 1));
  out.ok.edition = await page.evaluate(() => { const e = document.getElementById('guidebook'); return !!e && /^\d+\.\d+$/.test(e.dataset.edition) && e.textContent.trim().length > 50000; });
  out.edition = await page.evaluate(() => document.getElementById('guidebook').dataset.edition);
  const open = async how => { const [p] = await Promise.all([ctx.waitForEvent('page', {timeout: 8000}), how()]); await p.waitForLoadState('domcontentloaded').catch(() => {}); await p.waitForFunction(() => location.protocol === 'blob:' && document.title, null, {timeout: 8000}).catch(() => {});
    const r = await p.evaluate(async () => { const t = document.body.textContent; return {proto: location.protocol, title: document.title, ed: (document.getElementById('ed') || {}).textContent || '', h: t.length, cs: document.characterSet, mode: document.compatMode, glyphs: ['·', '☰', '→', '⌘', '↵', '–'].every(g => t.includes(g)), fonts: await Promise.all(['500 16px "Barlow Condensed"', '700 16px "Barlow Condensed"', '400 16px Inter', '600 16px Inter', '400 16px "JetBrains Mono"', '400 16px "Source Serif 4"', '400 16px Caveat'].map(f => document.fonts.load(f, 'Ag·').then(l => l.length > 0 && l.every(x => x.status === 'loaded'), () => false))),   /* a face only loads when used: load each, as a page further on would */ garbled: (t.match(/.{0,15}(?:Â[\u0080-\u00bf·]|Ã[\u0080-\u00bf]|â[\u0080-\u00bf€˜™œ]).{0,15}/g) || []).slice(0, 3)}; }).catch(e => ({err: String(e)}));
    if(process.env.O_SHOTS && !shot){ shot = 1; await p.setViewportSize({width: 1512, height: 982}); await p.screenshot({path: process.env.O_SHOTS + '/o78-guidebook.png'}); } await p.close(); return r; };
  let shot = 0;
  const g5 = await open(() => page.keyboard.press('5')); out.ok.key5 = g5.proto === 'blob:' && /guidebook/i.test(g5.title) && g5.ed.startsWith(out.edition) && g5.h > 20000; out.g5 = {title: g5.title, proto: g5.proto, h: g5.h, cs: g5.cs, mode: g5.mode, garbled: g5.garbled, ed: g5.ed.slice(0, 40), err: g5.err};
  out.ok.utf8 = g5.cs === 'UTF-8' && g5.glyphs === true && !(g5.garbled || ['x']).length;   // Nov 30: the book had opened as Latin-1 (· showed as Â·)
  out.ok.standardsMode = g5.mode === 'CSS1Compat';
  out.ok.fontsOffline = Array.isArray(g5.fonts) && g5.fonts.every(Boolean); out.g5.fonts = g5.fonts;   // its own fonts, from inside the page: with no network it looks as it does online
  out.ok.note = await page.evaluate(() => /Opened the guidebook/.test(document.body.textContent));
  const gb = await open(() => page.click('#help .ht [data-guide]')); out.ok.button = gb.proto === 'blob:' && gb.ed.startsWith(out.edition);
  await page.keyboard.press('Escape'); await W(150);
  const gc = await open(async () => { await page.keyboard.type(':'); await W(100); await page.keyboard.type('guide'); await W(100); await page.keyboard.press('Enter'); }); out.ok.command = gc.proto === 'blob:' && gc.ed.startsWith(out.edition);
  const fs = require('fs'), zlib = require('zlib');
  const gz = await page.evaluate(() => document.getElementById('guidebook').textContent.trim());
  const inApp = zlib.gunzipSync(Buffer.from(gz, 'base64')).toString('utf8'), book = fs.readFileSync('/workspace/lifeos/docs/guidebook.html', 'utf8');
  out.ok.sameBook = inApp.startsWith('<!doctype html>') && inApp.replace(/<style>\n[\s\S]*?<\/style>\n/, '') === book.replace(/<link[^>]*href="guidebook-fonts\.css"[^>]*>\n?/, '') && !/fonts\.(googleapis|gstatic)\.com/.test(inApp);   // the book itself, word for word, with its fonts inside it in place of the link to them
  out.ok.noWeb = !web.length; out.web = web.slice(0, 5);
  out.errs = errs; out.ok.noErrors = !errs.length;
  out.failed = Object.entries(out.ok).filter(([, v]) => !v).map(([k]) => k); out.pass = !out.failed.length; return out;
}
