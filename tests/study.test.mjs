import test from 'node:test'
import assert from 'node:assert/strict'
import {min,day,mid,seed} from '../app/state.js'
import {syllabus,nextStep,summarize} from '../app/studyData.js'
const d='2026-12-28',start=mid(d),now=start+100*min
const rows=seed(d),projects=rows.filter(x=>x.type==='project')
const tasks=['sample0','sample1'].map(id=>({id,date:d,type:'task',pid:'p1',done:false}))
const event=(from,n,pid='p1',task='')=>({from,ms:n*min,pid,task})
test('星期一跨午夜、跨年及上周同期边界',()=>{
 const r=summarize(d,now,[event(start-15*min,30),event(start-7*day+90*min,30),event(start-7*day+110*min,10),event(start+60*min,20,'p2')],tasks,projects)
 assert.equal(r.sum,35*min);assert.equal(r.previous,10*min)
 assert.equal(r.comparison,'比上周同期多25分钟');assert.equal(r.active,1)
 assert.equal(r.days[6],'2027-01-03');assert.equal(r.count,0)
 assert.equal(r.subjects[0].name,'英语二')
})
test('历史周只取当周，跨天分摊，排除未来和未使用示例任务',()=>{
 const r=summarize(d,start+8*day,[event(start+day-15*min,30,'p1','sample0'),event(start+7*day-2*min,4)],
 [...tasks,{id:'t',date:'2027-01-04',done:false},{id:'u',date:d,done:true}],projects)
 assert.equal(r.sum,32*min);assert.equal(r.active,3)
 assert.deepEqual(r.daily.map(x=>x/min),[15,15,0,0,0,0,2])
 assert.equal(r.count,2);assert.equal(r.done,1)
 assert.equal(r.period,'2026-12-28 至 2027-01-03')
})
test('章节自评、改名、自定义与科目关联，历史复盘不套用今天的薄弱项',()=>{
 const base=syllabus(rows,projects)
 assert.equal(base.flatMap(c=>c.chapters).length,27)
 const data=syllabus([...rows,{...base[0].chapters[0],stage:2,title:'极限'},{type:'chapter',id:'custom_ab',track:'math',stage:3,title:'综合题'},{type:'courseLink',id:'link_math',track:'math',pid:'p3'}],projects)
 const r=summarize(d,now,[],tasks,projects)
 assert.equal(r.sum,0);assert.equal(r.count,0)
 assert.equal(nextStep(data,r,true).c.title,'极限')
 assert.equal(nextStep(data,r,false).c,undefined)
 assert.deepEqual(data[0].counts,[9,0,1,1]);assert.equal(data[0].project.id,'p3')
 assert.equal(summarize('2027-01-04',now,[],[],projects),null)
})
