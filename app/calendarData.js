import {day,min,mid,pad,dateOf,idx} from './state.js'
export function level(ms){
 return ms<=0?0:ms<30*min?1:ms<90*min?2:ms<180*min?3:4
}
export function activity(year,entries,projects,now,filter=''){
 const start=mid(year+'-01-01'),end=Math.min(now,mid((year+1)+'-01-01'))
 const table=new Map()
 const months=Array.from({length:12},(_,i)=>{
   const key=year+'-'+pad(i+1)
   const days=Array.from({length:new Date(Date.UTC(year,i+1,0)).getUTCDate()},(_,j)=>{
     const date=key+'-'+pad(j+1),item={date,ms:0}
     table.set(date,item)
     return item
   })
   return {key,days,offset:idx(days[0].date),subjects:new Map(),sum:0,active:0}
 })
 let sum=0,active=0
 for(const e of entries){
   if(filter&&e.pid!==filter)continue
   let from=Math.max(start,e.from)
   const to=Math.min(end,e.from+e.ms)
   while(from<to){
     const date=dateOf(from),stop=Math.min(mid(date)+day,to),ms=stop-from
     const m=months[Number(date.slice(5,7))-1],cell=table.get(date)
     if(!cell.ms){m.active++;active++}
     cell.ms+=ms
     sum+=ms
     m.sum+=ms
     m.subjects.set(e.pid,(m.subjects.get(e.pid)||0)+ms)
     from=stop
   }
 }
 for(const m of months){
   m.subjects=[...m.subjects].map(([pid,ms])=>{
     const p=projects.find(p=>p.id===pid)
     return {pid,ms,name:p?.name||'自由专注',color:p?.color||'#599787'}
   }).sort((a,b)=>b.ms-a.ms)
 }
 return {months,sum,active}
}

// Longest consecutive run entirely within the visible month or year.
export function peakRun(days){
 let n=0,longest=0,end=''
 for(const {date,ms} of days){
  n=ms>0?n+1:0
  if(n>longest){longest=n;end=date}
 }
 return {longest,end}
}
