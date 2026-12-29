import {test} from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {todayClock,recordedBlocks,startCourse} from '../app/timing.js'
import {mid,min} from '../app/state.js'
import {readFileSync} from 'node:fs'

const today='2026-12-28',tomorrow='2026-12-29'
const n=mid(today)+10*60*min
test('首页统计合计已有、运行和补记的多科时长，暂停与休息不增加',()=>{
 const saved=[{pid:'p1',from:n-100*min,ms:60*min},{pid:'p2',from:n-35*min,ms:30*min}]
 const [t]=startCourse({title:'专业课',pid:'p0',id:'a'},n)
 const seen=(timer,when)=>todayClock([...saved,...recordedBlocks(timer,when)],today,when)
 assert.equal(seen(t,n),'01:30:00')
 assert.equal(seen(t,n+1099),'01:30:01')
 assert.equal(seen({...t,rest:true},n+10*min),'01:30:00')
 const paused={...t,start:0,blocks:[{from:n,ms:10*min}]}
 assert.equal(seen(paused,n+20*min),'01:40:00')
 assert.equal(seen({...paused,start:n+20*min},n+21*min),'01:41:00')
})
test('午夜按北京时间拆分，只显示本日已发生的时长',()=>{
 const zero=mid(tomorrow)
 const rows=[{from:zero-20*min,ms:25*min},{from:zero+60*min,ms:min}]
 assert.equal(todayClock(rows,today,zero),'00:20:00')
 assert.equal(todayClock(rows,tomorrow,zero),'00:00:00')
 assert.equal(todayClock(rows,tomorrow,zero+1000),'00:00:01')
 assert.equal(todayClock(rows,tomorrow,zero+5*min),'00:05:00')
})
const route=readFileSync(new URL('../app/api/desk/route.ts',import.meta.url),'utf8')
test('同一任务编号在不同登录账号下独立读写',()=>{
 const db=new DatabaseSync(':memory:')
 try{
  db.exec(readFileSync(new URL('../drizzle/0000_easy_exiles.sql',import.meta.url),'utf8'))
  const statements=Array.from(route.matchAll(/env\.DB\.prepare\('([^']+)'\)/g),m=>m[1])
  const read=db.prepare(statements.find(t=>t.startsWith('SELECT')))
  const save=db.prepare(statements.find(t=>t.startsWith('INSERT')))
  save.run('A','note',1,'first')
  assert.deepEqual(read.all('B'),[])
  save.run('B','note',2,'second')
  save.run('B','note',3,'updated')
  assert.equal(read.get('A').data,'first')
  assert.equal(read.get('B').data,'updated')
 }finally{db.close()}
})
test('读取和写入都校验登录身份与当前客户端账号，读取不创建待办',()=>{
 for(const method of ['GET','POST']){
  const fn=route.split('export async function '+method+'(')[1].split('export async function')[0]
  assert.ok(fn.includes('if(!who)return json('))
  assert.ok(fn.includes('if(requested!==encodeURIComponent(who.userId))'))
  assert.ok(fn.includes('.bind(who.userId'))
  if(method==='GET')assert.doesNotMatch(fn,/INSERT|UPDATE|DELETE|\.batch\(/)
 }
})
