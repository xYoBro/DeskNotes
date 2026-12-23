# DeskNotes on a database: the plan

Written 28 Nov 2026.

This is a plan, not a change. Nothing in DeskNotes uses a database yet. The plan is written so it can be built later, one safe step at a time, by someone who wasn't here today.

## The plan in one minute

- **Your notes stay plain text files.** There is still one `.md` file per note in the notes folder, and those files are still the real copy. They are what travels between your networks in the zip, the same as today.
- **The database is an index.** It sits inside Chrome next to DeskNotes and works like the index at the back of a book. It lets the app jump straight to "today's cards", "everything linked to Kai" or "every note with the word *harbor*" without reading every note first. If it is ever lost or damaged, DeskNotes rebuilds it from the note files.
- **Nothing to install.** The database is SQLite, the most widely used database in the world. It is built into the same DeskNotes.html file and runs offline.
- **What it buys:** at a million notes, DeskNotes would open in about a second instead of 15, and the page would use about 10 MB of memory instead of 1.7 GB.
- **When to do it:** when your desk passes about 50,000 notes, when opening DeskNotes takes more than about 3 seconds, or when bands are shared with a team. Until then the current design is already fast (at 100,000 notes it opens in about 2 seconds and keys respond within a frame).
- **First step, which can be done now:** open `tools/desknotes-database-check.html` in Chrome on each of your networks. It says in one line whether that Chrome can run the database. That answers the one question we can't answer from here: what each computer's Chrome allows.

## 1 · What does not change

These are the promises. Any step that would break one of them is wrong.

1. **Plain text is the truth.** Each note is a `.md` file in `notes/<month>/`. The database never holds anything that isn't in those files (or in the zip a desk receives). Delete the database and nothing is lost.
2. **The zips stay the same.** A zip carries notes as `.md` files, as it does today. The database file itself never travels. Two machines writing one database file can corrupt it, and plain files merge safely through the rules DeskNotes already has.
3. **One file, offline, no install.** DeskNotes stays a single HTML file that opens from a folder in Chrome with no server and no network.
4. **The keys and the screens stay the same.** Moving to the database is invisible. No key, word or screen changes because of it.
5. **It never becomes required.** If a Chrome can't run the database, DeskNotes runs the way it does today. The database only makes a big desk faster.

## 2 · How it works today, and why it slows down at scale

DeskNotes already keeps a working copy of your notes in Chrome's own store, IndexedDB. The slow part is not the store. It is that when the app opens, it reads **every** note into memory, and about 75 places in the code look at every note to answer a question. Examples: which cards are due today, which notes link to this one, what the review should offer, what a search matches.

Many of those places already keep lists that are updated as cards change, which is why 100,000 notes feel instant. At a million, these costs stay:
- Opening the app takes 13 to 16 seconds.
- The page holds about 1.7 GB of memory.
- Any step that still visits every card costs about 50 ms per million notes.

A database fixes this at the root. The app asks a question, the database answers from an index, and only the cards on screen are kept in memory.

## 3 · The shape: three layers

```
  1. Note files            notes/<month>/<uid>-<slug>.md     the truth; travels in zips
         │  read on start, on focus, on import (as today)
         ▼
  2. The index             SQLite, stored in Chrome's IndexedDB,     rebuilt from layer 1 at any time
                           run in a background worker
         │  answers named questions ("cards due on a day", "links to X", "notes with these words")
         ▼
  3. The screen            only the cards being shown, plus a small hot set (Today, open bands,
                           the trail, recent captures) kept in memory so keys never wait
```

Writes go the other way. A change is saved to the index at once, in one atomic transaction, and the note file is written about 2 seconds later, as it is today. The zip and the notes folder read and write layer 1 only.

## 4 · Which database, and why

### What was tested on 28 Nov 2026 (Chrome 158, opening a local file, offline)

| Question | Result |
| --- | --- |
| Does the official SQLite build save to Chrome's private file store (OPFS) from a local file? | **No.** Chrome refuses OPFS on `file://` pages with a SecurityError, on the page and in a worker. This rules out the "standard" path most web apps use. |
| Does IndexedDB work inside a background worker started from a local file? | Yes. |
| Does SQLite running on top of IndexedDB work from a local file? | **Yes**, with wa-sqlite's IndexedDB storage (`IDBBatchAtomicVFS`), in a worker made from inside the HTML file. |
| Does full-text search work? | Yes, SQLite's FTS5 is included. |

Measured with fictional notes (a title, a value line and a next: line each), cold means right after opening:

| | 100,000 notes | 1,000,000 notes |
| --- | --- | --- |
| Open, ready to use | 0.16 s | 1.0 s (today: 13 to 16 s) |
| Memory held by the page | about 10 MB | about 10 MB (today: about 1.7 GB) |
| Space used in Chrome | about 10 MB | about 90 MB |
| Today's list, cold / warm | 18 ms / 2 ms | 13 ms / 2 ms |
| One note by id | 2 ms | 3 ms |
| A word in 1 note of 20, newest 50 | 19 ms / 2 ms | 20 ms / 3 ms |
| A rare word | 3 ms | 6 ms / 2 ms |
| Two words together | 7 ms / 3 ms | 7 ms / 3 ms |
| A word prefix (`foxt*`) | 20 ms / 6 ms | 194 ms / 7 ms |
| Saving a small edit | 9 ms | 11 ms |

The worker also holds a page cache, set to 32 MB in the test.

### The choice: SQLite (wa-sqlite build), stored in IndexedDB, in a worker

- **SQLite** is public domain, runs on billions of devices, and its file format is promised stable through 2050. It gives indexes, transactions, an integrity check and full-text search.
- **wa-sqlite** (MIT licence) is the build that lets SQLite store its pages in IndexedDB. We use the copy maintained by PowerSync (`@journeyapps/wa-sqlite`, 2.0.10, Oct 2026). Its JSPI build is 728 KB, so DeskNotes.html would grow by about 1.2 MB, to about 1.9 MB.
- The engine is **copied into the file at build time and pinned by checksum** (as `tools/database-check/build.sh` does). It never loads from the internet, so nothing upstream can change or break it.
- **JSPI** is the browser feature that lets SQLite wait for IndexedDB. It needs Chrome 137 or newer (May 2025). For an older Chrome there is a fallback build (asyncify, 2.2 MB) that does the same job a little slower. The check file tells us whether that fallback is needed.

### Rejected, and why

- **Official SQLite with OPFS:** fastest on paper, but Chrome blocks it from a local file (tested above).
- **SQLite held whole in memory, saved as one image:** simple, but every save rewrites the whole database and memory still grows with the desk. That is no better than today at the sizes that matter.
- **IndexedDB alone, with hand-built indexes:** no new engine, but we would be writing our own query and full-text engine, which is more code for us to get wrong. It stays the fallback if a future Chrome breaks wa-sqlite.
- **Serving DeskNotes from a local web server:** needs software installed, which some computers don't allow.

## 5 · What changes inside the app

### 5.1 Named questions (the seam)

Every place that walks all notes becomes a call to one named question, kept in one part of the code. Today's 75 walks fall into about 20 questions:

| Area | Today's code (functions that walk every card) | Becomes |
| --- | --- | --- |
| Day, week, drawer, priority | viewCards, tagCards, drawerModel0, drawerHTML, wkCards, weekHTML, overItems, dueOn, newDay | cardsOnDay, cardsInWeek, cardsInPlace, overdue |
| Calendar | calCard, calSync, calGone, calView, calViewAll, CAL_L, calEntries | eventsInRange, eventById |
| Links, bands, state | backlinks0, lkAll, partOf, bandPick, cxPart, mentionPool, clearWaitsOn, logKey, offerUnits, offerSay, lpFind, lpPick, makeRef | linksTo, bandsOf, membersOf, stateHolders, titlesLike |
| Find | tix, wixStart, wixSync, boost | findWords, findTitle |
| Review | rvIn, rvSync, reviewDue0, reviewDueAll, cxTagAge | reviewPool |
| Identity | byId, cxUids, idsSettle | cardById, cardByUid |
| Save, sync, import, export, files | mineSave, tabMerge, idbSave, tabTake, storeMove, lsTake, goneMatches, goneApply, ownPick, ownImportFiles, deskPeers, attachFiles, filesToFolder, bkCheck | changedSince, allForExport (streamed), putCards |
| Undo | snap, snapIdle, restore, undo, redo | one transaction per action, kept as a reversible change |
| Checks | check, metrics | run in tests, as today past 20,000 notes |

This step changes no behaviour. It puts every question in one place, so the engine underneath can be swapped without touching the screens.

### 5.2 Waiting without the keys waiting

The database answers from a background worker, so its answers arrive a moment later, after a few milliseconds. The rule is that **a key never waits on the database**:
- The hot set (Today, the open band and its log, the trail, recent captures, the open card) is kept in memory and answers at once.
- Lists that need the database (the week, the drawer, a search) draw from what they have, then fill in when the answer comes. With the measured times, that happens within the same frame or the next.
- Saves are queued and written in one transaction. A save at tab close (`pagehide`) must still land, so the last edits are also written to the small IndexedDB log that exists today.

### 5.3 Search must find exactly what it finds today

Today's find has its own rules: words of 3 letters or more, common words skipped, title matches first, the matched line shown. The FTS5 tokenizer is set up to match those rules. During the shadow step (6.3), every search runs both ways and any difference fails the tests.

### 5.4 Undo

Each user action becomes one database transaction. Undo applies the reverse change in a new transaction, which replaces today's whole-desk snapshot. That also removes today's one-second pause on the first undo after a removal at a million notes.

## 6 · The steps

Each step ships on its own, can be undone, and leaves DeskNotes working.

### Step 0 · Check both machines (can be done now)
Open `tools/desknotes-database-check.html` in Chrome on every computer you use. It needs no network and touches none of your notes. Each line is a check, and the last line says either **Ready** or **Not yet**, with the reason. Possible answers and what they mean:
- **Ready:** the plan works there as written.
- **Chrome too old:** use the asyncify fallback build (section 4).
- **WebAssembly turned off:** that computer's settings block it. DeskNotes stays on today's engine there. That is safe, because promise 5 says the database is never required.

### Step 1 · Named questions
Do section 5.1 on today's engine. No behaviour change, and the full test suite must pass unchanged. This is the real future-proofing: after it, the engine is one swappable part.

### Step 2 · The index, in shadow
Add the worker and SQLite. Every write goes to both today's store and the index, and reads still come from today's store. A checker, like today's `DESK_CIXCHECK`, asks every named question both ways on every use and fails a test on any difference. Run the whole suite this way, plus a million-note fictional desk.

### Step 3 · Switch big desks over
Past 20,000 notes (the line the change feed already uses), reads come from the index and only the hot set is kept in memory. Smaller desks stay exactly as today. The switch is checked on open: if the index is missing, damaged, or behind the note files, DeskNotes keeps working from today's store and rebuilds the index in the background.

### Step 4 · Retire the old whole-desk load
After a few weeks without a difference, big desks stop loading every note at start. Today's store is kept as the zip and backup path. It is never deleted, only set aside.

## 7 · Bullet-proofing: what happens when something goes wrong

| What goes wrong | What DeskNotes does |
| --- | --- |
| Chrome can't run WebAssembly, or it is too old | Runs today's engine. Nothing is lost, it is only slower past 100,000 notes. |
| The index is damaged | SQLite's integrity check runs on open. On failure, the index is set aside and rebuilt from the note files. Your notes are not in danger, because the index holds nothing the files don't. |
| The tab closes in the middle of a save | Each save is one atomic transaction: it lands whole or not at all. The note files are written after it, as today. |
| The index and the files disagree | The files win. Every note carries a version, and an older version never replaces a newer one (the rule DeskNotes already uses for zips). |
| Chrome clears its storage | The index and the in-browser copy are gone, and the notes folder and backups are not. DeskNotes rebuilds from the folder. `navigator.storage.persist()` is already requested so Chrome keeps the data. |
| A future Chrome breaks wa-sqlite | The pinned copy keeps working as long as Chrome runs WebAssembly. If it ever stops, the IndexedDB-only fallback (section 4) answers the same named questions, because step 1 makes the engine swappable. |
| The engine project is abandoned | Our pinned copy keeps working. SQLite itself is maintained to 2050, and the layer that stores pages in IndexedDB is about 2,200 lines of plain JavaScript (with its helpers) that we can maintain ourselves. |

## 8 · Tests the build must pass

1. The whole current suite, in each of three modes: today's engine, shadow (both, compared), and the index alone.
2. A fictional million-note desk: open under 2 s, every key within one frame (16 ms), page memory under 100 MB.
3. Crash tests: kill the tab during a save, during a rebuild, and during an import. On reopen nothing is lost and the integrity check passes.
4. Damage tests: corrupt the index, delete it, make it older than the files. DeskNotes recovers each time with no note lost.
5. Two desks syncing by zip and by the notes folder, with one desk on the index and one on today's engine. They end identical.
6. `tools/desknotes-database-check.html` on every machine you use, before step 3 ships.

## 9 · Open questions

- What each computer's Chrome allows. Step 0 answers this.
- How Chrome's storage quota behaves on those computers at a large desk. Measured here, Chrome allowed this file 10.7 GB. A million notes used about 90 MB.
- Reading 100,000 or more note files through the notes folder at start is still slow, and that is the same with or without a database. The index removes the need to read them all at every start: only changed files are read (by date), with a full reread now and then.

## Files

- `tools/desknotes-database-check.html`: the step 0 check. One file, offline, about 1.1 MB.
- `tools/database-check/`: its source (`page.html`, `worker.js`) and `build.sh`, which fetches the pinned engine, checks its checksum and builds the file.
