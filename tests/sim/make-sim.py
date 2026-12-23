#!/usr/bin/env python3
"""Make a copy of DeskNotes.html that opens the simulated year's desk and can never read or write the real desk.
usage: make-sim.py <DeskNotes.html> <desk-storage.json> <out.html> <last-day YYYY-MM-DD>
Every file opened over file:// may share one localStorage, so the copy moves all of its storage into its own namespace:
a small script, run before the app's own, prefixes every localStorage and sessionStorage key with 'sim-year:' and every IndexedDB name the same way.
The app's real keys (desk.mine.v1 and the rest) are then out of its reach. On first open it writes the year's desk into the sim namespace only."""
import json, sys
src, store, out, last = sys.argv[1:5]
html = open(src, encoding='utf-8').read()
desk = json.load(open(store, encoding='utf-8'))
desk = {k: v for k, v in desk.items() if k.startswith('desk.')}   # only the desk's own keys travel into the copy
shim = """<script>/* SIMULATED YEAR, fictional. This copy keeps all of its storage under 'sim-year:' and cannot see or change the real desk (desk.mine.v1 and the rest). */
(function(){ var P = 'sim-year:', SP = Storage.prototype, g = SP.getItem, s = SP.setItem, r = SP.removeItem, k = SP.key, len = Object.getOwnPropertyDescriptor(SP, 'length').get;
  SP.getItem = function(x){ return g.call(this, P + x); }; SP.setItem = function(x, v){ return s.call(this, P + x, v); }; SP.removeItem = function(x){ return r.call(this, P + x); };
  SP.clear = function(){ var ks = []; for(var i = 0; i < len.call(this); i++){ var q = k.call(this, i); if(q && q.indexOf(P) === 0) ks.push(q); } for(var j = 0; j < ks.length; j++) r.call(this, ks[j]); };
  if(window.IDBFactory){ var io = IDBFactory.prototype.open, idel = IDBFactory.prototype.deleteDatabase; IDBFactory.prototype.open = function(n, v){ return v === undefined ? io.call(this, P + n) : io.call(this, P + n, v); }; IDBFactory.prototype.deleteDatabase = function(n){ return idel.call(this, P + n); }; }
  var q = new URLSearchParams(location.search), ch = false; if(!q.has('mine')){ q.set('mine', ''); ch = true; } if(!q.has('now')){ q.set('now', '%LAST%T09:00'); ch = true; }
  if(ch) history.replaceState(null, '', location.pathname + '?' + q.toString().replace('mine=', 'mine') + location.hash);
  if(g.call(localStorage, P + 'desk.mine.v1') == null){ var D = %DESK%; for(var key in D) s.call(localStorage, P + key, D[key]); }
  document.addEventListener('DOMContentLoaded', function(){ var b = document.createElement('div'); b.textContent = 'Simulated year (fictional) \\u00b7 its own storage, not your desk'; b.style.cssText = 'position:fixed;left:12px;bottom:8px;font:12px system-ui;color:#8a5a2b;opacity:.75;z-index:999;pointer-events:none'; document.body.appendChild(b); });
})();</script>
""".replace('%LAST%', last).replace('%DESK%', json.dumps(desk).replace('</', '<\\/'))
i = html.find('<script')
assert i > 0
open(out, 'w', encoding='utf-8').write(html[:i] + shim + html[i:])
print('wrote', out, len(desk), 'keys')
