/* The hosted DeskNotes: the newest version when there is a network, the last one that opened when there is none.
   It keeps the app only. Notes live in the browser's own store and in the notes folder, and never pass through here. */
const CACHE = 'desknotes-app', PAGE = './', EXTRA = ['manifest.webmanifest', 'icon-192.png', 'icon-512.png'], WAIT = 6000;
const at = p => new URL(p, registration.scope), isPage = u => u.origin === location.origin && (u.pathname === at(PAGE).pathname || u.pathname === at('index.html').pathname);
/* asks the server every time (an unchanged page costs one small answer, not a download). Only the real app is kept: a redirect, an error or a network's own block page never replaces it */
const fresh = async () => { const r = await fetch(PAGE, {cache: 'no-cache', redirect: 'error'}); if(!r.ok) throw new Error('HTTP ' + r.status);
  const t = await r.text(); if(!t.includes('name="desknotes-commit"')) throw new Error('not DeskNotes');
  const page = new Response(t, {headers: {'Content-Type': 'text/html; charset=utf-8'}});
  try{ await (await caches.open(CACHE)).put(PAGE, page.clone()); }catch(_){}   /* a full store must not hold the new version back */
  return page; };
addEventListener('install', e => { skipWaiting(); e.waitUntil(Promise.allSettled([fresh(), caches.open(CACHE).then(c => c.addAll(EXTRA))])); });
addEventListener('activate', e => e.waitUntil(clients.claim()));
addEventListener('fetch', e => { const u = new URL(e.request.url); if(e.request.method !== 'GET') return;
  if(e.request.mode === 'navigate' && isPage(u)){
    const net = fresh(); e.waitUntil(net.catch(() => {}));   // a slow download goes on behind the kept copy and is there on the next open
    e.respondWith((async () => { const kept = await caches.match(PAGE, {cacheName: CACHE}); if(!kept) return net.catch(() => fetch(e.request));
      return Promise.race([net.catch(() => kept), new Promise(f => setTimeout(f, WAIT, kept))]); })());
  } else if(u.origin === location.origin && EXTRA.some(x => u.href === at(x).href))
    e.respondWith(fetch(e.request).catch(() => caches.match(e.request, {cacheName: CACHE}).then(r => r || Response.error()))); });
