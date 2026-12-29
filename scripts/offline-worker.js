const assets=/*MANIFEST*/{}, prefix='zhishi-desk-', cacheID=prefix+'VERSION_ID'
const shell='<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><meta name="theme-color" content="#193d32"><title>知时 · 自习室</title><link rel="stylesheet" href="/desk-shell.css"><link rel="icon" href="/favicon.svg"><body><div id="desk"></div><script src="/desk-shell.js"></script></body></html>'
async function prepare(){
 const fetched=await Promise.all(Object.entries(assets).map(async ([path,digest])=>{
  const r=await fetch(path,{cache:'reload',redirect:'error',credentials:'same-origin'})
  if(!r.ok||r.redirected||/text\/html/i.test(r.headers.get('content-type')||''))throw Error(path)
  const hash=await crypto.subtle.digest('SHA-256',await r.clone().arrayBuffer())
  if(Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('')!==digest)throw Error(path)
  return [path,r]
 }))
 const c=await caches.open(cacheID)
 await Promise.all(fetched.map(([path,r])=>c.put(path,r)))
 await self.skipWaiting()
}
self.addEventListener('install',e=>e.waitUntil(prepare()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const id of await caches.keys())if(id.startsWith(prefix)&&id!==cacheID)await caches.delete(id)
 await self.clients.claim()
})()))
self.addEventListener('message',e=>{
 if(e.data==='build'&&e.ports[0]){e.ports[0].postMessage('BUILD_ID');return}
 if(e.data!=='check' || !e.ports[0])return
 e.waitUntil((async()=>{
  const c=await caches.open(cacheID)
  const ok=(await Promise.all(Object.keys(assets).map(p=>c.match(p)))).every(Boolean)
  e.ports[0].postMessage(ok)
 })())
})
self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url)
 if(r.method!=='GET'||u.origin!==self.location.origin)return
 if(r.mode==='navigate'&&u.pathname==='/'&&!u.search){
  // Let login, redirects and access errors pass through. Never cache an authenticated response.
  e.respondWith(fetch(r).catch(()=>new Response(shell,{headers:{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store'}})))
 }else if(!u.search&&Object.hasOwn(assets,u.pathname)){
  e.respondWith(caches.open(cacheID).then(c=>c.match(u.pathname)).then(hit=>hit||fetch(r)))
 }
})
