async (page, ctx) => {
  // A browser can guess the encoding of a .html file differently from the app's Blob.
  const fs = require('fs'), zlib = require('zlib');
  const root = 'file:///workspace/lifeos/', ok = {}, errors = [], web = [];
  ctx.on('request', r => { if(/^https?:/.test(r.url())) web.push(r.url()); });
  const book = fs.readFileSync('/workspace/lifeos/docs/guidebook.html','utf8');
  ok.earlyCharset = /^<!doctype html>/i.test(book) && /<meta charset="utf-8">/i.test(book.slice(0,512));
  const scan = async p => p.evaluate(async () => {
    await document.fonts.ready;
    const text = document.body.textContent;
    return {encoding:document.characterSet, mode:document.compatMode, heading:document.querySelector('#s4 h2')?.textContent,
      command:[...document.querySelectorAll('kbd')].filter(k=>k.textContent==='⌘K').length, symbols:['⌘','→','↵','·','–','☰','⌫'].every(s=>text.includes(s)),
      garbled:/�|âŒ|Â·|â€/.test(text), keys:[...document.querySelectorAll('kbd')].map(k=>k.textContent)};
  });
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(root+'docs/guidebook.html#s4');
  const direct = await scan(page);
  ok.direct = direct.encoding === 'UTF-8' && direct.mode === 'CSS1Compat' && direct.heading === 'Capture with ⌘K' &&
    direct.command > 10 && direct.symbols && !direct.garbled;
  await page.goto(root+'DeskNotes.html?demo&now=2026-12-19T11:18');
  await page.waitForFunction(()=>window.__deskReady);
  const gz = await page.locator('#guidebook').textContent();
  const embedded = zlib.gunzipSync(Buffer.from(gz,'base64')).toString('utf8');
  ok.oneHeader = ['<!doctype html>','<meta charset="utf-8">'].every(tag=>embedded.split(tag).length===2);
  await page.keyboard.press('?');
  const [p] = await Promise.all([ctx.waitForEvent('page',{timeout:8000}),page.keyboard.press('5')]);
  await p.waitForFunction(()=>location.protocol==='blob:' && !!document.querySelector('#s4 h2'));
  const inside = await scan(p);
  ok.sameKeys = direct.keys.length>100 && JSON.stringify(direct)===JSON.stringify(inside);
  ok.offline = !web.length;
  ok.noErrors = !errors.length;
  const summary = v=>({...v,keys:v.keys.length});
  return {pass:Object.values(ok).every(Boolean),ok,direct:summary(direct),embedded:summary(inside),web,errors};
}
