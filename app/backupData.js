import {date,record,validIdentity} from './records.js'
import {dateOf,seed} from './state.js'
import {recordedBlocks} from './timing.js'

export const maxBackup=12*1024*1024

export function snapshot(rows,at=Date.now()){
 const timer=rows.find(v=>v.type==='timer')
 const saved=new Map(rows.filter(r=>r.type!=='timer').map(r=>[r.id,r]))
 for(const row of recordedBlocks(timer,at))saved.set(row.id,row)
 return {name:'知时',format:2,date:dateOf(at),items:[...saved.values()]}
}

export function readBackup(source){
 if(typeof source!=='string'||source.length>maxBackup)throw Error('备份太大，请检查文件。')
 let data
 try{data=JSON.parse(source)}catch{throw Error('无法读取，请选择知时导出的 JSON 文件。')}
 if(data?.name!=='知时'||![undefined,1,2].includes(data.format)||!date.safeParse(data.date).success||
    !Array.isArray(data.items)||!data.items.length||data.items.length>50000)throw Error('备份格式或版本不受支持。')
 const found=new Map()
 let interrupted=false
 for(const item of data.items){
  const valid=record.safeParse({id:item?.id,ts:0,value:item})
  if(!valid.success||!validIdentity(valid.data)||found.has(valid.data.id)||valid.data.value.type==='gone'){
   throw Error('备份中存在异常或重复的记录，尚未导入。')
  }
  const {id,value}=valid.data
  found.set(id,{...value,id})
 }
 if(found.get('pref')?.type!=='pref')throw Error('缺少知时偏好设置，请选择完整备份。')
 const running=found.get('timer')
 if(running){
  // A legacy backup has no trusted export time. Keep only the paused blocks.
  interrupted=!!running.start
  found.delete('timer')
  for(const entry of recordedBlocks({...running,start:0},0))found.set(entry.id,entry)
 }
 return {date:data.date,items:[...found.values()],interrupted}
}

const canonical=row=>JSON.stringify(Object.entries(row).sort(([a],[b])=>a.localeCompare(b)))
const defaults=new Map(seed().map(row=>[row.id,canonical(row)]))
export function planRestore(rows,backup,preferBackup=false){
 const current=new Map(rows.map(row=>[row.id,row]))
 const additions=[],conflicts=[],automatic=[]
 for(const item of backup.items){
  const old=current.get(item.id)
  if(!old){additions.push(item);continue}
  if(old.type!==item.type)throw Error('记录编号冲突，请检查备份。')
  if(canonical(old)===canonical(item))continue
  const {since,...comparison}=old
  if(defaults.get(item.id)===canonical(comparison))automatic.push(item)
  else conflicts.push(item)
 }
 const candidates=[...additions,...automatic,...(preferBackup?conflicts:[])]
 // Skip overlapping sessions with other IDs, even when both devices timed the same interval.
 const sessions=rows.filter(v=>v.type==='session').sort((a,b)=>a.from-b.from)
 const seen=new Set()
 let overlap=0
 const accepted=candidates.filter(v=>v.type!=='session')
 const incoming=candidates.filter(v=>v.type==='session').sort((a,b)=>a.from-b.from)
 let index=0,previousEnd=-1
 for(const row of incoming){
  while(index<sessions.length&&sessions[index].from+sessions[index].ms<=row.from)index++
  let blocked=row.from<previousEnd
  for(let i=index;i<sessions.length&&sessions[i].from<row.from+row.ms;i++){
   if(row.id!==sessions[i].id&&sessions[i].from+sessions[i].ms>row.from){blocked=true;break}
  }
  if(blocked){overlap++;continue}
  previousEnd=row.from+row.ms
  accepted.push(row)
 }
 for(const v of accepted)seen.add(v.id)
 return {accepted,conflicts:conflicts.length,overlap,additions:additions.filter(r=>seen.has(r.id)).length,
  defaults:automatic.length,unchanged:backup.items.length-candidates.length}
}
