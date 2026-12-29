import {tracks} from './studyData.js'
import {portion,week,idx,shift} from './state.js'

// Start on the day the routine was requested, without backfilling earlier study records.
export const firstDay='2026-12-28'
export const wordsStart='2026-12-29'
export const isWords=t=>!!t?.once&&t.id==='words_'+t.date
export const isRoutine=t=>isDaily(t)||isWords(t)
const subjects={
 math:['数学','数学二','数二','高数','考研数学','考研数学二'],
 english:['英语','英语二','英二','考研英语','考研英语二'],
 control:['专业课','自动控制','自控','自动控制原理','自控原理','考研专业课']
}
const clean=name=>name.normalize('NFKC').replace(/\s+/g,'')
const codeOf=id=>/^daily_(math|english|control)_\d{4}-\d{2}-\d{2}$/.exec(id)?.[1]
export const isDaily=t=>!!codeOf(t?.id)
export function displayDates(d,today,month){
 const days=new Set([...week(d),today,shift(d,-1)])
 if(month)for(let i=-idx(month);i<42-idx(month);i++)days.add(shift(month,i))
 return days
}

// Virtual defaults use the same key on every device. Only explicit changes need a write.
export function routineFor(rows,date){
 let chosen=null
 for(const row of rows)if(row.type==='routine'&&row.date<=date&&(!chosen||chosen.date<row.date))chosen=row
 return chosen||{pids:[null,null,null],words:200}
}
export function dailyCourses(rows,date){
 const {pids}=routineFor(rows,date)
 const projects=rows.filter(t=>t.type==='project')
 const index=new Map(rows.map(t=>[t.id,t]))
 return tracks.map(({code,pid},order)=>{
  const names=subjects[code]
  const linked=index.get('link_'+code)?.pid
  const project=projects.find(p=>p.id===linked)||projects.find(p=>p.id===pid)||projects.find(p=>names.includes(clean(p.name)))
  const selected=pids[order]&&index.get(pids[order])
  const custom=selected?.type==='project'
  return {code,order,names:custom?[selected.name]:names,pid:custom?selected.id:project?.id||pid,custom,enabled:pids[order]!==''}
 })
}
export function dailyList(rows,dates){
 const tasks=rows.filter(t=>t.type==='task')
 const index=new Map(rows.map(t=>[t.id,t]))
 const ranks=new Map(),byDay=new Map()
 for(const task of tasks){
  if(!byDay.has(task.date))byDay.set(task.date,[])
  byDay.get(task.date).push(task)
 }
 const since=index.get('pref')?.since
 for(const date of new Set(dates)){
  if(date<(since||firstDay))continue
  const courses=dailyCourses(rows,date)
  const {words}=routineFor(rows,date)
  const existing=byDay.get(date)||[]
  for(const {code,names,order,pid,enabled,custom} of courses){
   if(!enabled)continue
   const id='daily_'+code+'_'+date
   const prior=index.get(id)||existing.find(t=>!t.once&&!ranks.has(t.id)&&!isDaily(t)&&t.pid===pid&&names.includes(clean(t.title)))
   if(!prior)tasks.push({type:'task',date,id,pid,custom,title:names[0],mins:0,clock:'',done:false,priority:false,order})
   ranks.set(prior?.id||id,order)
  }
  // An independent daily checkbox. Never put it in ranks or in the timed courses.
  if(words>0&&date>=(since||wordsStart)){
   const id='words_'+date
   const equivalent=existing.some(t=>t.once&&new RegExp('^(英语)?(背)?(单词'+words+'个?|'+words+'个?单词)$').test(clean(t.title)))
   if(!index.has(id)&&!equivalent)tasks.push({type:'task',date,id,pid:courses.find(c=>c.code==='english').pid,
     title:'英语单词 '+words+' 个',once:true,clock:'',mins:0,done:false,priority:false,order:0})
  }
 }
 // Only the three subject rows act as permanent timer controls. Never infer
 // this from a project ID: chapters and vocabulary still have checkboxes.
 const isSubjectRow=t=>isDaily(t)||ranks.has(t?.id)
 for(let i=tasks.length-1;i>=0;i--){
  const t=tasks[i]
  if(isWords(t)&&!t.done){
   const {words}=routineFor(rows,t.date)
   if(!words)tasks.splice(i,1)
   else tasks[i]={...t,title:'英语单词 '+words+' 个'}
  }
 }
 const checklist=tasks.filter(t=>!isSubjectRow(t))
 // Ignore old completion flags in the view without touching saved records.
 const display=tasks.map(t=>t.done&&isSubjectRow(t)?{...t,done:false}:t)
 return {tasks:display,ranks,isSubjectRow,checklist}
}
export const dailyRank=(ranks,t)=>ranks.get(t.id)??(isWords(t)?3:4)
export function dailyMatch(tasks,id,date){
 const code=codeOf(id)
 if(!code)return id
 return tasks.find(t=>t.date===date&&codeOf(t.id)===code)?.id||id
}
export function dailyTime(task,entries,tasks){
 // Include chapter sessions in the daily subject total. Each session still appears once on the timeline.
 const shared=tasks.some(t=>t.date===task.date&&t.pid===task.pid&&t.id!==task.id&&isDaily(t))
 const code=codeOf(task.id)
 return entries.reduce((sum,e)=>{
  // A user can change or swap slots after studying. Time belongs to the project.
  if(!shared)return sum+(e.pid===task.pid?portion(e,task.date):0)
  const track=codeOf(e.task)
  if(track!==code||e.pid!==task.pid)return sum
  return sum+portion(e,task.date)
 },0)
}

// The dial reads the same saved + live entries as the daily list. This total
// is display-only: the timer's blocks must always contain just this session.
export function subjectTime(date,pid,taskId,entries,tasks){
 const code=codeOf(taskId)
 const daily=tasks.filter(t=>t.date===date&&isDaily(t))
 const subject=code?daily.find(t=>codeOf(t.id)===code):daily.find(t=>t.pid===pid)
 if(subject&&(code||daily.filter(t=>t.pid===pid).length===1))return dailyTime(subject,entries,tasks)
 // A pre-existing task with the same name can take the place of a daily row.
 return entries.reduce((sum,e)=>sum+(e.pid===pid&&(!codeOf(e.task)||!code||codeOf(e.task)===code)?portion(e,date):0),0)
}
