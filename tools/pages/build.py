#!/usr/bin/env python3
"""Builds the hosted copy of DeskNotes for GitHub Pages:  python3 tools/pages/build.py OUT_FOLDER

DeskNotes.html stays what it is: one file that runs with no network. The site is that same file as index.html, plus the
few lines that let Chrome install it as an app and open it offline (a manifest, icons and a service worker). Nothing here
goes back into DeskNotes.html, so deleting tools/pages and .github/workflows/pages.yml takes the hosted copy out whole.
Standard library only.
"""
import pathlib, shutil, subprocess, sys
here = pathlib.Path(__file__).resolve().parent; root = here.parent.parent
if len(sys.argv) != 2: sys.exit('usage: python3 tools/pages/build.py OUT_FOLDER')
out = pathlib.Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
page = (root/'DeskNotes.html').read_text(encoding='utf-8')
MARK = '<title>DeskNotes</title>'
at = page.find(MARK)
if at < 0 or at > 500: sys.exit('DeskNotes.html does not start with its title: tools/pages/build.py needs a look')
try: rev = subprocess.run(['git', '-C', str(root), 'rev-parse', '--short', 'HEAD'], capture_output=True, text=True, check=True).stdout.strip()
except Exception: rev = 'unknown'
HEAD = f'''
<meta name="description" content="A fast planner and notebook you drive with the keyboard. One file, plain text, works offline.">
<meta name="desknotes-commit" content="{rev}">
<meta name="theme-color" content="#e6e0d4">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" type="image/png" href="icon-192.png">
<script>if('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {{}});</script>'''
at += len(MARK)
(out/'index.html').write_text(page[:at] + HEAD + page[at:], encoding='utf-8')
shutil.copyfile(root/'DeskNotes.html', out/'DeskNotes.html')   # the plain file, to download and keep
for f in ('manifest.webmanifest', 'sw.js', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png'): shutil.copyfile(here/f, out/f)
for f in ('LICENSE', 'THIRD-PARTY-NOTICES.md'): shutil.copyfile(root/f, out/f)
print(f'built the site in {out} from {rev}')
