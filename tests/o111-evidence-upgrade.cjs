// Chrome and an empty scratch profile only. Both app files are copies.
const { chromium } = require("./chrome.cjs"),
  assert = require("node:assert/strict");
const fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os");
const { pathToFileURL } = require("node:url");
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "desk-fixture-"));
const entry = path.join(dir, "DeskNotes.html"),
  profile = path.join(dir, "chrome");
let context, p;
const errors = [],
  key = async (...a) => {
    for (const s of a) await p.keyboard.press(s);
  };
const type = (t) => p.keyboard.type(t);
async function start(file) {
  if (context) await context.close();
  fs.copyFileSync(file, entry);
  context = await chromium.launchPersistentContext(profile, {
    channel: "chrome",
    headless: true,
    offline: true,
    viewport: { width: 1280, height: 720 },
  });
  p = await context.newPage();
  p.setDefaultTimeout(4000);
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(pathToFileURL(entry).href);
  await p.waitForFunction(() => window.__deskReady);
  await p.waitForTimeout(250);
}
async function save() {
  await p.evaluate(async () => {
    mineSave();
    await window.deskSaved();
  });
}
const snapshot = () =>
  p.evaluate(() =>
    S.cards
      .filter((c) => !c.trail)
      .map((c) => [c.uid, c.t, c.notes, c.place])
      .sort(),
  );
const capture = async (t) => {
  await key("Meta+k");
  await type(t);
  await key("Enter");
};
const body = () => p.locator("#ed-notes").inputValue();
// previous and new: two files, or by default the version before this commit and the one being tested
let [previous, candidate = path.resolve("DeskNotes.html")] = process.argv.slice(2);
if (!previous) {
  const git = (rev) =>
    require("node:child_process").execFileSync("git", ["-C", path.join(__dirname, ".."), "show", rev + ":DeskNotes.html"], { maxBuffer: 1e9 });
  previous = path.join(dir, "previous.html");
  let old;
  try {
    old = git("HEAD^");
  } catch {
    old = git("HEAD");
  }
  fs.writeFileSync(previous, old);
}
fs.mkdirSync("evidence/results", { recursive: true });
(async () => {
  try {
    await start(previous);
    assert.equal((await snapshot()).length, 0);
    await capture("Fictional specimen draft");
    await capture("Orchard record");
    await capture("Rain notes");
    await p.evaluate(() =>
      act(resolve("fictional specimen draft").id, "desk", "key"),
    );
    await save();
    const before = await snapshot();
    assert.equal(before.length, 3);
    await start(candidate);
    assert.deepEqual(await snapshot(), before);
    console.log("Upgrade preserved 3 cards with UID, content and placement");
    await key("Enter", "i");
    await p.focus("#ed-notes");
    await key("Meta+ArrowDown");
    await type("Sources:");
    await p.click("#sourceToggle");
    for (const q of ["orchard record", "rain notes"]) {
      await type(q);
      await key("Enter");
    }
    await key("Tab", "ArrowDown", "c", "Escape");
    assert.equal(
      await p.evaluate(
        () => document.activeElement.closest("section").dataset.row,
      ),
      "1",
    );
    await key("Escape");
    const old = await body();
    await key("Tab", "c", "Enter");
    const written = await body();
    assert(written.includes("Sources: [[Orchard record]] · [[Rain notes]]"));
    await key("Meta+z");
    assert.equal(await body(), old);
    await key("Meta+Shift+z");
    assert.equal(await body(), written);
    await key("Escape", "?");
    await key("1");
    await p.locator("#help .hp-panel:not([hidden]) .topicIndex button").filter({hasText:"Compare sources"}).click();
    assert((await p.locator("#help").innerText()).includes("Shift+↑↓"));
    await p.screenshot({ path: "evidence/results/help.png" });
    const popup = context.waitForEvent("page");
    await key("5");
    const g = await popup;
    await g.waitForSelector("#s8", { state: "attached" });
    assert(
      (await g.locator("#s8").textContent()).includes(
        "Compare evidence beside a draft",
      ),
    );
    await g.close();
    await key("Escape", "Escape");
    await save();
    const saved = await snapshot();
    assert(saved.some((c) => c[2].includes("[[Rain notes]]")));
    console.log(
      "Batch insert, undo, redo, open-card help and embedded guide PASS",
    );
    await start(candidate);
    assert.deepEqual(await snapshot(), saved);
    assert.equal(await p.evaluate(() => sourceSets.size), 0);
    await start(previous);
    assert.deepEqual(await snapshot(), saved);
    await start(candidate);
    assert.deepEqual(await snapshot(), saved);
    assert.deepEqual(errors, []);
    console.log(
      "Chrome restart, rollback and re-upgrade preserved all three cards and links, with excerpts cleared. PASS",
    );
  } finally {
    if (context) await context.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
})().then(()=>console.log('PASS all')).catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
