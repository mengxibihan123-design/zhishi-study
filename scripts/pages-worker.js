// Only immutable application files and the public shell are eligible for caching.
const assets=/*ASSETS*/{}, build='RELEASE_ID', scope=new URL(self.registration.scope)
const prefix='zhishi-pages:'+scope.pathname+':', cacheName=prefix+build
const url=file=>new URL(file,scope).href
const urls=Object.keys(assets).map(url)
async function prepare(){
 const fresh=await Promise.all(Object.entries(assets).map(async([file,hash])=>{
   const response=await fetch(url(file),{cache:'reload',credentials:'omit',redirect:'error'})
   if(!response.ok)throw Error('Unavailable '+file)
   const digest=await crypto.subtle.digest('SHA-256',await response.clone().arrayBuffer())
   if(Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')!==hash)throw Error('Incomplete release '+file)
   return [url(file),response]
 }))
 const cache=await caches.open(cacheName)
 await Promise.all(fresh.map(([name,response])=>cache.put(name,response)))
 await self.skipWaiting()
}
self.addEventListener('install',event=>event.waitUntil(prepare()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 const names=await caches.keys()
 await Promise.all(names.filter(k=>k.startsWith(prefix)&&k!==cacheName).map(k=>caches.delete(k)))
 await self.clients.claim()
})()))
self.addEventListener('message',e=>{
 const port=e.ports[0]
 if(!port)return
 if(e.data==='build')port.postMessage(build)
 if(e.data==='check')e.waitUntil((async()=>{
   const cache=await caches.open(cacheName)
   port.postMessage((await Promise.all(urls.map(key=>cache.match(key)))).every(Boolean))
 })())
})
self.addEventListener('fetch',event=>{
 const req=event.request,u=new URL(req.url)
 if(req.method!=='GET'||u.origin!==scope.origin)return
 const index=url('index.html')
 if(req.mode==='navigate'&&(u.pathname===scope.pathname||u.pathname===new URL(index).pathname)){
   // The installed shell and hashed assets change together. Never force a reload mid-session.
   event.respondWith(caches.open(cacheName).then(c=>c.match(index)).then(hit=>hit||fetch(req)))
 }else if(urls.includes(req.url)){
   event.respondWith(caches.open(cacheName).then(c=>c.match(req.url)).then(hit=>hit||fetch(req)))
 }
})
