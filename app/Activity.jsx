import React,{useState} from 'react'
import {ChevronLeft,ChevronRight,ChartNoAxesCombined} from 'lucide-react'
import {dur,md,cn} from './state'
import {MonthLink} from './MonthGoal'
import {SubjectPie} from './StudyPie'
import {activity,level,peakRun} from './calendarData'

const legend=['无记录','不足30分钟','30至不足90分钟','90至不足180分钟','180分钟以上']
const compact=ms=>!ms?'—':ms<60000?Math.max(1,Math.floor(ms/1000))+'秒':ms<3600000?Math.floor(ms/60000)+'分':(ms/3600000).toFixed(1)+'h'
export default function Activity({rows,d,today,now,entries,projects,choose,show,monthly}){
 const initial=d>today?today:d
 const [year,y]=useState(Number(initial.slice(0,4))),[month,m]=useState(+initial.slice(5,7)-1)
 const [detail,details]=useState(monthly),[filter,setFilter]=useState('')
 const stats=activity(year,entries,projects,now,filter)
 const selected=stats.months[month],data=detail?selected:stats
 const streak=peakRun(detail?selected.days:stats.months.flatMap(m=>m.days))
 const maxY=Number(today.slice(0,4)),maxM=+today.slice(5,7)-1
 const next=year<maxY||detail&&month<maxM
 function change(n){
   if(!detail){y(year+n);if(year+n===maxY&&month>maxM)m(maxM);return}
   const value=month+n
   if(value<0||value>11)y(year+n)
   m((value+12)%12)
 }
 function open(i){m(i);details(true)}
 function goToday(){y(maxY);m(maxM)}
 return <div className="activity">
  <div className="between heatTools">
   <div className="switch"><button className={!detail?'active':''} onClick={()=>details(false)}>全年</button><button className={detail?'active':''} onClick={()=>details(true)}>月度</button></div>
   <select aria-label="统计科目" value={filter} onChange={e=>setFilter(e.target.value)}>
    <option value="">全部科目</option>
    {projects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}
    <option value="free">自由专注</option>
   </select>
  </div>
  <div className="between heatDates">
   <button className="icon" aria-label={detail?'上个月':'上一年'} disabled={year<=1000&&(!detail||month===0)} onClick={()=>change(-1)}><ChevronLeft/></button>
   <button onClick={goToday}><b>{year} 年{detail?' '+(month+1)+' 月':''}</b>{(year!==maxY||detail&&month!==maxM)&&<small>回到{detail?'本月':'今年'}</small>}</button>
   <button className="icon" aria-label={detail?'下个月':'下一年'} disabled={!next} onClick={()=>change(1)}><ChevronRight/></button>
  </div>
  <div className="activityMetrics">
   <div><small>累计专注</small><strong>{dur(data.sum)}</strong></div>
   <div><small>学习天数</small><strong>{data.active} 天</strong></div>
   <div><small>学习日均</small><strong>{data.active?dur(data.sum/data.active):'—'}</strong></div>
  </div>
  <div className="streak25"><b>{detail?'月内':'年内'}最长连续学习 {streak.longest} 天</b>{streak.end&&<small>截至 {md(streak.end)}</small>}</div>
  {detail&&<MonthLink month={selected.key} rows={rows} show={show}/>}
  {!detail?<div className="yearHeat">{stats.months.map((a,i)=><button className={a.key===today.slice(0,7)?'thisMonth':''} key={a.key} onClick={()=>open(i)} disabled={year===maxY&&i>maxM} aria-label={(i+1)+'月，专注'+dur(a.sum)}>
    <span><b>{i+1}月</b><small>{compact(a.sum)}</small></span>
    <span className="tiles">{a.days.map(({date,ms},j)=><i key={date} style={j===0?{gridColumnStart:a.offset+1}:undefined} className={'shade'+level(ms)+(date>today?' future':'')} title={md(date)+' · '+dur(ms)}/>)}</span>
   </button>)}</div>:
   <div className="monthHeat">{[...cn].map(c=><small key={c}>{c}</small>)}
   {selected.days.map(({date,ms},i)=><button key={date} disabled={date>today} style={i===0?{gridColumnStart:selected.offset+1}:undefined}
    className={'shade'+level(ms)+(date===today?' heatToday':'')} title={md(date)+' · '+dur(ms)} aria-label={md(date)+' · '+dur(ms)} onClick={()=>choose(date,filter)}>
    {i+1}<small>{compact(ms)}</small>
   </button>)}</div>}
  <div className="heatScale" aria-label={legend.join('，')}><small>0</small>{legend.map((l,i)=><i key={l} title={l} className={'shade'+i}/>)}<small>3 小时以上</small></div>
  {detail&&selected.subjects.length>0&&<><h3>科目分布</h3><SubjectPie subjects={selected.subjects}/></>}
  <p>{!data.sum?'这段时间暂无专注记录。':''}{detail?'点日期查看对应的清单和时间线。':'点月份查看每日时长和科目分布。'}日均只计有专注记录的日期。</p>
  <button className="secondary full" onClick={()=>show('stats')}><ChartNoAxesCombined/>返回学习统计</button>
 </div>
}
