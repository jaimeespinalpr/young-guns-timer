'use strict';
const prefix='young-guns-iphone-';
const version=prefix+'v5';
const base=self.registration.scope;
const shell=['./','index.html','style.css?v=5','match.css?v=5','timer.js?v=5','iphone.js?v=5','logo.png','icon-180.png','icon-192.png','icon-512.png','manifest.webmanifest',...['prepare','work','rest','between','cool','done','count3','count2','count1'].map(c=>`audio/${c}.wav`)].map(p=>new URL(p,base).href);
self.addEventListener('install',event=>event.waitUntil(caches.open(version).then(cache=>cache.addAll(shell)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==version).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET'||!req.url.startsWith(base))return;
  if(req.mode==='navigate')event.respondWith(fetch(req).catch(()=>caches.match(new URL('index.html',base).href,{cacheName:version})));
  else if(shell.includes(req.url))event.respondWith(caches.match(req,{cacheName:version}).then(hit=>hit||fetch(req)));
});
