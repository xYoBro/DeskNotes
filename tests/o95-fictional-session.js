async (page, ctx) => {
  // No account, notes folder, AI or real clipboard. Restore the downloaded ZIP in a second browser context.
  const fs = require('fs'), ok = {}, info = {}, errors = [];
  const ev = (fn,arg) => page.evaluate(fn,arg), type = s => page.keyboard.type(s);
  const keys = async (...ks) => { for(const k of ks) await page.keyboard.press(k); };
  const cmd = async s => { await type(':' + s); await keys('Enter'); };
  const capture = async s => { await keys('Meta+k'); await type(s); await keys('Enter'); };
  const notes = t => ev(t => S.cards.find(x => x.t === t)?.notes,t);
  const open = t => ev(t => openEditor(S.cards.find(c => c.t === t).id), t);
  const url = 'file:///workspace/lifeos/DeskNotes.html?demo&now=2026-12-19T11:18';
  page.on('pageerror', e => errors.push(e.stack || e.message));
  await page.goto(url); await page.waitForFunction(() => window.__deskReady);
  ok.demo = await ev(() => !$('#bk').hidden && /reset.*close/i.test($('#bk').textContent) && $('#bk').getAttribute('role')==='status' && !$('#bk').onclick);
  await keys('Space','Space'); ok.recent = await ev(() => !trailStops().length && $('#layer').textContent.includes('Recent'));
  await keys('Escape','Escape');
  await ev(() => {
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async t=>{window.testBundle = t;}}});
    const add = (t,notes) => { const c=mk(t,{raw:true,place:'drawer',notes,created:iso(simNow())}); c.made=true; derive(c); setRef(c); S.cards.push(c); return c; };
    add('Ves','Health:: 5\n#crewtest'); add('Kai','Health:: 5\n#crewtest');
    add('Starfall ship','Hull:: 5\nSupplies:: 3'); add('Starfall','state: [[Starfall ship]]\n- [[Ves]]');
    add('Ember ship','Hull:: 7'); const ember=add('Ember','state: [[Ember ship]]\n- [[Kai]]');
    add('Ship reference','[[Starfall ship#Hull]]'); trailAdd(ember); render();
  });
  await keys('Space','Space'); await type('#crewtest');
  info.tags = await ev(() => S.find.res.filter(r=>r.kind==='card').map(r=>byId(r.id).t)); ok.crossBand = ['Ves','Kai'].every(t=>info.tags.includes(t));
  await keys('Escape','Escape'); await open('Ves'); await keys('G','i'); await type('#crewtest');
  await page.waitForTimeout(500);
  info.related = await ev(() => [...document.querySelectorAll('#conn .rel')].map(e=>e.innerText));
  ok.related = info.related.some(s=>s.includes('Kai') && s.includes('crewtest')) && !(await notes('Ember')).includes('Ves');
  await keys('Escape','Escape'); await ev(()=>trailAdd(resolve('ember'))); await open('Ember'); await keys('i','Meta+k'); await type('Hull:: 4 [[Starfall]]');
  info.bare = await ev(() => $('#cap i').innerText);
  ok.hint = /Ember ship/.test(info.bare) && info.bare.includes('[[Note#Field]]');
  await keys('Escape'); ok.cancel = (await notes('Ember ship')).includes('Hull:: 7');
  await keys('Meta+k'); await type('[[Starfall ship#Hull]]:: 4');
  info.qualified = await ev(() => $('#cap i').innerText);
  await keys('Enter','Escape','Escape');
  ok.qualified = info.qualified.includes('Starfall ship') && (await notes('Starfall ship')).includes('Hull:: 4') && (await notes('Ember ship')).includes('Hull:: 7');
  await open('Ship reference'); await keys('g','g','j','Control+]');
  ok.fieldLink = await ev(() => byId(S.ed.id).t === 'Starfall ship' && vbuf()[S.ed.v.cur.l].startsWith('Hull::'));
  await keys('f','4','Control+a'); const value = () => ev(() => $('#ed-notes').value.split('\n')[0]);
  const values = [await value()]; for(const key of ['Control+x','u','Control+r']){ await keys(key); values.push(await value()); }
  info.values = values; ok.adjust = values.join() === 'Hull:: 5,Hull:: 4,Hull:: 5,Hull:: 4';
  await keys('Control+o','Escape'); await open('Starfall');
  await capture('A raider boarded [[Starfall]]'); await capture('[[Ves#Health]]:: 3');
  ok.crew = (await notes('Ves')).includes('Health:: 3') && (await notes('Kai')).includes('Health:: 5') && (await notes('Ember ship')).includes('Hull:: 7');
  await cmd('ai'); ok.manual = await ev(() => !!window.testBundle?.includes('Starfall') && !S.ask);
  await cmd('paste'); await type('Hull:: 4'); await keys('Shift+Enter'); await type('Next: quiet port'); await keys('Shift+Enter'); await type('Next: quiet port');
  info.preview = await ev(() => $('#ask').innerText);
  ok.preview = ['Shift-Enter adds a line','Enter files','1 line into the log','already so','twice'].every(s=>info.preview.includes(s));
  const log = 'Starfall 2026-12', before = await notes(log);
  await keys('Enter'); ok.filed = !(before || '').includes('quiet port') && (await notes(log)).split('quiet port').length === 2;
  if(await ev(()=>!!S.ed)) await keys('Escape');
  await keys('u'); ok.undo = before === await notes(log);
  await capture('Next: quiet port [[Starfall]]'); await capture('Protected walk dec 28 @5p-6p');
  await keys('Space','Space'); await type('Ship reference'); await keys('ArrowDown');
  const bytes = Buffer.from([0,1,2,3,10,13,254,255]);
  const [chooser] = await Promise.all([page.waitForEvent('filechooser',{timeout:5000}),cmd('attach')]);
  await chooser.setFiles({name:'beacon.bin',mimeType:'application/octet-stream',buffer:bytes});
  await page.waitForFunction(()=>resolve('ship reference').notes.includes('files/beacon.bin'),null,{timeout:5000});
  await keys('Enter');
  await keys('g','g','j','j','0');
  const [file] = await Promise.all([page.waitForEvent('download',{timeout:5000}),keys('g','f')]);
  ok.followBytes = fs.readFileSync(await file.path()).equals(bytes); await keys('Escape');
  const [dl] = await Promise.all([page.waitForEvent('download',{timeout:5000}),cmd('backup')]);
  const buffer = fs.readFileSync(await dl.path()); info.zip = await ev(async b64=>{
    const buf = Uint8Array.from(atob(b64),c=>c.charCodeAt(0)).buffer;
    const files = await zipReadAll(buf);
    return {expected:ownPick('all').length,md:files.filter(f=>/\.md$/.test(f.name)&&!f.name.endsWith('.history.md')).length,
      skipped:files.skipped.length,log:files.some(f=>f.text?.includes('Next: quiet port')),attachment:zipEntries(buf).some(f=>f.name==='files/beacon.bin')};
  },buffer.toString('base64'));
  ok.zip = info.zip.expected === info.zip.md && !info.zip.skipped && info.zip.log && info.zip.attachment;
  const other = await ctx.browser().newContext({offline:true});
  try {
    const p = await other.newPage(); p.on('pageerror',e=>errors.push(e.stack || e.message)); await p.goto(url); await p.waitForFunction(()=>window.__deskReady);
    const local = await p.evaluate(() => S.desk.map(id=>byId(id).uid));
    ok.freshDemo = await p.evaluate(async()=>!resolve('starfall') && !await fileGet('beacon.bin'));
    await p.keyboard.press('?'); await p.keyboard.press('4');
    await p.locator('#ownfile').setInputFiles({name:dl.suggestedFilename(),mimeType:'application/zip',buffer});
    await p.waitForFunction(()=>!!resolve('starfall'),null,{timeout:6000}); await p.keyboard.press('Escape');
    info.restored = await p.evaluate(async()=>{
      const c=resolve('protected walk'),f=await fileGet('beacon.bin');
      return {span:c && [isoDay(c.plan),c.time,c.end],ship:resolve('starfall ship')?.notes,ember:resolve('ember ship')?.notes,
        last:resolve('starfall 2026-12')?.notes,linked:resolve('ship reference')?.notes,bytes:f && [...new Uint8Array(await f.arrayBuffer())]};
    });
    info.priority = await p.evaluate(() => ({slots:S.desk.map(id=>byId(id).uid),max:HAND_MAX,
      rendered:document.querySelectorAll('#hand .card').length, notice:$('#note').textContent, valid:check('restored')}));
    const slots = info.priority;
    ok.priority = slots.slots.length <= slots.max && slots.slots.length === slots.rendered && local.every((uid,i)=>slots.slots[i]===uid) && slots.valid && /Priority full/.test(slots.notice);
    const r=info.restored; ok.restore = r.span?.join() === '2026-12-28,1020,1080' && /Hull:: 4/.test(r.ship) && /Hull:: 7/.test(r.ember) && r.last?.includes('quiet port');
    ok.attachment = r.linked?.includes('files/beacon.bin') && !!r.bytes && Buffer.from(r.bytes).equals(bytes);
  } finally { await other.close(); }
  ok.noErrors = !errors.length; return {pass:Object.values(ok).every(Boolean),ok,info,errors};
}
