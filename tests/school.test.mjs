import test from 'node:test'
import assert from 'node:assert/strict'
import {schoolDates,schoolDay,schoolRange} from '../app/schoolDates.js'
import {shift} from '../app/state.js'

test('元旦三天，寒假起止与返校、正式上课互不混淆',()=>{
 assert.equal(schoolDay('2026-12-31'),null)
 for(const n of [1,2,3])assert.equal(schoolDay('2027-01-0'+n).tag,'元旦')
 assert.equal(schoolDay('2027-01-04'),null)
 assert.equal(schoolDay('2027-01-15'),null)
 for(let i=0;i<35;i++)assert.match(schoolDay(shift('2027-01-16',i)).detail,/寒假/)
 assert.equal(schoolDay('2027-02-06').tag,'春节')
 assert.equal(schoolDay('2027-02-20').tag,'报到')
 assert.equal(schoolDay('2027-02-21').tag,'报到')
 assert.equal(schoolDay('2027-02-22').tag,'开课')
 assert.equal(schoolDay('2027-02-23'),null)
})
test('不推演未确认的连休、调课和下一学年日期',()=>{
 for(const d of ['2027-04-03','2027-04-04','2027-05-02','2027-05-08','2027-06-10','2027-07-02','2027-08-28','2027-10-01','2028-01-01'])assert.equal(schoolDay(d),null)
 for(const d of ['2027-04-05','2027-05-01','2027-06-09'])assert.equal(schoolDay(d).kind,'off')
 for(const d of ['2027-07-03','2027-08-27'])assert.equal(schoolDay(d).tag,'暑假')
})
test('南工程教学调整与两次统一调课按学校通知显示',()=>{
 assert.match(schoolDay('2026-09-20').detail,/10 月 6 日/)
 assert.match(schoolDay('2026-10-10').detail,/10 月 7 日/)
 assert.equal(schoolDay('2026-09-27').tag,'中秋')
 for(const n of [28,29,30])assert.equal(schoolDay('2026-09-'+n).kind,'pause')
 assert.equal(schoolDay('2026-10-01').tag,'国庆')
 assert.equal(schoolRange('2027-02-01','2027-02-28').length,4)
 for(const e of schoolDates){assert.match(e.url,/^https:\/\/(www|soe)\.njit\.edu\.cn\//);assert.ok(e.start<=e.end)}
})
