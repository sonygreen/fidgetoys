// Keeps the toys playable without a connection. Pages and the toy list come from the network first; toys are stored by version.
const STORE='fidgetoy-1',CORE=['./','manifest.webmanifest','web/icon-180.png','web/icon-192.png','fonts/rubik-latin-400-normal.woff2','fonts/rubik-latin-500-normal.woff2','fonts/jost-latin-400-normal.woff2','fonts/jost-latin-500-normal.woff2'];
self.addEventListener('install',e=>e.waitUntil(caches.open(STORE).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('fidgetoy-')&&n!==STORE).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||!u.href.startsWith(self.registration.scope))return;
  const fresh=e.request.mode==='navigate'||u.pathname.endsWith('/catalog.json'),key=e.request.mode==='navigate'?self.registration.scope:e.request;
  const net=()=>fetch(e.request,fresh?{cache:'no-cache'}:{}).then(async r=>{if(r.ok)await(await caches.open(STORE)).put(key,r.clone());return r});
  e.respondWith(fresh?net().catch(async()=>await caches.match(key)||Response.error()):caches.match(key).then(r=>r||net()))});
