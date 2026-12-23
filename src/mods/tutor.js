/* Bolt-on: learning by doing (Dec 23). :tutor is a run of short moves for someone who knows vim, about five minutes at speed. :refresher is the same moves as goals with
   the keys hidden, for someone who has been away.
   Both happen in a practice window laid over the desk: a strip on top that says what to do, and under it a second, whole DeskNotes in a frame, opened on ?seed=empty, a sample
   desk that is kept nowhere. So the keys are the real ones, nothing in the way of the app is simulated, and your own notes are never touched. A step passes when the practice desk
   shows the result, however you got there. While the window is up no key, wheel, paste or drop reaches your own desk (ttGuard), and the practice desk can't reach this browser's storage (the start of app.html). Nothing is locked and there is no Next: Shift → plays the step for you and goes on, :q on the practice board leaves.
   A step's keys are written once, in STEPS and GOALS. The strip draws them, Shift → plays them, and tests/o128-tutor.js types them in Chrome, so a key that changes breaks the test, not the lesson.
   Uses are only words: every use teaches the same moves.
   Keeps one small record in this browser (desknotes-tutor): the use you picked, what you finished, and the last day you opened the desk, so it can say once that you have been away */

const USES = [
  {id: 'play', name: 'Play a campaign', what: 'hit points, supplies, vows', band: 'Ashfall', is: 'a campaign', event: 'The bridge at Harrow is out.', who: 'Ves', does: 'wants a toll.', next: 'pay Ves at dawn',
    k: 'Health', v0: '5/5', v1: '3', d: -1, v3: '5', hit: 'An arrow finds you.', later: 'You rest at the inn.', k2: 'Health', w1: '4', w2: '1', todo: 'Buy dice', loose: ['Book the table', 'Print the map', 'Text the group'], old: ['Return the dice tray', 'Look up the fire rule'], own: ['Health:: 5/5', 'Supply:: 5/5'], then: 'project'},
  {id: 'gm', name: 'Run a game', what: 'clocks, wounds, what they know', band: 'Harrow Deep', is: 'a game you run', event: 'The vault door is open.', who: 'Crawler', does: 'is loose below.', next: 'open on the alarm',
    k: 'Doom', v0: '0/6', v1: '2', d: 1, v3: '5', hit: 'The players waste an hour.', later: 'They trip the alarm.', k2: 'Wounds', w1: '1', w2: '2', todo: 'Print the map', loose: ['Pick the music', 'Text the players', 'Charge the tablet'], old: ['Name the innkeeper', 'Cut the long intro'], own: ['Doom:: 0/6', 'Crew left:: 4'], then: 'house'},
  {id: 'project', name: 'Move a project', what: 'what is done, who is blocking', band: 'Launch', is: 'a project', event: 'The date is the 14th.', who: 'Contract', does: 'is with legal.', next: 'call legal first thing',
    k: 'Checklist', v0: '0/9', v1: '3', d: 1, v3: '7', hit: 'Three items close.', later: 'The week goes well.', k2: 'Status', w1: 'signed', w2: 'filed', todo: 'Send the invite', loose: ['Book the room', 'Update the slides', 'Reply to Sam'], old: ['Ask about parking', 'Old agenda'], own: ['Checklist:: 0/9', 'Blocked by:: nobody'], then: 'play'},
  {id: 'house', name: 'Keep up a house', what: 'paint, filters, last done', band: 'House', is: 'your house', event: 'The hall paint is Linen White.', who: 'Furnace', does: 'takes a 16x25 filter.', next: 'measure the stairs',
    k: 'Rooms', v0: '0/6', v1: '2', d: 1, v3: '5', hit: 'Two rooms are painted.', later: 'A long weekend of painting.', k2: 'Filter', w1: 'dec 20', w2: 'mar 20', todo: 'Order the filter', loose: ['Call the plumber', 'Return the drill', 'Water the plants'], old: ['Find the spare key', 'Measure the shelf'], own: ['Rooms:: 0/6', 'Filter changed:: dec 20'], then: 'play'},
  {id: 'study', name: 'Read or study', what: 'the page you are on, scores', band: 'Mosses', is: 'a subject', event: 'Moss grows where water lingers.', who: 'Chapter 3', does: 'is the hard one.', next: 'redo the figure on page 60',
    k: 'Page', v0: '0/480', v1: '62', d: 1, v3: '120', hit: 'You read to page 62.', later: 'You read all evening.', k2: 'Score', w1: '7/10', w2: '9/10', todo: 'Renew the book', loose: ['Sharpen pencils', 'Print the notes', 'Book a desk'], old: ['Find the lecture', 'Copy the chart'], own: ['Page:: 0/480', 'Chapter:: 1'], then: 'project'},
  {id: 'fix', name: 'Fix something live', what: 'the suspect, the error rate', band: 'Outage', is: 'a live problem', event: 'Checkout times out.', who: 'Database', does: 'is the suspect.', next: 'add the missing index',
    k: 'Errors', v0: '90', v1: '40', d: -1, v3: '2', hit: 'A restart helps a little.', later: 'The fix goes out.', k2: 'Disk', w1: '91%', w2: '60%', todo: 'Write it up', loose: ['Tell support', 'Thank the night shift', 'Order lunch'], old: ['Rotate the logs', 'Close the old ticket'], own: ['Errors:: 90', 'Suspect:: unknown'], then: 'house'}];
const useOf = id => USES.find(u => u.id === id) || USES[0];

/* ---------- keys, written as they are pressed: ⌘K «typed text» ↵ ---------- */
const TT_KEY = {'↵': ['Enter', 'Enter'], Esc: ['Escape', 'Escape'], Space: [' ', 'Space'], '⌘K': ['k', 'KeyK', 'meta'], 'CTRL-A': ['a', 'KeyA', 'ctrl'], 'CTRL-X': ['x', 'KeyX', 'ctrl']};
const ttSplit = s => [...s.matchAll(/«([^»]*)»|(\S+)/g)].map(m => m[1] != null ? {t: m[1]} : {k: m[2]});
const TT_MAC = /Mac|iPhone|iPad/.test(navigator.platform || 'Mac');
const ttWords = s => TT_MAC ? s : String(s).replace(/⌘K/g, 'Ctrl K');
const ttKeys = s => ttSplit(s).map(x => x.t != null ? `<code>${esc(x.t)}</code>` : `<kbd>${esc(x.k === '⌘K' && !TT_MAC ? 'Ctrl K' : x.k)}</kbd>`).join('');

/* ====================== the practice desk's side: it runs inside the frame, reads the real state and says how the step stands ====================== */
const TT_IN = /[?&]tutor=desk\b/.test(location.search) && window.parent !== window;
const T = {i: -1, steps: [], use: USES[0], band: null, looked: new Set(), saw: {}, was: '', t0: 0, last: 0, start: 0, show: false, playing: false, pace: 1};
const ttBand = () => T.band && byId(T.band), ttByT = t => S.cards.find(c => c.t.toLowerCase() === t.toLowerCase() && c.place !== 'archive'), ttLive = c => c.place !== 'archive' && !c.occOf && !c.logBy;
/* every line written in a log: a line counts once it has its time, which is when you leave it */
const ttLines = () => S.cards.filter(c => isLog(c)).flatMap(L => L.notes.split('\n').map((l, i) => ({l: noLid(l).trim(), at: L.stamps[i], L})).slice(1).filter(x => x.l && x.at));
const ttRows = () => ttLines().map(x => ({...x, f: fieldIn(x.l)})).filter(x => x.f && x.f.v);
const ttIn = b => { const c = S.ed && byId(S.ed.id); return !!(c && b && stopOf(c) === b); };
const ttVal = (c, k) => c ? fieldVal(c, k.toLowerCase()) : null;
const ttIs = (v, want) => v != null && nv(v).split(/\s*\/\s*/)[0].toLowerCase() === want.split('/')[0].toLowerCase() || nv(v || '').toLowerCase() === want.toLowerCase();
const ttNew = () => S.cards.filter(c => ttLive(c) && !T.had.has(c.id) && !c.isRef);
const ttTurn = () => { const b = ttBand(), n = b && turnOf(b).next; return n ? n.t + n.k : ''; };
function ttMake(t, notes, day, ago){ const at = stampAt(-(ago || 0), 9 * 60 + S.cards.length); const c = mk(t, {place: 'drawer', created: at, notes: notes || ''}); c.made = true; c.arrived = -(ago || 0); derive(c); S.cards.push(c); if(day != null) writePlan(c, 'plan', day, null); derive(c); setRef(c); return c; }
/* three cards in Today, and two caught yesterday that still want an answer */
const ttLoose = n => { const have = S.cards.filter(c => T.use.loose.some(t => c.t.startsWith(t)) && ttLive(c) && c.plan === S.day).length; T.use.loose.slice(0, Math.max(0, n - have)).forEach(t => ttMake(t, '', S.day)); render(); };
const ttOld = n => { if(inboxCards().length < n) T.use.old.slice(0, n - inboxCards().length).forEach(t => ttMake(t, '', -1, 1)); render(); };
/* a band as you would find it after three weeks: values on its card, a log, a next line, a place on the trail */
function ttSeed(u, days){ let b = ttByT(u.band); if(b) return b; b = ttMake(u.band, `${u.k}:: ${u.v0}`, null, days); if(!ttByT(u.who)) ttMake(u.who, '', null, days);
  const L = [u.event, `[[${u.who}]] ${u.does}`, `[[${u.who}#${u.k2}]]:: ${u.w1}`, `next: ${u.next}`].map(l => { const L = logAppend(b, l); if(fieldIn(l)) fieldTook(L, L.notes.split('\n').length - 1, true); return L; }).at(-1);
  const back = s => s && isoS(new Date(new Date(s.replace(' ', 'T')) - days * 864e5)); L.stamps = L.stamps.map(back); trailAdd(b); const R = S.cards.find(isTrail); if(R) R.stamps = R.stamps.map((s, i) => i === R.stamps.length - 1 ? back(s) : s);
  L.arrived = -days; WHERE.band = b; TRL = null; settleEdit(L); touch(L); render(); return b; }

/* where a step starts, for Shift → and for saying what is in the way */
const TT_AT = {
  any: [() => true, () => {}],
  board: [() => !S.ed, () => {}],
  band: [() => ttIn(ttBand()), () => { openCard(ttBand().id); if(S.ed.v.m === 'i') toNormal(); }],
  log: [() => ttIn(ttBand()) && isLog(byId(S.ed.id)), () => { openCard(ttBand().id); logKey(); }],
  today: [() => !S.ed && S.mode === 'today', () => { if(S.mode !== 'today') go('today'); S.spread = null; const l = loose(); if(l.length){ S.zone = 'pal'; S.sel = l[0].id; } renderLayer(); focusSel(); }]};
TT_AT.lines = [TT_AT.log[0], () => { TT_AT.log[1](); toNormal(); const B = vbuf(); let l = B.length - 1; while(l > 1 && !(fieldIn(B[l]) && !fieldIn(B[l]).to)) l--; vplace({l, c: 0}, 'n'); }];
function ttSettle(){ if($('#help').classList.contains('on')) toggleHelp(false); if(quickFindBox.open) quickFindLeave(); syncClose(); document.querySelectorAll('dialog[open]').forEach(d => d.close()); if(S.cmd) closeCmd(); if(S.band) bandClose();
  if($('#cap').classList.contains('on')) capClose(false); CAPDRAFT = ''; if(S.ed) closeEditor(true); OWE = null; S.trail = []; S.ask = null; S.tc = null; S.hf = null; if(S.vis) visEnd(); peekClose(); pkClear(); if(S.mode === 'review') back(); render(); }

/* ---------- the run. go: what to do · keys · why: the one thing worth knowing · ok: the desk shows it · got: what just happened · row: its line on the card at the end ---------- */
const RINGS = ['The loop', 'Live values', 'The day', 'Coming back', 'From memory'];
/* what the desk says about the value a use tracks: the first field on the band's own card, else the newest one in a log */
const ttKeyOf = () => { const b = ttBand(), f = b && fieldsNow(b); return f && f.size ? (f.has(T.use.k.toLowerCase()) ? T.use.k.toLowerCase() : [...f.keys()][0]) : null; };
const ttHeld = () => { const k = ttKeyOf(); return k ? ttVal(ttBand(), k) : null; }, ttOwnRows = () => ttRows().filter(x => !x.f.to).length;
/* set: a value on the band changed, or a new line gave one (the same number again still counts as setting it) */
const ttMoves = () => ttHeld() != null && ttHeld() !== T.base.held || ttOwnRows() > T.base.own, ttNum = v => v == null ? null : parseFloat(nv(v));
/* stepped: by the one asked for. Typing another value, or u putting an older one back, is not the step: it is where the next try starts from */
const ttStepped = d => { const a = ttNum(T.base.held ?? T.base.last), b = ttNum(ttHeld() ?? ttLast()); if(a == null || b == null || a === b) return false; if(b - a === d) return true; ttBase(); return false; };
const ttLast = () => (ttRows().filter(x => !x.f.to).at(-1) || {f: {v: null}}).f.v;
const ttNow = () => { const b = ttBand(), l = b.notes.split('\n').map(fieldIn).find(f => f && f.k === ttKeyOf()), f = l || (ttRows().at(-1) || {}).f; return f ? `${b.t}: ${f.name} ${f.v}` : ''; };
const ttLeft = () => ttTurn() !== T.base.turn && !S.ed && !$('#cap').classList.contains('on');
/* what went wrong, said while it can still be put right: a value with one colon, a next line with two */
const ttText = () => S.ed && S.ed.v ? vbuf().slice(1) : [], ttNewLines = () => ttLines().slice(T.base.lines).map(x => x.l), ttOne = l => /^\s*(?!next:|why:|state:|show:)[A-Za-z][\w ]{0,24}:(?!:)\s*\S/i.test(l) && !/\/\//.test(l);
const ttColon = () => { const ls = [...ttText(), ...ttNewLines(), ...ttNew().map(c => c.t)], fs = ls.map(l => fieldIn(l)).filter(Boolean);
  if(ls.some(ttOne)) return 'One colon is ordinary text. Two make a value.';
  if(fs.some(f => /[.!?,]\s/.test(f.name) || f.name.split(/\s+/).length > 4)) return 'A value needs a line of its own: its name, two colons, the value.';
  if(fs.some(f => /\[\[/.test(f.v))) return `The name at the end became part of the value. Leave it off, or put it in front: [[${ttBand().t}#${T.use.k}]]:: 7`;
  const b = ttBand(), own = b ? (S.ed && S.ed.id === b.id && S.ed.v ? vbuf().slice(1) : b.notes.split('\n')).map(l => fieldIn(l)).filter(f => f && !f.to).map(f => f.k) : [];
  return own.length > new Set(own).size ? `That’s a second ${T.use.k} on the card. The change goes in the log: u, then Space o.` : ''; };
const ttOneColon = () => ttText().concat(ttLines().map(x => x.l)).some(l => /^\s*next::/i.test(l)) ? 'next: takes one colon. It’s a line, not a value.' : '';
const ttShort = () => (ttBand() ? ttBand().t : T.use.band).split(' ')[0].slice(0, 5).toLowerCase();
const STEPS = u => [
  {r: 0, row: 'catch', at: 'board', go: 'Catch a thought', keys: `⌘K «${u.todo} fri» ↵`, why: 'Works anywhere, even mid-sentence. The last words file it, and the box says where.', ok: () => ttNew().find(c => c.plan != null), got: c => `${c.t}: ${c.plan === S.day ? 'Today' : dname(c.plan)}`},
  {r: 0, row: 'catch', at: 'board', go: 'Catch one about something bigger', keys: `⌘K «${u.event} [[${u.band}]]» ↵`, why: 'Double brackets name a band: a note with a log. A new name starts one.', ok: () => { const x = ttLines()[T.base.lines]; if(x) T.band = logBandOf(x.L).id; return x; }, got: () => `First line in ${ttBand().t}’s log`, miss: () => ttNew().length ? 'That went to Today as a card: u takes it back. The name needs both pairs of brackets, at the end.' : ''},
  {r: 0, row: 'find', at: 'board', go: () => `Find ${ttBand().t} and open it`, keys: () => `f «${ttShort()}» ↵`, why: 'f searches every note. Inside a note, where f is vim’s own, it is Ctrl-F.', ok: () => ttIn(ttBand()), got: () => `${ttBand().t}, open`},
  {r: 0, row: 'log', at: 'band', go: 'Log what happens, and link who it’s about', keys: `Space o «[[${u.who}]] ${u.does}» ↵`, why: 'Space is the leader. Space o adds a line, with its time, to the band’s log: a note of its own, one a month.', ok: () => ttLines().length > T.base.lines, got: () => 'Logged, with the time'},
  {r: 0, row: 'leave', at: 'log', go: 'Write your next move, then close', keys: `«next: ${u.next}» Esc Esc`, why: 'The first Esc is Normal. The second closes the note. It saves as you type.', ok: ttLeft, got: () => 'Left with a next move', miss: ttOneColon},
  {r: 0, row: 'back', at: 'board', go: 'Now come back to it', keys: 'Space Space 1', why: 'Space Space is your trail, newest first. Your next move is waiting at the top of the note.', ok: () => ttIn(ttBand()), got: () => 'That’s the whole loop. The rest builds on it'},

  {r: 1, row: 'value', at: 'band', go: 'Give it a number that will change', keys: `o «${u.k}:: ${u.v0}» Esc`, why: 'Two colons on a line of their own make a value. The band’s card holds what’s true now.', ok: () => fieldsNow(ttBand()).size && S.ed?.v?.m !== 'i', got: ttNow, miss: ttColon},
  {r: 1, row: 'value', at: 'band', go: `${u.hit} Log the new value`, keys: `Space o «${u.k}:: ${u.v1}» Esc`, why: 'The card is what’s true now, the log is what happened. The sheet, top right, follows the newest line.', ok: () => ttMoves() && S.ed?.v?.m !== 'i', got: ttNow, miss: ttColon},
  {r: 1, row: 'value', at: 'lines', go: `Now step it ${u.d < 0 ? 'down' : 'up'} by one`, keys: u.d < 0 ? 'CTRL-X' : 'CTRL-A', why: 'Vim’s own keys, with the cursor on the value. In a log they add a line, so the old value stays on record.', ok: () => ttStepped(u.d), got: ttNow, miss: () => ttIn(ttBand()) && !ttText().some(l => fieldIn(l)) ? `There’s no value here to step. Space o and ${u.k}:: ${u.v1} logs one.` : ''},
  {r: 1, row: 'whose', at: 'lines', go: `Set ${u.who}’s ${u.k2.toLowerCase()} in the same log`, keys: `Space o «[[${u.who}#${u.k2}]]:: ${u.w1}» Esc`, why: 'A name in front says whose value it is. Any note can have values.', ok: () => ttRows().filter(x => x.f.to).length > T.base.to, got: () => { const f = ttRows().filter(x => x.f.to).at(-1).f; return `${linkT(f.to)}: ${f.name} ${f.v}`; }, miss: ttColon},
  {r: 1, row: 'value', at: 'board', go: `${u.later} Close the note and set ${u.k.toLowerCase()} from outside`, keys: `Esc ⌘K «${u.k}:: ${u.v3}» ↵`, why: 'With no name in front it goes to the last note that has one. The box says which.', ok: () => ttMoves() && !S.ed, got: () => ttNow() + ', and you never opened it', miss: () => ttColon() || (ttNew().length ? 'That made a card in Today: u takes it back. A value is a name and two colons.' : '')},

  {r: 2, row: 'send', at: 'board', need: 2, set: () => ttLoose(3), go: 'Go to Today and send two cards to tomorrow', keys: 'Space 1 m 2 .', why: 'The numbers are along the bottom: Space goes there, m sends the card there. Then . repeats it on the next card.', ok: () => ttMoved() > 1, got: () => 'Both sent'},
  {r: 2, row: 'send', at: 'today', set: () => ttLoose(1), go: 'Mark one done, then take it back', keys: 'x u', why: 'x is done, not delete. dd tosses a card, and u takes back anything.', ok: () => { if(S.cards.some(c => c.arch === 'done')) T.saw.done = 1; return T.saw.done && !S.cards.some(c => c.arch === 'done'); }, got: () => 'Done, and undone'},
  {r: 2, row: 'send', at: 'today', set: () => ttLoose(1), go: 'Give one a day and a time', keys: 'm «fri @930 45m» ↵', why: '@ marks a time. The same words work at the end of a ⌘K line, and so do due fri, wait Sam and later.', miss: () => S.cards.some(c => !T.had.has(c.id) && !isLog(c) && !isTrail(c)) ? 'That made a band by that name: u takes it back. A time needs its @.' : '', ok: () => ttTimed(), got: () => { const c = ttTimed(); return `${c.t}: ${dname(c.plan)}, ${fmtT(c.time)}`; }},
  {r: 2, row: 'week', at: 'today', go: 'Look at the week, then come back', keys: 'Space c Esc', why: 'h l days, j k blocks. The one you just timed is on it.', ok: () => { if(S.mode === 'week') T.saw.week = 1; return T.saw.week && S.mode !== 'week'; }, got: () => 'That’s the week'},

  {r: 3, row: 'review', at: 'board', set: () => ttOld(2), go: 'Answer what’s been waiting', keys: 'Space r j x', why: 'Each card says why it’s back and what j does. m, x and dd work as ever.', ok: () => !inboxCards().length, got: () => 'Answered'},
  {r: 3, row: 'pin', at: 'board', go: () => `Open ${ttBand().t} and pin it`, keys: 'Space Space 1 Space p Esc', why: 'Pin the one to four notes you open every day.', ok: () => S.pins.includes(T.band) && !S.ed, got: () => 'Pinned', miss: () => S.pins.some(p => p && p !== T.band) && !S.pins.includes(T.band) ? `That pinned another note. Open ${ttBand().t} and pin that too.` : ''},
  {r: 3, row: 'pin', at: 'board', go: 'Jump straight to it', keys: () => `' ${1 + Math.max(0, S.pins.indexOf(T.band))}`, why: 'Like a mark in vim, and it works from inside another note too.', ok: () => ttIn(ttBand()), got: () => 'Two keys from anywhere'},
  {r: 3, row: 'safe', at: 'board', go: 'Close it and see where notes are kept', keys: 'Esc Space s Esc', why: 'On your own desk, f picks a folder of plain text files and x downloads a backup.', ok: () => { if(S.syncp) T.saw.sync = 1; return T.saw.sync && !S.syncp && !S.ed; }, got: () => 'That’s every move'}];
const ttTimed = () => S.cards.find(c => ttLive(c) && c.time != null && T.base.times.get(c.id) !== c.plan + ' ' + c.time);
const ttMoved = () => S.cards.filter(c => T.had.has(c.id) && ttLive(c) && c.plan != null && c.plan > S.day && T.base.plans.get(c.id) === S.day).length;

/* ---------- goals: the keys stay hidden until you ask with ?, or stop for a few seconds. pick() makes the value a new one each time, so a goal can come round again ---------- */
const GOALS = {
  back: u => ({row: 'back', at: 'board', go: () => `Get back into ${ttBand().t}`, keys: () => `Space Space ${1 + Math.max(0, trailStops().findIndex(s => s.c === ttBand()))}`, ok: () => ttIn(ttBand()), got: () => 'Next move on top'}),
  log: u => ({row: 'value', at: 'any', go: x => `${u.k} is ${ttPick(x, u.k, [u.v1, u.v3])} now. Log it`, keys: x => `Space o «${u.k}:: ${x.want}» ↵`, play: 'band', ok: x => ttIs(ttVal(ttBand(), u.k), x.want), got: ttNow, miss: ttColon}),
  leave: u => ({row: 'leave', at: 'any', go: 'Write your next move, then close the note', keys: `«next: ${u.next}» Esc Esc`, play: 'log', ok: ttLeft, got: () => 'It’ll be waiting', miss: ttOneColon}),
  whose: u => ({row: 'whose', at: 'board', go: x => `${u.who}’s ${u.k2.toLowerCase()} is ${ttPick(x, u.k2, [u.w2, u.w1], u.who)}. Set it without opening ${u.who}`, keys: x => `⌘K «[[${u.who}#${u.k2}]]:: ${x.want}» ↵`, ok: x => ttIs(ttVal(ttByT(u.who), u.k2), x.want), got: x => `${u.who}: ${u.k2} ${x.want}`, miss: () => ttColon() || (ttNew().length ? 'That made a card in Today: u takes it back. The name goes in brackets, with # and what it is.' : '')}),
  value: u => ({row: 'value', at: 'board', go: x => `Make ${u.k.toLowerCase()} ${ttPick(x, u.k, [u.v3, u.v1])}, without opening ${ttBand().t}`, keys: x => `⌘K «${u.k}:: ${x.want}» ↵`, ok: x => ttIs(ttVal(ttBand(), u.k), x.want) && !ttIn(ttBand()), got: ttNow, miss: () => ttColon() || (ttNew().length ? 'That made a card in Today: u takes it back. A value is a name and two colons.' : '')}),
  catch: u => ({row: 'catch', at: 'any', go: `${u.todo}, on Friday. Catch it`, keys: `⌘K «${u.todo} fri» ↵`, ok: () => ttNew().find(c => c.plan != null && dateOf(c.plan).getDay() === 5), got: c => `${c.t}: ${dname(c.plan)}`, miss: () => ttNew().some(c => c.plan != null) ? 'Caught, for today. End the line with fri, or send the card there with m.' : ''}),
  send: u => ({row: 'send', at: 'board', set: () => ttLoose(2), go: 'Send a card in Today to tomorrow', keys: 'Space 1 m 2', ok: () => ttMoved() > 0, got: () => 'Sent'}),
  find: u => ({row: 'find', at: 'any', set: () => { if(!ttByT('Lantern')) ttMake('Lantern', 'The oil is behind the clock.\n#reference', null, 20); if(S.ed && byId(S.ed.id) === ttByT('Lantern')) closeEditor(true); render(); }, go: 'Some note mentions a clock. Open it', keys: 'f «clock» ↵', play: 'board', ok: () => S.ed && byId(S.ed.id) === ttByT('Lantern'), got: () => 'Found'}),
  review: u => ({row: 'review', at: 'board', set: () => ttOld(1), go: 'One card from yesterday is waiting for review. Mark it done there', keys: 'Space r x', ok: () => !inboxCards().length, got: () => 'Answered'}),
  week: u => ({row: 'week', at: 'board', go: 'Look at the week, then come back', keys: 'Space c Esc', ok: () => { if(S.mode === 'week') T.saw.week = 1; return T.saw.week && S.mode !== 'week'; }, got: () => 'That’s the week'})};
function ttPick(x, k, vs, who){ if(x.want == null){ const now = ttVal(who ? ttByT(who) : ttBand(), k); x.want = vs.find(v => !ttIs(now, v)) || vs[0]; } return x.want; }
const COLD = ['value', 'back', 'log', 'leave'], BACK = ['back', 'log', 'leave', 'whose', 'catch', 'send', 'find', 'value', 'review', 'week'];
const ttGoal = (id, u, more) => ({...GOALS[id](u), id, cold: true, u, ...more});

/* ---------- the engine ---------- */
const ttSay = (v, x) => typeof v === 'function' ? v(x) : v;
function ttEnter(i){ T.i = i; const x = T.steps[i]; if(!x){ ttSend({t: 'end', kind: T.kind, use: T.use.id, looked: [...T.looked], secs: Math.round((performance.now() - (T.start || performance.now())) / 1000)}); return; }
  if(x.u && x.u !== T.use){ T.use = x.u; T.band = ttSeed(x.u, 1).id; } if(x.set) x.set(); x.want = null; T.saw = {}; T.show = !x.cold; T.t0 = T.last = performance.now(); ttBase(); ttPost(); }
function ttBase(){ T.had = new Set(S.cards.map(c => c.id)); T.base = {lines: ttLines().length, own: ttOwnRows(), to: ttRows().filter(x => x.f.to).length, last: ttLast(), turn: ttTurn(), held: ttHeld(), plans: new Map(S.cards.map(c => [c.id, c.plan])), today: !S.ed && S.mode === 'today', times: new Map(S.cards.map(c => [c.id, c.plan + ' ' + c.time]))}; }
/* what the lesson stands on can go: u takes back anything, and dd tosses it. Then it is put back, so no step can be left with no way on */
function ttMend(x){ if(S.ed || $('#cap').classList.contains('on') || quickFindBox.open) return; let did = false; const b = ttBand();
  if(T.band && (!b || b.place === 'archive')){ const have = ttByT(T.use.band); T.band = (have || ttSeed(T.use, 0)).id; did = !have || !b; }
  if((x.row === 'send' && x.set) && !(T.saw.done && S.cards.some(c => c.arch === 'done')) && S.cards.filter(c => ttLive(c) && c.plan === S.day && c.time == null).length + ttMoved() < (x.need || 1)){ x.set(); did = true; if(S.mode === 'today'){ S.zone = 'pal'; S.sel = loose()[0]?.id; renderLayer(); focusSel(); } }
  if(x.id === 'find' && !ttByT('Lantern')) x.set();
  if(did){ const p = T.base.plans; ttBase(); p.forEach((v, id) => T.base.plans.set(id, v)); } }
function ttPass(x, hit){ T.was = !hit ? '' : ttSay(x.got, x.cold && x.id !== 'catch' ? x : hit) || '';
  if(x.cold && T.show){ T.looked.add(x.row); if(!x.again && T.steps.filter(q => q.again).length < 3) T.steps.push({...x, again: true}); }   // a goal you had to look up comes round once more at the end, three at most
  ttEnter(T.i + 1); }
function ttTick(){ const x = T.steps[T.i]; if(!x || T.playing) return; try { if(ttLines().length < T.base.lines || ttOwnRows() < T.base.own || ttRows().filter(x => x.f.to).length < T.base.to){ const p = T.base.plans; ttBase(); p.forEach((v, id) => T.base.plans.set(id, v)); } ttMend(x); } catch(e) { console.error('tutor', e); } let hit = false; try { hit = x.ok(x); } catch(e) { hit = false; } if(hit){ ttPass(x, hit); return; }
  if(x.cold && !T.show && performance.now() - Math.max(T.t0, T.last) > 12000) T.show = true; ttPost(); }
let ttSent = '';
function ttSend(m){ window.parent.postMessage({desknotes: 'tutor', ...m}, '*'); }
function ttStuck(x){ let miss = ''; try { miss = x.miss ? x.miss(x) : ''; } catch(_) {} if(miss) return miss; if(x.row === 'send' && !S.ed && S.mode === 'today' && !current() && !S.ask && !$('#cap').classList.contains('on') && loose().length && performance.now() - T.last > 700) return 'No card is selected: k picks one.'; if(performance.now() - Math.max(T.t0, T.last) < 6000 || TT_AT[x.at][0]()) return ''; const b = ttBand();
  return x.at === 'board' ? (S.ed?.v?.m === 'i' ? 'You’re typing in a note: Esc Esc closes it first.' : 'You’re in a note: Esc closes it first.') : x.at === 'today' ? 'Space 1 is Today.' : x.at === 'lines' && ttIn(b) ? '' : `${b ? b.t : 'The band'} has to be open: Space Space, then 1.`; }
/* the keys as they stand now: a line for the log starts with Space o when you are not already typing in it */
const ttKeysNow = x => { let k = ttSay(x.keys, x); if(!T.playing && T.base.today && k.startsWith('Space 1 ')) k = (current() ? '' : 'k ') + k.slice(8);   // already in Today, where Space 1 only lets the card go
  return (x.play || x.at) === 'log' && k[0] === '«' && !T.playing && !(S.ed && S.ed.v && S.ed.v.m === 'i' && isLog(byId(S.ed.id))) ? 'Space o ' + k : k; };
const ttTyping = () => { const a = document.activeElement; return !!a && /^(INPUT|TEXTAREA)$/.test(a.tagName) && !(S.ed && S.ed.v && S.ed.v.m !== 'i' && (a === VN() || a === VT())); };
function ttPost(){ try { ttView(); } catch(_) {} }   // a band just taken back has no name to show: the next tick puts it back
function ttView(){ const x = T.steps[T.i]; if(!x) return; const rs = T.steps.map(s => s.r), n = T.steps.length;
  const v = {t: 'step', kind: T.kind, i: T.i, n, r: x.r, bars: T.kind === 'run' ? RINGS.map((_, r) => { const a = rs.indexOf(r), k = rs.filter(q => q === r).length; return Math.max(0, Math.min(100, Math.round((T.i - a) / k * 100))); }) : [Math.round(T.i / n * 100)],
    at: T.kind === 'run' ? [T.i - rs.indexOf(x.r) + 1, rs.filter(q => q === x.r).length] : [T.i + 1, n], go: ttSay(x.go, x), keys: T.show ? ttKeysNow(x) : '', typing: !T.show && ttTyping(), tok: T.playing ? T.tok : -1, why: x.cold ? (x.again ? 'Once more, since you looked this one up.' : ttSay(x.why, x) || '') : ttSay(x.why, x), was: T.was, stuck: ttStuck(x)};
  const j = JSON.stringify(v); if(j !== ttSent){ ttSent = j; ttSend(v); } }
/* Shift →: the app plays the step's own keys, slowly enough to follow, from where the step starts */
const ttWait = ms => new Promise(f => setTimeout(f, ms * T.pace));   // a test plays it faster
async function ttPlay(){ const x = T.steps[T.i]; if(!x || T.playing) return; T.playing = true; T.show = true; T.hit = null; T.tok = -1; T.looked.add(x.row); ttPost(); const keys = ttSay(x.keys, x), at = x.play || x.at;
  try { ttSettle(); TT_AT[at][1](); await ttWait(200);
    for(const [n, k] of ttSplit(keys).entries()){ T.tok = n; ttPost(); await ttWait(180);
      const el = () => document.activeElement && document.activeElement !== document.body ? document.activeElement : document.body, types = e => /^(INPUT|TEXTAREA)$/.test(e.tagName) && !e.readOnly && !(S.ed && S.ed.v && S.ed.v.m !== 'i' && (e === VN() || e === VT()));
      if(k.t != null){ for(const ch of k.t){ if(types(el())) document.execCommand('insertText', false, ch); else el().dispatchEvent(new KeyboardEvent('keydown', {key: ch, bubbles: true, cancelable: true})); await ttWait(38); } }
      else { const [key, code, mod2] = TT_KEY[k.k] || [k.k, /^[a-z]$/i.test(k.k) ? 'Key' + k.k.toUpperCase() : /^\d$/.test(k.k) ? 'Digit' + k.k : ''], e = el();
        const go = e.dispatchEvent(new KeyboardEvent('keydown', {key, code, metaKey: mod2 === 'meta', ctrlKey: mod2 === 'ctrl', bubbles: true, cancelable: true})); if(go && key === 'Enter' && e.tagName === 'TEXTAREA') document.execCommand('insertText', false, '\n'); }
      try { T.hit = x.ok(x) || T.hit; } catch(_) {} await ttWait(320); }
  } catch(e) { console.error('tutor', e); }
  if(x.cold) await ttWait(700); T.playing = false; let hit; try { hit = x.ok(x); } catch(_) {} if(T.steps[T.i] === x) ttPass(x, hit || T.hit); if(!hit && !T.hit) console.error('tutor: Show me did not get there: ' + keys); }
function ttStart(kind, id){ T.kind = kind; T.use = useOf(id); T.looked = new Set(); T.start = 0; T.was = ''; T.steps = kind === 'run' ? [...STEPS(T.use), ...COLD.map((g, i) => ttGoal(g, useOf(T.use.then), {r: 4, why: i ? '' : () => `Same moves, other words. ${ttBand().t} is ${T.use.is} already on this desk, with ${T.use.k.toLowerCase()} at ${T.use.v0}.`}))] : BACK.map(g => ttGoal(g, T.use, {r: 0}));
  if(kind !== 'run'){ T.band = ttSeed(T.use, 21).id; T.was = 'Three weeks later'; } ttEnter(0); }
if(TT_IN){ const click = HTMLAnchorElement.prototype.click, no = () => { note('Practice desk: nothing is saved or sent from here'); return null; }; HTMLAnchorElement.prototype.click = function(){ return this.hasAttribute('download') ? no() : click.call(this); }; ownExport = no; syncSend = no; syncSendZip = no; guideOpen = () => note('The guidebook opens from your own desk'); // it keeps your page in this browser
    // a zip of made-up notes named like a backup must not land in Downloads
  $('#newNote').classList.add('tt-off');   // the frame is short, and the button would sit on the day's Week tab
  addEventListener('message', e => { const m = e.data; if(e.source !== window.parent || !m || m.desknotes !== 'tutor') return; if(m.t === 'start'){ ttStart(m.kind, m.use); window.focus(); } else if(m.t === 'play'){ window.focus(); ttPlay(); } else if(m.t === 'show'){ T.show = true; ttPost(); } });
  addEventListener('keydown', e => { if(!e.isTrusted && T.playing) return; if(T.playing){ e.preventDefault(); e.stopImmediatePropagation(); return; }
    ttTick(); setTimeout(ttTick, 0);   // a fast typist is in and out of a screen between two ticks: the desk is read before and after every key
    T.last = performance.now(); if(!T.start) T.start = T.last; const x = T.steps[T.i];
    if(e.key === 'ArrowRight' && e.shiftKey && !e.metaKey && !e.ctrlKey && !e.altKey){ e.preventDefault(); e.stopImmediatePropagation(); ttPlay(); return; }
    if(e.key === '?' && x && x.cold && !T.show && !ttTyping()){ e.preventDefault(); e.stopImmediatePropagation(); T.show = true; ttPost(); } }, true);
  setInterval(ttTick, 90); }

/* ====================== your desk's side: the window, the choice of use, the card at the end ====================== */
const TTKEY = 'desknotes-tutor', AWAY = 14;
const ttRead = () => { try { return JSON.parse(localStorage.getItem(TTKEY) || '{}') || {}; } catch(_) { return {}; } }, ttKeep = o => { try { localStorage.setItem(TTKEY, JSON.stringify({...ttRead(), ...o})); } catch(_) {} };
let TW = null;
const CARD = [['back', 'Where was I', 'Space Space «then» 1–9'], ['log', 'Log a line', 'Space o'], ['value', 'Change a value', '⌘K «Health:: 2» «or» CTRL-X'], ['whose', 'Whose value', '«[[Ves#Health]]:: 4»'], ['leave', 'Leave a move', '«next: …» Esc Esc'], ['catch', 'Catch', '⌘K «… fri, @930, [[band]]»'],
  ['go', 'Go to a place', 'Space 0–8'], ['send', 'Send a card', 'm 0–8 «or» m «fri»'], ['send', 'Same again', '.'], ['find', 'Find', 'f «in a note» CTRL-F'], ['review', 'What’s waiting', 'Space r'], ['week', 'The week', 'Space c'], ['pin', 'Pin, and open it', "Space p ' 1–4"], ['safe', 'Folder, backup', 'Space s']];
const ttRowKeys = s => ttSplit(s).map(x => x.t != null ? (/^(then|or|in a note)$/.test(x.t) ? esc(x.t) : `<code>${esc(x.t)}</code>`) : `<kbd>${esc(x.k === '⌘K' && !TT_MAC ? 'Ctrl K' : x.k)}</kbd>`).join('');
function ttOpen(kind){ if(TT_IN || TW) return; if(matchMedia('(max-width:650px)').matches){ note('The practice desk needs a wider window'); return; } const back = S.ed ? editPoint() : null, d = document.createElement('dialog'), rec = ttRead(); d.id = 'tutor'; d.setAttribute('aria-label', 'Practice desk');
  d.innerHTML = `<div class="tt-strip"><div class="tt-ring"></div><div role="status"><p class="tt-goal">Opening the practice desk…</p><p class="tt-keys"></p></div><p class="tt-why" aria-live="polite"></p><div class="tt-do"><button data-tt="play">Show me <kbd>⇧ →</kbd></button><button data-tt="leave">Leave <kbd>:q</kbd></button></div></div>
    <iframe title="Practice desk" src="${esc(location.href.split(/[?#]/)[0])}?seed=empty&tutor=desk"></iframe><section class="tt-page" tabindex="-1"></section>`;
  TW = {d, back, kind, use: Math.max(0, USES.findIndex(u => u.id === rec.use)), page: '', ready: false, sent: null}; document.body.append(d); d.showModal();
  d.addEventListener('close', () => ttGone()); d.addEventListener('cancel', e => { e.preventDefault(); if(TW) ttLeave(); });
  if(kind === 'run') ttMenu(); else ttGo('back', USES[TW.use].id); }
/* The dialog is modal, but keys pressed in it still go up through the window, where the board listens, and the board has no way to know. So while the practice window is up, everything stops here first:
   what the window understands is done, and the rest is dropped. (Keys pressed in the practice desk itself stay in its frame) */
function ttGuard(e){ if(!TW) return; e.stopImmediatePropagation(); if(e.type === 'keydown') ttKey(e); else if(e.type === 'click') ttClick(e); else if(/^(paste|cut|drag|drop)/.test(e.type)) e.preventDefault(); }
if(!TT_IN) ['keydown', 'keypress', 'keyup', 'click', 'dblclick', 'contextmenu', 'pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'mousedown', 'mouseup', 'wheel', 'paste', 'cut', 'dragenter', 'dragover', 'drop'].forEach(t => addEventListener(t, ttGuard, {capture: true, passive: false}));
function ttFrame(m){ const f = TW.d.querySelector('iframe'); if(m.t === 'start') TW.sent = m; if(!TW.ready) return; f.inert = false; f.focus(); f.contentWindow.postMessage({desknotes: 'tutor', ...m}, '*'); }
function ttGo(kind, use){ TW.kind = kind; TW.use = USES.findIndex(u => u.id === use); ttKeep({use}); TW.page = ''; TW.d.querySelector('.tt-page').hidden = true; ttFrame({t: 'start', kind, use}); }
function ttAgain(kind){ TW.ready = false; TW.sent = null; const f = TW.d.querySelector('iframe'); f.src = f.src; TW.d.querySelector('.tt-goal').textContent = 'Opening the practice desk…'; TW.d.querySelector('.tt-keys').textContent = TW.d.querySelector('.tt-why').textContent = ''; if(kind === 'run') ttMenu(); else ttGo(kind, USES[TW.use].id); }   // a fresh practice desk
function ttPage(name, html){ TW.page = name; const p = TW.d.querySelector('.tt-page'); p.innerHTML = `<div class="tt-in">${html}</div>`; p.hidden = false; p.scrollTop = 0; TW.d.querySelector('iframe').inert = true; p.focus({preventScroll: true}); }
function ttMenu(){ const n = STEPS(USES[0]).length + COLD.length;
  ttPage('menu', `<h1>The keys that aren’t vim, in five minutes</h1><p class="lead">You know vim, so this is only the rest: ${n} short moves on a practice desk. Your own notes aren’t touched. A move counts when its result is on the desk, so your own words and your own way there are fine.</p>
    <h2>What would you keep in it?</h2><p class="lead" style="margin-top:0!important;font-size:14px">Same moves for all six. Only the words change.</p><ol style="margin-top:12px">${USES.map((u, i) => `<li><button data-use="${i}"><kbd>${i + 1}</kbd><b>${esc(u.name)}</b><code>${esc(u.k)}:: ${esc(u.v1)}</code><span>${esc(u.what)}</span></button></li>`).join('')}</ol>
    <div class="tt-foot"><button data-tt="start"><kbd>↵</kbd> Start</button><button data-tt="back"><kbd>r</kbd> I’ve been here before: the refresher</button><button data-tt="leave"><kbd>Esc</kbd> Not now</button></div>`); ttMark(); }
function ttMark(){ TW.d.querySelectorAll('[data-use]').forEach((b, i) => b.setAttribute('aria-current', i === TW.use)); }
function ttEnd(m){ const u = useOf(m.use), run = m.kind === 'run', first = USES[TW.use], rec = ttRead(), t = `${Math.floor(m.secs / 60)}:${pad(m.secs % 60)}`, look = new Set(m.looked), nu = !run && rec.away ? KEYMAP.filter(r => !rec.away.keys.includes(r.k)).slice(0, 4) : [];
  ttKeep({done: {...rec.done, [m.kind]: iso(simNow()).slice(0, 10)}, away: null});
  const rows = CARD.map(([id, name, keys]) => `<div class="tt-row${look.has(id) ? ' look' : ''}"><b>${esc(name)}</b><span>${ttRowKeys(keys)}</span></div>`).join('');
  const trail = !run && trailStops().length;
  ttPage('end', `<h1>${run ? 'You have the keys' : 'You’re back'} · ${t}</h1><p class="lead">${look.size ? `You looked up ${look.size === 1 ? 'one thing' : look.size + ' things'}, in gold below.` : 'You didn’t look anything up.'} ${trail ? 'Enter opens your own desk on its trail, where you left off.' : ''}</p>
    <div class="tt-card">${rows}</div>${nu.length ? `<h2>New since you were last here</h2><div class="tt-own">${nu.map(r => `<span>${kbdHTML(r.k)} ${esc(r.d)}</span>`).join('')}</div>` : ''}
    ${run ? `<h2>Yours: ${esc(first.name.toLowerCase())}</h2><div class="tt-own"><span>Start one note with ${first.own.map(l => `<code>${esc(l)}</code>`).join(' and ')} on it. Then <kbd>Space</kbd> <kbd>o</kbd> logs its first line, and <kbd>Space</kbd> <kbd>p</kbd> pins it.</span></div>` : ''}
    <h2>Unlike vim</h2><div class="tt-own"><span><kbd>x</kbd> on a card is done, <kbd>dd</kbd> tosses it, <kbd>'</kbd> opens a pin, <kbd>?</kbd> is help, and there’s no visual mode inside a note.</span><span>In a note, <kbd>gf</kbd> follows a link and <kbd>CTRL-O</kbd> comes back. <kbd>?</kbd> <kbd>3</kbd> has the other keys.</span></div>
    <div class="tt-foot">${run ? '<button data-tt="own"><kbd>n</kbd> Start that note on my desk</button>' : ''}<button data-tt="leave"><kbd>↵</kbd> To my desk</button><button data-tt="again"><kbd>a</kbd> ${run ? 'Again, with another use' : 'Again'}</button></div>`); }
function ttClose(then){ if(!TW) return; TW.then = then; TW.d.close(); }
function ttGone(){ const w = TW; if(!w) return; TW = null; w.d.remove(); if(S.ed && S.ed.v && w.back) restoreEditPoint(w.back); else if(!S.ed) (S.mode !== 'rest' ? focusSel : () => $('#hand .primary')?.focus({preventScroll: true}))(); if(w.then) w.then(); render(); }
/* the last step of the run is on your own desk: a note with the values of the use you picked, its name ready to type. u takes it back */
function ttOwn(){ const u = USES[TW.use]; ttClose(() => { if(S.ed) closeEditor(true); if(S.mode !== 'drawer') go('drawer'); if(S.find){ S.find.on = false; S.find.q = ''; } S.sel = null; newCard({t: u.band, notes: u.own.join('\n'), src: u.name}); if(S.ed) S.ed.start = '\u0001'; }); }   // kept even if you close it with the name as it is
const ttLeave = () => ttClose(TW && TW.page === 'end' && TW.kind !== 'run' && trailStops().length ? () => { if(S.ed) closeEditor(true); openFinder(); } : null);
function ttDo(a){ if(a === 'play') ttFrame({t: 'play'}); else if(a === 'show') ttFrame({t: 'show'}); else if(a === 'leave') ttLeave(); else if(a === 'start') ttGo('run', USES[TW.use].id); else if(a === 'back') ttGo('back', USES[TW.use].id); else if(a === 'again') ttAgain(TW.kind); else if(a === 'own') ttOwn(); }
function ttClick(e){ if(!TW.d.contains(e.target)) return; const u = e.target.closest('[data-use]'), a = e.target.closest('[data-tt]'); if(u) ttGo('run', USES[+u.dataset.use].id); else if(a) ttDo(a.dataset.tt); else if(!TW.page) TW.d.querySelector('iframe').focus(); }
function ttKey(e){ const k = e.key; if((e.metaKey || e.ctrlKey) && /^[kfps]$/i.test(k)) e.preventDefault();   // ⌘K and the browser's own find, print and save would open something behind the window
  if(e.metaKey || e.ctrlKey && k !== '[' || e.altKey || e.isComposing || k === 'Tab' || k === 'Shift') return; const on = TW.d.contains(e.target) && e.target.closest?.('button'); if((k === 'Enter' || k === ' ') && on) return; const P = TW.page; let a = null;
  if(!P){ if(k === 'ArrowRight' && e.shiftKey) a = 'play'; else if(!TW.ready && k === 'Escape') a = 'leave'; else { e.preventDefault(); if(TW.ready) TW.d.querySelector('iframe').focus(); return; } }
  else if(k === 'Escape' || k === '[') a = 'leave';
  else if(P === 'menu'){ if(/^[1-6]$/.test(k)){ e.preventDefault(); ttGo('run', USES[+k - 1].id); return; } const d = {j: 1, ArrowDown: 1, k: -1, ArrowUp: -1}[k]; if(d){ TW.use = (TW.use + d + USES.length) % USES.length; ttMark(); e.preventDefault(); return; } a = {Enter: 'start', r: 'back', q: 'leave'}[k]; }
  else a = {Enter: 'leave', n: TW.kind === 'run' ? 'own' : null, a: 'again', q: 'leave'}[k];
  if(a){ e.preventDefault(); ttDo(a); } else if(!/^(Arrow|Page|Home|End)/.test(k)) e.preventDefault(); }
function ttDraw(m){ const q = s => TW.d.querySelector(s), run = m.kind === 'run';
  q('.tt-ring').innerHTML = `<b>${run ? esc(RINGS[m.r]) : 'Refresher'}</b><span>${m.at[0]} of ${m.at[1]}</span><div class="tt-bar">${m.bars.map(b => `<i style="--f:${b}%"></i>`).join('')}</div>`;
  q('.tt-goal').textContent = ttWords(m.go); q('.tt-keys').innerHTML = m.keys ? ttKeys(m.keys) : m.typing ? '<span class="hid">Stop for a moment and the keys show</span>' : '<button class="hid" data-tt="show"><kbd>?</kbd> shows the keys</button>'; if(m.tok >= 0) q('.tt-keys').children[m.tok]?.classList.add('now');
  q('.tt-why').innerHTML = (m.was ? `<span class="was">✓ ${esc(ttWords(m.was))}</span>` : '') + (m.stuck ? `<span class="stuck">${esc(ttWords(m.stuck))}</span>` : esc(ttWords(m.why))); }
if(!TT_IN) addEventListener('message', e => { const m = e.data; if(!TW || !m || m.desknotes !== 'tutor' || e.source !== TW.d.querySelector('iframe').contentWindow) return;
  if(m.t === 'ready'){ TW.ready = true; if(TW.sent && !TW.page) ttFrame(TW.sent); } else if(m.t === 'step'){ if(!TW.page) ttDraw(m); } else if(m.t === 'end') ttEnd(m); else if(m.t === 'leave') ttClose(); });

/* you have been away: said once, on the first open after two weeks or more. The keys you knew are kept, so the card at the end can show what is new */
function ttAway(){ if(!MINE || TT_IN) return; const r = ttRead(), today = iso(simNow()).slice(0, 10), gap = r.last ? Math.round((new Date(today) - new Date(r.last)) / 864e5) : 0; if(r.last === today) return;
  const o = {last: today, keys: KEYMAP.map(x => x.k)}; if(gap >= AWAY){ o.away = {days: gap, keys: r.keys || o.keys}; note(`${gap} days away · :refresher brings the keys back in about two minutes`); } ttKeep(o); }
mod('tutor', {
  run: {tutor: () => ttOpen('run'), refresher: () => ttOpen('back')},
  cmd: v => { if(!TT_IN || S.ed || !/^(q|qa|quit)!?$/.test(v)) return false; ttSend({t: 'leave'}); return true; },
  busy: () => !!TW,
  empty: () => MINE && !TT_IN && S.cards.length < 6 && !(ttRead().done || {}).run ? '<span style="margin-top:14px">Know vim? <b>:tutor</b> teaches the rest in five minutes</span>' : '',
  help: () => [['tutor', 'Practice the keys', ':tutor', 'Five minutes on a practice desk, for someone who knows vim.', 'tutorial tutor practice learn lesson start beginner train', !!(ttRead().done || {}).run], ['refresher', 'Been away?', ':refresher', 'Goals with the keys hidden, about two minutes.', 'refresher refresh rusty forgot forget remember again practice return', !(ttRead().done || {}).run]],
  helpDo: id => { if(id === 'tutor') ttOpen('run'); if(id === 'refresher') ttOpen('back'); },
  deskReady: () => { if(TT_IN){ ttSend({t: 'ready'}); return; } ttAway();
    const m = /[?&](tutor|refresher)\b/.exec(location.search); if(m){ try { history.replaceState(null, '', location.pathname + location.hash); } catch(_) {} ttOpen(m[1] === 'tutor' ? 'run' : 'back'); } }});
addEventListener('visibilitychange', () => { if(!document.hidden) ttAway(); });
