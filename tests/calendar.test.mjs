import test from 'node:test'
import assert from 'node:assert/strict'
import {mid,min,day} from '../app/state.js'
import {activity,level} from '../app/calendarData.js'
import {checkRelease} from '../app/checkRelease.js'

test('闰年、跨年、跨月、科目筛选、计时截断',()=>{
 const feb=mid('2024-03-01'),now=feb+30*min
 const entries=[{pid:'p0',from:mid('2024-01-01')-min,ms:min*3},{pid:'p1',from:feb-25*min,ms:50*min},{pid:'p0',from:feb+25*min,ms:55*min}]
 const r=activity(2024,entries,[],now)
 assert.equal(r.active,3)
 assert.equal(r.sum,57*min)
 assert.equal(r.months[1].days.length,29)
 assert.equal(r.months[1].days[28].ms,25*min)
 assert.equal(r.months[2].days[0].ms,30*min)
 assert.equal(r.months[0].offset,0)
 assert.equal(activity(2023,entries,[],now).sum,min)
 assert.equal(activity(2024,entries,[],now,'p1').sum,50*min)
 assert.equal(activity(2025,entries,[],now).active,0)
 assert.deepEqual([0,1,30*min,90*min,180*min].map(level),[0,1,2,3,4])
})
const local={version:'2.2',build:'123456789abcdef0'},latest={version:'2.3',build:'abcde12345678905'}
function mock(t,v){
 t.mock.method(globalThis,'fetch',async(url,options)=>{
   assert.match(url,/^\/version.json\?check=/)
   assert.equal(options.cache,'no-store')
   return Response.json(v)
 })
}
test('当前版本且未开启离线时不会注册离线服务',async t=>{
 mock(t,local)
 const result=await checkRelease(local,false,()=>{throw Error()})
 assert.equal(result.state,'current')
})
test('新版离线资源就绪后才允许刷新',async t=>{
 mock(t,latest)
 assert.equal((await checkRelease(local,true,async build=>assert.equal(build,latest.build))).state,'ready')
 assert.equal((await checkRelease(local,true,async()=>{throw Error()})).state,'retry')
})
test('同版本不同构建可检测，旧页面不会自行刷新',async t=>{
 mock(t,{...latest,version:local.version})
 assert.equal((await checkRelease(local,false)).state,'ready')
})
test('错误响应不冒充最新版本',async t=>{
 mock(t,{error:'auth'})
 await assert.rejects(checkRelease(local,false))
})
