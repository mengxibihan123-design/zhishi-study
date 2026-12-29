import {MathBooks} from './MathBooks.jsx'
import {PosterButton} from './Poster'
import {mathBooks,bookReview} from './mathBooks.js'
import {dailyList,dailyCourses} from './daily.js'
import React,{useState} from 'react'
import {Plus,CalendarPlus,PenLine,ChevronLeft,ChevronRight,NotebookPen,Check,ChartNoAxesCombined,Trash2,BookOpen} from 'lucide-react'
import {key,gone,md,week,shift,dur,cn} from './state'
import {stages,syllabus,summarize,nextStep,weeklyBalance} from './studyData.js'

export function Study({rows,projects,entries,tasks,today,now,d,show,change,choose,weekly}){
 const courses=syllabus(rows,projects),books=mathBooks(rows)
 function schedule(course,c){
  show('task',{title:(c.stage===2?'复习 · ':'')+c.title,pid:course.project?.id||'free',date:today,clock:''})
 }
 if(weekly)courses[0].chapters.push(...bookReview(books))
 if(weekly)return <Report {...{courses,projects,entries,tasks,today,now,d,rows,show,schedule,choose}}/>
 return <Progress {...{courses,projects,show,change,schedule,books}}/>
}

function Progress({courses,projects,show,change,schedule,books}){
 const [legacy,setLegacy]=useState(false)
 const [track,setTrack]=useState('math'),[weak,setWeak]=useState(false),[edit,setEdit]=useState(null)
 const course=courses.find(t=>t.code===track)
 const {chapters,counts,project}=course
 const visible=weak?chapters.filter(c=>c.stage===2):chapters
 const total=chapters.length
 const pct=Math.round(counts[3]*100/total)
 const tint=project?.color||'#379785'
 function submit(e){
  e.preventDefault()
  const title=new FormData(e.currentTarget).get('title').trim()
  if(!title)return
  change([{...edit,title}],edit.id.startsWith('custom_')&&!chapters.some(c=>c.id===edit.id)?'已添加章节':'已更新章节',true)
  setEdit(null);setWeak(false)
 }
 return <div className="prep">
  <div className="tracks">{courses.map(t=><button key={t.code} aria-pressed={t.code===track} onClick={()=>{setTrack(t.code);setEdit(null);setWeak(false)}}>
    {t.name}<small>{t.code==='math'?'教材进度':t.counts[3]+' / '+t.chapters.length+' 已掌握'}</small></button>)}</div>
  {track==='math'&&<div className="between mathHead"><b>{legacy?'数学二 · 章节自评':'张宇考研数学 · 数二'}</b><button className="textbtn" onClick={()=>{setLegacy(!legacy);setEdit(null);setWeak(false)}}>{legacy?'教材进度':'章节自评'}<ChevronRight/></button></div>}
  {track==='math'&&!legacy?<MathBooks {...{books,course,change,schedule}}/>:<>
  <div className="prepSummary">
   <div className="between"><b>已掌握 {counts[3]} / {total} 章</b><strong>{pct}%</strong></div>
   <div className="chapterLine">{chapters.map(c=><i key={c.id} title={c.title+' · '+stages[c.stage]} className={'stage'+c.stage}/>)}</div>
   <div className="between"><small>学习中 {counts[1]} 章 · 未开始 {counts[0]} 章</small>
    <button className="textbtn" aria-pressed={weak} onClick={()=>setWeak(!weak)}>{weak?'查看全部':'需复习 '+counts[2]+' 章'}<ChevronRight/></button></div>
  </div>
  {visible.map(c=>edit?.id===c.id?<Editor key={c.id} {...{edit,setEdit,submit,change}} existing/>:
    <div key={c.id} className="chapter">
     <button className="unitName" onClick={()=>setEdit(c)} title="修改章节名称">{c.title}<PenLine/></button>
     <select className={'stage'+c.stage} aria-label={c.title+'掌握程度'} value={c.stage} onChange={e=>change([{...c,stage:Number(e.target.value)}],'已标为'+stages[e.target.value],true)}>
      {stages.map((s,i)=><option key={s} value={i}>{s}</option>)}
     </select>
     <button className="icon" title={'安排任务 · '+c.title} aria-label={'安排任务 · '+c.title} onClick={()=>schedule(course,c)}><CalendarPlus/></button>
    </div>)}
  {!visible.length&&<p>目前没有标为「需复习」的章节。</p>}
  {edit&&!chapters.some(c=>c.id===edit.id)?<Editor {...{edit,setEdit,submit,change}}/>:
  <button className="secondary full" onClick={()=>setEdit({type:'chapter',id:'custom_'+Date.now()+'_'+key(),track,stage:0,title:''})}><Plus/>添加章节</button>}
  <p>按自己的做题情况选择掌握程度。点章节名称可改名，点日历可把它加入学习清单。</p>
  </>}
  <div className="between chapterTools">
   <label><i className="dot" style={{background:tint}}/>关联科目<select aria-label="关联科目" value={project?.id||'free'} onChange={e=>change([{type:'courseLink',id:'link_'+track,track,pid:e.target.value}],'已更新新任务的科目',true)}>
     <option value="free">未分类</option>{projects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
   <button className="textbtn" onClick={()=>show('weekly')}><ChartNoAxesCombined/>每周复盘</button>
  </div>
 </div>
}
function Editor({edit,setEdit,submit,change,existing}){
 return <form className="chapterEdit" onSubmit={submit}>
  <input autoFocus name="title" defaultValue={edit.title} placeholder="章节名称" aria-label="章节名称" maxLength={54} pattern=".*[^ 　].*" required/>
  {existing&&edit.id.startsWith('custom_')&&<button type="button" className="icon danger" aria-label="删除章节" onClick={()=>{change([gone(edit.id)],'已移除章节，原有任务保留',true);setEdit(null)}}><Trash2/></button>}
  <button type="button" className="textbtn" onClick={()=>setEdit(null)}>取消</button>
  <button type="submit" className="primary" aria-label="保存章节"><Check/></button>
 </form>
}

function Report({courses,projects,entries,tasks,today,now,d,rows,show,schedule,choose}){
 const [anchor,set]=useState(d>today?today:d)
 const days=week(anchor),current=days.includes(today)
 const r=summarize(anchor,now,entries,dailyList(rows,days).checklist,projects)
 if(!r)return <button className="secondary full" onClick={()=>set(today)}>回到本周</button>
 const step=nextStep(courses,r,current)
 const balance=weeklyBalance(dailyCourses(rows,current?today:days[6]),r)
 const saved=rows.find(n=>n.type==='note'&&n.id==='weekly_'+days[0])
 const completion=r.count?r.done+' / '+r.count:'暂无任务'
 function note(){
  const body=['每周复盘 · '+r.period,'专注 '+dur(r.sum)+' · 学习 '+r.active+' 天 · 任务完成 '+completion,r.comparison,r.headline,balance?.text||'',
    ...r.subjects.map(p=>p.name+'　'+dur(p.ms)),'','下一步',step.text,'','这周真正学会了什么？','','下周最想解决的问题是？',''].join('\n')
  show('note',saved||{id:'weekly_'+days[0],date:current?today:days[6],body,review:false,weeklyDraft:true})
 }
 return <div className="prep">
  <div className="between weekPick">
   <button className="icon" aria-label="上一周" onClick={()=>set(shift(anchor,-7))}><ChevronLeft/></button>
   <button onClick={()=>set(today)}><b>{md(days[0])} — {md(days[6])}</b><small>{current?'本周':'回本周'}</small></button>
   <button className="icon" aria-label="下一周" disabled={current} onClick={()=>set(shift(anchor,7))}><ChevronRight/></button>
  </div>
  <div className="reportTop">
   <small>{current?'本周至今':'当周'}专注</small><strong>{dur(r.sum)}</strong>
   <span>{r.comparison}</span>
   <div className="reportBars">{r.daily.map((ms,i)=><button key={i} title={md(days[i])+' · '+dur(ms)} aria-label={md(days[i])+' · '+dur(ms)} onClick={()=>choose(days[i])}>
    <i style={{height:Math.max(3,ms/Math.max(1,...r.daily)*70)+'px',opacity:ms?1:.2}}/><small>{cn[i]}</small>
   </button>)}</div>
  </div>
  <div className="reviewStats"><span>学习 <b>{r.active} 天</b></span><span>{current?'截至今日完成':'当周完成'} <b>{completion}</b></span></div>
  <p>{r.headline}</p>
  {r.subjects.map(p=><div className="courseTime" key={p.pid}><span>{p.name}</span><div><i style={{width:p.ms/r.sum*100+'%',background:p.color}}/></div><b>{dur(p.ms)}</b></div>)}
  {balance&&<div className="balance25"><b>每日科目回顾</b><p>{balance.text}</p>
   {current&&balance.low.length>0&&<button className="textbtn" onClick={()=>show('task',{pid:balance.low[0].pid,date:today,clock:'',title:balance.low[0].name+' · 复习'})}><CalendarPlus/>安排一次复习</button>}</div>}
  <section className="step">
   <b>下一步</b><p>{step.text}</p>
   {step.c?<button className="secondary" onClick={()=>schedule(step.course,step.c)}><CalendarPlus/>安排复习</button>:
    step.task?<button className="secondary" onClick={()=>show('task',step.task)}>查看任务</button>:
    !r.sum?<button className="secondary" onClick={()=>show('log',{date:current?today:days[6]})}>补记专注</button>:null}
  </section>
  <PosterButton key={days[0]} report={r}/>
  <small className="reportFoot">按北京时间统计，和上周同一时段比较。完成数按任务计划日期计入，仅统计到当天，未使用的示例不计入。{saved?' 手记已保存，后续统计变化不会覆盖原文。':''}</small>
  <div className="between reportBtns"><button className="textbtn" onClick={()=>show('progress')}><BookOpen/>考研进度</button>
   <button className="primary" onClick={note}><NotebookPen/>{saved?'查看复盘手记':'写入手记草稿'}</button></div>
 </div>
}
