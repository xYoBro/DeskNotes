async page => {
  // Start in the demo with no card preselected by the test.
  const ok = {}, info = {}, errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const keys = async (...ks) => { for(const k of ks) await page.keyboard.press(k); };
  const cmd = async s => { await page.keyboard.type(':' + s); await keys('Enter'); };
  const ev = (f,arg) => page.evaluate(f,arg);
  const fresh = async () => {
    await page.goto('file:///workspace/lifeos/DeskNotes.html?demo&now=2026-12-19T11:18');
    await page.waitForFunction(() => window.__deskReady);
  };
  await fresh(); const stored=await ev(()=>byId(S.desk[0]).notes); await keys('Enter');
  info.first = await ev(() => byId(S.ed.id).t);
  ok.one = await ev(prior => S.ed.id === S.desk[0] && document.activeElement.id === 'ed-notes' && VT().value === byId(S.ed.id).t && byId(S.ed.id).notes===prior && VN().value === (prior.endsWith('\n')?prior:prior+'\n'),stored);
  const original = await ev(() => VN().value);
  await keys('i','j','k'); ok.jk = await ev(v => VN().value === v && S.ed.v.m === 'n',original);
  await fresh(); await keys('Space','1'); const selected = await ev(() => S.sel);
  const plan = await ev(id => byId(id).plan,selected);
  await keys('Enter'); info.today = await ev(() => byId(S.ed.id).t);
  ok.today = await ev(id => S.ed.id === id && document.activeElement.id === 'ed-notes',selected);
  await keys('Escape','m','2');
  ok.move = await ev(id => byId(id).plan === S.day + 1,selected);
  await keys('Meta+z'); info.undo = await ev(id => [byId(id).plan,S.sel],selected);
  ok.macUndo = info.undo[0] === plan && info.undo[1] === selected;
  await keys('Enter'); await cmd('keep'); ok.keep = await ev(id => byId(id).isRef && !S.ed,selected);
  await fresh();
  for(const [k,place] of ['desk','today','d1','d2','d3','d4','later','someday','drawer','stream'].entries()){
    if(!k) await keys('Space','1');
    await keys('Space',String(k));
    ok['place'+k] = await ev(p => p === 'stream' ? document.activeElement.id === 'stream' : here() === p,place);
  }
  await keys('Escape','Space','6','Control+d'); const next = await ev(() => S.sel);
  await keys('Control+u'); ok.pages = !!next && await ev(id => !!S.sel && id !== S.sel,next);
  await cmd('archive'); ok.archive = await ev(() => here() === 'archive');
  await cmd('tossed'); ok.tossed = await ev(() => here() === 'drawer' && /Nothing tossed/.test($('#note').textContent));
  ok.noErrors = !errors.length; return {pass:Object.values(ok).every(Boolean),ok,info,errors};
}
