import {tracks} from './studyData.js'
import {min,total,mid,hm,pad,shift,key} from './state.js'

// Respect the subject links in 考研进度, including custom course names.
export function countUpSubjects(rows){
 const ids=new Set()
 for(const track of tracks){
  const pid=rows.find(r=>r.id==='link_'+track.code)?.pid??track.pid
  if(pid!=='free')ids.add(pid)
 }
 for(const p of rows){
  if(p.type!=='project')continue
  const name=p.name.normalize('NFKC').replace(/\s/g,'')
  if(/数学|英语|专业课|自动控制|自控原理|控制原理|控制工程|^(?:考研)?(?:高数|线代|自控|现控|数[一二三123]|英[一二12]|专业一|专业二)/.test(name))ids.add(p.id)
 }
 return ids
}

// Read old estimates without overwriting the user's saved tasks on upgrade.
export function effectiveTask(task,ids){
 if(!task.once&&!ids.has(task.pid)&&task.mins>0)return task
 return {...task,mins:0,clock:''}
}
export function makeTasks(item,fields,once,ids,now=Date.now()){
 const timed=!once&&!ids.has(fields.pid)
 const task={id:item.id||key(),type:'task',title:fields.title.trim(),pid:fields.pid,
  clock:timed?fields.clock||'':'',mins:timed?Number(fields.mins):0,
  date:fields.date,once,priority:!!fields.priority,done:item.done||false,order:item.order??now}
 const copies=once||item.id?1:fields.repeat==='daily'?7:fields.repeat==='weekly'?4:1
 return Array.from({length:copies},(_,i)=>i?{...task,id:key(),date:shift(task.date,i*(fields.repeat==='weekly'?7:1))}:task)
}
export function focusChoice(sorted,selected,subject){
 const study=sorted.filter(t=>!t.once)
 if(selected==='free')return null
 return study.find(t=>t.id===selected)||study.find(t=>!t.done)||subject
}
export function plannedSpans(tasks,d,project){
 return tasks.filter(t=>!t.once&&t.mins>0&&t.clock).map(t=>({...t,from:mid(d)+hm(t.clock)*min,ms:t.mins*min,color:project(t.pid).color})).sort((a,b)=>a.from-b.from)
}
export function focusTarget(task,ids,minutes){
 return task&&(ids.has(task.pid)||task.mins===0)?0:minutes*min
}
export function snap(t,when){
 if(!t.start)return t.blocks
 const ms=Math.max(0,Math.min(when-t.start,t.target?t.target-total(t.blocks):Infinity))
 return ms?[...t.blocks,{from:t.start,ms}]:t.blocks
}
export function asCountUp(timer,ids,loadedAt){
 if(!timer||timer.rest||!timer.target||!ids.has(timer.pid))return timer
 // Never count unattended time past the end of an already expired legacy timer.
 if(timer.start&&loadedAt-timer.start+total(timer.blocks)>=timer.target){
  return {...timer,blocks:snap(timer,loadedAt),start:0,target:0}
 }
 return {...timer,target:0}
}
export function countText(ms,up=false){
 const n=Math.max(0,(up?Math.floor:Math.ceil)(ms/1000))
 return (n>=3600?pad(Math.floor(n/3600))+':':'')+pad(Math.floor(n/60)%60)+':'+pad(n%60)
}

// Both a normal stop and an immediate switch use the same session IDs.
// Never include the earlier daily balance or a rest interval in a new entry.
export function recordedBlocks(timer,at){
 if(!timer||timer.rest)return []
 return snap(timer,at).filter(b=>b.ms>0).map((b,i)=>({
  id:'s'+timer.key+'_'+i,type:'session',task:timer.task,title:timer.title,pid:timer.pid,...b
 }))
}
export function startCourse(course,at,previous){
 const next={id:'timer',key:key(),type:'timer',title:course.title,task:course.id,
  pid:course.pid,start:at,blocks:[],target:0,rest:false}
 return [...recordedBlocks(previous,at),next]
}

// Use actual session intervals, never plan durations, selected dates or filters.
export function todayClock(entries,today,now){
 const dayStart=mid(today),until=Math.min(dayStart+86400000,now)
 const ms=entries.reduce((sum,e)=>sum+Math.max(0,Math.min(until,e.from+e.ms)-Math.max(dayStart,e.from)),0)
 const text=countText(ms,true)
 return text.length===5?'00:'+text:text
}
