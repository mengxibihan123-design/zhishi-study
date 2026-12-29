import React from 'react'
import {schoolDay} from './schoolDates'
import {cn,mid,min,day,pad,hm,md,portion,total,sleepMin,dur,clock} from './state'
import {Moon,Plus,ChartNoAxesCombined,Check,Sun,SunMoon,CloudCheck,CloudOff,Cloud,Settings2,ChevronLeft,ChevronRight,Clock3} from 'lucide-react'
export function Leaf({className=''}) {
 return <svg viewBox="0 0 52 50" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" className={'leaf '+className} aria-hidden="true">
 <path strokeWidth="2.1" d="M25.8 47C24.4 33 12 28 3 26q-1-6 3.8-9 0-5.8 6.4-7Q16 3 23.6 4l2.2 11L29 3q7 0 9.5 6 6 0 7 6.6Q50 18 49 24C39 28 26 33 25.8 47Z"/>
 <path strokeWidth="1.45" d="M4.6 20Q24 29 26 44M11 12q14 15 15 32M18 7q8 17 8 37M26 44q1-27 8-39M26 44q2-19 16-32M26 44Q31 26 48 19M26 42V14"/></svg>
}
function Fan({t}){
 return <g transform={t} fill="none" stroke="currentColor" strokeWidth="1"><path d="M0 24Q-2-29-58-34Q-64-47-51-53Q-52-68-35-70Q-24-87-7-84L0-56L8-83Q24-87 34-71Q49-69 49-58Q64-53 58-36Q7-27 0 0"/>
 {Array.from({length:31},(_,i)=>{let a=(i-15)*.062;return <path key={i} d={'M0 1 Q'+(18*Math.sin(a))+' -30 '+(71*Math.sin(a))+' '+(-80*Math.cos(a)+(Math.abs(i-15)<2?17:0))}/>})}</g>
}
export function Sprig(){
 return <svg className="sprig" viewBox="0 0 355 95" aria-hidden="true"><g fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M1 97Q99 70 235 99M91 96Q159 63 182 54M145 107Q251 75 361 68"/></g>
 <Fan t="translate(95 89) rotate(-52) scale(.63)"/><Fan t="translate(125 83) rotate(-20) scale(1.09)"/><Fan t="translate(171 58) rotate(37) scale(.93)"/><Fan t="translate(197 103) rotate(52) scale(.77)"/><Fan t="translate(299 76) rotate(6) scale(1.25)"/><Fan t="translate(339 88) rotate(67) scale(.67)"/></svg>
}
export function Arc({pct}){
 return <svg className="arc" viewBox="0 0 336 145" fill="none" aria-hidden="true">
 <path d="M12 142A156 146 0 0 1 324 142" stroke="currentColor" opacity=".32" strokeWidth="1.2"/>
 <path d="M12 142A156 146 0 0 1 324 142" stroke="currentColor" strokeWidth="2" pathLength="100" strokeDasharray={pct+' 100'} strokeLinecap="round"/>
 {Array.from({length:81},(_,i)=>{
 const a=i/80*Math.PI,r=i%10===0?15:i%5===0?10:5
 return <line key={i} x1={168-150*Math.cos(a)} y1={142-140*Math.sin(a)} x2={168-(150-r)*Math.cos(a)} y2={142-(140-r)*Math.sin(a)} strokeWidth={i%10===0?1.9:.95} opacity={i<=pct*.8?1:.42} stroke="currentColor"/>
 })}</svg>
}
export function Week({days,choose,selected,today,items,school=true,occasions=[]}){return <div className="week card">
 <button className="icon" aria-label="上一周" onClick={()=>choose(-7)}><ChevronLeft/></button>
 {days.map((d,i)=>{
   const custom=occasions.find(v=>v.date===d)
   const event=custom?{tag:custom.title.slice(0,2),detail:custom.title,kind:'off'}:school?schoolDay(d):null
   const label=event?md(d)+' · 星期'+cn[i]+' · '+event.detail:md(d)
   return <button className={'weekday '+(d===selected?'on ':'')+(d===today?'now ':'')+(event?'schoolWeek s-'+event.kind:'')} key={d} onClick={()=>choose(d)} aria-label={label} title={label} aria-pressed={d===selected}><span>{cn[i]}</span><b>{+d.slice(8)}{event&&<em>{event.tag}</em>}</b>{items.some(t=>t.date===d&&!t.done)&&<i/>}</button>
 })}
 <button className="icon" aria-label="下一周" onClick={()=>choose(7)}><ChevronRight/></button>
 </div>}
export function Theme({theme,setTheme}){
 return <div className="switch theme">{[[Sun,'day','日间'],[Moon,'night','夜读'],[SunMoon,'auto','自动']].map(([I,k,n])=><button type="button" key={k} className={theme===k?'active':''} onClick={()=>setTheme(k)} aria-label={n+'模式'} title={n+'模式'}><I size={18}/></button>)}</div>
}
export function TimeNum({ms}){
 const n=Math.floor(ms/min);return n<1&&ms>=1000?<><b>{Math.floor(ms/1000)}</b> 秒</>:<>{n>=60&&<><b>{Math.floor(n/60)}</b> 小时 </>}<b>{n%60}</b> 分</>
}
export function Bars({days,entries,sleep,tasks,today,selected,choose}){
 const vals=days.map(d=>({d,f:entries.reduce((s,x)=>s+portion(x,d),0)/min,p:tasks.filter(r=>r.date===d).reduce((s,x)=>s+x.mins,0),s:sleepMin(sleep.find(x=>x.date===d))}))
 const max=60*Math.max(4,Math.ceil(Math.max(...vals.flatMap(a=>[a.f,a.s,a.p]))/120)*2)
 return <div className="bars">
 {[0,1,2].map(n=><span className="bgrid" key={n} style={{bottom:n*50+'%'}}><small>{n?max/120*n+'h':0}</small></span>)}
 {vals.map(({d,s,f,p},i)=><button key={d} className={'bar '+(d===selected?'chosen':'')} title={md(d)+' · 专注 '+dur(f*min)+(p?' · 计划 '+dur(p*min):'')+(s?' · 睡眠 '+dur(s*min):'')} onClick={()=>choose(d)} aria-label={'查看'+md(d)} aria-pressed={d===selected}><i className="forecast" style={{height:p/max*100+'%'}}/><i className="actual" style={{height:f/max*100+'%',minHeight:f?'2px':0}}/>{s>0&&<em style={{bottom:s/max*100+'%'}}/>}<small>{d===today?'今':cn[i]}</small></button>)}
 </div>
}
export function Graph({data,d,select,today,now}){
 const x=t=>(t-mid(d))/day*1200;
 const parts=data.map(s=>{
 let a=Math.max(0,x(s.from)),b=Math.min(1200,x(s.from+s.ms)),midpoint=(a+b)/2,wide=Math.max(4,(b-a)/2);
 const h=Math.min(68,17+Math.sqrt(s.ms/min)*5);
 return {a,b,c:midpoint,w:wide,h,color:s.color,s}
 });
 const line=(p,ratio)=>{const a=p.c-p.w,b=p.c+p.w,h=74-p.h*ratio;
 return 'M'+a+' 74 C'+(a+p.w*.5)+' 74 '+(p.c-p.w*.56)+' '+h+' '+p.c+' '+h+' S'+(b-p.w*.5)+' 74 '+b+' 74'}
 return <div className="graph">
 <svg viewBox="0 0 1200 80" preserveAspectRatio="none" role="img" aria-label="全天时段分布">
 <defs>{parts.map((p,i)=><linearGradient key={i} id={'area'+i} x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stopColor={p.color} stopOpacity=".72"/><stop offset="100%" stopColor={p.color} stopOpacity=".13"/></linearGradient>)}</defs>
 {Array.from({length:25},(_,i)=><path key={i} d={'M'+50*i+' 74 v-'+(i%3===0?73:5)} stroke="currentColor" strokeOpacity={i%3===0?.12:.17}/>)}
 <path d="M0 74H1200" stroke="currentColor" opacity=".35"/>
 {parts.map((p,i)=><g key={i} onClick={()=>select(p.s)} style={{cursor:'pointer'}}>
 <title>{p.s.title+' · '+clock(p.s.from)+' · '+dur(p.s.ms)}</title><path d={line(p,1)+' Z'} fill={'url(#area'+i+')'}/>
 {Array.from({length:5},(_,j)=><path key={j} d={line(p,(j+1)/5)} fill="none" stroke={p.color} opacity={j===4?1:.24} strokeWidth={j===4?2:1} vectorEffect="non-scaling-stroke"/>)}
 <rect x={p.a} y="4" height="74" width={Math.max(4,p.b-p.a)} fill="transparent"/><rect x={p.a} y={72} width={Math.max(3,p.b-p.a)} height={4.5} rx={2} fill={p.color}/>
 </g>)}
 {today===d&&<g><path d={'M'+x(now)+' 8V77'} stroke="var(--hot)" strokeWidth="1.45" strokeDasharray="3,3"/><circle cx={x(now)} cy="7" r="3.3" fill="var(--hot)"/></g>}
 </svg>
 <div>{Array.from({length:9},(_,i)=><small key={i}>{pad(i*3)}:00</small>)}</div>
 </div>
}
