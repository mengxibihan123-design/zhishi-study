import test from 'node:test'
import assert from 'node:assert/strict'
import {adjacentMonth,monthEnd,monthStatus,normalizeGoal,completion,recap} from '../app/monthPlan.js'
test('按自然月切换，跨年及闰月正确',()=>{
 assert.equal(adjacentMonth('2026-12',1),'2027-01')
 assert.equal(adjacentMonth('2027-01',-1),'2026-12')
 assert.equal(monthEnd('2028-02'),'2028-02-29')
 assert.equal(monthEnd('2027-02'),'2027-02-28')
 assert.equal(monthStatus('2027-02','2027-02-28'),'今天是本月最后一天')
})
test('同月编辑沿用唯一标识，按完成标准计算进度',()=>{
 const g=normalizeGoal('2027-01','复习数学',[])
 const h=normalizeGoal('2027-01','复习高数',[{title:'导数',done:true},{title:'积分',done:false}],g)
 assert.equal(h.id,g.id)
 assert.equal(completion(g).percent,0)
 assert.equal(completion({...g,done:true}).percent,100)
 assert.equal(completion(h).percent,50)
 assert.equal(h.done,false)
 assert.notEqual(h.id,normalizeGoal('2027-02',h.title,h.steps).id)
 assert.equal(recap(h,'2027-02-01').date,'2027-01-31')
 assert.match(recap(h,'2027-01-15').body,/✓ 导数\n○ 积分/)
})
