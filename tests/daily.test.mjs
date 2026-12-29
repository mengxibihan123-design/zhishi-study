import test from 'node:test'
import assert from 'node:assert/strict'
import {dailyList,dailyRank,displayDates,isDaily,dailyMatch,dailyTime,firstDay} from '../app/daily.js'
import {seed,mid,min,shift,week,day,dateOf} from '../app/state.js'
import {countUpSubjects,focusTarget,plannedSpans} from '../app/timing.js'
import {summarize} from '../app/studyData.js'
const projects=seed(firstDay).filter(r=>r.type==='project')
const start='2026-12-31',next='2027-01-01'
const get=(rows,dates)=>dailyList(rows,dates).tasks
test('每天三科，跨周、跨年、闰日与学期假期不断，启用前无追溯',()=>{
 const dates=[firstDay,start,next,'2027-01-16','2027-02-06','2028-02-29','2029-03-01']
 const tasks=get(projects,[shift(firstDay,-1),...dates,...dates])
 assert.equal(tasks.filter(isDaily).length,dates.length*3)
 assert.equal(new Set(tasks.map(t=>t.id)).size,tasks.length)
 for(const d of dates){
  const list=tasks.filter(t=>t.date===d&&isDaily(t))
  assert.deepEqual(list.map(t=>t.title),['数学','英语','专业课'])
  assert.deepEqual(list.map(t=>t.pid),['p1','p2','p0'])
  assert(list.every(t=>isDaily(t)&&!t.done&&!t.mins&&!t.clock&&focusTarget(t,countUpSubjects(projects),25)===0))
  assert.deepEqual(plannedSpans(list,d,()=>({})),[])
 }
})
test('刷新时合并同一编号，忽略三科的旧勾选且不改写原记录',()=>{
 const days=displayDates(start,start,'2027-01-01')
 const local=get(projects,days)
 const remote=get(projects,days)
 assert.deepEqual(local,remote)
 const checked={...local.find(t=>t.date===start&&t.pid==='p1'),done:true}
 const {tasks:restored,checklist}=dailyList([...projects,checked],days)
 assert.equal(restored.length,local.length)
 assert.equal(checked.done,true)
 assert.equal(restored.find(t=>t.id===checked.id).done,false)
 assert.ok(!checklist.some(t=>t.id===checked.id))
 assert(restored.filter(t=>t.date===next).every(t=>!t.done))
 assert.equal(restored.filter(t=>t.date==='2027-01-31').length,4)
})
test('已有同名任务复用，具体章节与一次性待办保留，专业课跟随自定义关联',()=>{
 const old={type:'task',date:start,id:'manual',title:'数学二',pid:'p1',done:true}
 const rows=[...projects,old,{...old,id:'once',once:true,title:'英语',pid:'p2'},{...old,id:'chapter',title:'英语翻译',pid:'p2'},
 {type:'project',id:'custom',name:'控制理论'},{id:'link_control',type:'courseLink',pid:'custom'}]
 const {tasks,ranks,checklist,isSubjectRow}=dailyList(rows,[start])
 assert.equal(tasks.length,6);assert.equal(dailyRank(ranks,old),0)
 assert.equal(tasks.find(t=>t.title==='专业课').pid,'custom')
 assert.equal(tasks.filter(t=>t.title==='英语').length,2)
 assert.equal(ranks.size,3)
 assert.ok(isSubjectRow(old))
 assert.equal(tasks.find(t=>t.id===old.id).done,false)
 assert.deepEqual(checklist.map(t=>t.id),['once','chapter','words_'+start])
 assert.ok(checklist.slice(0,2).every(t=>t.done))
})
test('三科只累计时间，单词和三项一次性任务仍计入清单和复盘',()=>{
 const rows=[...projects,...['章节练习','订正错题','整理笔记'].map((title,i)=>({
  id:'once'+i,type:'task',title,once:true,date:start,pid:'free',done:i===2
 }))]
 const {tasks,checklist,isSubjectRow}=dailyList(rows,[start])
 assert.deepEqual(tasks.filter(isSubjectRow).map(t=>t.title),['数学','英语','专业课'])
 assert.equal(tasks.length,7)
 assert.deepEqual(checklist.map(t=>t.title),['章节练习','订正错题','整理笔记','英语单词 200 个'])
 const report=summarize(start,mid(start)+day-1,[],checklist,projects)
 assert.equal(report.done,1);assert.equal(report.count,4)
 assert.ok(!isSubjectRow(report.carry))
})
test('北京时间跨零点，旧计时继续运行，实际时段按日分摊，复盘只计一次',()=>{
 const midnight=mid(next)
 assert.equal(dateOf(midnight-1),start);assert.equal(dateOf(midnight),next)
 const {tasks,checklist}=dailyList(projects,week(start))
 const math=d=>tasks.find(t=>t.date===d&&t.pid==='p1')
 assert.equal(dailyMatch(tasks,math(start).id,next),math(next).id)
 const entries=[{task:math(start).id,pid:'p1',from:midnight-10*min,ms:22*min},{task:'other',pid:'p1',from:midnight+20*min,ms:13*min}]
 assert.equal(dailyTime(math(start),entries,tasks),10*min)
 assert.equal(dailyTime(math(next),entries,tasks),25*min)
 const report=summarize(next,midnight+day-1,entries,checklist,projects)
 assert.equal(report.sum,35*min);assert.equal(report.count,4)
})
