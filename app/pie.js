import {day,mid,week,dateOf,shift} from './state.js'
export function bounds(unit,anchor){
 if(unit==='day')return [anchor,anchor]
 if(unit==='week'){const w=week(anchor);return [w[0],w[6]]}
 const first=anchor.slice(0,7)+'-01'
 return [first,shift(shift(first,32).slice(0,7)+'-01',-1)]
}
export function moveRange(unit,span,n){
 if(unit==='custom'){
  const by=n*((mid(span[1])-mid(span[0]))/day+1)
  return span.map(d=>shift(d,by))
 }
 return bounds(unit,shift(n<0?span[0]:span[1],n))
}
export function distribution(entries,projects,span,now){
 const first=mid(span[0]),end=Math.min(now,mid(span[1])+day)
 const length=Math.max(1,Math.floor((Math.min(mid(dateOf(now)),mid(span[1]))-first)/day)+1)
 const grouped=new Map(),records=[]
 const index=new Map(projects.map(p=>[p.id,p]))
 let sum=0
 for(const entry of entries){
  const from=Math.max(entry.from,first),ms=Math.min(entry.from+entry.ms,end)-from
  if(!(ms>0))continue
  sum+=ms
  grouped.set(entry.pid,(grouped.get(entry.pid)||0)+ms)
  records.push({...entry,from,ms})
 }
 const subjects=Array.from(grouped,([pid,ms])=>{
  const p=index.get(pid)
  return {pid,name:p?.name||(pid==='free'?'自由专注':'未分类'),color:p?.color||'#8a7a9a',ms}
 }).sort((a,b)=>b.ms-a.ms)
 return {sum,avg:sum/length,length,records:records.sort((a,b)=>b.from-a.from),subjects}
}
export const percent=(ms,total)=>ms*100/total<.1?'<0.1%':(ms*100/total).toFixed(1)+'%'
export function pastel(hex){
 const c=hex.slice(1).match(/../g).map(s=>Math.round(parseInt(s,16)*.62+255*.38))
 return 'rgb('+c.join(',')+')'
}
export function sectors(subjects){
 const total=subjects.reduce((s,p)=>s+p.ms,0)
 if(!total)return []
 const rad=2*Math.PI
 let start=0
 const point=(angle,r)=>[r*Math.sin(angle),-r*Math.cos(angle)]
 const items=subjects.filter(p=>p.ms>0).map(p=>{
   const share=p.ms/total,end=start+share*rad,angle=(end+start)/2
   const path=share===1?'M0,-110A110,110 0 1 1 0,110A110,110 0 1 1 0,-110Z':
    'M0,0L'+point(start,110)+'A110,110 0 '+(share>.5?1:0)+' 1 '+point(end,110)+'Z'
   start=end
   const [x,y]=point(angle,share===1?0:share>.5?45:70)
   const [ax,ay]=point(angle,103),[bx,by]=point(angle,118)
   const inline=share>=.16&&[...p.name].length<=4||share>=.10&&[...p.name].length<=3
   return {...p,path,share,x,y,ax,ay,bx,by,side:bx>=0?1:-1,inline,fill:pastel(p.color)}
 })
 // Only the largest labels on each side get leader lines. All values remain in the legend.
 for(const side of [-1,1]){
  const list=items.filter(p=>p.side===side).slice(0,6).sort((a,b)=>a.by-b.by)
  let last=-160
  list.forEach((v,i)=>{
    const y=Math.min(116-44*(list.length-i-1),Math.max(-116,last+44,v.by))
    v.labelY=y;last=y
  })
 }
 return items
}
