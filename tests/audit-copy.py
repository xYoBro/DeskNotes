from pathlib import Path
import json,hashlib,zipfile
preview=json.loads(Path('evidence/preview.json').read_text())
f=Path('evidence/test.dncopy.zip')
with zipfile.ZipFile(f) as z:
 assert z.testzip() is None and not z.comment
 assert z.namelist()==['desknotes-copy.json']+['note-%03d.md'%i for i in range(1,21)]
 assert all(not x.extra and not x.comment for x in z.infolist())
 bodies=[z.read(name) for name in z.namelist()[1:]]
 assert bodies==[s.encode() for s in preview]
 assert json.loads(z.read('desknotes-copy.json'))==dict(format='DeskNotes copy 1',digests=[hashlib.sha256(b).hexdigest() for b in bodies])
raw=f.read_bytes()
for marker in [b'INVENTORY_PRIVATE',b'HISTORY_PRIVATE',b'Hidden vault',b'private chapel',b'intranet',b'files/',b'Fiction/',b'Users/',b'SECRET_LABEL',b'<!--',b'hidden.pdf',b'linked from',b'inventory.txt']:
 assert marker not in raw,marker
assert raw.count(b'https://')==1 and b'https://example.org/map.pdf' in raw and b'[[Maple second]]' in raw
print('PASS',len(raw),'bytes, 20 exact previews, SHA-256, no unexpected files or fixture markers')
