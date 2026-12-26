const cacheName='mercado-app-v27';
const shell=['./','./style.css','./app.mjs?v=ritmo','./engine.mjs?v=ritmo','./view.mjs?v=ritmo','./local.mjs?v=ritmo','./motion.mjs?v=ritmo','./sound.mjs?v=ritmo','./board3d.mjs?v=ritmo','./vendor/three.module.min.js','./vendor/three.core.min.js','./manifest.webmanifest','./icon-192.png','./icon-512.png','./offline.html','./art.css?v=ritmo','./art/bruma.jpg','./art/terrain.jpg','./art/mar-bruma.jpg','./art/cartas.png','./market-surfaces.css','./art/renders-overnight/miniaturas.webp','./art/renders-overnight/embarque.webp'];
const assets=new Set(shell.map(path=>new URL(path,self.location.href).href));
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(shell)));
});
self.addEventListener('activate',event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('mercado-app-')&&k!==cacheName).map(k=>caches.delete(k)))));
});
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET'||new URL(request.url).origin!==self.location.origin)return;
  if(request.mode==='navigate'){
    event.respondWith(fetch(request).catch(async ()=>{
      if(new URL(self.location.href).hostname.endsWith('.github.io')||new URL(request.url).searchParams.get('local')==='1'){
        return await caches.match(new URL('./',self.location.href).href);
      }
      return await caches.match(new URL('./offline.html',self.location.href).href);
    }));
  }else if(assets.has(request.url)){
    event.respondWith(fetch(request).catch(()=>caches.match(request)));
  }
});
