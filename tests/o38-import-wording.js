async (page, ctx, bn) => {
  // Import line wording (HANDOFF-CLAUDE queue item 6, Nov 21). Fictional data only.
  // 1. After a calendar removal, a desk that has not heard of it yet sends its old copy: the line must not say this desk lacks the removed event.
  // 2. A damaged entry in a compressed zip: the rest comes in, and the line names the note ("Fictional note 1"), not its file, and says "damaged".
  if(typeof ctx === 'string') bn = ctx;
  const zlib = require('zlib'), browser = ctx.browser(), errs = [], out = {ok: {}, info: {}};
  const URL = 'file:///workspace/lifeos/DeskNotes.html?mine&now=2026-11-17T09:00';
  const open = async name => { const c = await browser.newContext(), p = await c.newPage(); p.on('pageerror', e => errs.push(name + ': ' + e.message)); p.on('dialog', d => d.accept()); await p.goto(URL); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(300);
    await p.evaluate(n => { const me = deskMe(); me.name = n; localStorage.setItem(MEKEY, JSON.stringify(me)); }, name); return {name, c, p}; };
  const files = d => d.p.evaluate(() => syncMake(false).files);
  const zipOf = fs => { const crcT = []; for(let n = 0; n < 256; n++){ let c = n; for(let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; crcT[n] = c >>> 0; }
    const crc = b => { let c = 0xFFFFFFFF; for(const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }, parts = [], cen = []; let off = 0;
    fs.forEach(f => { const raw = Buffer.from(f.text, 'utf8'), name = Buffer.from(f.name, 'utf8'); let data = zlib.deflateRawSync(raw); if(f.damage) data = Buffer.concat([Buffer.from([0xff, 0xff, 0xff]), data.subarray(3)]);
      const h = Buffer.alloc(30); h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x0800, 6); h.writeUInt16LE(8, 8); h.writeUInt32LE(crc(raw), 14); h.writeUInt32LE(data.length, 18); h.writeUInt32LE(raw.length, 22); h.writeUInt16LE(name.length, 26);
      const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(0x0800, 8); c.writeUInt16LE(8, 10); c.writeUInt32LE(crc(raw), 16); c.writeUInt32LE(data.length, 20); c.writeUInt32LE(raw.length, 24); c.writeUInt16LE(name.length, 28); c.writeUInt32LE(off, 42);
      parts.push(h, name, data); cen.push(c, name); off += 30 + name.length + data.length; });
    const cd = Buffer.concat(cen), e = Buffer.alloc(22); e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(fs.length, 8); e.writeUInt16LE(fs.length, 10); e.writeUInt32LE(cd.length, 12); e.writeUInt32LE(off, 16);
    return Buffer.concat([...parts, cd, e]).toString('base64'); };
  const recv = (d, b64) => d.p.evaluate(async b64 => { const u = Uint8Array.from(atob(b64), c => c.charCodeAt(0)); await ownImport(u.buffer); return document.querySelector('#note').textContent; }, b64);
  const ev = (uid, sum, h) => `BEGIN:VEVENT\r\nUID:${uid}\r\nDTSTART:20261118T${h}0000\r\nDTEND:20261118T${h}3000\r\nSUMMARY:${sum}\r\nEND:VEVENT\r\n`, ics = evs => `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Fictional//EN\r\n${evs}END:VCALENDAR\r\n`;
  const A = await open('Work'), B = await open('Home');
  // 1. removal, then a stale copy
  const FX = n => require('fs').readFileSync('/workspace/lifeos/tests/fixtures/' + n, 'utf8');   // the same .ics files the PR's try-steps use; both are named fictional-calendar.ics, since a removal counts only from the same calendar file
  await A.p.evaluate(t => icsImport(t, 'fictional-calendar.ics'), FX('calendar-before/fictional-calendar.ics'));
  for(let r = 0; r < 2; r++){ await recv(B, zipOf(await files(A))); await recv(A, zipOf(await files(B))); }
  await A.p.evaluate(t => icsImport(t, 'fictional-calendar.ics'), FX('calendar-after/fictional-calendar.ics'));
  const stale = await recv(A, zipOf(await files(B))); out.info.stale = stale;
  out.ok.removedEventIsNotLacked = !/holds 1 you do not/.test(stale) && !/Team lunch/.test(stale);
  out.ok.removedEventStaysGone = await A.p.evaluate(() => !liveCards().some(c => c.t === 'Team lunch (fictional)'));
  // 2. a damaged entry
  const C = await open('Laptop'); await C.p.evaluate(() => { for(let i = 1; i <= 4; i++){ const c = mk('Fictional note ' + i, {notes: 'line ' + i, created: iso(simNow())}); c.made = true; derive(c); S.cards.push(c); touch(c); } mineSave(); });
  const D = await open('Reader'); const fs = await files(C), i1 = fs.findIndex(f => /fictional-note-1\.md$/.test(f.name)); fs[i1].damage = true;
  const dn = await recv(D, zipOf(fs)); out.info.damaged = dn;
  out.ok.restComesIn = await D.p.evaluate(() => [2, 3, 4].every(i => liveCards().some(c => c.t === 'Fictional note ' + i)));
  out.ok.namesTheNoteAndSaysDamaged = /could not read “Fictional note 1” \(damaged\)/.test(dn);
  // 3. the ready-made fixture the owner can drop by hand (tests/fixtures/fictional-damaged-zip.html)
  const fx = require('fs').readFileSync('/workspace/lifeos/tests/fixtures/fictional-damaged-zip.html', 'utf8').match(/base64,([A-Za-z0-9+\/=]+)"/)[1];
  const E = await open('Fixture reader'); const fn = await recv(E, fx); out.info.fixture = fn;
  out.ok.fixtureSaysDamaged = /could not read “Fictional note 1” \(damaged\)/.test(fn) && await E.p.evaluate(() => [2, 3].every(i => liveCards().some(c => c.t === 'Fictional note ' + i)));
  await E.c.close();
  for(const d of [A, B, C, D]) await d.c.close();
  out.errs = errs; out.failed = Object.entries(out.ok).filter(([, v]) => v !== true).map(([k]) => k); out.pass = !out.failed.length && !errs.length; return out; }
