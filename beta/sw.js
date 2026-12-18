const BETA=self.registration.scope.includes('/beta/'),PFX=BETA?'forja-beta-':'forja-v',CACHE=PFX+'53';
const SHELL=['./','./index.html','./styles.css','./app.js','./data.js','./fig3d.js','./manifest.webmanifest','./icons/icon-180.png','./icons/icon-32.png','./icons/icon-192.png','./icons/icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE&&k.startsWith(PFX)).map(k=>caches.delete(k)))));self.clients.claim()});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET')return;
  if(u.origin===location.origin){
    // red primero para coger actualizaciones, caché si no hay conexión
    const bust=u.href+(u.search?'&':'?')+'_v='+Date.now(); // salta la caché del servidor para coger siempre la última versión
    e.respondWith(fetch(new Request(e.request.mode==='navigate'?e.request.url:bust,{cache:'no-store',credentials:'same-origin'})).then(r=>{const cp=r.clone();caches.open(CACHE).then(c=>c.put(e.request,cp));return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})));
  } else if(u.hostname.includes('fonts.')){
    e.respondWith(caches.match(e.request).then(m=>m||fetch(e.request).then(r=>{const cp=r.clone();caches.open(CACHE).then(c=>c.put(e.request,cp));return r})));
  }
});
// Aviso de fin de descanso (lo manda el servidor de push/)
self.addEventListener('push',e=>{
  let m={title:'Descanso terminado',body:'¡A por la siguiente serie!'};
  try{m={...m,...e.data.json()}}catch(_){}
  e.waitUntil(self.registration.showNotification(m.title,{body:m.body,tag:m.tag||'descanso',renotify:true,icon:'icons/icon-192.png',badge:'icons/icon-192.png',vibrate:[400,150,400]}));
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{const c=cs[0];return c?c.focus():clients.openWindow('./#entreno')}));
});
