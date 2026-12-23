#!/usr/bin/env bash
# Builds tools/desknotes-database-check.html: one offline file that tests whether a Chrome can run
# the database in docs/DATABASE-PLAN.md. Needs network once (npm), then the result needs none.
# Pinned: @journeyapps/wa-sqlite 2.0.10 (MIT; SQLite is public domain) and esbuild 0.25.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"; work="$(mktemp -d)"; trap 'rm -rf "$work"' EXIT
cd "$work"
npm pack -s @journeyapps/wa-sqlite@2.0.10 >/dev/null
echo "a5b038fec89560590ab7954d203571cb2308dfed2c40148ee90a4dd419c882a0  journeyapps-wa-sqlite-2.0.10.tgz" | sha256sum -c -
tar xzf journeyapps-wa-sqlite-2.0.10.tgz && mv package wa && mkdir -p wa/package && mv wa/dist wa/src wa/package/
cp "$here/worker.js" .
npx -y esbuild@0.25 worker.js --bundle --minify --format=iife --outfile=worker.min.js --log-level=warning --define:import.meta.url='"https://x.invalid/"'
python3 - "$here" <<'PY'
import base64, sys
here = sys.argv[1]
w = open('worker.min.js').read().replace('</script', '<\\/script')
wasm = base64.b64encode(open('wa/package/dist/wa-sqlite-jspi.wasm', 'rb').read()).decode()
h = open(here + '/page.html').read().replace('__WORKER__', w).replace('__WASM__', wasm)
open(here + '/../desknotes-database-check.html', 'w').write(h)
print('wrote tools/desknotes-database-check.html,', len(h), 'bytes')
PY
