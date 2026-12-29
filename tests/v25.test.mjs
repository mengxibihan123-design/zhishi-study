import test from 'node:test'
import assert from 'node:assert/strict'
import {seed,min,mid,engine,shift} from '../app/state.js'
import {dailyCourses,dailyList,dailyTime,isDaily,isWords} from '../app/daily.js'
import {snapshot,readBackup,planRestore} from '../app/backupData.js'
import {peakRun} from '../app/calendarData.js'
import {weeklyBalance} from '../app/studyData.js'
import {startCourse} from '../app/timing.js'

const date='2026-12-30',at=mid(date)+600*min
const rule={id:'routine_'+date,type:'routine',date,pids:['p3',null,''],words:80}
const base=seed()
const configs=[...base,rule]
const task=dailyList(base,[date]).tasks[0]
const session={id:'s1',type:'session',title:'数学',task:task.id,pid:task.pid,from:at,ms:25*min}
const note={id:'note_01',type:'note',date,review:false,body:'复习导数'}
const roundtrip=rows=>readBackup(JSON.stringify(snapshot(rows,at)))

test('New routines leave previous days intact and do not invent tasks before setup',()=>{
 const before=shift(date,-1)
 const {tasks}=dailyList(configs,[before,date])
 assert.equal(tasks.filter(t=>t.date===before&&isDaily(t)).length,3)
 assert.deepEqual(tasks.filter(t=>t.date===date).map(t=>t.title),['期末复习','英语','英语单词 80 个'])
 assert.equal(dailyList([{...base[0],since:date},...base.slice(1)],[before]).tasks.length,0)
 const next=tasks.find(t=>t.pid==='p3')
 assert.equal(dailyTime(next,[session,{...session,pid:'p3',ms:2*min}],tasks),2*min)
})
test('Switching off words retains checked vocabulary and leaves the next day empty',()=>{
 const words=dailyList(configs,[date]).tasks.find(isWords)
 const rows=[...base,{...rule,words:0},{...words,done:true}]
 assert.deepEqual(dailyList(rows,[date,shift(date,1)]).tasks.filter(isWords),[{...words,done:true}])
})
test('Round-trip of settings, tasks, personal dates and notes is idempotent',()=>{
 const rows=[{...base[0],since:date,school:false},...configs.slice(1),{id:'occasion_x',type:'occasion',title:'考试',date},note,session]
 const result=roundtrip(rows)
 const plan=planRestore(base,result)
 assert.equal(plan.additions,4)
 assert.equal(plan.defaults,1)
 assert.equal(plan.conflicts,0)
 assert.deepEqual(planRestore(rows,result).accepted,[])
})
test('Prefer local conflicts by default, never import overlapping time twice',()=>{
 const local=[...base,note,session]
 const next={...note,body:'更新'}
 const other={...session,id:'s2',from:at+min}
 const backup=roundtrip([...base,next,other])
 assert.deepEqual(planRestore(local,backup).accepted,[])
 const replace=planRestore(local,backup,true)
 assert.equal(replace.conflicts,1)
 assert.equal(replace.overlap,1)
 assert.deepEqual(replace.accepted,[next])
 const boundary=roundtrip([...base,{...other,from:at+session.ms}])
 assert.equal(planRestore(local,boundary).additions,1)
})
test('A snapshot freezes only elapsed time, preserving the original timer and stable session IDs',()=>{
 const [timer]=startCourse(task,at-2*min)
 const result=roundtrip([...base,timer])
 assert.equal(timer.start,at-2*min)
 assert.equal(result.items.some(v=>v.type==='timer'),false)
 assert.equal(result.items.find(v=>v.type==='session').ms,2*min)
 assert.equal(planRestore(result.items,result).accepted.length,0)
})
test('V2.4 running timers import only completed intervals',()=>{
 const [timer]=startCourse(task,at)
 timer.blocks=[{from:at-min,ms:min}]
 const result=readBackup(JSON.stringify({name:'知时',date,items:[...base,timer]}))
 assert.equal(result.interrupted,true)
 assert.equal(result.items.find(v=>v.type==='session').ms,min)
})
test('Malformed or incompatible backups cannot be partially applied',()=>{
 for(const bad of [{...note,id:'__proto__'},{...note,id:'timer'},{...note,date:'2026-02-29'},
  {...rule,words:-1},{...rule,pids:[]},{...session,ms:-30},{...note,id:'pref'},note]){
  assert.throws(()=>readBackup(JSON.stringify({name:'知时',date,items:[...base,note,bad]})))
 }
 assert.throws(()=>readBackup('invalid'))
 assert.throws(()=>readBackup(JSON.stringify({...snapshot(base),format:100})))
})
test('A failed write leaves existing storage and UI intact. A running timer blocks restore.',t=>{
 const target=new EventTarget()
 const data=new Map()
 let fail=false,visible
 globalThis.window=globalThis.document=target
 globalThis.localStorage={getItem:k=>data.get(k)||null,setItem:(k,v)=>{if(fail)throw Error('quota');data.set(k,v)}}
 const client=engine('',v=>{visible=v},()=>{})
 t.after(()=>{client.stop();delete globalThis.window;delete globalThis.document;delete globalThis.localStorage})
 const prior=[...data.values()][0]
 fail=true
 assert.throws(()=>client.restore([note]),/空间不足/)
 assert.equal([...data.values()][0],prior)
 assert.ok(!visible.some(v=>v.id===note.id))
 fail=false
 client.restore([note])
 assert.ok(visible.some(v=>v.id===note.id))
 client.save(...startCourse(task,at))
 assert.throws(()=>client.restore([note]),/结束计时/)
})
test('Weekly summaries skip hidden subjects and distinguish zero from the shortest study time',()=>{
 const courses=dailyCourses(configs,date)
 const r={sum:20*min,subjects:[{pid:'p3',ms:20*min}]}
 assert.equal(weeklyBalance(courses,r).text,'「英语」还没有专注记录。')
 r.subjects.push({pid:'p2',ms:10*min})
 assert.match(weeklyBalance(courses,r).text,/英语.*10分钟/)
 assert.equal(weeklyBalance(courses,{sum:0}),null)
})
test('An inactive day breaks a streak, including at a month boundary',()=>{
 const days=[1,0,1,1,1,0,1].map((ms,i)=>({date:shift(date,i),ms}))
 assert.deepEqual(peakRun(days),{longest:3,end:shift(date,4)})
})
test('Restoring the default daily schedule never reassigns older study time',()=>{
 const old={...session,pid:'p3',title:'期末复习'}
 const tasks=dailyList(base,[date]).tasks
 assert.equal(dailyTime(task,[old,session],tasks),session.ms)
})
