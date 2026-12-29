import React,{useState} from 'react'
import {Plus,Trash2,CalendarDays,ChevronRight} from 'lucide-react'
import {key,gone,md} from './state'
import {dailyCourses,routineFor} from './daily'

export function Routines({rows,today,change,notify,close,show,timer}){
 const initial=routineFor(rows,today)
 const [pids,set]=useState(initial.pids)
 const [words,setWords]=useState(String(initial.words))
 const projects=rows.filter(r=>r.type==='project')
 const template=dailyCourses(rows.filter(r=>r.type!=='routine'),today)
 function send(e){
  e.preventDefault()
  const enabled=pids.map((p,i)=>p??template[i].pid).filter(Boolean)
  if(enabled.length!==new Set(enabled).size)return notify('请选择不同的每日科目')
  if(timer)return notify('请先结束当前计时，再调整每日安排')
  change([{id:'routine_'+today,type:'routine',date:today,pids,words:Number(words)}],'已更新今天起的清单',true)
  close()
 }
 return <form onSubmit={send}>
  <p>从今天开始生效。选择已有科目，或先在「管理科目」里新建。每天的学习时长会分别累计。</p>
  {template.map((course,i)=><label className="field" key={course.code}>
   <span>每日科目 {i+1}</span>
   <select value={pids[i]??'default'} onChange={e=>set(pids.map((p,j)=>j===i?(e.target.value==='default'?null:e.target.value):p))}>
    <option value="default">{course.names[0]} · 默认</option>
    {projects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}
    <option value="">不显示</option>
   </select>
  </label>)}
  <label className="field"><span>每日单词数 · 设为 0 关闭</span><input type="number" inputMode="numeric" min="0" max="9999" required value={words} onChange={e=>setWords(e.target.value)}/></label>
  <p>今天已完成的打卡会保留。历史任务和专注记录不会被改写。</p>
  <button type="button" className="menuItem" onClick={()=>show('subjects')}><Plus/>管理科目<ChevronRight/></button>
  <div className="actions"><button type="button" className="secondary" onClick={()=>{set([null,null,null]);setWords('200')}}>恢复默认值</button>
  <button type="submit" className="primary">保存每日安排</button></div>
 </form>
}

export function CalendarPrefs({pref,occasions,today,change,notify}){
 function add(e){
  e.preventDefault()
  const data=new FormData(e.target),date=data.get('date'),title=data.get('title').trim()
  if(!title)return notify('请填写事项名称')
  change([{type:'occasion',id:'occasion_'+key(),date,title}],'已加入校历',true)
  e.target.reset()
 }
 return <>
  <label className="check"><input type="checkbox" checked={pref.school!==false} onChange={e=>change([{...pref,school:e.target.checked}],'已更新校历',true)}/>显示南京工程学院校历</label>
  <p>关闭后仍显示自己的安排。可以单独记录开学、考试和放假日期。</p>
  <form onSubmit={add}>
   <label className="field"><span>日期</span><input name="date" type="date" required defaultValue={today}/></label>
   <label className="field"><span>事项名称</span><input name="title" placeholder="例如，期末考试" required maxLength={32}/></label>
   <button className="secondary full" type="submit"><CalendarDays/>加入日历</button>
  </form>
  {[...occasions].sort((a,b)=>a.date.localeCompare(b.date)).map(v=><div key={v.id} className="occasionRow">
    <small>{v.date.slice(0,4)} 年 {md(v.date)}</small><b>{v.title}</b>
    <button className="icon" aria-label={'移除 '+v.title} onClick={()=>change([gone(v.id)],'已移除校历事项',true)}><Trash2/></button>
  </div>)}
 </>
}
