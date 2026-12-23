#!/usr/bin/env node
// Replay a saved year desk and print day-365 Today stats + optional screenshot. usage: node measure-storage.mjs <desk-storage.json> <YYYY-MM-DD> [out.png]
import pw from 'playwright';
import fs from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

const ROOT = process.env.DESKNOTES_DIR || process.env.LIFEOS_DIR || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const BUILD = path.join(ROOT, 'DeskNotes.html');
const [storePath, dayIso, shotPath] = process.argv.slice(2);
if (!storePath || !dayIso) {
  console.error('usage: node measure-storage.mjs <desk-storage.json> <YYYY-MM-DD> [out.png]');
  process.exit(1);
}
const desk = JSON.parse(fs.readFileSync(storePath, 'utf8'));
const browser = await pw.chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1512, height: 982 } });
await ctx.addInitScript(storage => {
  for (const [k, v] of Object.entries(storage)) localStorage.setItem(k, v);
}, desk);
const page = await ctx.newPage();
await page.goto(pathToFileURL(BUILD).href + '?mine&now=' + dayIso + 'T08:00');
await page.waitForTimeout(400);
const stats = await page.evaluate(() => {
  const s = {};
  go('today');
  S.zone = 'pal';
  S.todayFold = false;
  render();
  const b = typeof looseBuckets === 'function' ? looseBuckets(0) : null;
  const lo = loose(0);
  const missFallback = () => inGroup('today').filter(c => c.plan != null && c.plan < S.day && c.time != null && (typeof timeOn !== 'function' || timeOn(c, 0) == null)).length;
  const missTotal = typeof todayMissedN === 'function' ? todayMissedN(0) : missFallback();
  const missedVisible = typeof missedSlot === 'function' ? lo.filter(c => missedSlot(c)).length : missFallback();
  const head = document.querySelector('#layer .dayhead.one span')?.textContent || '';
  const bar = document.querySelector('#bar .dksn')?.textContent || '';
  s.todayStats = b
    ? { visible: lo.length, arrivedToday: b.today.length, rolled: b.roll.length, staleOnTodayFold: b.stale.length, missedTotal: missTotal, missedVisible, missBucket: b.miss.length }
    : { visible: lo.length, missedTotal: missTotal, missedVisible };
  s.head = head;
  s.bar = bar;
  return s;
});
console.log(JSON.stringify(stats, null, 2));
if (shotPath) {
  await page.locator('#stage').screenshot({ path: shotPath });
  console.error('wrote', shotPath);
}
await browser.close();