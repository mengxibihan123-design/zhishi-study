import {useEffect,useState,useRef} from 'react'
import {recordPath} from './paths.js'
export const min=60000,day=86400000,zone=8*3600000, cn='一二三四五六日',palette=['#379785','#5587db','#d58e44','#cb6b7a','#9076c2','#80a24d','#c3a252','#567c92'];
export const pad=n=>String(n).padStart(2,'0'),key=()=>Math.random().toString(36).slice(2)+Date.now().toString(36);
export const dateOf=t=>new Date(t+zone).toISOString().slice(0,10),mid=d=>Date.parse(d+'T00:00:00+08:00'),shift=(d,n)=>dateOf(mid(d)+n*day),idx=d=>(new Date(d+'T00:00:00Z').getUTCDay()+6)%7,week=d=>Array.from({length:7},(_,i)=>shift(d,i-idx(d))),md=d=>+d.slice(5,7)+'月'+ +d.slice(8)+'日',clock=t=>new Date(t+zone).toISOString().slice(11,16),hm=s=>s?+s.slice(0,2)*60+ +s.slice(3):0;
export const dur=ms=>{
 const m=Math.floor(ms/min);return m<1&&ms>=1000?Math.floor(ms/1000)+'秒':m<60?m+'分钟':Math.floor(m/60)+'小时'+(m%60?m%60+'分':'')
}
export const total=xs=>xs.reduce((s,x)=>s+x.ms,0)
export const elapsed=(t,n)=>t?total(t.blocks)+(t.start?Math.max(0,n-t.start):0):0;
export const portion=(s,d)=>Math.max(0,Math.min(s.from+s.ms,mid(d)+day)-Math.max(s.from,mid(d)));
export const sleepMin=s=>s?(hm(s.to)-hm(s.from)+1440)%1440:0
export const base={type:'pref',exam:'2027-12-19',label:'考研倒计时',city:'南京',minute:25,rest:5,water:true}
export const gone=id=>({id,type:'gone'})
export function seed(){
 const projects=['自动控制','数学二','英语二','期末复习','科研','生活'].map((name,i)=>({id:'p'+i,type:'project',name,color:palette[i]}));
 return [{...base,id:'pref'},...projects]
}
export function engine(uid,onChange,status){
 const path=recordPath(uid);
 const headers={'X-Desk-Owner':encodeURIComponent(uid)}
 const offline=()=>{if(uid&&alive)status(failed?'尚未保存':pending.size?'本机已存 · 待同步':'离线 · 本机已存')}
 let store={},pending=new Set(),busy=false,alive=true,woke=false,pulling=false,failed=false;
 try{const parsed=JSON.parse(localStorage.getItem(path)||'{}');store=parsed.store||{};pending=new Set(parsed.pending||[])}catch{}
 const render=()=>{if(!alive)return;onChange(Object.values(store).filter(i=>i.value.type!=='gone').map(i=>({...i.value,id:i.id})))}
 const write=()=>{if(!alive)return;try{localStorage.setItem(path,JSON.stringify({store,pending:[...pending]}));failed=false}catch{failed=true}}
 function put(list,initial=false){
   const now=Date.now();
   for(const {id,...value} of list){store[id]={id,ts:initial?1:Math.max(now,(store[id]?.ts||0)+1),value};if(uid)pending.add(id)}
   write();render();
   if(alive)status(!uid?(failed?'存储空间不足':'保存在本机'):'正在同步')
 }
 function init(){
    if(!store.pref){
     const rows=seed()
     if(!uid)rows[0].since=dateOf(Date.now())
     put(rows,true)
    }
    if(!woke){woke=true; render()}
 }
 async function sync(pull=false){
   if(!alive)return
   if(!uid){init();status(failed?'存储空间不足':'保存在本机');return}
   if(!navigator.onLine){init();offline();return}
   if(busy){if(pull)pulling=true;return}
   busy=true;
   try{
    if(pull){
     const result=await fetch('/api/desk',{cache:'no-store',redirect:'error',headers,signal:AbortSignal.timeout(11000)})
     if(!alive)return;
     if(result.status===401||result.status===403){
      alive=false
      if(localStorage.getItem('zs-trusted')===uid)localStorage.removeItem('zs-trusted')
      onChange(null);status('已退出');return
     }
     if(!result.ok)throw Error();
     const remote=await result.json();if(!alive)return;let changed=false;
     for(const r of remote)if(!store[r.id]||store[r.id].ts<r.ts){store[r.id]=r;pending.delete(r.id);changed=true}
     if(changed){write();render()}
    }
    init();
    while(pending.size&&alive){
     const batch=[...pending].slice(0,60).map(id=>store[id])
     const result=await fetch('/api/desk',{method:'POST',redirect:'error',headers:{...headers,'Content-Type':'application/json','X-Desk':'save'},body:JSON.stringify(batch),keepalive:JSON.stringify(batch).length<12000,signal:AbortSignal.timeout(14000)})
     if(!result.ok||(await result.json()).ok!==true)throw Error();
     if(!alive)return;
     for(const r of batch)if(store[r.id].ts===r.ts)pending.delete(r.id)
     write()
    }
    if(alive)navigator.onLine?status(failed?'已同步 · 本机空间不足':'云端已同步'):offline()
   }catch{init();if(alive)status(failed?'尚未保存':'本机已存 · 待同步')}
   finally{busy=false;if(pulling&&alive){pulling=false;sync(true)}}
 }
 function restore(rows){
  if(uid||!alive)throw Error('请在本机模式下导入。')
  if(store.timer?.value.type==='timer')throw Error('请先结束计时。')
  if(failed)throw Error('请先导出记录，检查浏览器存储权限和空间。')
  const latest=JSON.parse(localStorage.getItem(path)||'{}').store
  if(!latest||Object.values(latest).some(item=>store[item.id]?.ts!==item.ts)){
   throw Error('另一页面修改了学习记录，请刷新后重新导入。')
  }
  const next={...store}
  const now=Date.now()
  for(const {id,...value} of rows){
   next[id]={id,ts:Math.max(now,(store[id]?.ts||0)+1),value}
  }
  // One storage write. If the quota is exceeded the previous copy remains intact.
  try{localStorage.setItem(path,JSON.stringify({store:next,pending:[]}))}
  catch{throw Error('本机空间不足，未写入备份。')}
  store=next;render();status('保存在本机')
 }
 const visible=()=>{if(!document.hidden)sync(true)}
 const storage=ev=>{
  if(!alive)return
  if(uid&&ev.key===path&&!ev.newValue){
   alive=false;onChange(null);status('已退出')
   document.title='知时 · 已退出'
   return
  }
  if(ev.key!==path||!ev.newValue)return;
  try{const data=JSON.parse(ev.newValue);let changed=false;
   for(const r of Object.values(data.store))if(!store[r.id]||store[r.id].ts<r.ts){store[r.id]=r;if(data.pending?.includes(r.id))pending.add(r.id);else pending.delete(r.id);changed=true}
   if(changed)render()
  }catch{}
 }
 if(store.pref){render();woke=true}
 sync(true);
 const fallback=setTimeout(()=>{if(!woke&&alive){init();status('本机已存 · 待同步')}},3400)
 const interval=setInterval(visible,24000);
 document.addEventListener('visibilitychange',visible);window.addEventListener('offline',offline);window.addEventListener('online',visible);window.addEventListener('storage',storage);
 return {restore,save:(...rows)=>{put(rows);sync()},sync:()=>{if(uid&&navigator.onLine)status('正在同步');sync(true)},stop(){alive=false;clearInterval(interval);clearTimeout(fallback);document.removeEventListener('visibilitychange',visible);window.removeEventListener('offline',offline);window.removeEventListener('online',visible);window.removeEventListener('storage',storage)}}
}
export function useDesk(uid){
 const [rows,set]=useState(null),[status,mark]=useState('正在同步'),ref=useRef();
 useEffect(()=>{const e=engine(uid,set,mark);ref.current=e;return ()=>e.stop()},[uid])
 return {rows,status,restore:items=>ref.current.restore(items),lock:()=>{ref.current?.stop();set(null);mark("已退出")},save:(...items)=>ref.current.save(...items),sync:()=>ref.current.sync()}
}
