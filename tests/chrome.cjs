/* The browser every test opens. Real Chrome by default (on GitHub's machines it is already there); DESKNOTES_CHROME names another Chromium by its path.
   The app is used on a Mac, so tests press a Mac's editing keys (⌘Z, ⌘← …). On Linux and Windows the browser has other keys for the same thing, and those are pressed instead. The app's own keys are never changed. */
const pw = require('playwright'), MAC = process.platform === 'darwin';
const NATIVE = MAC ? {} : {'Meta+z': 'Control+z', 'Meta+Shift+z': 'Control+Shift+z', 'Meta+a': 'Control+a', 'Meta+c': 'Control+c', 'Meta+v': 'Control+v', 'Meta+x': 'Control+x', 'Meta+ArrowLeft': 'Home', 'Meta+ArrowRight': 'End', 'Meta+ArrowUp': 'Control+Home', 'Meta+ArrowDown': 'Control+End',
  'Meta+Shift+ArrowLeft': 'Shift+Home', 'Meta+Shift+ArrowRight': 'Shift+End', 'Shift+Meta+ArrowLeft': 'Shift+Home', 'Shift+Meta+ArrowRight': 'Shift+End'};
const page = p => { if(p.__mac) return p; p.__mac = true; const press = p.keyboard.press.bind(p.keyboard); p.keyboard.press = (k, o) => press(NATIVE[k] || k, o); return p; };
const context = c => { c.pages().forEach(page); c.on('page', page); const make = c.newPage.bind(c); c.newPage = async () => page(await make()); return c; };
const how = (o = {}) => { const {channel, ...rest} = o, exe = process.env.DESKNOTES_CHROME, args = [...(o.args || [])]; if(process.platform === 'linux' && process.getuid && process.getuid() === 0) args.push('--no-sandbox');
  return {...rest, args, ...(exe ? {executablePath: exe} : {channel: 'chrome'})}; };
const chromium = {
  async launch(o){ const b = await pw.chromium.launch(how(o)), nc = b.newContext.bind(b); b.newContext = async a => context(await nc(a)); b.newPage = async a => { const c = await b.newContext(a), p = await c.newPage(), close = p.close.bind(p); p.close = async x => { await close(x); await c.close(); }; return p; }; return b; },
  launchPersistentContext: async (dir, o) => context(await pw.chromium.launchPersistentContext(dir, how(o))),
};
module.exports = {chromium, webkit: pw.webkit, firefox: pw.firefox};
