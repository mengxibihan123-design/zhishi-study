import React from 'react'
import {ExternalLink,GraduationCap} from 'lucide-react'
import {cn,idx,md,shift} from './state'
import {calendarURL,schoolDay,schoolRange} from './schoolDates'

const spanText=e=>md(e.start)+(e.end===e.start?'':' 至 '+md(e.end))
export function SchoolCalendar({mon,d,today,tasks,goals,choose,school=true,occasions=[]}){
 const first=shift(mon,-idx(mon))
 const next=shift(mon,32).slice(0,7)+'-01'
 const last=shift(next,-1)
 const size=Math.ceil((Number(last.slice(-2))+idx(mon))/7)*7
 const lastCell=shift(first,size-1)
 const events=school?schoolRange(mon,lastCell):[]
 const inYear=school&&mon>='2026-08-01'&&mon<='2027-08-01'
 return <>
  <div className="calendar schoolGrid">
   {[...cn].map(c=><small key={c}>{c}</small>)}
   {Array.from({length:size},(_,i)=>{
    const a=shift(first,i),all=tasks.filter(t=>t.date===a),finished=all.filter(t=>t.done).length
    const custom=occasions.find(v=>v.date===a)
    const event=custom?{tag:custom.title.slice(0,3),detail:custom.title,kind:'off'}:school?schoolDay(a):null
    const goal=goals.some(g=>g.date===a)
    const meta=all.length?finished+'/'+all.length:goal?'目标':''
    const label=[md(a),'星期'+cn[i%7],event?.detail,goal&&all.length?'目标':'',meta].filter(Boolean).join(' · ')
    return <button key={a} title={label} aria-label={label} aria-pressed={a===d}
     className={[a===d?'active':'',a<mon||a>last?'outside':'',a===today?'today':'',event?'schoolCell s-'+event.kind:''].join(' ')}
     onClick={()=>choose(a)}>
      <b>{Number(a.slice(8))}{goal&&all.length>0&&<i className="calendarFlag" aria-hidden="true"/>}</b>
      {event&&<span>{event.tag}</span>}
      {meta&&<small>{meta}</small>}
    </button>
   })}
  </div>
  {occasions.filter(v=>v.date>=mon&&v.date<=last).sort((a,b)=>a.date.localeCompare(b.date)).map(v=><button key={v.id} className="menuItem" onClick={()=>choose(v.date)}><b>{md(v.date)}</b>{v.title}</button>)}
  {(events.length>0||inYear)&&<section className="schoolInfo">
   <div className="between">
    <strong><GraduationCap/>南工程校历</strong>
    {inYear&&<a href={calendarURL} target="_blank" rel="noopener noreferrer">2026–2027 学年<ExternalLink/></a>}
   </div>
   {events.map(e=><div className={'schoolEvent s-'+e.kind} key={e.start}>
    <button onClick={()=>choose(e.start<mon?mon:e.start)}>
     <span>{e.start.slice(0,4)!==mon.slice(0,4)?e.start.slice(0,4)+' 年 ':''}{spanText(e)}</span>
     <b>{e.detail}</b>
    </button>
    {e.url!==calendarURL&&<a href={e.url} aria-label={e.detail+' · 学校通知'} target="_blank" rel="noopener noreferrer">通知<ExternalLink/></a>}
   </div>)}
   {!events.length&&<small>本月没有已录入的节假日安排</small>}
  </section>}
 </>
}
