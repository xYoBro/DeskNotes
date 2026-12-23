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
- **A backup** (`ownExportGo`) takes every note and every file kept here, linked or not. Its first entry, `backup.txt`, lists the rest with their sizes and says what was left out and why. The finished zip is read back (`zipCheck`) before it is offered. The desk is called backed up only when nothing was left out; otherwise the zip is named `-partial`, the line at the top right says so until you have read why in Your notes, and the age of the last whole backup keeps counting. A file the notes link that this copy never had is named, and does not make a backup partial. Files kept in the browser move into the folder when it is chosen or connected (`filesToFolder`); a name taken there by a different file gets a number, and nothing is written over.
- **Bringing a zip in** compares it with its list (`zipGaps`) and names what is missing. A backup from before the list existed still comes in, and any linked file it lacks is named.

A missing file never means a deletion. Notes are matched by a permanent id. When two copies change the same note, the newer text shows and the other is kept in the card's Versions.

## Staying fast

Answers that read every card (titles, links in, band logs, state) are kept and updated from what changed, not built again. The counters are named in the comments beside `cxKeep` and `cxPart`. Open the app with `?cixcheck` to build every kept answer afresh as well, and log `cix stale` when one differs. Run a change to these with `o123` to `o126`.

## The hosted copy

`tools/pages/build.py` makes the site from `DeskNotes.html` and adds a manifest, icons and a service worker. The worker always asks for the newest page and opens the last good one when there is no network. It never touches notes. `.github/workflows/pages.yml` publishes after each push to `main` whose tests pass. To see it refuse, run the workflow by hand on `main` with `plant_a_failure` on (another branch never publishes): a test fails on purpose, and the live version has to stay as it was. The repository's Pages source has to be GitHub Actions: with the branch setting, GitHub publishes the README over the app. `tests/pages.cjs` holds the site; the workflow has only that switch.

## Tests

`node tests/all.cjs` runs every browser test and exits 0 only when each one ran and passed. It needs `npm i playwright` and Chrome; `DESKNOTES_CHROME` names another Chromium by its path. A name runs one test: `node tests/all.cjs o27`. A numbered test (`oN-….js`) is run by `tests/run.js`, which swaps the fixed path in it for your checkout and fails anything that errors, is not true, or gives no verdict. The `.cjs` files run on their own and end by printing `PASS all`. Every test in the folder runs without being listed. One that fails is tried again alone, has to pass twice then, and is named as unsteady.

GitHub runs all of them in Chrome, in parts side by side, on every pull request and every push to `main`. `.github/workflows/pages.yml` publishes only a commit whose tests all passed. When one fails, the last good version stays live. After publishing it reads the live page back to see that it is that commit.

Tests press a Mac's editing keys. `tests/chrome.cjs` presses the same thing's other keys on Linux and Windows. `tests/RELEASE-CHECKS.md` lists what a person still has to look at before a large change.

## Known and left

- `u` right after a folder sync has read a calendar undoes that calendar. It comes back when the other copy writes its own again.
- A capture you undo after another copy already took it in comes back.
- An import that brings a calendar takes two undos.
- `wed 18` ignores the weekday, and a yearly repeat from Feb 29 drifts to Feb 28.
- At 200,000 notes, an undo or a sync takes about a second.
