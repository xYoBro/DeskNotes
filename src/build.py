# Builds DeskNotes.html (repo root) from app.html plus the core files and the bolt-ons, and writes the key tables in docs/KEYS.md from the keys.
# `python3 src/build.py --check` builds nothing and fails when docs/KEYS.md differs from the keys (run it before a commit).
#
# Bolt-ons (Nov 30): src/mods/mods.txt lists them, one name a line, in load order. Each is src/mods/<name>.js, with <name>.css and <name>.json
# (its keymap rows) when it has them. A bolt-on reaches the core only through the hooks in app.html (mod(), modsAll, modsFirst, modAsk), keeps no data
# in the notes, and comes out by deleting its line from mods.txt and building. Options for trying that without touching mods.txt:
#   --mods a,b     build with only these bolt-ons (--mods none for the core alone)
#   --out PATH     write the page here instead of DeskNotes.html (the keys docs are only written for the real build)
#   --rows         print the merged keymap rows as JSON and stop (tests read the help order from it)
#
# The guidebook (Nov 30): docs/guidebook.html goes into the page gzipped, so ? 5 opens it with no network. The guidebook is written elsewhere
# (DESKNOTES_GUIDEBOOK, always used when set, or the project folder's copy, used when it is newer than the repo copy's last commit):
# when that file is newer than docs/guidebook.html the build copies it in first,
# and --check fails while they differ, so the app never carries a stale edition.
import pathlib, json, sys, os, re, gzip, base64
s = pathlib.Path(__file__).parent; root = s.parent; m = s/'mods'
args = sys.argv[1:]
def opt(name):
    return args[args.index(name) + 1] if name in args and args.index(name) + 1 < len(args) else None
listed = [l.split('#')[0].strip() for l in (m/'mods.txt').read_text(encoding='utf-8').splitlines()] if (m/'mods.txt').exists() else []
listed = [l for l in listed if l]
want = opt('--mods'); mods = listed if want is None else ([] if want == 'none' else [x for x in want.split(',') if x])
for x in mods:
    if not (m/(x + '.js')).exists(): sys.exit('no bolt-on called %s in src/mods' % x)

def merged_rows(names):
    rows = json.loads((s/'keymap.json').read_text(encoding='utf-8'))
    for x in names:
        f = m/(x + '.json')
        if not f.exists(): continue
        for r in json.loads(f.read_text(encoding='utf-8')):
            r = dict(r, mod=x); after = r.pop('after', None)
            ids = [q.get('id') for q in rows]
            rows.insert(ids.index(after) + 1 if after in ids else len(rows), r)
    return rows

if '--rows' in args:
    print(json.dumps(merged_rows(mods), ensure_ascii=False)); sys.exit(0)

check = '--check' in args
gdoc = root/'docs'/'guidebook.html'
GUIDE_HEAD = '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">\n'
GUIDE_FONTS = '<link rel="stylesheet" href="guidebook-fonts.css"'
def guide_source(raw):
    # The authoring tool exports a fragment. Both the checked-in file and the
    # in-app book must be readable without a hosting page or a network.
    try: text = raw.decode('utf-8-sig')
    except UnicodeDecodeError as e: sys.exit('guidebook is not UTF-8: %s' % e)
    if not text.startswith(GUIDE_HEAD):
        if re.match(r'\s*<!doctype', text, re.I): sys.exit('Unexpected guidebook header: check its doctype and UTF-8 declaration')
        text = GUIDE_HEAD + text
    text = re.sub(r'<link[^>]*rel="preconnect"[^>]*href="https://fonts\.(?:googleapis|gstatic)\.com"[^>]*>\n?', '', text)
    text = re.sub(r'<link href="(https://fonts\.googleapis\.com/css2\?[^"]+)"[^>]*>', GUIDE_FONTS + r' data-font-source="\1">', text)
    return text

gsrc = pathlib.Path(os.environ.get('DESKNOTES_GUIDEBOOK') or '/mnt/project-files/guidebook/desknotes-guidebook.html')
def _repo_time(f):   # the repo copy's age: its last commit, since a fresh clone stamps every file with the clone's time
    try:
        import subprocess
        t = subprocess.run(['git', '-C', str(root), 'log', '-1', '--format=%ct', '--', str(f.relative_to(root))], capture_output=True, text=True).stdout.strip()
        if t: return int(t)
    except Exception: pass
    return f.stat().st_mtime if f.exists() else 0
# Dec 20: the outside copy wins only when it is newer. Before, it always won, so a build on a box that still held an older outside
# copy put an older edition back over a newer one committed in the repo.
source = gsrc if gsrc.exists() and (os.environ.get('DESKNOTES_GUIDEBOOK') or not gdoc.exists() or gsrc.stat().st_mtime > _repo_time(gdoc)) else gdoc
if not source.exists(): sys.exit('no docs/guidebook.html')
gtxt = guide_source(source.read_bytes())
gb = gtxt.encode('utf-8')
bad = re.findall(r'.{0,20}(?:Â[\u0080-\u00bf·]|Ã[\u0080-\u00bf]|â[\u0080-\u00bf€˜™œ][\u0080-\u00bf\u0152-\u2122]?).{0,20}', gtxt)
if bad: sys.exit('docs/guidebook.html has text decoded twice (mojibake), e.g. %r: fix it at the source' % bad[:3])
if not gdoc.exists() or gdoc.read_bytes() != gb:
    if check: sys.exit('docs/guidebook.html needs a refresh: run src/build.py')
    gdoc.write_bytes(gb); print('prepared the standalone guidebook from %s' % source)
ged = (re.search(rb'<td id="ed">([0-9]+(?:\.[0-9]+)*)', gb) or [b'', b''])[1].decode()
# Replace the local stylesheet with the same fonts for the single-file app.
gfonts = root/'docs'/'guidebook-fonts.css'
if gfonts.exists():
    fcss = gfonts.read_text(encoding='utf-8'); have = set((re.search(r'/\* chars: (.*) \*/', fcss) or [None, ''])[1])
    miss = sorted(set(gtxt) - have - set('\r\n\t'))
    if miss and not check: print('note: the guidebook uses %d characters its inlined fonts lack (%s); run tools/guidebook-fonts.py on a computer with a network' % (len(miss), ''.join(miss[:20])))
else:
    fcss = ''; print('note: no docs/guidebook-fonts.css: the guidebook in the app uses system fonts offline (tools/guidebook-fonts.py makes it)')
gpage = re.sub(re.escape(GUIDE_FONTS) + r'[^>]*>\n?', '', gtxt)
gpage = gpage.replace(GUIDE_HEAD, GUIDE_HEAD + '<style>\n' + fcss + '</style>\n', 1)
ggz = base64.b64encode(gzip.compress(gpage.encode('utf-8'), 9, mtime=0)).decode()
css = (s/'core.css').read_text(encoding='utf-8'); js = (s/'core.js').read_text(encoding='utf-8')
mcss = ''.join('\n/* bolt-on: %s */\n' % x + (m/(x + '.css')).read_text(encoding='utf-8') for x in mods if (m/(x + '.css')).exists())
mjs = ''.join('\n/* ===== bolt-on: %s (src/mods/%s.js) ===== */\n' % (x, x) + (m/(x + '.js')).read_text(encoding='utf-8') for x in mods)
rows = merged_rows(mods)
km = '[\n' + ',\n'.join('  ' + json.dumps(r, ensure_ascii=False, separators=(',', ':')) for r in rows) + '\n]'
if not check:
    out = pathlib.Path(opt('--out')) if opt('--out') else root/'DeskNotes.html'
    page = (s/'app.html').read_text(encoding='utf-8')
    for ext in ('js','css'):
        page = page.replace('/*COPY_'+ext.upper()+'*/', (s/('copy.'+ext)).read_text(encoding='utf-8'))
    for a in ('/*CORE_CSS*/', '/*CORE_JS*/', '/*KEYMAP_JSON*/[]', '/*MODS_CSS*/', '/*MODS_JS*/', '/*GUIDEBOOK_GZ*/', '/*GUIDE_EDITION*/'):
        if a not in page: sys.exit('app.html has no ' + a)
    out.write_text(page.replace('/*CORE_CSS*/', css).replace('/*CORE_JS*/', js).replace('/*KEYMAP_JSON*/[]', km).replace('/*MODS_CSS*/', mcss).replace('/*MODS_JS*/', mjs).replace('/*GUIDE_EDITION*/', ged).replace('/*GUIDEBOOK_GZ*/', ggz), encoding='utf-8')
    print('built %s%s' % (out.name, ' with ' + ', '.join(mods) if mods else ' (core only)'))
    if opt('--out') or want is not None: sys.exit(0)

rows = merged_rows(listed); keys = root/'docs'/'KEYS.md'; txt = keys.read_text(encoding='utf-8')
B, E = '<!-- KEYMAP:begin -->', '<!-- KEYMAP:end -->'
groups = list(dict.fromkeys(r['g'] for r in rows))
tab = '\n\n'.join('**%s**\n\n| Key | Does |\n|---|---|\n' % g + '\n'.join('| `%s` | %s |' % (r['k'], r['d'] + ('. ' + r['x'] if r.get('x') else '') + (' *(bolt-on: %s)*' % r['mod'] if r.get('mod') else '')) for r in rows if r['g'] == g) for g in groups)
new = txt[:txt.index(B) + len(B)] + '\n\n' + tab + '\n\n' + txt[txt.index(E):]
if check:
    if new != txt: print('docs/KEYS.md key tables differ from keymap.json and the bolt-ons: run src/build.py'); sys.exit(1)
    print('docs/KEYS.md key tables match keymap.json')
elif new != txt: keys.write_text(new, encoding='utf-8'); print('wrote docs/KEYS.md key tables')
