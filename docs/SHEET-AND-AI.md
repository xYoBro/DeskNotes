# Working with an AI: the sheet, the hand-off, templates, and an AI beside DeskNotes

29–30 Nov 2026.

## The idea in one paragraph

The shared layer is the plain log line. `Health:: 2` is something a person can type, or say, in two seconds and an AI can read and write without a schema, an API or a plug-in. So DeskNotes needs no AI inside it to be the meeting point. It needs a few things around the log: a way to **take in** a band's state at a glance (the sheet), a way to **hand the band to an AI and take its answer back** as lines that land in the log (Space , y out, Space , i in), a quick way to **start** a note from a pattern (templates), and, when an AI runs on the same network, a way to **ask it from where you are** without the copy and paste (`:ai`). Nothing new is stored in the notes and no atom is added. Each of these is a bolt-on: take it out and DeskNotes and every note are as they were.

## What you type

**By hand, any AI anywhere** (a chat window on another machine, a phone, a colleague):

1. In the band: **Space , y**. The band is on the clipboard.
2. Paste it into the AI (⌘V), ask your question, copy its answer.
3. Back in DeskNotes: **Space , i**, **⌘V**. Each line shows where it goes ("Health: 3 → 2", "the next move", "the log has it").
4. **↵** files them in the band's log. **u** takes them all back.

The next Space , y in the same session (two hours) copies only what is new since the last one, so the AI's conversation and the log stay in step without pasting the whole band again. Space , y twice copies the whole band.

**Plugged in, an AI on this network** (a llama.cpp, Ollama, LM Studio or vLLM server on the Mac or at work, or any server with the common OpenAI-style chat API):

1. Once: `:ai http://localhost:11434 llama3.2` (the address and the model; `:ai key …` if the server wants a key).
2. In the band: **Space , y**, say or type the question (or nothing: "what comes next?"), **↵**.
3. The answer appears in the same box as Space , i shows, each line with where it goes. **↵** files them, with the question as a line of its own ("Asked the AI: …"). **u** takes them back.

`:ai off` goes back to by hand; `:ai` says what is set. "Copy instead" in the box does one hand-off by hand without turning the AI off.

**Voice:** the system's own dictation (Fn Fn on a Mac, Win H on Windows) works in ⌘K, in a log, in the Space , i box and in the question. DeskNotes does no speech recognition of its own: the system's is better, works offline on a Mac, and costs nothing to keep. In a note in Normal mode, dictated words move to Insert at the cursor (after the letter at the end of a line), as a click does, so they go in whole.

## The sheet

- **Where:** at the top of the right rail whenever the open card is in a band that has a state note: the band itself, its log, the state note, or any note in the band.
- **What:** the state note's fields in the note's own order, under its own headings (`## Stats`, `## Meters`). Short numbers sit in a grid of tiles; everything else is a row. A value like `4/5` gets a bar. Fields that other notes get from this band's log (`[[Ves#Health]]:: 1`) follow, under that note's name.
- **What changed:** marked against the last session. A session is the run of log lines back from the newest until a gap of two hours (longer than the fifteen-minute sitting on purpose: a game night pauses for dinner). A changed field shows a rust edge and what it was (`was 4`), or `new`. A value that just landed flashes once. A field with no value yet (a fresh sheet from a template) shows a dash.
- **Read only.** A value changes by a line in the log, as always. A click on a field opens the log with `Health:: ` (or `[[Ves#Health]]:: `) already typed, so it is as fast as a form and the log stays the record.
- **Costs nothing while typing:** it redraws only when a value row, a stamp or a state note changes.

### Why not a form you type into (the pushback)

A form you edit in place writes the current value and loses the history; it is a second place for the same fact, which breaks "log it, always" and the closed loop. It also means two ways to change a value, one of which an AI cannot see. The sheet gives the form's speed (one click, then the number) and keeps one rule.

## The hand-off, both ways

**Out, Space , y** (on a card, or with a card selected): the band as Markdown. The first time in a session it is the whole band: its name and a line on how to read it, Next and Last, each sheet note's text, what changed this session (`Health: 4 → 2`), the band note, the last 40 log lines with their times, and how to answer. After that, within two hours, only what is new since the last hand-off: new log lines, values that moved (`Health: 4 → 3`), and Next and Last. With nothing new it says so and copies nothing. A loose note (not in a band) copies as itself. Times are written out ("today 20:11", "Sun 19:02"), never "now", because the AI reads them later.

**How to answer**, written into every hand-off: `Name:: value` for the state note, `[[Note#Name]]:: value` for another note, `next: …` for the next move, any other line as a plain line, all in one ```` ```text ```` block, leaving out lines the log already has.

**In, Space , i:** a box takes the answer by paste, typing or dictation, and shows before anything changes where each line lands. Only what is inside a ```` ```text ```` block is taken when there is one (so the AI's chatter stays out). Left out, and shown struck through: a line the log already has, the same line twice, and a value that is already so (Health:: 5 when Health is 5; Health:: 5 after a 4 is news and goes in). ↵ files the lines into this desk's log for the band, one by one, as if typed there: values set the sheet, `next:` becomes the next move, u takes them all back. Esc goes back to the note you were on. Space o and ⌘V into the log still works for anyone who prefers it; Space , i adds the look before filing.

**Not a transport.** Space , y copies a reading, not cards: pasting it anywhere in DeskNotes imports nothing (zips and the notes folder are the only ways notes move). `o20` checks this.

## An AI beside DeskNotes (`:ai`)

- **Off by default.** With no address, nothing changes: Space , y copies.
- **One request per ↵,** to the address you set and nowhere else: the whole hand-off (the server keeps nothing between asks, so it always gets the whole band) plus "## My question" and what you said. The answer goes into the box for a look; nothing is filed until the second ↵.
- **The setting stays in this browser** (`desknotes-ai` in local storage): never in a note, a zip or a backup, so a key cannot travel to another computer by accident. A key is dropped when the address moves to another server.
- **A server has to take requests from a page opened from a file.** llama.cpp's server, LM Studio and vLLM do by default; Ollama needs `OLLAMA_ORIGINS=*` set before it starts. When a server refuses, the box says so in those words.
- **Errors say what happened** in the box ("the server said 500: model not loaded", "no answer in two minutes") and keep the question; ↵ asks again, Copy instead does it by hand.
- **Why a setting and not a built-in model:** a model inside a single HTML page would be gigabytes and slow on most machines; a server on the network is what people already run, and the chat API shape is the one nearly all of them speak. The page stays small and the AI is swappable.
- **Why the same box:** one way in for an answer, whoever wrote it. The preview is the safety: an AI's lines are seen before they become the record.

## Claude, Codex or Gemini on your own plan (`tools/ai-bridge.py`)

`:ai` speaks to a chat server. Claude Code, Codex and Gemini CLI are commands, signed in to your own plan, not servers. The bridge is the small piece between: a Python script on the Mac that takes DeskNotes's chat request and answers it by running that AI's own command once.

**What you type**, on the Mac where you use them:

1. In Terminal, from the DeskNotes repo: `python3 tools/ai-bridge.py`. It stays running and prints two lines.
2. In DeskNotes, once, the two lines it printed: `:ai http://localhost:8484 claude` and `:ai key …`.
3. From then on: **Space , y**, the question, **↵**, **↵**, as with any AI.
4. To switch, one line: `:ai http://localhost:8484 codex`, `gemini`, or `claude:opus` (any model after a colon). The key stays, since it is the same bridge.

| Name in `:ai` | Runs | Answer from |
|---|---|---|
| `claude`, `claude:<model>` | `claude -p --output-format json --tools "" --strict-mcp-config --no-session-persistence --system-prompt …` | its JSON `result` |
| `codex`, `codex:<model>` | `codex exec --sandbox read-only --skip-git-repo-check -` | what it prints (its progress goes to stderr) |
| `gemini`, `gemini:<model>` | `gemini --output-format json` | its JSON `response` |
| any name you add | `--cmd NAME "command and flags"` when starting the bridge | what it prints |

The flags were checked against each tool's own docs on 30 Nov 2026 (Claude Code headless and CLI reference; Codex non-interactive mode; Gemini CLI headless). The band and the question always go on the command's standard input, never on its command line.

- **Each AI uses its own sign-in.** DeskNotes holds no Claude, OpenAI or Google sign-in and no key for them; the bridge holds none either. Run `claude`, `codex login` or `gemini` in Terminal once to sign in. For Claude and Codex the bridge removes `ANTHROPIC_API_KEY`, `CODEX_API_KEY` and `OPENAI_API_KEY` from the command's environment, so a pay-per-use key left in the shell can't quietly take over from the plan (`--keep-keys` keeps them).
- **Nothing of yours to read.** Each question runs in a new empty folder, with Claude's tools and MCP servers off and Codex in its read-only sandbox, so the AI sees the band and the question and nothing else.
- **This Mac only.** It listens on 127.0.0.1, answers only DeskNotes opened from a file or from localhost (or the hosted copy, when the bridge is started with `--origin https://xyobro.github.io`), and only with the key it printed (kept in `~/.desknotes-ai-bridge-key`, readable by you alone), so another web page open in Chrome can't use your plan. It does not work from another computer.
- **One question at a time;** one that runs past 110 seconds is stopped (DeskNotes waits 120).
- **Errors say what to do,** in the box: "claude isn't signed in on this Mac: run `claude` in Terminal once and sign in", "codex isn't installed on this Mac", "the bridge wants its key", "nothing answered on this Mac; is the server or the AI bridge running?".
- **Why a bridge and not a sign-in inside DeskNotes:** each tool's own command is how its maker supports using a plan from a script; signing in to Claude or ChatGPT from inside a page like this one is not. The bridge also keeps DeskNotes unchanged: it is one more server `:ai` can point at.
- **To take it out:** delete `tools/ai-bridge.py`. DeskNotes changes in nothing but one help line.
- **Checked:** `o76-ai-bridge.js` runs the bridge with stand-in `claude`, `codex` and `gemini` commands and one of its own: the printed lines set DeskNotes up; each preset gets the flags above, the prompt on standard input, an empty folder and no paid key; the answer lands in the box and files; not signed in, too slow, not installed, an unknown name, no bridge and no key each say so; a request from another site, another host name or with the wrong key is refused. **Not checked:** the real commands, which need a real sign-in.

## Templates

- **Make one:** type `#template` anywhere in a note. That's the whole step. If the note was in Today, it moves to the drawer when you close it (a template is not a task); u puts it back.
- **Use one, from anywhere:** Space , f. On a template it copies at once. Anywhere else it shows a one-line list: your templates, the one you used last first, and the note you are on last ("this note: …"), so any note can still be copied. j k move, a digit or ↵ picks, Esc goes back.
- **The copy:** the text, with checklists unticked, headings, lines and fields at the template's values; never its times, line ids, history or place, and `#template` stays behind. The title is the template's name and today's date (`Weekly review 2026-11-30`), selected: keep it for a dated record, or type a name over it. Esc straight away keeps nothing, as with Space n. A log is a record, never a template.
- **What you'd type, a weekly review:** a note "Weekly review template" with `#template`, `## Look back`, `- [ ] Clear the inbox`, `- [ ] Note three wins`, `## Look ahead`, `- [ ] Pick next week's one thing`. Each Sunday: Space , f, ↵, start ticking. A character sheet is the same: the fields with their starting values, `Location::` left empty.
- **Why not more:** no "make template" key (typing the tag is one step and travels in a zip); no `{{date}}` placeholders in the body (a ninth atom; lines get their own times anyway); no template type or schema (a template is a note you copy). Space , f, not Space N: Space with Shift is ruled out (Nov 18).

## The bolt-ons, and how to take one out

The core is the notes, the eight atoms and the five moves; it needs none of these. Each bolt-on lives in `src/mods/`, is listed in `src/mods/mods.txt`, reaches the core only through the hooks in `src/app.html` (`mod()`, `modsAll`, `modsFirst`, `modAsk`, `modFaq`), registers its keys in its own `.json` and its help in its own `faq`, and keeps nothing in the notes. Anything it remembers is a note to itself in the browser's local storage.

| Bolt-on | Files | What it adds | Keeps, in this browser only | Needs |
|---|---|---|---|---|
| `sheet` | `sheet.js`, `sheet.css` | the sheet at the top of the rail | nothing | the core's state view (`sheetOf`) |
| `handoff` | `handoff.js`, `handoff.css`, `handoff.json` | Space , y, Space , i, the take-in box | when each band was last handed off (`desknotes-handoff`), for "what is new" | nothing |
| `ai` | `ai.js` | `:ai`, Space , y asks the AI | the address, model and key (`desknotes-ai`) | `handoff`; without it, it does nothing |
| `templates` | `templates.js`, `templates.json` | Space , f, the list, a new template leaving Today | which template was used last (`desknotes-template-use`) | nothing |

**To take one out:** delete its line in `src/mods/mods.txt` and run `python3 src/build.py`. Its keys leave the which-key menu, the Keys tab and `docs/KEYS.md`; its answers leave ? help; every note is as it was. `#template` tags and `Health::` lines are ordinary text and stay. To put it back, restore the line and build. To try without touching the list: `python3 src/build.py --mods none --out /tmp/core.html` (or `--mods sheet,handoff`).

**Checked:** `o75-bolt-ons.js` builds DeskNotes with none, without each one, and with `ai` alone, and checks each loads without errors, has whole help, has exactly its keys, and still captures, opens a band and logs a value, with no note changed but by the logged value. The whole suite also runs against a core-only build: only the bolt-ons' own tests fail.

**What is core on purpose:** the state view (`sheetOf`, `SESSION_GAP`, `sinceLabel`), because the log's own "changed this session" and the sheet both read it; and the dictation fix in the editor, because it is about typing, not about any one feature.

## The whole-model check

- **Five moves and "log it, always":** unchanged; the sheet reads the log, a click writes a log line, an AI's answer is log lines, filed after a look.
- **Eight atoms:** none added. The sheet is a view of fields; the hand-off is lines, fields, links and times; a template is a tag.
- **Plain text, offline, no install:** by hand, nothing leaves the machine except by the person's own paste. Plugged in, one request per ↵ to the address you set, on your network.
- **Zip between networks:** nothing new to carry; the settings stay in each browser.
- **Speed at scale:** the sheet and the hand-off read one band's logs (indexed by `bandLogs`); the sheet redraws on a signature, not on each key.
- **Non-game use:** a project with a status note (Budget spent:: 18400/25000, Phase:: cabinets) gets the same sheet and hand-off; a meeting or a weekly review is a template.

## Left for later

- A band cannot be its own state note, so a project needs a separate status note; that is the existing rule, kept.
- Times have no zone yet (open since edition 1.2); the hand-off prints local times.
- Streaming an AI's answer as it is written: one request and one answer keeps the server shape simple; add streaming only if waiting proves to be the slow part.
