import test from 'node:test'
import assert from 'node:assert/strict'
import {min,mid,seed,total,portion} from '../app/state.js'
import {asCountUp,countText,countUpSubjects,effectiveTask,focusChoice,focusTarget,makeTasks,plannedSpans,snap} from '../app/timing.js'
const date='2026-12-28',start=mid(date)+9*60*min,rows=seed(date),ids=countUpSubjects(rows)
const fields={date,title:' 学习 ',pid:'p1',mins:'45',clock:'08:30',repeat:'daily'}
test('三科、别名和自定义关联正计时，其他科目照常',()=>{
 assert.deepEqual([...ids].sort(),['p0','p1','p2'])
 const alt=countUpSubjects([...rows,...['专业课','英二','高数','数二','自控','英语长难句','期末','科研'].map((name,i)=>({name,id:'x'+i,type:'project'})),{id:'link_english',pid:'english_custom'},{id:'link_math',pid:'free'}])
 for(const pid of ['p0','p1','p2','x0','x1','x2','x3','x4','x5','english_custom'])assert(alt.has(pid))
 for(const pid of ['free','p3','p4','x6','x7'])assert(!alt.has(pid))
})
test('原计划无损，三科学习从计划时长及计划时间线剔除',()=>{
 const legacy=['p0','p1','p2','p3'].map(pid=>({...fields,mins:45,pid}))
 const display=legacy.map(t=>effectiveTask(t,ids))
 assert.deepEqual(display.map(x=>x.mins),[0,0,0,45])
 assert.equal(legacy[0].mins,45)
 const plan=plannedSpans(display,date,()=>({color:'blue'}))
 assert.equal(plan.length,1);assert.equal(total(plan),45*min)
 for(const t of display.slice(0,3))assert.equal(focusTarget(t,ids,25),0)
 assert.equal(focusTarget(display[3],ids,25),25*min)
 assert.equal(focusTarget(null,ids,25),25*min)
})
test('一次性任务不重复，勾选、编辑后仍然没有计时和时间线',()=>{
 const [once,...more]=makeTasks({},fields,true,ids)
 assert.equal(more.length,0);assert(once.once);assert.equal(once.mins,0);assert.equal(once.clock,'')
 const edited=makeTasks({...once,done:true},{...fields,pid:'p4'},true,ids)
 assert.equal(edited.length,1);assert(edited[0].done);assert(edited[0].once)
 assert.equal(edited[0].id,once.id)
 assert.equal(focusChoice(edited,once.id,null),null)
 assert.deepEqual(plannedSpans(edited,date,()=>({})),[])
 const learning=makeTasks({},fields,false,ids)
 assert.equal(learning.length,7);assert.equal(learning.at(-1).date,'2027-01-03')
 assert(learning.every(t=>!t.mins&&!t.once&&!t.clock))
 assert.equal(focusChoice([once,...learning],'',null),learning[0])
})
test('学习超过原定25分钟继续走，暂停不计时，跨午夜分段',()=>{
 const timer={start:mid(date)+1430*min,blocks:[],target:0,pid:'p1'}
 const paused={...timer,start:0,blocks:snap(timer,timer.start+60*min+1000)}
 assert.equal(countText(total(snap(paused,timer.start+80*min)),true),'01:00:01')
 const resumed=snap({...paused,start:timer.start+80*min},timer.start+85*min)
 assert.equal(total(resumed),65*min+1000)
 assert.equal(resumed.reduce((a,b)=>a+portion(b,date),0),10*min)
 assert.equal(resumed.reduce((a,b)=>a+portion(b,'2026-12-29'),0),55*min+1000)
})
test('旧倒计时升级时继承实际时间，过期倒计时不追记，无关计时不变',()=>{
 const timer={start,pid:'p2',target:25*min,blocks:[]}
 const active=asCountUp(timer,ids,start+20*min)
 assert.equal(active.target,0);assert.equal(total(snap(active,start+70*min)),70*min)
 const stale=asCountUp(timer,ids,start+150*min)
 assert.equal(stale.start,0);assert.equal(total(stale.blocks),25*min)
 for(const t of [{...timer,rest:true},{...timer,pid:'p4'}])assert.equal(asCountUp(t,ids,start),t)
})
