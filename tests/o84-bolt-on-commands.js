async (page, ctx, bn) => {
  // The bolt-ons are commands (one grammar, 7 Dec 2026; they sat under Space , from 5 Dec): :ai hands a band out, :paste takes an answer back, :template starts
  // from a template. The core keys stay closed, and Space , answers with the commands for a month. Fictional cards only.
  if(typeof ctx === 'string') bn = ctx;
  const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('dialog', d => { errs.push('dialog: ' + d.message().slice(0, 60)); d.dismiss(); });
  await page.clock.install({time: new Date('2026-11-16T20:10:00')});
  const URL = 'file:///workspace/lifeos/DeskNotes.html?demo&now=2026-11-16T20:10&cixcheck', out = {ok: {}, info: {}};
  const W = ms => page.waitForTimeout(ms || 150), ev = (f, a) => page.evaluate(f, a), K = async (...ks) => { for(const k of ks){ await page.keyboard.press(k); await W(60); } };
  await page.goto(URL); await ev(() => localStorage.clear()); await page.reload(); await W(500);
  await ev(() => { window.__clip = null; navigator.clipboard.writeText = t => { window.__clip = t; return Promise.resolve(); }; });
  const sel = () => ev(() => { const c = S.cards.find(c => !c.logBy && !c.isRef && group(c) === 'today'); if(!c) return null; go('today'); S.sel = c.id; render(); return c.t; });
  const calm = async () => { for(let i = 0; i < 4; i++){ await K('Escape'); await W(80); } };
  const cmd = async c => { await page.keyboard.press(':'); await W(80); await page.keyboard.type(c); await W(80); await page.keyboard.press('Enter'); await W(300); };
  const noteTxt = () => ev(() => document.querySelector('#note').textContent.trim());

  // 1. the rows: :ai, :paste and :template are commands that run; no key and no Space , group holds them
  out.info.rows = await ev(() => KEYMAP.filter(r => ['ai', 'paste', 'template'].includes(r.c)).map(r => r.k + '=' + r.c + (r.run ? '' : '!') + (r.ld ? ' ld' : '') + (r.grp ? ' grp' : '')));
  out.ok.groupRows = ['ai', 'paste', 'template'].every(c => out.info.rows.includes(':' + c + '=' + c)) && !(await ev(() => KEYMAP.some(r => r.grp === ',')));
  out.ok.coreClosed = await ev(() => !KEYMAP.some(r => r.ld && !r.grp && ['y', 'i', 'f'].includes(r.k)));

  // 2. Space , is retired: it names the commands and changes nothing
  const n0 = await ev(() => S.cards.length);
  await K('Escape', 'Escape', 'Space', ','); await W(200); out.info.n2 = await noteTxt();
  out.ok.stripShows = /^now: :ai hands the band off · :paste takes the answer back/.test(out.info.n2) && (await ev(() => !S.pk.p && !S.ask))
    && (await ev(() => S.cards.length)) === n0;

  // 3. :ai on a band's note copies its brief; the old Space y copies nothing
  const t = await sel(); out.ok.found = !!t;
  await K('Space', 'y'); await W(300); out.ok.oldSpaceYIdle = (await ev(() => window.__clip)) === null && !(await ev(() => S.ask));
  await calm(); await sel();
  await cmd('ai'); await W(200); const b = await ev(() => window.__clip); out.info.brief = b && b.slice(0, 80);
  out.ok.groupYCopies = !!b && b.startsWith('# ' + t);

  // 4. :paste opens the answer box; Esc closes it
  await calm(); await sel(); await cmd('paste');
  out.info.ask = await ev(() => S.ask && S.ask.kind); out.ok.groupIOpens = out.info.ask === 'take'; await calm(); out.info.after4 = await ev(() => [S.ask && S.ask.kind, S.pk.p, S.mode]);
  out.ok.escCloses = !out.info.after4[0];

  // 5. a command that is not there says so; nothing changes
  await calm(); await cmd('zzq'); out.info.n5 = await noteTxt(); out.ok.unknownSays = !!out.info.n5 && (await ev(() => S.cards.length)) === n0;
  await calm();

  // 6. :template lists the templates (and the note you are on, last)
  await sel(); await cmd('template'); out.info.f = await ev(() => S.ask && S.ask.kind); out.ok.groupFReaches = out.info.f === 'tpl';
  await calm();

  // 7. help teaches the commands and not the old keys
  out.ok.help = await ev(() => /<b>:ai<\/b>/.test(faqHTML()) && /<b>:template<\/b>/.test(faqHTML()) && !/Space , [yif]|<b>Space y<\/b>|<b>Space f<\/b>|<b>Space i<\/b>/.test(faqHTML()));

  out.errs = errs; out.failed = Object.entries(out.ok).filter(([, v]) => !v).map(([k]) => k); out.pass = !out.failed.length && !errs.length; return out; }
