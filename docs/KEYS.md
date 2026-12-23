# DeskNotes keys

Every key in DeskNotes. Press `?` in the app for the same list. `python3 src/build.py` writes the tables below from `src/keymap.json`; do not edit them by hand.

<!-- KEYMAP:begin -->

**The twelve keys**

| Key | Does |
|---|---|
| `⌘K` | capture a thought anywhere in DeskNotes, typing included: ↵ saves it. The words after it say where it lands (see After ⌘K and m): with none it waits in Today. Shift-↵ adds a line under it; the first line is the title. Esc cancels, and you stay where you were (CTRL-K too). |
| `f · ctrl+f` | Find all notes from the board (f) or an open note (ctrl+f). Select to preview. esc returns, enter opens, ctrl+o returns after a jump. In Normal, / opens Find in this note. |
| `Space Space` | Trail and tags. Browse by tag or type to select a card.. Recent appears until you have a Trail. Each stop shows the last line and next move. 1–9 or ↵ opens a stop. With a query, Down selects and ↵ opens. |
| `Space 0–8` | go to a place: 0 Priority · 1 Today · 2 Tomorrow · 3–5 the next days · 6 Later · 7 Someday · 8 Kept. Kept is the shelf of references. |
| `Space 9` | the stream: every line and card you wrote this month, newest first, each named by its band. A view, everything you wrote in order, so m skips it. The line you are on lights every name that shares its band; ] and [ follow that band, ↵ opens the line in it, / filters. *(bolt-on: stream)* |
| `m` | send the card: a digit at once, or type where and when. m 6, m fri, m @930, m due fri, m wait Dana, m and a band’s name. A count or a V range sends them all, and . sends the next: m kai ↵, then j . j . |
| `x` | done, the mark in a ticked box [x]. A count first: 3x. On an open card, Esc first. |
| `Space o` | log a line in this band, typing. From the band, its log, a note in it or a selected card; a note in no band starts its own. Each line keeps its time. On a band, :resume returns to a paused log edit in this tab. |
| `' 1–4` | open a pin. Four fixed slots: unpin one and its number waits for the next. On an open card too. |
| `Space p` | pin or unpin the card or view |
| `Space c` | the week: today and the next 6 days. h l a day, [ previous week, ] next week, j k block to block, ↵ opens a block. Press a for the selected day’s full agenda. v switches dial or timeline for today through four days ahead. |
| `Space r` | review: what comes back to you, one card at a time. Seven fixed rules, each card saying which. The same verbs as everywhere: m, x, dd, and j follows the label on this card. It can file in Later, defer review or mark the card seen. Use u to undo. |
| `Space s` | sync and back up: the notes folder and each desk. Press p to prepare a selected copy or r to receive one. Use s for regular sync, f for a folder or x for a full backup. |
| `?` | these keys: 1 the screens · 2 how do I · 3 all keys · 4 your notes · 5 the guidebook |

**Same as vim**

| Key | Does |
|---|---|
| `h j k l` | move; a count first repeats it: 3j. Arrows too. On a dial, h and l move a time cursor 15 minutes, w and b the next or last block. |
| `gg · G` | first · last |
| `CTRL-D · CTRL-U` | page down · up |
| `↵ · i` | open the card · open it typing. ↵ on a view opens its list. |
| `Esc · jk` | back one layer. On an open card, Esc in Normal saves and closes it. jk typed fast in a text field is Esc; anywhere else j and k just move. |
| `o` | a new card here, ready to type. On an open card, a new line below, as in vim. |
| `dd` | toss the card. It waits 30 days: u now, :tossed later. On an open card dd deletes a line; :toss tosses the card. |
| `yy · p` | copy a card · put the copy below (P above). On a #template note, p makes a fresh one from it. A count puts that many; one u takes them all back. |
| `V` | a range of cards: j and k grow it. x, dd, m and yy then work on all of them, and one u takes it back. V or Esc ends it. |
| `.` | repeat the last action, with the same answer. m fri ↵ sends a card away and selects the next, so . . sends two more. When the card stays (m kai, m due fri), j first: j . j . |
| `u · CTRL-R` | undo · redo (⌘Z too), always. A count or a V range is one step: 3m6 then u puts all three back. |
| `/ · n N` | search here: this place, the open card · next and last match |
| `gf · CTRL-]` | follow the [[link]] under the cursor. [[Kai#Health]] opens at that field. A link to nothing makes a reference card first. |
| `CTRL-O · CTRL-I` | back · forward along every card you opened, to the same spot |
| `CTRL-A · CTRL-X` | a value one up or down, and logged. On a value line (Health:: 3) it writes the new value in the band’s log. On a dial’s block: 15 min longer or shorter. |
| `K` | peek: the next move, live state, what links here and what mentions it. ↵ opens it, Esc closes. |
| `] · [` | along a rail: the next or last line of the selected line’s band, in the stream *(bolt-on: stream)* |
| `:` | commands: type a few letters, the list finds it |

**After ⌘K and m**

| Key | Does |
|---|---|
| `0–8` | a place, at once (after m only) |
| `today · later · someday · kept` | a place by name (priority too) |
| `fri · +3 · dec 20` | that day |
| `@930 45m` | a time, and how long. @fri 930 a day and a time. m@ ↵ opens the time cursor in Normal, even after Space. A start keeps the block’s length. A range or length replaces it. |
| `due fri` | a deadline; the card stays where it is |
| `wait Dana` | waiting on someone |
| `[[Bug Hunt]] · bug` | a band. After ⌘K, a line in its log; with a when as well, a card on that day too. After m, the card joins the band. |
| `#home` | a tag: a kind that cuts across bands |

**Commands**

| Key | Does |
|---|---|
| `:attach` | keep files (a PDF, a .docx) with the selected card. Saved in your DeskNotes folder, under files, and linked from the card; gf opens one. A file dropped on a card does the same. |
| `:keep` | keep the open card: to Kept, as m8 does on a closed one |
| `:links` | the cards linked with this one, as a map: j k walk them, ↵ opens one, Esc back. Ctrl-N/P preview the next or previous card. K peeks at the same links in a line each; Links on an open card opens this map too. |
| `:tossed` | what you tossed in the last 30 days: m and a place brings one back |
| `:archive` | done and tossed cards |
| `:backup` | download everything as one .zip. x on the sync sheet does the same. It is checked after it is made. A line shows at the top right when the last one is five days old or had to leave a file out. |
| `:sendall` | send everything: a message with every card, for when something looks off. Space s sends only what other desks lack. |
| `:ai` | hand the band to an AI, or anyone: copies it as plain text (its state notes, its next and last lines, what changed, its recent log) with how to answer in DeskNotes lines. The next time in a session, only what is new; again at once, the whole band. With an AI set (:ai http://… model), asks it instead *(bolt-on: handoff)* |
| `:paste` | take an AI's answer back: paste it (⌘V), type or dictate; each line shows where it lands in the band's log, Shift-Enter adds a line and Enter files them all (u takes them back). Only what is inside a ```text block, when there is one; lines the log has are left out *(bolt-on: handoff)* |
| `:template` | a new note from a template: your #template notes, the last used first (j k or 1–9, then ↵), and the note you are on, last. On a template, yy p does the same at once. The copy takes the text (fields, headings, lines, a checklist unticked), not times or history; its title is the template's name and today's date, ready to type over *(bolt-on: templates)* |
| `:name` | name this desk, as other desks see it: :name work |
| `:guide` | open the guidebook in a new tab, offline too (? 5) |
| `:tutor` | learn the keys by using them, in about five minutes. For someone who knows vim. Pick what you'd keep (a game, a project, a house), then make each move on a practice desk. Your own notes aren't touched, and :q leaves. *(bolt-on: tutor)* |
| `:refresher` | been away? Ten goals, with the keys hidden until you need them. It ends on what you had to look up, then on your trail. *(bolt-on: tutor)* |

<!-- KEYMAP:end -->
