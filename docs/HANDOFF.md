# How DeskNotes is put together

What you need to change the app. For using it, open the guidebook (`docs/guidebook.html`, or `?` then `5` in the app).

## The parts

- **`src/app.html`** is nearly all of the app: styles, state, keys and screens, in sections that each start with a comment saying what they do and why.
- **`src/core.css`, `src/core.js`** are shared pieces, and **`src/copy.js`, `src/copy.css`** are the selected copy (`Space s`, `p` and `r`).
- **`src/keymap.json`** is the one list of keys. Help, the line that shows after `Space`, the command list and `docs/KEYS.md` are all drawn from it.
- **`src/mods/`** holds the add-ons, listed in `mods.txt`. Each reaches the app only through the hooks (`mod()`, `modsAll`, `modsFirst`, `modAsk`) and keeps nothing in the notes. See `SHEET-AND-AI.md`.
- **`src/build.py`** puts them together into `DeskNotes.html`, with the guidebook inside. `--check` fails when `KEYS.md` or the guidebook is out of date, and `--mods none` builds the core alone.
- **`core-and-rings.html`** is the model the app follows: how notes, logs, bands and state relate. Open it in Chrome.
- **`DATABASE-PLAN.md`** is a plan for very large collections. Nothing in it is built.

## The practice desk

`:tutor` and `:refresher` are one add-on, `src/mods/tutor.js`. It lays a window over the desk and opens a second DeskNotes in a frame there, on `?seed=empty`, a sample desk that is kept nowhere. While the window is up, `ttGuard` stops every key, paste and drop before the real desk hears it, and the boot script at the end of `src/app.html` gives the practice desk a store in memory in place of the browser's. `tests/o131-practice-sealed.js` checks both. The frame reads its own state to see whether a step is done, and tells the window by message. A step's keys are written once, in `STEPS` and `GOALS`: the strip draws them, `Shift →` plays them, and `tests/o128-tutor.js` types them. So when you change a key, that test names the step to change with it. A use (`USES`) is only words. The address `?tutor` or `?refresher` opens either one over your own desk.

## Where notes are kept

- **The browser.** IndexedDB `desknotes` holds the cards, and small settings sit in `localStorage`. A save writes only the cards that changed. `?demo`, `?seed=…`, `?stress` and `?now=…` open sample notes and never touch the real ones.
- **The notes folder** (`Space s`, `f`). `notes/<month>/<id>-<title>.md`, plus `ledger/` (what each copy holds), `removed.txt`, `calendar.ics`, `files/` and `inbox/`. It is read on focus and every 30 seconds, and written about 2 seconds after typing stops.
- **Zips** use the same layout. `Space s`, `x` is a full backup, and `Space s`, `s` sends only what other copies lack.

A missing file never means a deletion. Notes are matched by a permanent id. When two copies change the same note, the newer text shows and the other is kept in the card's Versions.

## Staying fast

Answers that read every card (titles, links in, band logs, state) are kept and updated from what changed, not built again. The counters are named in the comments beside `cxKeep` and `cxPart`. Open the app with `?cixcheck` to build every kept answer afresh as well, and log `cix stale` when one differs. Run a change to these with `o123` to `o126`.

## The hosted copy

`tools/pages/build.py` makes the site from `DeskNotes.html` and adds a manifest, icons and a service worker. The worker always asks for the newest page and opens the last good one when there is no network. It never touches notes. `.github/workflows/pages.yml` publishes after each push to `main`. The repository's Pages source has to be GitHub Actions: with the branch setting, GitHub publishes the README over the app. `tests/pages.cjs` holds all of this.

## Tests

`tests/run.js` runs one numbered test (`oN-….js`) in Playwright, and the `.cjs` files run on their own. Tests name a fixed path that the runner swaps for your checkout. `tests/RELEASE-CHECKS.md` is the list to go through before a large change.

Run in Chromium 158 on Linux on 23 Dec 2026, these numbered tests fail and need a look: `o10`, `o12`, `o13`, `o39`, `o58`, `o76`, `o78`, `o79`, `o93` and `o112`. Some of them depend on a visible browser window or on Chrome's permission to reach your own computer.

## Known and left

- `u` right after a folder sync has read a calendar undoes that calendar. It comes back when the other copy writes its own again.
- A capture you undo after another copy already took it in comes back.
- An import that brings a calendar takes two undos.
- `wed 18` ignores the weekday, and a yearly repeat from Feb 29 drifts to Feb 28.
- At 200,000 notes, an undo or a sync takes about a second.
