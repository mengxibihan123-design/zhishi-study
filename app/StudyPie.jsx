import React,{useState} from 'react'
import {CalendarRange,ChevronLeft,ChevronRight,ChartPie,ChevronDown} from 'lucide-react'
import {bounds,moveRange,distribution,percent,sectors} from './pie.js'
import {dateOf,md,clock,dur,mid} from './state.js'
import {countText} from './timing.js'
const unitNames={day:'日',week:'周',month:'月',custom:'自定义'}
const compact=ms=>ms<1000?'不足1秒':ms>=360000000?Math.floor(ms/3600000)+'小时':dur(ms).replace('分钟','分')
const short=s=>[...s].length>5?[...s].slice(0,4).join('')+'…':s
const periodText=([a,b])=>a===b?a:a+' 至 '+(a.slice(0,4)===b.slice(0,4)?b.slice(5):b)

export function SubjectPie({subjects,selected='',onSelect}){
 const parts=sectors(subjects)
 const sum=parts.reduce((s,p)=>s+p.ms,0)
 if(!sum)return null
 const select=id=>onSelect?.(selected===id?'':id)
 return <div className="subjectPie">
  <svg viewBox="-227 -144 454 288" role="img" aria-label="各科实际学习时长占比，详细数值见下方">
   {parts.map(p=><path key={p.pid} d={p.path} fill={p.fill} opacity={!selected||p.pid===selected?1:.4} onClick={()=>select(p.pid)}>
    <title>{p.name} · {dur(p.ms)} · {percent(p.ms,sum)}</title></path>)}
   {parts.map(p=><g key={p.pid} pointerEvents="none">
    {p.inline&&<text x={p.x} y={p.y+5} className="sliceTitle" textAnchor="middle">{p.name}</text>}
    {p.labelY!==undefined&&<g opacity={!selected||p.pid===selected?1:.52}>
     <polyline points={[[p.ax,p.ay],[p.bx,p.by],[p.side*123,p.labelY],[p.side*134,p.labelY]].join(' ')} fill="none" stroke="currentColor" strokeWidth="1.25"/>
     <text x={p.side*138} textAnchor={p.side>0?'start':'end'} y={p.labelY+(p.inline?5:15)}>{compact(p.ms)}</text>
     {!p.inline&&<text className="pieOutside" x={p.side*138} textAnchor={p.side>0?'start':'end'} y={p.labelY-4}>{short(p.name)}</text>}
    </g>}
   </g>)}
  </svg>
  <div className="sliceLegend">
   {parts.map(p=>{
    const El=onSelect?'button':'div'
    return <El key={p.pid} {...(onSelect?{'aria-pressed':selected===p.pid,onClick:()=>select(p.pid)}:{})}>
      <i style={{background:p.fill}}/><b>{p.name}</b><span>{percent(p.ms,sum)}</span><small>{dur(p.ms)}</small>
    </El>
   })}
  </div>
 </div>
}
export function StudyPie({today,now,d,entries,projects,choose,children,links}){
 const [unit,setUnit]=useState('week'),[anchor,setDate]=useState(null),[custom,setCustom]=useState(null)
 const [selected,pick]=useState(''),[records,expand]=useState(false)
 const current=anchor||(d>today?today:d)
 const span=unit==='custom'?custom:bounds(unit,current)
 const valid=span.every(x=>/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(mid(x))&&x>='1000-01-01')&&span[0]<=span[1]&&span[0]<=today&&(unit!=='custom'||span[1]<=today)
 const {sum,length,avg,subjects,records:list}=distribution(entries,projects,valid?span:[today,today],now)
 const shown=selected?list.filter(e=>e.pid===selected):list
 const active=subjects.find(p=>p.pid===selected)
 const [start,end]=span
 const clear=()=>{pick('');expand(false)}
 function switchUnit(k){
  if(k===unit)return
  if(k==='custom')setCustom([start,end>today?today:end])
  else if(unit==='custom'&&valid)setDate(end)
  setUnit(k);clear()
 }
 function move(n){
  const [a,b]=moveRange(unit,span,n)
  if(unit==='custom')setCustom([a,b>today?today:b])
  else setDate(b>today?today:b)
  clear()
 }
 function latest(){
  setDate(today);if(unit==='custom')setCustom([today,today]);clear()
 }
 return <div className="studyPie">
  <div className="pieHead"><b><ChartPie/>专注时长分布</b><div className="switch">
   {Object.entries(unitNames).map(([k,label])=><button key={k} className={k===unit?'active':''} aria-pressed={k===unit} onClick={()=>switchUnit(k)}>{label}</button>)}
  </div></div>
  {unit==='custom'&&<div className="customPeriod">{span.map((x,i)=><label key={i}>{i?'结束':'开始'}<input type="date" min="1000-01-01" max={today} aria-label={i?'结束日期':'开始日期'} value={x} onChange={e=>{setCustom(i?[start,e.target.value]:[e.target.value,end]);clear()}}/></label>)}</div>}
  {valid?<><div className="between pieDates">
    <button className="icon" aria-label="上一时段" disabled={start.slice(0,4)==='1000'||moveRange(unit,span,-1)[0]<'1000-01-01'} onClick={()=>move(-1)}><ChevronLeft/></button>
    <button onClick={latest}>{periodText(span)}{end<today&&<small>回到今天</small>}</button>
    <button className="icon" aria-label="下一时段" disabled={end>=today} onClick={()=>move(1)}><ChevronRight/></button>
  </div>
  <div className="pieTotals"><div><span>累计专注</span><strong>{countText(sum,true)}</strong></div><div><span>日均 · {length} 天</span><strong>{countText(avg,true)}</strong></div><div><span>专注时段</span><strong>{list.length} 段</strong></div></div>
  {sum>0?<><SubjectPie subjects={subjects} selected={selected} onSelect={id=>{pick(id);expand(!!id)}}/>
  <button className="recordToggle" aria-expanded={records} onClick={()=>expand(!records)}>{records?'收起':'查看'}{active?'「'+active.name+'」':''}专注记录 · {shown.length} 段<ChevronDown/></button>
  {records&&<div className="pieRecords">{shown.map(e=><button key={e.id} onClick={()=>choose(dateOf(e.from))}><small>{md(dateOf(e.from))} {clock(e.from)}</small><span>{e.title}</span><b>{countText(e.ms,true)}</b></button>)}</div>}
  </>:<div className="pieEmpty"><CalendarRange/>这段时间还没有学习记录</div>}
  {unit==='week'&&children(span[0])}
  </>:<p role="alert">请选择有效的起止日期，结束日期最晚为今天。</p>}
  {links(valid&&unit==='custom'?end:current)}
 </div>
}
