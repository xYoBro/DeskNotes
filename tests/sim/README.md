# Sim harness (fictional data only)

Run with `NODE_PATH=<dir with playwright> LIFEOS_DIR=<repo root>`.

- `mc.js <engine> <firstSeed> <count> <steps> <out.jsonl> [solo|sync|both]`: the Monte Carlo. Random key sequences, with invariants checked after every step; each failure is shrunk to its smallest repro. Set `REPLAY=<out.jsonl>` to replay the shrunk repros against the current build.
- `year.js <outdir> [seed=365] [keyDays=60] [every=10]`: one simulated user over 365 days, exactly 1,000 captures. The first 60 days and every 10th day after run on real keys; the rest call page functions directly.
- `perf.js <outdir> [engines]`: load time, key-to-paint, / and the week, on desk-at-{100,500,1000}.json.
- `make-sim.py <DeskNotes.html> <desk-storage.json> <out.html> <last-day>`: a try file that stores everything under `sim-year:` names, so a real desk on file:// is never read or written.
- `verify-sim.js <sim.html> <DeskNotes.html> [engines]`: puts a fake real desk beside the sim, uses the sim heavily, then checks the real keys are unchanged.
- `export-folder.js <desk-storage.json> <outdir>`: writes the desk out as the plaintext notes folder.

Nov 22 seeds:
- chromium solo 1000-1299 and 2000-2099;
- chromium sync 5000-5039 and 6000-6019;
- webkit solo 9000-9029 and 9100-9119;
- webkit sync 9500-9507.
