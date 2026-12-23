// Red primero para recibir las mejoras; la copia guardada solo se usa sin conexión.
const CACHE="brote-fd2d66708d",ARCHIVOS=["./","manifest.webmanifest","icono-192.png","icono-512.png","fondos/carretera.jpg","fondos/lago.jpg","fondos/niebla.jpg"];
self.addEventListener("install",e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ARCHIVOS)).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!==CACHE).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{
  const q=e.request;
  if(q.method!=="GET"||new URL(q.url).origin!==location.origin)return;
  e.respondWith(fetch(q,{cache:"no-cache",signal:AbortSignal.timeout(5000)})
    .then(r=>{if(r.ok){const c=r.clone();e.waitUntil(caches.open(CACHE).then(x=>x.put(q,c)))}return r})
    .catch(async()=>(await caches.match(q,{ignoreSearch:true}))||(q.mode==="navigate"?caches.match("./"):Response.error())));
});
