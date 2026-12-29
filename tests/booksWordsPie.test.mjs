import test from 'node:test'
import assert from 'node:assert/strict'
import {dailyList,isWords,isRoutine,dailyTime,dailyRank} from '../app/daily.js'
import {focusChoice,plannedSpans} from '../app/timing.js'
import {seed,mid,min,day} from '../app/state.js'
import {mathBooks,bookReview} from '../app/mathBooks.js'
import {syllabus} from '../app/studyData.js'
import {bounds,moveRange,sectors,distribution,percent} from '../app/pie.js'
const d='2026-12-29',next='2026-12-30',start=mid(d)
const projects=seed(d).filter(p=>p.type==='project')

test('单词当天可勾选、刷新不重复，次日独立且不追溯',()=>{
 const dates=['2026-12-28',d,d,next]
 const {tasks,ranks}=dailyList(projects,dates)
 const words=tasks.filter(isWords)
 assert.equal(words.length,2)
 const w=words[0]
 assert.equal(w.pid,'p2');assert.equal(w.date,d);assert.equal(w.title,'英语单词 200 个')
 assert.ok(w.once&&!w.clock&&!w.mins&&!w.done&&isRoutine(w))
 assert.ok(!ranks.has(w.id));assert.equal(dailyRank(ranks,w),3)
 assert.equal(focusChoice(words,w.id,null),null)
 assert.deepEqual(plannedSpans(words,d,()=>({})),[])
 const restored=dailyList([...projects,{...w,done:true}],dates).tasks
 assert.equal(restored.filter(isWords).length,2)
 assert.deepEqual(restored.filter(t=>t.done).map(t=>t.id),[w.id])
 assert.equal(restored.find(t=>isWords(t)&&t.date===next).done,false)
 assert.equal(dailyTime(restored.find(t=>t.date===d&&t.pid==='p2'&&!t.once),[{task:'practice',pid:'p2',from:start,ms:25*min}],restored),25*min)
})
test('单词任务跟随英语关联，同日同名一次性任务不重复',()=>{
 const rows=[...projects,{id:'link_english',type:'courseLink',pid:'p3'}]
 const w=dailyList(rows,[d]).tasks.find(isWords)
 assert.equal(w.pid,'p3')
 assert.equal(dailyList([...rows,{...w,id:'manual',title:'英语200个单词'}],[d]).tasks.filter(t=>t.once).length,1)
})
test('数二目录和分册独立进度，旧版自评与题号保留',()=>{
 const all=mathBooks([])
 assert.deepEqual(all.map(b=>b.groups.map(g=>g.chapters.length)),[[15,6],[15,6],[15,9]])
 assert.equal(new Set(all.flatMap(b=>b.all.map(c=>c.id))).size,66)
 assert.equal(all[2].groups[1].chapters[7].title,'相似理论')
 const rows=[{...all[1].all[8].data,done:true,review:true,mark:'第 36 题'},{type:'chapter',id:'unit_math_2',title:'积分',track:'math',stage:3}]
 const books=mathBooks(JSON.parse(JSON.stringify(rows)))
 assert.deepEqual(books.map(b=>b.done),[0,1,0])
 assert.equal(books[1].all[8].data.mark,'第 36 题')
 assert.equal(bookReview(books)[0].title,'1000题·基础篇 · 高数第9章 一元积分学 · 计算')
 assert.equal(syllabus(rows,projects)[0].counts[3],1)
})
test('周一为周首，跨年、闰月、自定义等长平移',()=>{
 assert.deepEqual(bounds('week',d),['2026-12-28','2027-01-03'])
 assert.deepEqual(bounds('month','2028-02-20'),['2028-02-01','2028-02-29'])
 assert.deepEqual(moveRange('month',bounds('month',d),1),['2027-01-01','2027-01-31'])
 assert.deepEqual(moveRange('custom',[d,next],-1),['2026-12-27','2026-12-28'])
})
test('按实际区间裁剪、跨天、实时专注与日均，未来日期不影响分母',()=>{
 const entries=[{pid:'p1',from:start-min,ms:2*min},{pid:'p0',from:start+min,ms:2*min},{pid:'p1',from:start+3*min,ms:10*min,live:true}]
 const result=distribution(entries,projects,[d,d],start+4*min)
 assert.equal(result.sum,4*min);assert.equal(result.records.length,3);assert.equal(result.avg,4*min)
 assert.equal(result.subjects.length,2);assert.equal(result.subjects[0].ms,2*min)
 const r=distribution(entries,projects,bounds('week',d),start+day/2)
 assert.equal(r.sum,14*min);assert.equal(r.avg,7*min)
 assert.equal(distribution([],[],[d,d],start).avg,0)
})
test('单科为整圆，混合小扇区标签不挤，全部记录保留',()=>{
 const data=Array.from({length:16},(_,i)=>({pid:'p'+i,ms:i===0?650:3,name:'学习',color:'#ab92cc'}))
 assert.deepEqual(sectors([]),[])
 assert.equal(sectors(data.slice(0,1))[0].share,1)
 const slices=sectors(data)
 assert.equal(slices.length,data.length)
 assert.ok(Math.abs(slices.reduce((s,p)=>s+p.share,0)-1)<1e-8)
 assert.equal(percent(1,10000),'<0.1%')
 for(const side of [-1,1]){
  const ys=slices.filter(p=>p.side===side&&p.labelY!==undefined).map(p=>p.labelY).sort((a,b)=>a-b)
  ys.forEach((v,i)=>{assert.ok(Math.abs(v)<=116);if(i)assert.ok(v-ys[i-1]>=44)})
 }
})
