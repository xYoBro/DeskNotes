# DeskNotes

A planner and notebook you drive with the keyboard. Catch a thought in a second, link it to what it belongs with, and have it come back when it matters. Every note is plain text that you own.

**[Open DeskNotes](https://xyobro.github.io/DeskNotes/)** · **[Try it with sample notes](https://xyobro.github.io/DeskNotes/?demo)**

It is one HTML file with no account, no server and nothing to install. Your notes stay on your computer.

## Two ways to run it

- **On the web:** open the link above in Chrome. It always runs the newest version, and after the first visit it opens offline too. To give it a window and a Dock icon of its own, click the install icon at the right end of Chrome's address bar, or open the **⋮** menu, then **Cast, save, and share**, then the install line.
- **As a file:** download [`DeskNotes.html`](DeskNotes.html), keep it anywhere and open it in Chrome. It never needs a network, which suits a computer where you can't install software. To update it, replace the file.

It is built for Chrome on a computer. Edge should work the same way. Safari and Firefox can't save to a notes folder.

## Start here

**Know vim?** [Take the five-minute run](https://xyobro.github.io/DeskNotes/?tutor), or type `:tutor` in the app. You make each move on a practice desk that is thrown away afterwards, with the words of a use you pick: a campaign, a game you run, a project, a house, study or a live problem. Back after a break? `:refresher` gives you the same moves as goals, with the keys hidden.

Or start by hand:

1. Press `⌘K` (or `Ctrl K`), type a thought and press `↵`. It waits in Today.
2. Move with `h j k l`, open a card with `↵`, type with `i`, and leave with `Esc`. The keys are vim's wherever vim has one.
3. Press `m` to send a card somewhere: `m fri`, `m @930`, or `m` and a topic's name.
4. Press `?` for every key, and `?` then `5` for the guidebook, which is the whole manual.

## Where your notes live

- **In the browser.** Notes save as you type. Chrome keeps them per site, so the web copy and a file on your disk each start with their own notes. Other pages under the same `github.io` name share that storage, so if you host your own copy, put it beside pages you trust.
- **In a folder, if you choose one.** Press `Space s`, then `f`, and pick a folder. DeskNotes keeps one `.md` file per note there. Put the folder in iCloud Drive or another synced drive, and each computer that picks it shares the same notes.
- **In a backup.** Press `Space s`, then `x`, to download everything as one `.zip`.

### Move your notes from the file to the web copy

1. In the old copy, press `Space s`, then `x`. A `.zip` downloads.
2. In the web copy, drop that `.zip` anywhere on the page. `u` undoes it (press it twice if you had imported a calendar).
3. If you use a notes folder, press `Space s`, then `f`, in the web copy and pick the same folder.

Importing never deletes a note, so doing it twice is safe.

## Change it

The app is built from `src/`:

```bash
python3 src/build.py
```

That writes `DeskNotes.html` and the key tables in `docs/KEYS.md`. Commit both.

| Folder | What it holds |
|---|---|
| `DeskNotes.html` | the app, built from `src/` |
| `src/` | the source: `app.html`, `core.css`, `core.js`, `keymap.json` and `build.py` |
| `src/mods/` | add-ons, listed in `mods.txt`. Take a line out and build, and the app works without that one (see `docs/SHEET-AND-AI.md`) |
| `docs/` | the guidebook, the key tables, and how the parts work |
| `tests/` | browser tests, with made-up notes only |
| `tools/` | the hosted copy's build (`tools/pages/`), an optional bridge to an AI on your own computer (`ai-bridge.py`), and a few helpers |

To run a test, install [Playwright](https://playwright.dev) and use its runner:

```bash
cd tests
node run.js o0-smoke.js chromium out.json
```

Every push to `main` publishes the web copy through `.github/workflows/pages.yml`.

Found a bug or have an idea? Open an issue. Please describe it with made-up notes, never your own, because issues are public.

## License

[MIT](LICENSE). The fonts in the guidebook and one test tool carry their own licenses, listed in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
