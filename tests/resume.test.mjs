import test from 'node:test'
import assert from 'node:assert/strict'
import {dailyList,dailyTime,subjectTime} from '../app/daily.js'
import {min,mid,seed,total,elapsed,shift} from '../app/state.js'
import {snap,countText} from '../app/timing.js'
const today='2026-12-28',next=shift(today,1),start=mid(today)+10*60*min
const rows=seed(today).filter(t=>t.type==='project')
const tasks=dailyList(rows,[today,next]).tasks
const [math,english,control]=tasks
const read=(t,entries,d=today)=>subjectTime(d,t.pid,t.id,entries,tasks)
const session=(t,from,ms)=>({pid:t.pid,task:t.id,from,ms})
const timer={target:0,blocks:[],start}
const run=(t,clock,now)=>snap(clock,now).map(b=>session(t,b.from,b.ms))
test('三科分别从今天保存的时间继续，切回数学不重复累计',()=>{
 const saved=[session(math,start-100*min,42*min),session(english,start-50*min,15*min),session(control,start-35*min,18*min)]
 assert.deepEqual([math,english,control].map(t=>read(t,saved)/min),[42,15,18])
 for(const t of [math,english,control]){
  const live=run(t,timer,start+21*min)
  assert.equal(total(live),21*min)
  assert.equal(read(t,[...saved,...live]),read(t,saved)+21*min)
  assert.equal(read(t,[...saved,...live]),dailyTime(t,[...saved,...live],tasks))
 }
 const committed=[...saved,...run(math,timer,start+21*min)]
 assert.equal(countText(read(math,committed),true),'01:03:00')
 assert.equal(read(english,committed),15*min)
 assert.equal(total(committed),96*min)
})
test('暂停、重新打开、放弃本段都不改变已保存的累计',()=>{
 const saved=[session(english,start-30*min,20*min)]
 const paused={...timer,blocks:snap(timer,start+8000),start:0}
 const loaded=JSON.parse(JSON.stringify(paused))
 assert.equal(read(english,[...saved,...run(english,loaded,start+15*min)]),20*min+8000)
 const resumed={...loaded,start:start+15*min}
 assert.equal(elapsed(resumed,start+16*min),min+8000)
 assert.equal(countText(read(english,[...saved,...run(english,resumed,start+16*min)]),true),'21:08')
 assert.equal(read(english,saved),20*min)
})
test('跨午夜只显示当天部分，时间线保存整段且不回填累计值',()=>{
 const midnight=mid(next),cross={...timer,start:midnight-10*min}
 const entries=[session(control,start,30*min),...run(control,cross,midnight+2*min)]
 assert.equal(read(control,entries),40*min)
 assert.equal(read(control,entries,next),2*min)
 assert.equal(read(control,entries.slice(0,1),next),0)
 assert.equal(total(entries),42*min)
})
test('专项练习和补记汇入对应科目，复用同名旧任务也能续计',()=>{
 const chapter={pid:math.pid,id:'chapter1'},old={type:'task',pid:math.pid,id:'legacy',date:today,title:'数学二'}
 const list=dailyList([...rows,old],[today]).tasks
 const entries=[session(chapter,start,12*min),session(old,start+20*min,33*min),session(english,start+60*min,2*min)]
 assert.equal(read(chapter,entries),45*min)
 assert.equal(subjectTime(today,old.pid,old.id,entries,list),45*min)
 assert.equal(subjectTime(today,old.pid,'',entries,list),45*min)
})
