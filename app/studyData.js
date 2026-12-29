import {day,mid,week,shift,dur,md} from './state.js'

// Stable identifiers keep customized chapter titles and progress across releases.
export const tracks=[
 {code:'math',name:'数学二',pid:'p1',titles:[
 '函数、极限与连续','一元函数微分学','一元函数积分学','多元函数微分学','二重积分','常微分方程',
 '行列式与矩阵','向量与线性方程组','特征值与相似对角化','二次型']},
 {code:'english',name:'英语二',pid:'p2',titles:[
 '词汇与长难句','完形填空','阅读理解','新题型','翻译','小作文','大作文','英语一阅读拔高']},
 {code:'control',name:'自动控制',pid:'p0',titles:[
 '控制系统基本概念','数学模型与结构图','时域分析','稳定性与稳态误差','根轨迹法','频域分析','系统校正','离散控制系统','非线性控制系统']}
]
export const stages=['未开始','学习中','需复习','已掌握']
export function syllabus(rows,projects){
 const index=new Map(rows.map(r=>[r.id,r]))
 return tracks.map(t=>{
   const linked=index.get('link_'+t.code)?.pid??t.pid
   const project=projects.find(p=>p.id===linked)
   const template=t.titles.map((title,i)=>{
     const id='unit_'+t.code+'_'+i
     return index.get(id)??{id,title,type:'chapter',track:t.code,stage:0}
   })
   const extras=rows.filter(r=>r.type==='chapter'&&r.track===t.code&&!r.id.startsWith('unit_')).sort((a,b)=>a.id.localeCompare(b.id))
   const chapters=[...template,...extras]
   return {...t,project,chapters,counts:stages.map((_,i)=>chapters.filter(c=>c.stage===i).length)}
 })
}
export function summarize(d,now,entries,tasks,projects){
 const days=week(d),start=mid(days[0]),end=Math.min(now,start+7*day)
 if(end<=start)return null
 const slice=(e,offset=0)=>Math.max(0,Math.min(e.from+e.ms,end+offset)-Math.max(e.from,start+offset))
 const totals=new Map(),logged=new Set()
 let sum=0,previous=0
 for(const e of entries){
   const ms=slice(e)
   previous+=slice(e,-7*day)
   if(!ms)continue
   sum+=ms
   totals.set(e.pid,(totals.get(e.pid)||0)+ms)
   if(e.task)logged.add(e.task)
 }
 const daily=days.map(x=>{
   const a=mid(x),b=Math.min(a+day,end)
   return entries.reduce((s,e)=>s+Math.max(0,Math.min(e.from+e.ms,b)-Math.max(e.from,a)),0)
 })
 const active=daily.filter(Boolean).length
 const current=tasks.filter(t=>days.includes(t.date)&&mid(t.date)<=now&&(!t.id.startsWith('sample')||t.done||logged.has(t.id)))
 const done=current.filter(t=>t.done).length
 const subjects=Array.from(totals,([pid,ms])=>({pid,ms,name:projects.find(p=>p.id===pid)?.name||'自由专注',color:projects.find(p=>p.id===pid)?.color||'#599787'})).sort((a,b)=>b.ms-a.ms)
 const comparison=previous===0?'上周同期暂无记录':Math.abs(sum-previous)<1000?'与上周同期持平':'比上周同期'+(sum>previous?'多':'少')+dur(Math.abs(sum-previous))
 const peak=days[daily.indexOf(Math.max(...daily))]
 const headline=sum?md(peak)+'投入最多，专注了'+dur(Math.max(...daily))+'。'+subjects[0].name+'占总时长的 '+Math.round(subjects[0].ms*100/sum)+'%。':'这周还没有专注记录。'
 const carry=current.filter(t=>!t.done).sort((a,b)=>Number(b.priority)-Number(a.priority)||a.date.localeCompare(b.date))[0]
 return {sum,previous,comparison,daily,active,subjects,done,count:current.length,days,headline,carry,
   period:days[0]+' 至 '+(now<start+7*day?shift(days[0],Math.floor((now-start)/day)):days[6])}
}
export function nextStep(courses,report,isCurrent){
 if(isCurrent){
   const pending=courses.flatMap(course=>course.chapters.filter(c=>c.stage===2).map(c=>({course,c})))
   if(pending.length){
     const {course,c}=pending[0]
     return {text:'你标记了 '+pending.length+' 个需复习章节。先试试「'+course.name+' · '+c.title+'」，不看笔记做一道真题，再核对卡住的步骤。',course,c}
   }
 }
 if(report.carry)return {text:'还有 '+(report.count-report.done)+' 项任务未完成。先检查「'+report.carry.title+'」，决定继续做还是调整计划。',task:report.carry}
 if(!report.sum)return {text:'从一次专注开始，或补记已经学过的时段。'}
 return {text:'试着回忆「'+report.subjects[0].name+'」里最容易出错的一点，在手记里写下下次如何检查。'}
}

export function weeklyBalance(courses,report){
 if(!report.sum)return null
 const seen=new Set()
 const totals=[]
 for(const c of courses){
  if(!c.enabled||seen.has(c.pid))continue
  seen.add(c.pid)
  totals.push({pid:c.pid,name:c.names[0],ms:report.subjects.find(v=>v.pid===c.pid)?.ms||0})
 }
 if(totals.length<2)return null
 const min=Math.min(...totals.map(v=>v.ms)),max=Math.max(...totals.map(v=>v.ms))
 if(min===max&&min>0)return {text:'每日科目的投入时间相同。',low:[]}
 const low=totals.filter(v=>v.ms===min)
 const names=low.map(v=>'「'+v.name+'」').join('、')
 const text=min===0?names+'还没有专注记录。':names+'投入最少，'+(low.length>1?'各':'')+dur(min)+'。'
 return {low,text}
}
