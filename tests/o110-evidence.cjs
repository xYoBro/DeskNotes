const { chromium } = require("./chrome.cjs"),
  path = require("path"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  const ctx = await b.newContext({
    viewport: { width: 1440, height: 900 },
    offline: true,
  });
  const p = await ctx.newPage();
  p.setDefaultTimeout(2300);
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  const k = async (...keys) => {
      for (const x of keys) await p.keyboard.press(x);
    },
    type = (t) => p.keyboard.type(t),
    l = (s) => p.locator(s).first(),
    click = (s) => l(s).click(),
    txt = (s) => l(s).innerText(),
    val = (s) => l(s).inputValue(),
    wait = (ms) => p.waitForTimeout(ms),
    shot = async (n) => {
      await wait(260);
      await p.screenshot({ path: "evidence/results/" + n + ".png" });
    },
    end = async () => {
      await p.focus("#ed-notes");
      await k("Meta+ArrowDown");
    },
    cap = async (t) => {
      await k("Meta+k");
      await type(t);
      await k("Enter");
    },
    spot = () =>
      p.evaluate(() => [
        S.ed?.id,
        S.ed?.v.m,
        document.activeElement.id,
        VN().selectionStart,
        VN().selectionEnd,
        VN().selectionDirection,
        VN().value,
      ]),
    count = () => p.locator("#deskSources section").count(),
    cite = async (q) => click('[data-cite][aria-label*="' + q + '"]'),
    open = async (q) => {
      await k("Control+f");
      await type(q);
      await k("Enter");
    };
  try {
    await p.goto("file://" + path.resolve("DeskNotes.html"));
    await p.waitForFunction(() => window.__deskReady);
    await wait(400);
    const fixture = require("./harrier-fixture.json");
    await p.evaluate(async (cards) => {
      if (S.cards.length) throw Error("Requires an empty disposable desk");
      for (const [i, [title, notes]] of cards.entries())
        S.cards.push(
          mk(title, { notes: notes + "\n", place: i < 2 ? "desk" : "drawer" }),
        );
      S.cards.forEach(derive);
      S.desk = S.cards.slice(0, 2).map((c) => c.id);
      S.p = 0;
      render();
      mineSave();
      await window.deskSaved();
    }, fixture);
    const url = p.url();
    await p.reload();
    await p.waitForFunction(() => window.__deskReady);
    await wait(320);
    const graph = await p.evaluate(() => [
      S.cards.length,
      S.cards.filter(isBand).length,
      new Set(
        bandTitles(resolve("harrier freight")).flatMap((t) =>
          bandTitles(resolve(t)),
        ),
      ).size,
      S.cards.flatMap((c) => c.refs).filter((t) => !resolve(t)).length,
    ]);
    console.log(graph);
    assert.deepEqual(graph, [200, 10, 190, 0]);
    await k("Enter", "i");
    await end();
    await type("The theatre");
    await k("ArrowLeft", "ArrowLeft");
    const mid = await spot();
    await cap("Ask Jo for the teal drum");
    assert.deepEqual(await spot(), mid);
    await click("#sourceToggle");
    for (const q of [
      "delivery terms",
      "depot release",
      "feeder sheet",
      "onward board",
      "handover rule",
      "carrier tariffs",
      "handling charges",
    ]) {
      await type(q);
      console.log(q, await txt("#pageDock b"));
      if (q === "onward board") await shot("search");
      await k("Enter");
    }
    await k("Tab");
    assert.equal(
      await p.evaluate(
        () => document.activeElement.closest("section")?.dataset.row,
      ),
      "0",
    );
    await k("Escape");
    assert.deepEqual(await spot(), mid);
    await end();
    await type(
      " should use C to P1 via Port. 30 min to transfer, £108 total. D to P2 costs the same but arrives 15 min later.",
    );
    await k("Enter");
    await type("Sources:");
    const old = await val("#ed-notes");
    await k("Tab");
    await shot("compare");
    await k("c");
    await shot("review");
    await k("Enter");
    await shot("cited");
    const linked = await val("#ed-notes");
    console.log(linked.slice(-165));
    assert.equal(linked.split("[[").length, 8);
    await k("Meta+z");
    console.log("undo", old === (await val("#ed-notes")));
    assert.equal(await val("#ed-notes"), old);
    await k("Tab", "Shift+ArrowDown", "Space", "c");
    assert((await txt("#confirmDock b")).includes("6 links"));
    await k("Escape");
    const focusRow = () =>
      p.evaluate(() => document.activeElement.closest("section")?.dataset.row);
    assert.equal(await focusRow(), "1");
    await k("c");
    await click("[data-op=cancel]");
    assert.equal(await focusRow(), "1");
    await k("Escape");
    assert.equal(await val("#ed-notes"), old);
    console.log("Tab and both cancel paths PASS");
    await k("Tab", "ArrowDown", "Space", "c", "Enter");
    assert(
      (await val("#ed-notes")).includes(
        "[[Depot release]] · [[Delivery terms]]",
      ),
    );
    console.log("order, subset, cancel PASS");
    const written = await val("#ed-notes");
    await k("Tab", "c");
    assert.equal(await p.locator("#confirmDock").count(), 0);
    await k("Escape");
    assert.equal(await val("#ed-notes"), written);
    await click("[data-op=more]");
    assert.equal(
      await p.evaluate(
        () => document.activeElement.closest("section").dataset.row,
      ),
      "6",
    );
    await k("Escape");
    await k("Shift+ArrowLeft", "Shift+ArrowLeft");
    const sel = await spot();
    await k("Tab", "c");
    assert.equal(await p.locator("#confirmDock").count(), 0);
    await k("Escape");
    assert.deepEqual(await spot(), sel);
    await click('[data-row="6"] [data-op=open]');
    await k("Control+o");
    await wait(250);
    assert.deepEqual((await spot()).slice(0, 6), sel.slice(0, 6));
    assert.equal(await p.locator("#dockList section").count(), 7);
    console.log(
      "scroll after visit",
      await p.evaluate(() => document.querySelector("#dockList").scrollTop),
    );
    await end();
    await cap("Port handling now costs £27");
    await open("port handling now");
    await k("i");
    await end();
    await k("Enter");
    await type("Update [[handling charges");
    await k("Enter");
    await type(" and [[festival delivery");
    await k("Enter", "Escape", "Control+o");
    await end();
    await k("Meta+ArrowUp", "Enter", "ArrowUp");
    await type(
      "CURRENT — B to M2, £117 via Mill. Arrive 15:50. C to P1 now £119, reserve on earlier arrival. Notify Nia by noon. ",
    );
    await click("#matchDock");
    await type("port handling now");
    await k("Enter", "Escape", "Tab", "c");
    console.log("revision", await txt("#confirmDock b"));
    assert((await txt("#confirmDock b")).includes("1 link"));
    await k("Enter");
    await shot("revised");
    await click('[data-row="0"] [data-op=remove]');
    assert((await val("#ed-notes")).includes("[[Depot release]]"));
    await k("Escape", "Escape", "Escape");
    await open("print ledger");
    await wait(300);
    const rail = () =>
      p.evaluate(() => [
        $("#conn").scrollTop,
        $("#conn input")?.value,
        $("#conn details[open] summary")?.textContent,
      ]);
    await p.locator(".pair").last().scrollIntoViewIfNeeded();
    await wait(130);
    const anchor = () =>
      p.evaluate(() => {
        const e = $("#conn"),
          last = [...e.querySelectorAll(".pair")].at(-1);
        return [
          last.dataset.refid,
          last.getBoundingClientRect().bottom -
            e.getBoundingClientRect().bottom,
        ];
      });
    const before = await anchor();
    const bottom = await rail();
    await click(".refTools input");
    await type("station codes proof");
    await k("Enter");
    const filtered = await rail();
    await click('button[aria-label="Open Station codes proof"]');
    console.log("proof", await val("#ed-notes"));
    await k("Control+o");
    await wait(250);
    assert.deepEqual(await rail(), filtered);
    await k("Escape");
    await wait(100);
    console.log(bottom, await rail());
    assert.deepEqual(await anchor(), before);
    console.log("visual anchor PASS", before);
    await k("Escape", "Escape");
    await open("prop labels");
    console.log("key", await val("#ed-notes"));
    const snapshot = () =>
      p.evaluate(() =>
        S.cards
          .filter((c) => !c.trail)
          .map((c) => [c.uid, c.t, c.notes, c.place])
          .sort(),
      );
    await k("Escape");
    await p.evaluate(async () => {
      mineSave();
      await window.deskSaved();
    });
    const saved = await snapshot();
    await p.close();
    const again = await ctx.newPage();
    await again.goto(url);
    await again.waitForFunction(() => window.__deskReady);
    const after = await again.evaluate(() =>
      S.cards
        .filter((c) => !c.trail)
        .map((c) => [c.uid, c.t, c.notes, c.place])
        .sort(),
    );
    assert.deepEqual(after, saved);
    const decision = after.find(
      (x) => x[1] === "Festival delivery decision",
    )[2];
    assert.equal(decision.split("[[").length - 1, 8);
    assert.equal(await again.evaluate(() => sourceSets.size), 0);
    console.log(
      "closed and reopened",
      saved.length,
      "non-Trail cards, 8 linked sources, no retained excerpts",
    );
    assert.deepEqual(errors, []);
    console.log("PASS");
  } catch (e) {
    console.log(e.stack.slice(0, 500));
    if (!p.isClosed()) await shot("fail");
    process.exitCode = 1;
  } finally {
    await b.close();
  }
})().then(()=>console.log('PASS all'));
