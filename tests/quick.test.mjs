import test from 'node:test'
import assert from 'node:assert/strict'
import {startCourse,recordedBlocks,snap} from '../app/timing.js'
import {dailyList,subjectTime} from '../app/daily.js'
import {min,mid,seed,total} from '../app/state.js'
import {activity} from '../app/calendarData.js'

const today='2026-12-28',base=mid(today)+9*60*min
const {tasks}=dailyList(seed(today).filter(r=>r.type==='project'),[today])
const [math,english,control]=tasks

test('三科一键切换，保存新增片段并从原有累计继续，热力图不重记',()=>{
 const [m]=startCourse(math,base)
 const [first,e]=startCourse(english,base+40*min,m)
 const [second,c]=startCourse(control,base+45*min,e)
 const [third,m2]=startCourse(math,base+54*min,c)
 const end=base+69*min
 const recorded=[first,second,third,...recordedBlocks(m2,end)]
 assert.deepEqual(recorded.map(x=>x.ms/min),[40,5,9,15])
 assert.deepEqual(tasks.map(t=>subjectTime(today,t.pid,t.id,recorded,tasks)/min),[55,5,9])
 assert.equal(new Set(recorded.map(r=>r.id)).size,4)
 assert.equal(total(recorded),69*min)
 assert.equal(activity(2026,recorded,[],end).sum,69*min)
 assert.equal(activity(2026,recorded,[],end,math.pid).sum,55*min)
 assert.ok([m,e,c,m2].every(t=>!t.rest&&t.target===0&&t.id==='timer'&&!t.blocks.length))
})
test('暂停后切换不计空档，切出休息不新建学习记录',()=>{
 const [m]=startCourse(math,base)
 const pause={...m,blocks:snap(m,base+10*min),start:0}
 const [saved,next]=startCourse(control,base+60*min,pause)
 assert.equal(saved.ms,10*min)
 assert.equal(next.start,base+60*min)
 assert.equal(startCourse(math,base+70*min,{...next,rest:true}).length,1)
 assert.equal(startCourse(math,base+60*min,next).length,1)
})
test('切换时不多算普通倒计时，暂停后恢复的各段单独保留',()=>{
 const [timer]=startCourse(math,base)
 const resumed={...timer,blocks:snap(timer,base+20*min),start:base+28*min,target:25*min}
 const [a,b,n]=startCourse(english,base+35*min,resumed)
 assert.deepEqual([a.ms,b.ms],[20*min,5*min])
 assert.equal(n.target,0)
})
