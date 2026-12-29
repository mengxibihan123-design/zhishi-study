import React,{useState} from 'react'
import {Flag,Target,ChevronLeft,ChevronRight,Check,Plus,X,PenLine,Trash2,NotebookPen,CalendarPlus} from 'lucide-react'
import {gone,md,key,dateOf} from './state'
import {monthId,adjacentMonth,monthName,monthEnd,normalizeGoal,monthStatus,completion,recap} from './monthPlan'

export function MonthLink({month,rows,show}){
 const goal=rows.find(r=>r.id===monthId(month))
 const info=goal&&completion(goal)
 return <button className="monthLink" onClick={()=>show('monthGoal',{month})}>
   <Target/><span><small>{+month.slice(5)} 月阶段大目标{goal?' · '+(info.finished?'已达成':info.percent+'% · '+monthStatus(month,dateOf(Date.now()))):''}</small>
   <b>{goal?.title||'设定这个月最重要的一件事'}</b></span><ChevronRight/>
 </button>
}
export function MonthPanel({initial,rows,today,show,change,notify}){
 const [month,go]=useState(initial)
 const [edit,setEdit]=useState(null)
 const [confirm,ask]=useState(false)
 const current=today.slice(0,7)
 const goal=rows.find(g=>g.id===monthId(month))
 const prev=rows.find(g=>g.id===monthId(adjacentMonth(month,-1)))
 const note=rows.find(n=>n.id==='monthly_'+month)
 const stat=goal&&completion(goal)
 function begin(source=goal){
  ask(false)
  const steps=(source?.steps||[]).filter(s=>source===goal||!s.done).map(s=>({...s,key:key()}))
  setEdit({base:JSON.stringify(goal),title:source?.title||'',steps})
 }
 function submit(e){
  e.preventDefault()
  if(!edit.title.trim())return notify('请填写本月的大目标')
  if(edit.base!==JSON.stringify(goal))return notify('目标已有新变化，请取消后重新编辑')
  change([normalizeGoal(month,edit.title,edit.steps,goal)],'已保存 '+Number(month.slice(5))+' 月大目标',true)
  setEdit(null)
 }
 function toggle(i){
  if(!goal.steps.length)return change([{...goal,done:!goal.done}],goal.done?'已恢复目标':'本月大目标已达成',true)
  const steps=goal.steps.map((s,j)=>i===j?{...s,done:!s.done}:s)
  const updated=normalizeGoal(month,goal.title,steps,goal)
  change([updated],updated.done?'本月大目标已达成':'已更新进度',true)
 }
 function move(next){go(next);ask(false)}
 return <div className="monthPlan">
  <div className="between monthMove">
   <button className="icon" aria-label="上个月" disabled={!!edit||month==='1000-01'} onClick={()=>move(adjacentMonth(month,-1))}><ChevronLeft/></button>
   <button disabled={!!edit} onClick={()=>move(current)}><b>{monthName(month)}</b>{month!==current&&!edit&&<small>回本月</small>}</button>
   <button className="icon" aria-label="下个月" disabled={!!edit||month==='9999-12'} onClick={()=>move(adjacentMonth(month,1))}><ChevronRight/></button>
  </div>
  {edit?<form onSubmit={submit}>
   <label className="field"><span>这个月最想做成的一件事</span>
    <input required autoFocus maxLength={70} placeholder="例如，完成数学二高数第一轮复习" value={edit.title} onChange={e=>setEdit({...edit,title:e.target.value})}/></label>
   <div className="between"><b>完成标准</b><small>可选 · 月底前完成</small></div>
   {edit.steps.map((s,i)=><div className="row stepField" key={s.key}>
    <input aria-label={'第'+(i+1)+'项标准'} required maxLength={70} value={s.title} placeholder="例如，独立重做积分错题" onChange={e=>setEdit({...edit,steps:edit.steps.map(a=>a.key===s.key?{...a,title:e.target.value}:a)})}/>
    <button className="icon" aria-label={'移除标准'+(i+1)} type="button" onClick={()=>setEdit({...edit,steps:edit.steps.filter(a=>a.key!==s.key)})}><X/></button>
   </div>)}
   {edit.steps.length<12&&<button type="button" className="textbtn" onClick={()=>setEdit({...edit,steps:[...edit.steps,{key:key(),title:'',done:false}]})}><Plus/>添加完成标准</button>}
   <p>有完成标准时，每勾一项就更新进度。只写目标也可以，完成后直接勾选。</p>
   <div className="actions"><button type="button" className="secondary" onClick={()=>setEdit(null)}>取消</button>
    <button type="submit" className="primary">保存月目标</button></div>
  </form>:goal?<>
   <div className="monthlyHero">
    <div className="between"><small><Flag/>{md(monthEnd(month))} 截止</small><small>{stat.finished?'已达成':monthStatus(month,today)}</small></div>
    <h3>{goal.title}</h3>
    <div className="monthlyMeter"><i style={{width:stat.percent+'%'}}/></div>
    <div className="between"><small>完成 {stat.done} / {stat.count} 项</small><b>{stat.percent}%</b></div>
   </div>
   <div className="between"><b>完成标准</b><button className="textbtn" onClick={()=>begin()}><PenLine/>编辑</button></div>
   {(goal.steps.length?goal.steps:[{title:'达成本月大目标',done:goal.done}]).map((s,i)=>
    <div key={i} className="monthlyRow">
     <button role="checkbox" aria-checked={s.done} onClick={()=>toggle(i)}><span className={'box '+(s.done?'done':'')}>{s.done&&<Check/>}</span><span>{s.title}</span></button>
     {!s.done&&month>=current&&<button className="icon" aria-label={'安排任务 · '+s.title} title="加入学习清单" onClick={()=>show('task',{title:goal.steps.length?s.title:goal.title,date:month===current?today:month+'-01',clock:'',pid:'free'})}><CalendarPlus/></button>}
    </div>)}
   {month<=current&&<button className="secondary full" onClick={()=>show('note',note||{...recap(goal,today),monthlyDraft:true})}><NotebookPen/>{note?'查看月度复盘':'写月度复盘'}</button>}
   {confirm?<><p>移除这个月的大目标和勾选记录？学习任务、专注记录和复盘手记都会保留。</p>
   <div className="actions"><button className="secondary" onClick={()=>ask(false)}>取消</button>
   <button className="primary danger" onClick={()=>{change([gone(goal.id)],'已移除月目标',true);ask(false)}}>确认移除</button></div></>:
   <div className="between monthFooter"><button className="textbtn danger" onClick={()=>ask(true)}><Trash2/>移除</button>
    <button className="textbtn" onClick={()=>move(adjacentMonth(month,1))}>看下个月<ChevronRight/></button></div>}
  </>:<div className="emptyMonth">
    <Target/><h3>这个月，最想做成哪件事？</h3>
    <p>每月一个大目标，保留每个月的进度和复盘。</p>
    <button className="primary" onClick={()=>begin()}><Plus/>设定月目标</button>
    {prev&&!completion(prev).finished&&<button className="textbtn" onClick={()=>begin(prev)}>沿用上月目标和未完成项</button>}
   </div>}
 </div>
}
