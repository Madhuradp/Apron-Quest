/* Lets Apron Quest open and play without internet after the first visit.
   Pages: newest version from the internet first, the kept copy when there is no connection or it is very slow.
   Everything else (code, pictures, sounds): the kept copy first, because every build gives changed files new names.
   The lists and the version are filled in by `npm run build`. */
const CACHE = 'apron-quest-%VERSION%', CORE = ['%CORE%'], REST = ['%REST%'], /* pictures for the realistic food style */ REAL = ['%REAL%'];
const get = async (u) => { const r = await fetch(u, { cache: u.startsWith('assets/') ? 'default' : 'reload' }); if (!r.ok) throw new Error(u + ' ' + r.status); return r.redirected ? new Response(await r.blob(), { headers: { 'content-type': r.headers.get('content-type') } }) : r; };
/** puts files in this version's cache, and takes them from the last version's cache when they have not changed */
const fill = async (list, must) => { const c = await caches.open(CACHE); for (const u of list) { if (await c.match(u)) continue; try { const had = u.startsWith('assets/') && (await caches.match(u)); await c.put(u, had || (await get(u))); } catch (e) { if (must) throw e; } } };
const tidy = async () => { const c = await caches.open(CACHE); for (const u of [...REST, ...REAL]) { const had = !(await c.match(u)) && (await caches.match(u)); if (had) await c.put(u, had); } for (const k of await caches.keys()) if (k !== CACHE && k.startsWith('apron-quest')) await caches.delete(k); };
self.addEventListener('install', (e) => e.waitUntil(fill(CORE, true).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(tidy().then(() => self.clients.claim())));
/* the page asks for the rest of the game once it has time, so every recipe works offline */
self.addEventListener('message', (e) => { if (e.data === 'all') e.waitUntil(fill(REST, false)); if (e.data === 'real') e.waitUntil(fill([...REST, ...REAL], false)); });
self.addEventListener('fetch', (e) => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET' || u.origin !== location.origin) return;
  if (r.mode === 'navigate') {
    const home = new URL('./', self.registration.scope).pathname, main = u.pathname === home || u.pathname === home + 'index.html', key = main ? './' : /\/privacy(\.html)?$/.test(u.pathname) ? 'privacy.html' : r;
    e.respondWith((async () => { const old = await caches.match(key), net = fetch(r).then((x) => { if (x.ok && !x.redirected) { const y = x.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(key, y))); } return x; }); if (!old) return net.catch(async () => (await caches.match('./')) || Response.error()); return Promise.race([net.catch(() => old), new Promise((ok) => setTimeout(() => ok(old), 4000))]); })());
    return;
  }
  if (u.pathname.includes('/assets/') || u.pathname.includes('/icons/') || u.pathname.endsWith('.webmanifest')) e.respondWith(caches.match(r, { ignoreVary: true }).then((m) => m || fetch(r).then((x) => { if (x.ok && !/text\/html/.test(x.headers.get('content-type') || '')) { const y = x.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(r, y))); } return x; })));
});
