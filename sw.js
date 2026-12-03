'use strict';
const prefix='young-guns-iphone-';
const version=prefix+'v3';
const base=self.registration.scope;
const shell=['./','index.html','style.css?v=3','match.css?v=3','timer.js?v=3','iphone.js?v=3','logo.png','icon-180.png','icon-192.png','icon-512.png','manifest.webmanifest'].map(p=>new URL(p,base).href);
self.addEventListener('install',event=>event.waitUntil(caches.open(version).then(cache=>cache.addAll(shell)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==version).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET'||!req.url.startsWith(base))return;
  if(req.mode==='navigate')event.respondWith(fetch(req).catch(()=>caches.match(new URL('index.html',base).href,{cacheName:version})));
  else if(shell.includes(req.url))event.respondWith(caches.match(req,{cacheName:version}).then(hit=>hit||fetch(req)));
});
