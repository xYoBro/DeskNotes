#!/usr/bin/env python3
"""Fetch the guidebook's web fonts once, cut to the characters it uses, so the guidebook inside DeskNotes.html looks the same with no network.

Run on a computer with a network after the guidebook gains new characters (build.py warns when it has):
    python3 tools/guidebook-fonts.py            then   python3 src/build.py
It reads the Google Fonts link in docs/guidebook.html, asks Google Fonts for each family cut to the characters in the book (its text= option),
and writes docs/guidebook-fonts.css: one @font-face per weight, the font inlined as base64 woff2. Standard library only.
The fonts are Barlow Condensed, Caveat, Inter, JetBrains Mono and Source Serif 4, all under the SIL Open Font License 1.1, which allows
embedding them in a document; the licence text is at https://openfontlicense.org.
"""
import pathlib, re, urllib.request, urllib.parse, base64, html, sys
root = pathlib.Path(__file__).resolve().parent.parent
book = (root/'docs'/'guidebook.html').read_text(encoding='utf-8')
m = re.search(r'<link href="(https://fonts\.googleapis\.com/css2\?[^"]+)"', book)
if not m: sys.exit('docs/guidebook.html has no Google Fonts link')
href = html.unescape(m.group(1))
chars = ''.join(sorted((set(html.unescape(book)) | set(chr(c) for c in range(32, 127))) - set('\r\n\t')))
UA = {'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36'}
get = lambda u: urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=60).read()
q = urllib.parse.urlsplit(href)
fams = [v for k, v in urllib.parse.parse_qsl(q.query) if k == 'family']
out = ['/* The guidebook\'s fonts, cut to the %d characters it uses (tools/guidebook-fonts.py). SIL Open Font License 1.1, https://openfontlicense.org. Barlow Condensed: Copyright 2017 The Barlow Project Authors. Caveat: Copyright 2014 The Caveat Project Authors. Inter: Copyright 2016 The Inter Project Authors. JetBrains Mono: Copyright 2020 The JetBrains Mono Project Authors. Source Serif 4: Copyright 2014-2021 Adobe Systems Incorporated, with Reserved Font Name Source. */' % len(chars),
       '/* chars: %s */' % chars.replace('*/', '* /')]
total = 0
for fam in fams:
    url = 'https://fonts.googleapis.com/css2?' + urllib.parse.urlencode({'family': fam, 'display': 'swap', 'text': chars})
    css = get(url).decode()
    seen = {}   # a variable font comes back once per weight asked for, the same file each time: inline it once, for the whole range of weights
    for face in re.findall(r'@font-face\s*{[^}]*}', css):
        src = re.search(r'url\((https://[^)]+)\)', face).group(1); w = int(re.search(r'font-weight:\s*(\d+)', face).group(1))
        if src in seen: seen[src][1].append(w); continue
        seen[src] = [face, [w]]
    for src, (face, ws) in seen.items():
        data = get(src); total += len(data)
        face = face.replace(re.search(r'src:[^;]*;', face).group(0), "src:url(data:font/woff2;base64,%s) format('woff2');" % base64.b64encode(data).decode())
        face = re.sub(r'font-weight:\s*\d+', 'font-weight: %d %d' % (min(ws), max(ws)) if len(ws) > 1 else 'font-weight: %d' % ws[0], face)
        out.append(re.sub(r'\s+', ' ', face))
    print(fam.split(':')[0], 'ok')
(root/'docs'/'guidebook-fonts.css').write_text('\n'.join(out) + '\n', encoding='utf-8')
print('wrote docs/guidebook-fonts.css: %d font files, %d KB of font' % (len(out) - 2, total // 1024))
