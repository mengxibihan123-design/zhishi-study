import React,{useEffect,useState} from 'react'
import {CloudCheck,CloudOff,Download,CheckCircle2,RefreshCw} from 'lucide-react'
import {pages,root,prefix,cachePrefix,recordPath} from './paths.js'
import {Install} from './Install'
const pointer=prefix+'zs-trusted'
const optedOut=prefix+'offline-disabled'
const allowed=uid=>{try{return localStorage.getItem(pointer)===uid}catch{return false}}
const supported=()=>typeof navigator!=='undefined'&&'serviceWorker' in navigator&&'caches' in window&&window.isSecureContext
function check(worker,build){
 return new Promise((resolve,reject)=>{
  const channel=new MessageChannel()
  const t=setTimeout(()=>{channel.port1.close();reject(Error())},4500)
  channel.port1.onmessage=e=>{clearTimeout(t);channel.port1.close();resolve(build?e.data===build:e.data===true)}
  worker.postMessage(build?'build':'check',[channel.port2])
 })
}
export async function install(build){
 const sw=navigator.serviceWorker
 const reg=await sw.register(root+'sw.js',{scope:root,updateViaCache:'none'})
 if(build)await reg.update()
 const waiting=reg.installing||reg.waiting
 if(waiting&&waiting.state!=='activated'){
  await new Promise((resolve,reject)=>{
    const listen=()=>{if(waiting.state==='activated')resolve();if(waiting.state==='redundant')reject(Error())}
    waiting.addEventListener('statechange',listen);listen()
  })
 }
 if(!reg.active||!await check(reg.active)||build&&!await check(reg.active,build))throw Error()
}
async function unregister(){
 if(!supported())return
 const reg=await navigator.serviceWorker.getRegistration(root)
 if(reg?.active&&reg.active.scriptURL===new URL(root+'sw.js',document.baseURI).href)await reg.unregister()
 for(const id of await caches.keys())if(id.startsWith(cachePrefix))await caches.delete(id)
}
export function useOffline(uid,offlineShell){
 const [state,set]=useState(()=>allowed(uid)?'checking':'off')
 const [retrying,setRetry]=useState(false)
 useEffect(()=>{
  let alive=true
  async function inspect(){
   try{
    if(!allowed(uid)){
     if(localStorage.getItem(pointer)!==null&&!offlineShell)localStorage.removeItem(pointer)
     if(alive)set('off')
     return
    }
    const reg=await navigator.serviceWorker.getRegistration(root)
    if(!reg?.active||!await check(reg.active))throw Error()
    if(alive)set('ready')
    if(navigator.onLine&&!offlineShell)reg.update().catch(()=>{})
   }catch{if(alive)set('failed')}
  }
  if(pages && supported() && !allowed(uid)){
   try{if(!localStorage.getItem(optedOut)){change(true)}else inspect()}catch{set('failed')}
  }else inspect()
  const storage=e=>{if(e.key===pointer)inspect()}
  window.addEventListener('storage',storage)
  return ()=>{alive=false;window.removeEventListener('storage',storage)}
 },[uid,offlineShell,retrying])
 async function change(enable){
  set('busy')
  try{
   if(enable){
    if(!JSON.parse(localStorage.getItem(recordPath(uid)))?.store?.pref)throw Error()
    if(state==='failed')await unregister()
    let timeout
    try{
     await Promise.race([install(),new Promise((_,reject)=>{timeout=setTimeout(()=>reject(Error()),35000)})])
    }finally{clearTimeout(timeout)}
    if(pages)localStorage.removeItem(optedOut)
    localStorage.setItem(pointer,uid)
   }else{
    if(pages)localStorage.setItem(optedOut,'1')
    localStorage.removeItem(pointer)
    await unregister()
   }
   setRetry(v=>!v)
  }catch{set('failed')}
 }
 return {state,change,recheck:()=>setRetry(v=>!v),enabled:allowed(uid),available:supported()}
}
export function OfflinePanel({offline,status,sync,uid}){
 const {state,enabled,change,available}=offline
 const ready=enabled&&state==='ready',busy=['checking','busy'].includes(state)
 return <>
  <div className="between syncState"><b className="row">{status.includes('同步')&&status!=='云端已同步'?<CloudOff/>:<CloudCheck/>}{status}</b>
  {uid&&<button className="textbtn" onClick={sync}><RefreshCw/>立即同步</button>}</div>
  <div className="offlineInfo">
   <h3 className="row">{ready?<CheckCircle2/>:<Download/>}{ready?'本机离线已就绪':busy?'正在检查离线资源…':'离线打开自习室'}</h3>
   <p>{!available?'当前浏览器不支持离线重开。已打开的页面可以继续使用。':state==='failed'?'离线资源尚未就绪。请检查网络与本机存储空间，联网后重试。':ready?'断网时，从同一个桌面图标或浏览器打开即可。计时、任务、考研进度和手记保存在本机。':'提前保存日夜背景和自习室，断网也能重新打开，继续计时、记手记和编辑任务。'}{uid?'联网后保持页面打开，等到显示“云端已同步”再关闭。':''}</p>
   <p>仅在自己的设备开启。能解锁这台设备的人可能看到离线记录。关闭离线入口会保留本机学习数据。</p>
  </div>
  {!ready&&available&&<button disabled={busy} className="primary full" onClick={()=>change(true)}>{busy?'正在准备…':state==='failed'?'重试离线准备':'开启本机离线'}</button>}
  {pages&&<Install/>}
  {enabled&&<button disabled={busy} className="secondary full" onClick={()=>change(false)}>关闭本机离线</button>}
 </>
}
