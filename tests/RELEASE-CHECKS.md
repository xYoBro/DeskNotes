# DeskNotes desktop release checks

GitHub runs every automated test before anything is published (see docs/HANDOFF.md). This list is for what a person or a careful agent still looks at. Use disposable browser profiles and fictional data only, from a clean checkout with Chrome. Record the commit and each result, and say what was not checked.

1. Verify the title, selection, visible mode, scroll and focused field before and after a round trip. Check typing at the return point. Include Ctrl+f and Escape, deliberate Open and Ctrl+o, capture, Sources, a rejected command, and read-only to desktop. Verify exact bytes separately from displayed writing space.
2. On each keyboard surface, use Tab and Shift+Tab, activate with Enter and Space, then Escape. Confirm the background stayed unchanged and all pointer actions are reachable. Check an invalid move followed by text and Enter, then a deliberate move and undo. Include grouped appointments, a standalone timed block and Review.
3. Check 390 reader, 651, 700, 768, 800, 900, 950, 1024 and 1440 desktop widths and actual zoom. Inspect glyphs and hit areas, screen reader names, contrast, focus and recovery. Use a physical phone and VoiceOver before making claims about them.
4. Open the embedded guide and the standalone guide. Navigate Help without the mouse, check topic content, interruption and recovery terms, screenshots and zoom. Recreate sample images if the underlying UI changes.
5. After a change to storage, import or backup, check restored content after a restart in real Chrome with a real notes folder, both conflict wordings, duplicates and attachments. Treat simultaneous edits before notification as a separate case.
6. Repeat large collection and crowded agenda tests. Record cold and practiced timings separately. Before release, run an independent fictional retest. Do not install during these checks.
