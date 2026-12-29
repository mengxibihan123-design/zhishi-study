"use client"
import React,{useEffect,useRef,useState,useMemo} from 'react'
import {CalendarDays,ChartNoAxesCombined,Check,Plus,ChevronDown,ChevronLeft,ChevronRight,Clock3,Settings2,BookOpen,SquarePen,Flag,PenLine,Sun,Moon,Play,Pause,RotateCcw,Maximize2,Minimize2,SlidersHorizontal,Headphones,Menu,CloudCheck,CloudOff,Cloud,CalendarClock,ListChecks,Timer,CalendarPlus,CheckCircle2,CircleCheck,Target,Ellipsis,ArrowDownWideNarrow,MapPin,CalendarRange,Square,Star,ClipboardList,X,BedDouble,NotebookPen,BookMarked,AudioLines,Hourglass,AlarmClock,Trash2,Settings,Coffee,Folder,Save,Undo2,Download,PanelLeft,Search,SkipForward,CalendarCheck2} from 'lucide-react'
import {StudyPie} from './StudyPie'
import {SceneryPicker,Gallery} from './Campus'
import {MonthPanel,MonthLink} from './MonthGoal'
import {monthId,completion,monthStatus} from './monthPlan'
import {countText,countUpSubjects,effectiveTask,focusChoice,plannedSpans,asCountUp,focusTarget,snap,makeTasks,recordedBlocks,startCourse,todayClock} from './timing.js'
import {dailyList,dailyRank,displayDates,isDaily,isRoutine,isWords,dailyMatch,dailyTime,subjectTime} from './daily.js'
import {SchoolCalendar} from './SchoolCalendar'
import Activity from './Activity'
import {UpdatePanel,useUpdates} from './Update'
import {Study} from './Study'
import {OfflinePanel,useOffline} from './OfflinePanel'
import {Backup} from './Backup'
import {Routines,CalendarPrefs} from './Planning'
import {pages,prefix} from './paths.js'
import {DatabaseBackup,Smartphone} from 'lucide-react'
import {Leaf,Arc,Sprig,Week,TimeNum,Theme,Graph,Bars} from './Art'
import {day,min,clock,md,idx,shift,week,cn,pad,dateOf,mid,key,total,elapsed,portion,hm,sleepMin,dur,base,useDesk,palette,gone} from './state'

function Btn({i:I,label,on,children,cls='',...props}){return <button type="button" className={cls||'icon'} aria-label={label} title={label} onClick={on} {...props}><I/>{children}</button>}
const dot=c=><i className="dot" style={{background:c}}/>
function Dialog({close,title,children,wide=false}){
 const ref=useRef(null)
 useEffect(()=>{const el=ref.current;el.showModal();document.body.style.overflow='hidden';return ()=>{el.close();document.body.style.overflow=''}},[])
 return <dialog ref={ref} className={wide?'wide':''} onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===ref.current)close()}}><div className="inside"><header><h2>{title}</h2><Btn label="关闭" i={X} on={close}/></header>{children}</div></dialog>
}
function Inputs({label,children}){return <label className="field"><span>{label}</span>{children}</label>}
function Form({children,submit,text='保存',onDelete,left}){return <form onSubmit={e=>{e.preventDefault();submit(Object.fromEntries(new FormData(e.currentTarget)))}}>{children}
 <div className="actions">{onDelete&&<Btn label="删除" i={Trash2} on={onDelete} cls="danger textbtn">删除</Btn>}{left}<button type="submit" className="primary">{text}</button></div></form>}

const nav=[[CircleCheck,'今日学习','home'],[CalendarDays,'日历计划','calendar'],[Flag,'长期目标','goals'],[BookMarked,'考研进度','progress'],[ChartNoAxesCombined,'学习统计','stats'],[BookOpen,'我的手记','journal']]
export default function Desk({uid,offlineShell=false,signOut=''}){
 const desk=useDesk(uid)
 if(desk.status==='已退出')return <div className="offlineMissing"><h2>当前登录已结束</h2><button className="primary" onClick={()=>location.reload()}>重新打开</button></div>
 if(!desk.rows)return <div className="splash"><Leaf/>知时</div>
 return <Workspace {...desk} uid={uid} offlineShell={offlineShell} signOut={signOut}/>
}

function Workspace({rows,status,save,sync,restore,uid,offlineShell,signOut,lock}){
 const offline=useOffline(uid,offlineShell)
 const updates=useUpdates(offline)
 const offlineName=offline.portable?'本机存储':pages?'安装与离线':'同步与离线'
 const [campus,setCampus]=useState(()=>{try{return localStorage.getItem(prefix+'zs-scene')!=='classic'}catch{return true}})
 function scenery(value){setCampus(value);try{localStorage.setItem(prefix+'zs-scene',value?'campus':'classic')}catch{}}

 const [now,setNow]=useState(Date.now),today=dateOf(now),[d,date]=useState(today),[theme,setT]=useState(()=>{try{return localStorage.getItem(prefix+'zs-theme')||'day'}catch{return 'day'}})
 const [modal,M]=useState(null),[filter,F]=useState(''),[selected,S]=useState(''),[imm,I]=useState(false),[mode,U]=useState('focus'),[len,L]=useState(null),[toast,T]=useState(null),[view,V]=useState('auto'),[order,O]=useState('time'),[noteSearch,NS]=useState(''),[sound,A]=useState('off'),[mon,setMon]=useState(d.slice(0,7)+'-01'),[draftPid,DP]=useState('')
 const [once,setOnce]=useState(false),loadedAt=useRef(now)
 const timerRef=useRef(''),audioRef=useRef(null),lastDay=useRef(today),toastRef=useRef(null)
 const list=type=>rows.filter(r=>r.type===type)
 const calendarMonth=modal?.page==='calendar'?mon:null
 const {tasks:allTasks,ranks,isSubjectRow,checklist}=useMemo(()=>dailyList(rows,displayDates(d,today,calendarMonth)),[rows,d,today,calendarMonth])
 const upIds=countUpSubjects(rows)
 for(const t of allTasks)if(ranks.has(t.id)&&t.date===today)upIds.add(t.pid)
 const pref=list('pref')[0]||{...base,id:'pref'},projects=list('project'),tasks=allTasks.map(t=>effectiveTask(t,upIds)),sleep=list('sleep'),saved=list('session'),notes=list('note'),goals=list('goal'),savedTimer=list('timer')[0],timer=asCountUp(savedTimer,upIds,loadedAt.current)
 // Persist the converted timer once the initial cloud merge has finished.
 useEffect(()=>{
   if(timer!==savedTimer&&(!uid||status==='云端已同步'))save(timer)
 },[savedTimer,status,timer?.target])
 const updater=<UpdatePanel {...{updates,offline,timer,status,uid}}/>
 const live=recordedBlocks(timer,now).map(b=>({...b,live:true}))
 const entries=live.length?[...saved.filter(e=>!live.some(b=>b.id===e.id)),...live]:saved
 const days=week(d),byId=id=>rows.find(r=>r.id===id)||allTasks.find(t=>t.id===id),project=id=>projects.find(p=>p.id===id)||{name:'自由专注',color:'#599787'}
 const dated=tasks.filter(t=>t.date===d),visible=dated.filter(t=>!filter||t.pid===filter)
 const sorted=[...visible].sort((a,b)=>a.done-b.done||dailyRank(ranks,a)-dailyRank(ranks,b)||b.priority-a.priority||Number(!!b.once)-Number(!!a.once)||(a.once&&b.once?b.order-a.order:0)||(order==='time'?(a.clock||'99').localeCompare(b.clock||'99'):order==='long'?b.mins-a.mins:0)||a.order-b.order)
 const subject=upIds.has(filter)?{id:'',pid:filter,title:project(filter).name,mins:0}:null
 const checkable=sorted.filter(t=>!isSubjectRow(t))
 const pendingMoves=checkable.filter(t=>!t.done&&!isRoutine(t))
 const choice=focusChoice(sorted,selected,subject)
 const timerTask=timer?.task?dailyMatch(tasks,timer.task,today):''
 const done=checkable.filter(t=>t.done).length,active=timer?tasks.find(t=>t.id===timerTask):choice
 const fixedUp=timer?!timer.rest&&upIds.has(timer.pid):!!choice&&choice.mins===0
 const review=notes.find(x=>x.date===d&&x.review),nap=sleep.find(x=>x.date===d),thisWeek=days.includes(today)
 const stats=entries.map(e=>({...e,ms:portion(e,d),from:Math.max(e.from,mid(d)),color:project(e.pid).color})).filter(s=>s.ms>0&&(!filter||s.pid===filter)).sort((a,b)=>a.from-b.from)
 const plan=plannedSpans(visible,d,project)
 const isPlan=plan.length>0&&(view==='plan'||view==='auto'&&!fixedUp&&!stats.length),graph=isPlan?plan:stats
 const preciseGraph=!isPlan&&(fixedUp||graph.some(s=>s.live||upIds.has(s.pid)))
 const wkMs=days.reduce((a,b)=>a+entries.reduce((s,e)=>s+portion(e,b),0),0),dark=theme==='night'||theme==='auto'&&(hm(clock(now))>=1080||hm(clock(now))<390)
 const remain=Math.round((mid(pref.exam)-mid(today))/day)
 const rest=timer?timer.rest:mode==='break',target=timer?timer.target:rest?(len??pref.rest)*min:focusTarget(choice,upIds,mode==='up'?0:len??pref.minute)
 const used=elapsed(timer,now),cumulative=fixedUp&&!rest&&!target
 const subjectSelected=isSubjectRow(active)
 const shown=cumulative?subjectTime(today,timer?.pid??active?.pid,timer?.task??active?.id,entries,tasks):used
 const count=countText(target?target-used:shown,!target),progress=target?Math.max(0,100-100*used/target):100*(shown%(60*min))/(60*min)
 const currentTitle=rest?'休息一下':timer?.title||active?.title||'自由专注'
 const close=()=>M(null),show=(page,item)=>{if(page==='calendar')setMon(d.slice(0,7)+'-01');if(page==='journal')NS('');if(page==='task'&&isDaily(item))page='daily';if(page==='task'){setOnce(!!item?.once);DP(item?.pid||filter||projects[0]?.id||'free')}M({page,item})}
 function themeSet(k){setT(k);try{localStorage.setItem(prefix+'zs-theme',k)}catch{}}
 function notify(msg,undo){clearTimeout(toastRef.current);T({msg,undo});toastRef.current=setTimeout(()=>T(null),undo?6000:3000)}
 function change(updates,msg,canUndo=false){
   const prev=canUndo?updates.map(p=>byId(p.id)||gone(p.id)):null;
   save(...updates);if(msg)notify(msg,prev?()=>{save(...prev);T(null)}:null)
 }
 function choose(k){date(typeof k==='string'?k:shift(d,k));S('');V('auto');close()}
 function home(){F('');choose(today);window.scrollTo({top:0,behavior:'smooth'})}
 function navTo(n){if(n==='home')home();else show(n)}
 function select(t){if(timer&&t?.id!==timerTask){show('switchTask',{to:t,timerKey:timer.key});return}S(t?.id||'free');V('auto');if(!timer&&mode==='break'){U('focus');L(null)}close()}
 function addTask(){show('task')}
 function note(){show('note',review||{date:d,review:true})}
 function finish(t){if(isSubjectRow(t))return;const original=isWords(t)?t:byId(t.id)||t;change([{...original,done:!t.done}],t.done?'已恢复任务':'已完成「'+t.title+'」',true);if(active?.id===t.id&&!t.done)S('')}
 function remove(item){if(timer&&(item.id===timer.task||item.id===timer.pid)){notify('请先结束正在进行的计时');return}change([gone(item.id)],'已删除',true);close()}
 function move(items,to){
  if(items.some(t=>t.id===timer?.task)){notify('请先结束正在进行的计时');return}
  change(items.map(t=>({...byId(t.id),date:to})),'已移至 '+md(to),true);S('');close()
 }
 function audio(){
   try{const a=audioRef.current??=new (window.AudioContext||window.webkitAudioContext)();if(a.state==='suspended')a.resume().catch(()=>{});return a}catch{return null}
 }
 function ping(){
  if(!pref.water)return
  const a=audio();if(!a)return;
  const g=a.createGain(),o=a.createOscillator();o.frequency.value=720;g.gain.setValueAtTime(.0001,a.currentTime);g.gain.exponentialRampToValueAtTime(.12,a.currentTime+.03);g.gain.exponentialRampToValueAtTime(.0001,a.currentTime+1.15);o.connect(g);g.connect(a.destination);o.start();o.stop(a.currentTime+1.2)
 }
 useEffect(()=>{
  if(sound==='off')return
  const a=audio();if(!a){A('off');notify('本机暂不支持环境音');return}
  const bf=a.createBuffer(1,a.sampleRate*6,a.sampleRate),arr=bf.getChannelData(0);let last=0;
  for(let i=0;i<arr.length;i++){let k=Math.random()*2-1;last=last*.984+k*.13;arr[i]=sound==='rain'?k:last}
  const s=a.createBufferSource(),g=a.createGain(),f=a.createBiquadFilter();f.type='lowpass';f.frequency.value=sound==='rain'?3400:750;g.gain.value=sound==='rain'?.105:.135;s.buffer=bf;s.loop=true;s.connect(f);f.connect(g);g.connect(a.destination);s.start();
  return ()=>{s.stop();g.disconnect()}
 },[sound])
 function start(){
   audio();const n=Date.now();setNow(n);
   if(timer){if(!timer.rest)V('focus');if(timer.start){save({...timer,start:0,blocks:snap(timer,n)})}else save({...timer,start:n});return}
   if(d!==today&&!rest){show('different',active);return}
   launch(active,n)
 }
 const courses=tasks.filter(t=>t.date===today&&ranks.has(t.id)).sort((a,b)=>ranks.get(a.id)-ranks.get(b.id))
 function quickStudy(course,confirmed=false){
   const n=Date.now(),current=courses.find(t=>t.id===course.id)
   if(!current||dateOf(n)!==today){setNow(n);close();notify('日期已变，请重新选择科目');return}
   if(timer&&timerTask===current.id){close();start();return}
   if(timer&&!confirmed){show('quickSwitch',{to:current,timerKey:timer.key});return}
   audio();setNow(n);date(today);if(filter!==current.pid)F('')
   S(current.id);V('focus');U('focus');L(null)
   save(...startCourse(current,n,timer))
   close()
 }
 function launch(t,n){
    if(!rest)V('focus')
    if(isDaily(t))t=byId(dailyMatch(tasks,t.id,today))||t
    save({id:'timer',key:key(),type:'timer',title:rest?'休息一下':t?.title||'自由专注',task:rest?'':t?.id||'',pid:rest?'free':t?.pid||'free',start:n,blocks:[],target,rest});close();
 }
 function end(t,auto=false,switching=false){
   if(!t||timerRef.current===t.key)return;timerRef.current=t.key;
   const stoppedAt=Date.now(),ms=total(snap(t,stoppedAt))
   const sess=recordedBlocks(t,stoppedAt)
   save(...sess,gone('timer'));A('off');I(false);U('focus');L(null);if(auto)ping();
   if(switching)return;
   if(t.task)t={...t,task:dailyMatch(tasks,t.task,today)}
   if(sess.length){V('focus');if(d!==today)date(today);if(!t.task&&upIds.has(t.pid)){F(t.pid);S('')}else{F('');S(t.task||'free')}}
   if(auto||ms>1000&&!t.rest){if(!modal||['stop','reset','sounds','pick'].includes(modal.page))show('finished',{...t,ms});else notify(t.rest?'休息结束':'本次专注已记录 '+dur(ms))}
   else {close();notify(t.rest?'休息已结束':'计时已结束')}
 }
 useEffect(()=>{
  const tick=()=>setNow(Date.now())
  const interval=setInterval(()=>{if(!document.hidden)tick()},timer?.start?400:10000)
  window.addEventListener('pageshow',tick);window.addEventListener('focus',tick)
  document.addEventListener('visibilitychange',tick);return ()=>{clearInterval(interval);window.removeEventListener('pageshow',tick);window.removeEventListener('focus',tick);document.removeEventListener('visibilitychange',tick)}
 },[timer?.start])
 useEffect(()=>{
   if(lastDay.current!==today&&!modal){if(d===lastDay.current){date(today);S('');V('auto')}lastDay.current=today}
   if(timer?.start&&target&&used>=target)end(timer,true)
   document.title=timer?count+' · '+currentTitle:'知时 · 自习室'
 },[now,timer?.key,timer?.start,modal?.page])
 useEffect(()=>{if(!timer?.start||!navigator.wakeLock)return;let lock,quit=false;const lockNow=async()=>{if(!document.hidden)try{const l=await navigator.wakeLock.request('screen');if(quit)l.release();else lock=l}catch{}};lockNow();document.addEventListener('visibilitychange',lockNow);return ()=>{quit=true;lock?.release();document.removeEventListener('visibilitychange',lockNow)}},[timer?.start])
 useEffect(()=>{
  function keys(e){if(modal||e.ctrlKey||e.altKey||e.metaKey||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;
   if(e.key==='Escape')I(false);if(e.key==='n'&&!imm)addTask();if(e.code==='Space'&&e.target===document.body){e.preventDefault();start()}}
  window.addEventListener('keydown',keys);return ()=>window.removeEventListener('keydown',keys)
 })
 const [hiddenTools,hideTools]=useState(false)
 const fullRequested=useRef(false)
 function enterRoom(){
  I(true)
  if(document.fullscreenEnabled&&!document.fullscreenElement){
   fullRequested.current=true
   document.documentElement.requestFullscreen().catch(()=>{fullRequested.current=false})
  }
 }
 useEffect(()=>{
  function onFull(){if(!document.fullscreenElement&&fullRequested.current){fullRequested.current=false;I(false)}}
  document.addEventListener('fullscreenchange',onFull)
  if(!imm&&fullRequested.current){
   fullRequested.current=false
   if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})
  }
  return ()=>document.removeEventListener('fullscreenchange',onFull)
 },[imm])
 useEffect(()=>{
  hideTools(false)
  if(!imm||!timer?.start||modal?.page)return
  let timeout
  function reveal(){hideTools(false);clearTimeout(timeout);timeout=setTimeout(()=>hideTools(true),4200)}
  const events=['pointermove','pointerdown','keydown','focusin','touchstart']
  reveal()
  for(const name of events)window.addEventListener(name,reveal,{passive:true})
  return ()=>{clearTimeout(timeout);for(const name of events)window.removeEventListener(name,reveal)}
 },[imm,timer?.start,modal?.page])
 const timePanel=<div className="timer card">
  <div className="timerTop"><button className="timerTitle" onClick={()=>timer?show('stop'):show('duration')}><Timer/>{rest?'休息计时':subjectSelected?'今日累计':!target?'正计时':'专注计时'}{cumulative&&!subjectSelected&&<small className="dailyCaption">今日累计</small>}{!timer&&<ChevronDown/>}</button><div className="row">
   <Btn i={sound==='off'?Headphones:AudioLines} label="环境音" cls={'icon '+(sound!=='off'?'lit':'')} on={()=>show('sounds')}/>
   <Btn i={Maximize2} label="沉浸模式" on={enterRoom}/>
   <Btn i={SlidersHorizontal} label="计时设置" on={()=>timer?show('stop'):show('duration')}/>
  </div></div>
  <div className="dial"><Arc pct={progress}/>
   <button className={'count '+(count.length>5?'small':'')} onClick={()=>timer?start():show('duration')} aria-label={timer?'切换计时状态':fixedUp&&!rest?(subjectSelected?'今日累计说明':'正计时说明'):'设置时长'}>{count}</button>
   <button className="current" onClick={()=>timer?show('stop'):rest?show('duration'):show('pick')}><span>{currentTitle}</span>{!timer&&<ChevronDown size={16}/>}</button>
   <div className="controls">
    <Btn i={RotateCcw} label="重置计时" cls="round" on={()=>{if(timer)show('reset');else {L(null);U('focus');notify(fixedUp?'今日已保存的时长会保留':'已恢复默认时长')}}}/>
    <button className="go" onClick={start}>{timer?.start?<Pause/>:<Play/>}{timer?.start?'暂停':timer?'继续':rest?'开始休息':cumulative&&shown>=1000?'继续专注':'开始专注'}</button>
    <Btn i={timer?Square:Coffee} cls="round" label={timer?'结束并记录':rest?'返回专注':'短休息'} on={()=>{if(timer)show('stop');else{L(null);U(rest?'focus':'break')}}}/>
   </div>
  </div></div>
 const leftNav=<><button className="brand" onClick={home}><Leaf/><span>知时</span></button>
 <nav>{nav.map(([Icon,name,k])=><button key={k} className={!filter&&k==='home'?'here':''} onClick={()=>navTo(k)}><Icon/>{name}</button>)}</nav>
 <div className="projectHdr"><b>我的科目</b><Btn i={Plus} label="添加科目" on={()=>show('project')}/></div>
 <div className="projects">{projects.map(p=><button className={filter===p.id?'here':''} key={p.id} onClick={()=>{F(filter===p.id?'':p.id);S('');V('auto');if(!timer&&mode==='break'){U('focus');L(null)}close()}}>{dot(p.color)}<span>{p.name}</span><small>{dated.filter(t=>!isSubjectRow(t)&&t.pid===p.id&&!t.done).length||''}</small></button>)}</div>
 <footer><div className="row"><Theme theme={theme} setTheme={themeSet}/><Btn i={Settings} label="偏好设置" on={()=>show('settings')}/></div>
 {pages&&<button className="installEntry" onClick={()=>show('offline')}><Smartphone/>安装与离线</button>}
 <button className="sync" title={offlineName} onClick={()=>show('offline')}>{status==='云端已同步'?<CloudCheck/>:status.includes('待同步')?<CloudOff/>:<Cloud/>}{status}</button></footer></>
 const projectSelect=(pid,handler)=><select name="pid" key={pid} defaultValue={pid} onChange={handler}>{projects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}<option value="free">未分类</option></select>
 function statsPanel(){
   return <><StudyPie {...{today,now,d,entries,projects}} choose={day=>{F('');choose(day)}} links={anchor=>(<div className="activityLinks"><button className="weeklyEntry" onClick={()=>show('weekly',{anchor})}><NotebookPen/>每周复盘</button><button className="weeklyEntry" onClick={()=>show('month',{anchor})}><CalendarDays/>月度统计</button><button className="weeklyEntry" onClick={()=>show('year',{anchor})}><CalendarRange/>全年热力图</button></div>)}>{first=>{
    const span=week(first)
    const weekTasks=dailyList(rows,span).checklist.map(t=>effectiveTask(t,upIds)).filter(t=>span.includes(t.date)&&(!isRoutine(t)||t.date<=today))
    const activeDays=span.filter(day=>entries.some(e=>portion(e,day)>0)).length
    return <><div className="weeklyCaption"><b>周统计</b><small>学习 {activeDays} 天 · 任务完成 {weekTasks.filter(t=>t.done).length} / {weekTasks.length}</small></div>
    <div className="bigChart"><Bars days={span} tasks={weekTasks} {...{entries,sleep,today,selected:d,choose}}/></div><Legend/></>
   }}</StudyPie>
   <button className="secondary full" onClick={()=>show('log')}>补记专注</button></>
 }
 function Legend(){return <div className="legend"><span>专注</span><span>计划</span><span>睡眠</span></div>}
 const page=modal?.page,item=modal?.item,DD=(title,body,wide=false)=><Dialog key={page+(item?.id||'')} title={title} close={close} wide={wide}>{body}</Dialog>
 function popup(){
 const t=item||{},editing=!!t.id&&!t.weeklyDraft&&!t.monthlyDraft
 switch(page){
 case 'menu':return DD('学习桌面',<div className="side navMobile">{leftNav}</div>)
 case 'pick':return DD('选择专注任务',<><button className="menuItem" onClick={()=>select(null)}><Timer/>自由专注</button>{sorted.filter(t=>!t.once).map(t=><button className="menuItem" key={t.id} onClick={()=>select(t)}>{dot(project(t.pid).color)}<span>{t.title}</span>{active?.id===t.id&&<Check/>}</button>)}<button className="textbtn" onClick={addTask}><Plus/>添加任务</button></>)
 case 'different':return DD('在今天专注？',<><p>当前查看的是 {md(d)}，本次专注会按实际时间记在今天。任务日期保持不变。</p><button className="primary full" onClick={()=>{date(today);launch(t,Date.now())}}>开始专注</button></>)
 case 'sort':return DD('清单顺序',<>{[['time','按计划时间'],['long','按预计时长'],['added','按添加顺序']].map(([key,title])=><button key={key} className="menuItem" onClick={()=>{O(key);close()}}>{title}{key===order&&<Check/>}</button>)}<p>置顶的任务优先显示，已完成的任务自动排在最后。</p></>)
 case 'daily':return DD(t.title+' · 每日任务',<>
  <p>{md(t.date)} · {project(t.pid).name}</p>
  <div className="dailyTotal"><Timer/>当天累计 <b>{countText(focusTime(t),true)}</b></div>
  <p>每天自动出现在清单里。该科目的专项练习也计入当天累计。</p>
  <button className="primary full" onClick={()=>{F('');date(t.date);select(t)}}>选中科目</button>
 </>)
 case 'task':return DD(editing?'编辑任务':'添加任务',<Form text={editing?'保存修改':'添加任务'} submit={fd=>{
   const title=fd.title.trim();if(!title)return notify('请填写任务名称')
   const series=makeTasks(t,fd,once,upIds),v=series[0]
   change(series,editing?'任务已更新':series.length>1?'已排好 '+series.length+' 次任务':'已添加「'+title+'」',true)
   if(filter&&v.pid!==filter)F('')
   if(v.once&&v.date===d){close();if(!editing)requestAnimationFrame(()=>document.querySelector('.taskList')?.scrollTo({top:0}))}
   else{choose(v.date);if(!v.once){S(v.id);if(!timer&&mode==='break'){U('focus');L(null)}}}
 }} onDelete={editing?()=>remove(t):null} left={editing?<button type="button" className="textbtn" onClick={()=>move([t],shift(t.date,1))}>移到次日</button>:null}>
 {!editing&&<div className="switch chooseMode taskKind">{[false,true].map(value=><button key={String(value)} type="button" aria-pressed={once===value} className={once===value?'active':''} onClick={()=>{setOnce(value);DP(value?filter||'free':t.pid||filter||projects[0]?.id||'free')}}>{value?'一次性任务':'学习任务'}</button>)}</div>}
 <Inputs label="任务名称"><input autoFocus={!editing} placeholder={once?'例如，打印作业图表':'准备学什么？'} required maxLength={70} name="title" defaultValue={t.title}/></Inputs>
 <div className="fields"><Inputs label="科目">{projectSelect(draftPid,e=>DP(e.target.value))}</Inputs><Inputs label="日期"><input type="date" name="date" required defaultValue={t.date||d}/></Inputs></div>
 {once?<p className="taskHint"><CircleCheck/>勾选即可划掉，不计时，也不会重复。</p>:upIds.has(draftPid)?<p className="taskHint"><Timer/>{!isSubjectRow(t)&&'正计时，'}按实际学习时长记录。</p>:
 <div className="fields"><Inputs label="预计时长（分钟）"><input name="mins" type="number" defaultValue={t.mins||45} min="1" max="720" required/></Inputs><Inputs label="开始时间（可选）"><input type="time" name="clock" defaultValue={t.clock??'09:00'}/></Inputs></div>}
 {!editing&&!once&&<Inputs label="重复安排"><select name="repeat"><option value="only">仅这一天</option><option value="daily">连续 7 天，含当天</option><option value="weekly">每周这一天，共 4 次</option></select></Inputs>}
 <label className="check"><input type="checkbox" name="priority"  defaultChecked={t.priority}/>置顶为今日重点</label></Form>)
 case 'move':return DD('安排未完成任务',<Form text="移动任务" submit={fd=>{const check=[...document.querySelectorAll('dialog [name=move]:checked')].map(e=>byId(e.value));if(!check.length)return notify('请选择要移动的任务');move(check,fd.to)}}>{pendingMoves.map(a=><label key={a.id} className="check"><input type="checkbox" defaultChecked name="move" value={a.id}/>{a.title}</label>)}<Inputs label="移动到"><input name="to" type="date" defaultValue={shift(d,1)} required/></Inputs></Form>)
 case 'project':return DD(editing?'编辑科目':'添加科目',<Form submit={fd=>{if(!fd.name.trim())return notify('请填写科目');change([{id:t.id||key(),type:'project',name:fd.name.trim(),color:fd.color}],'已保存科目');close()}} onDelete={editing?()=>{if(tasks.some(a=>a.pid===t.id)||entries.some(e=>e.pid===t.id)||rows.some(r=>r.type==='routine'&&r.pids.includes(t.id)))return notify('请保留有任务或学习记录的科目');F('');remove(t)}:null}>
 <Inputs label="科目名称"><input required name="name" maxLength={14} defaultValue={t.name} autoFocus/></Inputs>
 <div className="colors">{palette.map((c,i)=><label key={c} style={{background:c}}><input type="radio" name="color" value={c} defaultChecked={t.color===c||!editing&&projects.length%8===i}/><Check/></label>)}</div></Form>)
 case 'log':return DD(editing?'编辑专注记录':'补记专注',<Form onDelete={editing?()=>remove(t):null} submit={fd=>{
 const from=mid(fd.date)+hm(fd.clock)*min,ms=+fd.mins*min
 if(from+ms>Date.now()+1000)return notify('只能补记已经结束的时段')
 if(entries.some(a=>a.id!==t.id&&from<a.from+a.ms&&from+ms>a.from))return notify('与其他专注时段重叠了')
 if(!fd.title.trim())return notify('请填写专注内容')
 const same=t.title===fd.title.trim()&&t.pid===fd.pid;
 change([{type:'session',id:t.id||key(),from,ms,pid:fd.pid,title:fd.title.trim(),task:same?t.task:(tasks.find(x=>!x.once&&x.date===fd.date&&x.title===fd.title.trim()&&x.pid===fd.pid)?.id||'')}],'已保存专注记录',true);choose(fd.date);V('focus');F('')
 }}>
 <Inputs label="专注内容"><input required name="title" maxLength={70} placeholder="学习内容" defaultValue={t.title||active?.title}/></Inputs>
 <div className="fields"><Inputs label="科目">{projectSelect(t.pid||active?.pid||filter||'free')}</Inputs><Inputs label="日期"><input type="date" name="date" required max={today} defaultValue={editing?dateOf(t.from):t.date|| (d>=today?dateOf(now-25*min):d)}/></Inputs></div>
 <div className="fields"><Inputs label="开始时间"><input name="clock" type="time" required defaultValue={editing?clock(t.from):(t.date||d)>=today?clock(now-25*min):'09:00'}/></Inputs><Inputs label="时长（分钟）"><input type="number" name="mins" min={1} max={1440} required defaultValue={Math.max(1,Math.round((t.ms||25*min)/min))}/></Inputs></div></Form>)
 case 'sleep':return DD('记录睡眠',<Form submit={fd=>{if(fd.from===fd.to)return notify('起床和入睡时间不能相同');change([{type:'sleep',date:d,id:'sleep'+d,from:fd.from,to:fd.to}],'睡眠已记录',true);close()}} onDelete={nap?()=>remove(nap):null}>
 <p>按起床日期 {md(d)} 记录，跨夜会自动计算。</p><div className="fields"><Inputs label="入睡时间"><input name="from" type="time" defaultValue={nap?.from||'23:00'} required/></Inputs><Inputs label="起床时间"><input name="to" type="time" defaultValue={nap?.to||'07:00'} required/></Inputs></div></Form>)
 case 'duration':return DD(subjectSelected?'计时设置':fixedUp?'正计时':'专注计时',<Duration subject={subjectSelected} fixed={fixedUp} current={fixedUp&&!rest?'up':mode} target={target} pref={pref} set={(m,n)=>{U(fixedUp&&m==='up'?'focus':m);L(fixedUp&&m==='up'?null:n);close()}}/>)
 case 'sounds':return DD('环境音',<>{[['off','安静'],['rain','细雨 · 白噪声'],['wind','松风 · 棕噪声']].map(([k,v])=><button className="menuItem" key={k} onClick={()=>{audio();A(k)}}><Headphones/>{v}{k===sound&&<Check/>}</button>)}<p>环境音会在本次计时结束时关闭。</p></>)
 case 'stop':return DD(rest?'结束休息？':'结束这次专注？',<><p>{rest?'已休息 ':cumulative?'本次新增 ':'保存已专注的 '}{fixedUp?countText(used,true):dur(used)}{rest?'。':'，暂停时间不计入。'}</p>{cumulative&&<div className="dailyTotal"><Timer/>今日累计 <b>{count}</b></div>}<div className="actions"><button className="secondary" onClick={close}>返回计时</button><button className="primary" onClick={()=>end(timer)}>{rest?'结束休息':'结束并记录'}</button></div></>)
 case 'reset':return DD('重新计时？',<><p>本次已计时 {cumulative?countText(used,true):dur(used)}，重置会放弃这段记录。{cumulative?'今天已保存的时长会保留。':''}</p><div className="actions"><button className="secondary" onClick={close}>继续保留</button><button className="danger primary" onClick={()=>{save(gone('timer'));close();A('off')}}>放弃并重置</button></div></>)
 case 'finished':return DD(t.rest?'休息结束':upIds.has(t.pid)?'本次专注已记录':'专注已记录',<><div className="celebrate"><Leaf/><strong>{!t.rest&&upIds.has(t.pid)?countText(t.ms,true):dur(t.ms)}</strong><p>{t.rest?'准备好下一轮了吗？':t.title}</p></div>
 {!t.rest&&upIds.has(t.pid)&&<div className="dailyTotal"><Timer/>今日累计 <b>{countText(subjectTime(today,t.pid,t.task,entries,tasks),true)}</b></div>}
 {!t.rest&&byId(t.task)&&!isSubjectRow(byId(t.task))&&!byId(t.task).done&&<button className="primary full" onClick={()=>{finish(byId(t.task));close()}}>标记任务完成</button>}
 <div className="actions"><button className="secondary" onClick={close}>回到清单</button><button className="primary" onClick={()=>{const isRest=!t.rest,n=Date.now();audio();if(!isRest){V('focus');date(today)}save({type:'timer',id:'timer',key:key(),title:isRest?'休息一下':active?.title||'自由专注',task:isRest?'':active?.id||'',pid:isRest?'free':active?.pid||'free',start:n,blocks:[],target:isRest?pref.rest*min:focusTarget(active,upIds,pref.minute),rest:isRest});close()}}>{t.rest?'开始专注':'休息 '+pref.rest+' 分钟'}</button></div></>)
 case 'progress':
 case 'weekly':return DD(page==='weekly'?'每周复盘':'考研进度',<Study {...{rows,projects,entries,tasks,today,now,d:t.anchor||d,show,change,choose}} weekly={page==='weekly'}/>,true)
 case 'year':
 case 'month':return DD('学习热力图',<Activity {...{d:t.anchor||d,today,now,entries,projects,show}} choose={(x,f)=>{F(f);choose(x)}} rows={rows} monthly={page==='month'}/>,true)
 case 'stats':return DD('学习统计',statsPanel(),true)
 case 'monthGoal':return DD('月度大目标',<MonthPanel initial={t.month||today.slice(0,7)} {...{rows,today,show,change,notify}}/>,true)
 case 'calendar':{return DD('日历计划',<>
 <div className="between"><Btn label="上月" i={ChevronLeft} on={()=>setMon(shift(mon,-1).slice(0,7)+'-01')}/><b>{mon.slice(0,4)} 年 {+mon.slice(5,7)} 月</b><Btn label="下月" i={ChevronRight} on={()=>setMon(shift(mon,32).slice(0,7)+'-01')}/></div>
 <MonthLink rows={rows} month={mon.slice(0,7)} show={show}/>
 <SchoolCalendar {...{mon,d,today,tasks:checklist,goals,school:pref.school!==false,occasions:list('occasion')}} choose={a=>{F('');choose(a)}}/>
 <div className="between"><button className="textbtn" onClick={()=>show('school')}><Settings2/>校历设置</button><button className="secondary" onClick={home}>回到今天</button></div></>,true)}
 case 'goals':return DD('长期目标',<><MonthLink rows={rows} month={today.slice(0,7)} show={show}/><button className="feature" onClick={()=>show('exam')}><Flag/>{pref.label}<b>{pref.exam}</b><PenLine/></button>
 {goals.sort((a,b)=>a.done-b.done||a.date.localeCompare(b.date)).map(g=><div key={g.id} className="menuItem"><button className={'box '+(g.done?'done':'')} onClick={()=>save({...g,done:!g.done})} aria-label="切换目标完成状态">{g.done&&<Check/>}</button><button className="grow" onClick={()=>show('goal',g)}>{g.title}<small>{g.done?'已完成':g.date+' · '+(g.date>=today?'剩余 '+Math.round((mid(g.date)-mid(today))/day)+' 天':'已到期')}</small></button><Btn i={PenLine} label="编辑目标" on={()=>show('goal',g)}/></div>)}
 <button className="primary full" onClick={()=>show('goal')}><Plus/>添加阶段目标</button></>)
 case 'goal':return DD(editing?'编辑目标':'阶段目标',<Form onDelete={editing?()=>remove(t):null} submit={fd=>{if(!fd.title.trim())return notify('请填入目标');save({id:t.id||key(),type:'goal',title:fd.title.trim(),date:fd.date,start:t.start||today,done:t.done||false});show('goals')}}>
 <Inputs label="目标"><input required name="title" defaultValue={t.title} placeholder="例如，完成数学二第一轮复习" maxLength={60}/></Inputs><Inputs label="截止日期"><input required name="date" type="date" defaultValue={t.date||shift(today,30)}/></Inputs></Form>)
 case 'journal':return DD('我的手记',<>
 <div className="between"><button className="textbtn" onClick={note}><BookMarked/>{d===today?'今日':md(d)}回顾</button><button className="primary" onClick={()=>show('note',{date:d})}><Plus/>随手记</button></div>
 <input className="query" type="search" placeholder="查找手记或日期" value={noteSearch} onChange={e=>NS(e.target.value)}/>
 {notes.length===0&&<p>记下今天的一个收获，或留个问题给明天。</p>}
 {notes.filter(n=>(n.body+n.date).includes(noteSearch)).sort((a,b)=>b.date.localeCompare(a.date)).map(n=><button key={n.id} className="note" onClick={()=>show('note',n)}><small>{n.date} · {n.id.startsWith('monthly_')?'月度复盘':n.id.startsWith('weekly_')?'每周复盘':n.review?'学习回顾':'随手记'}</small><span>{n.body}</span></button>)}</>)
 case 'note':return DD(t.id?.startsWith('monthly_')?'月度复盘 · 手记':t.id?.startsWith('weekly_')?'每周复盘 · 手记':md(t.date)+(t.review?' · 学习回顾':' · 随手记'),<Form onDelete={editing?()=>remove(t):null} submit={fd=>{if(!fd.body.trim())return notify('写点内容再保存吧');save({id:t.id||(t.review?'review'+t.date:key()),type:'note',date:t.date,body:fd.body.trim(),review:!!t.review});close();notify('已存入我的手记')}}>
 {t.review&&<p>已完成 {checklist.filter(a=>a.date===t.date&&a.done).length} 项任务 · 专注 {dur(entries.reduce((s,e)=>s+portion(e,t.date),0))}</p>}
 <textarea name="body" maxLength={20000} rows={8} required autoFocus placeholder={t.review?'今天弄懂了什么？\n\n还有什么疑问？\n\n明天先做哪一件？':'记下此刻的想法…'} defaultValue={t.body}/></Form>)
 case 'exam':return DD('设置倒计时',<Form submit={fd=>{if(!fd.label.trim())return notify('请填写名称');save({...pref,exam:fd.exam,label:fd.label.trim()});close()}}>
 <Inputs label="名称"><input name="label" required defaultValue={pref.label} maxLength={18}/></Inputs><Inputs label="目标日期"><input type="date" name="exam" defaultValue={pref.exam} required/></Inputs>
 <p>默认日期仅供规划。请按实际考试安排调整。</p></Form>)
 case 'offline':return DD(offlineName,<>{updater}<OfflinePanel {...{offline,status,sync,uid}}/></>)
 case 'quickSwitch':{
   const valid=timer&&timer.key===t.timerKey&&courses.some(c=>c.id===t.to.id)
   return DD('切换到'+t.to.title+'？',<>
    <p>{!valid?'当前计时已变化，请重新选择科目。':rest?'结束休息并开始学习。':'保存「'+currentTitle+'」本次的 '+countText(used,true)+'，同时开始「'+t.to.title+'」。'}</p>
    {valid&&<div className="dailyTotal"><Timer/>{t.to.title}今日累计<b>{countText(focusTime(t.to),true)}</b></div>}
    <div className="actions"><button className="secondary" onClick={close}>返回</button>
    <button className="primary" disabled={!valid} onClick={()=>quickStudy(t.to,true)}>{rest?'结束休息并开始':'保存并开始'}</button></div>
   </>)
 }
 case 'switchTask':return DD('切换专注任务？',<>
 <p>{timer?.key===t.timerKey?(rest?'结束当前休息。':'将「'+currentTitle+'」的 '+(fixedUp?countText(total(snap(timer,now)),true):dur(total(snap(timer,now))))+' 记入专注，暂停时间不计入。'):'刚才的计时已经变化。'}</p>
 <p>接下来选择「{t.to?.title||'自由专注'}」，准备好后再开始。</p>
 <div className="actions"><button className="secondary" onClick={close}>返回</button>
 <button className="primary" disabled={!!timer&&timer.key!==t.timerKey} onClick={()=>{
  if(timer)end(timer,false,true)
  S(t.to?.id||'free');V('auto');close();notify('已切换到「'+(t.to?.title||'自由专注')+'」')
 }}>{timer&&!rest?'记录并切换':'切换任务'}</button></div></>)
 case 'logout':return DD('退出登录',<>
  <p>退出会关闭本账号的离线入口，清除此浏览器中该账号的本机副本。已同步的云端记录会保留。</p>
  {timer?<p>请先结束计时，待同步后退出。</p>:status!=='云端已同步'&&<p>请联网并等待同步完成，避免丢失记录。</p>}
  <div className="actions"><button className="secondary" onClick={close}>返回</button>
  <button className="primary" disabled={!signOut||!!timer||status!=='云端已同步'} onClick={()=>{
   try{
    if(!navigator.onLine||JSON.parse(localStorage.getItem('zhishi-v1:'+uid)||'{}').pending?.length){notify('请联网同步后再退出');return}
    if(localStorage.getItem('zs-trusted')===uid)localStorage.removeItem('zs-trusted')
    localStorage.removeItem('zhishi-v1:'+uid)
    lock()
    window.location.replace(signOut)
   }catch{notify('未能清除本机记录，请检查浏览器存储权限')}
  }}>退出并清除本机副本</button></div>
 </>)
 case 'campus':return DD(campus?'南京大学':'经典自习室',<Gallery campus={campus} dark={dark} setTheme={themeSet}/>,true)
 case 'backup':return DD('备份与恢复',<Backup {...{uid,rows,timer,restore,notify,close}}/>)
 case 'routine':return DD('每日安排',<Routines {...{rows,today,change,notify,close,show,timer}}/>)
 case 'school':return DD('校历设置',<CalendarPrefs {...{pref,today,change,notify}} occasions={list('occasion')}/>)
 case 'settings':return DD('偏好设置',<>{updater}
 <section className="updatePanel">
   <div className="between"><b>{uid?'我的账号':'本机模式'}</b>
   {signOut&&<button className="secondary" onClick={()=>show('logout')}>退出登录</button>}</div>
   <p>{uid?'任务、手记和专注记录按账号分开保存。若使用共用设备，请在离开时退出登录。':'数据保存在此浏览器内。同一浏览器的其他使用者也能看到，请使用个人浏览器。'}</p>
 </section>
 <button className="menuItem" onClick={()=>show('routine')}><ListChecks/>每日安排<small>科目与单词量</small><ChevronRight/></button>
 <button className="menuItem" onClick={()=>show('backup')}><DatabaseBackup/>备份与恢复<ChevronRight/></button>
 <button className="menuItem" onClick={()=>show('school')}><CalendarDays/>校历设置<ChevronRight/></button>
 <SceneryPicker campus={campus} select={scenery} dark={dark}/>
 <div className="between"><b>日间 / 夜读 / 自动</b><Theme theme={theme} setTheme={themeSet}/></div>
 <p>自动模式在北京时间 18:00 至次日 06:30 使用夜读主题。</p>
 <button className="menuItem" onClick={()=>show('exam')}><Flag/>{pref.label}<small>{pref.exam}</small><PenLine/></button>
 <button className="menuItem" onClick={()=>show('offline')}>{pages?<Smartphone/>:<CloudCheck/>}{offlineName}<small>{offline.state==='ready'?'离线已就绪':status}</small><ChevronRight/></button>
 <button className="menuItem" onClick={()=>show('subjects')}><Folder/>管理科目<PenLine/></button>
 <Form submit={fd=>{save({...pref,minute:+fd.minute,rest:+fd.rest,city:fd.city.trim()||'南京',water:!!fd.water});L(null);close();notify('偏好已保存')}}>
 <Inputs label="桌面地点"><input name="city" defaultValue={pref.city} maxLength="12"/></Inputs>
 <div className="fields"><Inputs label="专注（分钟）"><input type="number" min={1} max={180} required name="minute" defaultValue={pref.minute}/></Inputs><Inputs label="休息（分钟）"><input name="rest" required type="number" min={1} max={60} defaultValue={pref.rest}/></Inputs></div>
 <label className="check"><input name="water" type="checkbox" defaultChecked={pref.water}/>计时结束提示音</label>
 <small>{status}</small>
 {tasks.some(t=>t.id.startsWith('sample'))&&<button type="button" className="textbtn fade" onClick={()=>{const demo=tasks.filter(t=>t.id.startsWith('sample'));if(demo.some(t=>timer?.task===t.id))return notify('请先结束示例任务计时');change(demo.map(t=>gone(t.id)),'已清除初始示例任务',true);close()}}>清除初始示例任务</button>}
 </Form></>)
 case 'subjects':return DD('管理科目',<>{projects.map(p=><button className="menuItem" key={p.id} onClick={()=>show('project',p)}>{dot(p.color)}{p.name}<PenLine/></button>)}<button className="primary full" onClick={()=>show('project')}>添加科目</button>
 <button className="secondary full" onClick={()=>show('routine')}>设置每日安排</button></>)
 }
 }
 const monthlyGoal=byId(monthId(today.slice(0,7)))
 const nextGoal=goals.filter(g=>!g.done&&g.date>=today).sort((a,b)=>a.date.localeCompare(b.date))[0]
 const previous=tasks.filter(t=>!t.once&&!ranks.has(t.id)&&t.date===shift(d,-1)&&(!filter||filter===t.pid));
 const copyPrevious=()=>change(previous.map(t=>({...t,date:d,id:key(),done:false})),'已沿用前一天的 '+previous.length+' 项安排',true)
 const spent=new Map()
 for(const e of entries)if(e.task)spent.set(e.task,(spent.get(e.task)||0)+e.ms)
 const focusTime=t=>isDaily(t)?dailyTime(t,entries,tasks):ranks.has(t?.id)?subjectTime(t.date,t.pid,t.id,entries,tasks):spent.get(t?.id)||0
 const brief=ms=>ms<1000?'不足1秒':ms<min?Math.floor(ms/1000)+'秒':Math.floor(ms/min)+'分'
 function progressText(t){
   const done=focusTime(t),left=t.mins*min-done
   if(isSubjectRow(t))return '累计 '+countText(done,true)
   if(!t.mins)return done?'已学 '+countText(done,true):'正计时'
   if(!done)return t.mins+' 分'
   const sec=Math.ceil(left/1000)
   const remaining=sec<=0?'已达标':sec<60?'余 '+sec+'秒':done<min&&sec%60?'余 '+Math.floor(sec/60)+'分'+sec%60+'秒':'余 '+Math.ceil(sec/60)+'分'
   return '已学 '+brief(done)+' · '+remaining
 }
 function courseButton(t){
   const current=timer&&timerTask===t.id,running=current&&timer.start
   const label=(running?'暂停':current?'继续':timer?'切换到':'开始学习')+' '+t.title
   return <Btn i={running?Pause:Play} cls={'quickPlay'+(current?' playing':'')} label={label} on={()=>quickStudy(t)}/>
 }
 const inspectSpan=s=>s.live?show('stop'):show(isPlan?'task':'log',byId(s.id))
 const statData={days,entries,sleep,tasks,today,selected:d,choose}
 return <div className={'app '+(dark?'dark':'light')+(campus?' campus':' campus classic')}>
 <div className="scene"/>
 {status.includes('不足')&&<button className="storageAlert" onClick={()=>show('backup')}>本机未能保存，点此导出备份</button>}
 {imm?<main className={'quietRoom'+(hiddenTools?' still':'')}>
  <header>
   <div className="roomName"><Leaf/>知时</div>
   <time>{md(today)}　{clock(now)}</time>
   <div className="roomTools">
    <Btn i={sound==='off'?Headphones:AudioLines} label="环境音" on={()=>show('sounds')}/>
    <Btn i={dark?Sun:Moon} label="切换日夜" on={()=>themeSet(dark?'day':'night')}/>
    <Btn i={Minimize2} label="退出沉浸" on={()=>I(false)}/>
   </div>
  </header>
  <div className="quietDial">
   <div className="quietSubject">{!timer?<button onClick={()=>show(rest?'duration':'pick')}><span>{currentTitle}</span><ChevronDown/></button>:<span>{currentTitle}</span>}</div>
   <div className="quietTime" role="timer" aria-label={cumulative?'当前科目今日累计':target?'剩余时间':'本次时长'}>{count}</div>
   <div className="quietDetail">
    {timer&&!timer.start&&<strong>已暂停</strong>}
    {cumulative?<><span>今日累计</span><i/><span>本次 {countText(used,true)}</span></>:rest?'休息倒计时':target?'专注倒计时':'正计时'}
   </div>
   <div className="quietControls">
    <button className="quietGo" onClick={start}>{timer?.start?<Pause/>:<Play/>}{timer?.start?'暂停':timer?'继续':rest?'开始休息':cumulative&&shown>=1000?'接着学':'开始学习'}</button>
    {timer?<button onClick={()=>show('stop')}><Square/>{rest?'结束休息':'结束并记录'}</button>:<button onClick={()=>show('duration')}><SlidersHorizontal/>计时设置</button>}
   </div>
  </div>
  <footer>
   {courses.map(t=>{
     const current=(timer?timerTask:!rest&&active?.id)===t.id
     return <button key={t.id} aria-pressed={current} disabled={current&&!!timer} onClick={()=>quickStudy(t)} aria-label={(current&&timer?'当前科目 ':timer?'切换到 ':'开始学习 ')+t.title}>
      <span>{t.title}</span><small>{countText(focusTime(t),true)}</small>
     </button>
   })}
  </footer>
 </main>:
 <div className="shell">
 <aside className="card side">{leftNav}</aside>
 <main>
 <div className="hero">
 <div className="quad" aria-hidden="true"/>
 {!campus&&<Btn cls="viewSnow" i={Maximize2} label="欣赏经典自习室插画" on={()=>show('campus')}/>}
 <div className="dateBlock"><div className="row"><Btn i={Menu} label="菜单" cls="mobile icon" on={()=>show('menu')}/><span className="place"><MapPin/>{pref.city}</span><i className="sep"/><span>{d.slice(0,4)} 年</span><i className="sep"/><span className="clock">{clock(now)}</span><Btn i={Settings} cls="mobile icon mobilePrefs" label="偏好设置" on={()=>show('settings')}/><Btn i={dark?Sun:Moon} cls="mobile icon skin"  label="切换日夜" on={()=>themeSet(dark?"day":"night")}/></div>
 <button className="date" onClick={()=>show('calendar')}><strong>{md(d)}</strong><span>星期{cn[idx(d)]}</span>{d!==today&&<span className="back" onClick={e=>{e.stopPropagation();home()}}>今天</span>}</button>
 <div className="dayStudy" role="timer" aria-label="今日累计学习时长">
  <Timer/><span>今日累计</span><strong>{todayClock(entries,today,now)}</strong>
 </div></div>
 {monthlyGoal?<button className="badge monthBadge" onClick={()=>show('monthGoal')}><Target/><span>本月 · {monthlyGoal.title}</span><b>{completion(monthlyGoal).percent}%</b>{!completion(monthlyGoal).finished&&<small>{monthStatus(monthlyGoal.month,today)}</small>}</button>:nextGoal&&<button className="badge"  onClick={()=>show('goals')}><Flag/><span>{nextGoal.title}</span>还剩 {Math.round((mid(nextGoal.date)-mid(today))/day)} 天</button>}
 <div className="examWrap">
 {campus&&<button className="njuLabel" aria-label="欣赏南京大学校园插画" onClick={()=>show('campus')}><strong>南京大学</strong><small>NANJING UNIVERSITY</small></button>}
 <button className="exam" title="修改倒计时" onClick={()=>show('exam')}><span><Flag/>{pref.label}</span><div><strong>{Math.abs(remain)}</strong>{remain<0?'天前':'天'}</div></button></div>
 </div>
 <div className="board">
 <Week days={days} selected={d} today={today} choose={choose} items={checklist} school={pref.school!==false} occasions={list('occasion')}/>
 <section className="card tasks">
 <div className="titleRow"><h2>{filter?<button className="filter" onClick={()=>F('')}>{project(filter).name}<X/></button>:d===today?'今日清单':'任务清单'}{checkable.length>0&&<small>{done} / {checkable.length}</small>}</h2>
 <div className="row"><Btn i={ArrowDownWideNarrow} label="排序" on={()=>show('sort')}/><Btn i={NotebookPen} label="随手记" cls="textbtn jot" on={()=>show('note',{date:d})}><span>随手记</span></Btn>
 <button className="add primary" onClick={addTask}><Plus/>添加任务</button></div></div>
 <div className="taskList">
 {sorted.map(t=><div className={'task '+(isWords(t)?'wordCheck ':'')+(active?.id===t.id?'chosen ':'')+(t.done?'finished':'')} key={t.id}>
 {!isSubjectRow(t)&&<button className={'box '+(t.done?'done':'')} aria-label={(t.done?'恢复 ':'完成 ')+t.title} aria-pressed={t.done} onClick={()=>finish(t)}>{t.done&&<Check/>}</button>}
 <button className="taskMid" onClick={()=>t.once?finish(t):select(t)}><span className="taskName">{t.priority&&<Star/>}<b>{t.title}</b></span>{t.once?<span className="onceTag">一次性</span>:<span className={'mins '+(focusTime(t)||!t.mins?'worked':'')}>{!isSubjectRow(t)&&!focusTime(t)&&<Clock3/>}{progressText(t)}</span>}
 {t.mins>0&&focusTime(t)>0&&<span className="taskTrack" aria-hidden="true"><i style={{width:Math.min(100,focusTime(t)/(t.mins*min)*100)+'%',background:project(t.pid).color}}/></span>}{(!t.once||t.pid!=='free')&&<span className="category">{dot(project(t.pid).color)}<span>{project(t.pid).name}</span></span>}</button>
 {isWords(t)?<span className="dailyMark wordBadge">每日</span>:isDaily(t)?<button className="dailyMark" aria-label={t.title+'每日任务详情'} onClick={()=>show('daily',t)}>每日</button>:<Btn label={'编辑 '+t.title} cls="icon edit" i={Ellipsis} on={()=>show('task',t)}/>}
 {d===today&&ranks.has(t.id)&&courseButton(t)}
 </div>)}
 {previous.length>0&&sorted.length>0&&sorted.every(isRoutine)&&<button className="textbtn carryDay" onClick={copyPrevious}><Plus/>沿用昨天的其他学习任务</button>}
 {!sorted.length&&<div className="empty"><Leaf/><h3>{filter?'这个科目当天还没有安排':'给这一天留点计划'}</h3><div className="row"><button className="secondary" onClick={addTask}><Plus/>添加任务</button>{previous.length>0&&<button className="primary" onClick={copyPrevious}>沿用前一天</button>}</div></div>}
 </div>
 <div className="taskFooter"><Sprig/><div className="ribbon"><Leaf/></div><div className="pickText"><b>{active?.title||currentTitle}</b><small>{rest?'休息时间不计入专注':active?.id?focusTime(active)||!active.mins?progressText(active):(active.clock?active.clock+' 开始  ·  ':'')+'计划 '+dur(active.mins*min):fixedUp?'正计时 · 只记录实际时长':'自选时长，随时开始'}</small></div>
 <button className="primary focusBtn" onClick={()=>{if(timer?.start)enterRoom();else start()}}>{timer?.start?<Maximize2/>:<Play/>}{timer?.start?'沉浸专注':timer?'继续学':rest?'休息一下':(cumulative?shown>=1000:focusTime(active))?'接着学':'开始学习'}</button>
 </div>
 </section>
 {timePanel}
 <section className="card summary">
 <div className="metrics"><button onClick={()=>show('stats')}><span><ChartNoAxesCombined/>{thisWeek?'本周':'当周'}专注</span><strong><TimeNum ms={wkMs}/></strong></button>
 <button onClick={()=>show('sleep')}><span><BedDouble/>{d===today?'昨晚睡眠':'睡眠'}<PenLine/></span>{nap?<strong><TimeNum ms={sleepMin(nap)*min}/></strong>:<strong className="sleepAdd"><Plus/>记录睡眠</strong>}</button></div>
 <Bars {...statData}/><div className="chartFoot"><Legend/><button onClick={()=>show('year')}><CalendarRange/>热力图</button></div></section>
 </div>
 <section className="card timeline">
 <div className="titleRow"><h2>{d===today?'今日时间线':'时间线'}<small>{isPlan?'计划 ':''}{preciseGraph?countText(total(graph),true):dur(total(graph))}</small><em>{graph.length} 段</em></h2>
 <div className="row"><div className="switch" hidden={!plan.length}><button className={!isPlan?'active':''} onClick={()=>V('focus')}>专注</button><button className={isPlan?'active':''} onClick={()=>V('plan')}>计划</button></div>
 <Btn i={CalendarPlus} cls="textbtn" label="补记专注" on={()=>show('log')}><span>补记</span></Btn>
 {pendingMoves.length>0&&<Btn i={CalendarClock} cls="textbtn" label="移动未完成任务" on={()=>show('move')}><span>重排</span></Btn>}
 <Btn i={BookMarked} label="学习回顾" cls="textbtn review" on={note}><span>{today===d?'今日回顾':'回顾'}</span></Btn></div></div>
 {graph.length?<><Graph data={graph} d={d} now={now} today={today} select={inspectSpan}/>
 <div className={"records "+(graph.length===5?"five":"")}>{graph.map(s=><button onClick={()=>inspectSpan(s)} key={s.id}>{dot(s.color)}<small>{clock(s.from)}</small><b>{s.title}{s.live&&(timer?.start&&s.id===live.at(-1)?.id?' · 计时中':' · 暂存')}</b><small>{s.live||upIds.has(s.pid)?countText(s.ms,true):dur(s.ms).replace("小时","h").replace("分钟","分")}</small></button>)}</div></>:
 <div className="graphEmpty"><span>{isPlan?'给任务设置开始时间，就能在这里查看安排。':'开始专注后，这里会实时显示学习时段。'}</span><button className="secondary" onClick={()=>isPlan?addTask():show('log')}>{isPlan?'添加任务':'补记专注'}</button></div>}
 </section>
 </main></div>}
 {!imm&&<div className="mobileNav">{nav.map(([Icon,name,k])=><button className={k==='home'?'active':''} key={k} onClick={()=>navTo(k)}><Icon/>{k==='progress'?'考研':name==='我的手记'?'手记':name==='长期目标'?'目标':name==='学习统计'?'统计':name.slice(0,2)}</button>)}</div>}
 {popup()}
 {toast&&<div className="toast" popover="manual" ref={n=>{if(n?.showPopover&&!n.matches(':popover-open'))try{n.showPopover()}catch{}}} role="status">{toast.msg}{toast.undo&&<button onClick={toast.undo}><Undo2/>撤销</button>}</div>}
 </div>
}
function Duration({subject,fixed,current,target,pref,set}){
 const [m,mode]=useState(current),[n,num]=useState(target/min)
 return <Form submit={()=>set(m,m==='up'?0:+n)} text="应用">
 <div className="switch chooseMode">{[['focus','倒计时'],['up',subject?'今日累计':'正计时'],['break','短休息']].filter(([k])=>!fixed||k!=='focus').map(([k,label])=><button type="button" key={k} className={m===k?'active':''} onClick={()=>{mode(k);num(k==='break'?pref.rest:pref.minute)}}>{label}</button>)}</div>
 {m==='up'?<p>{fixed?'从本科目今天已学的时间继续。暂停期间不计时，结束时只保存本次新增时长。北京时间零点开始新一天的累计。':'从零开始计时，手动结束后记录实际专注时长。'}</p>:<><div className="preset">{(m==='focus'?[15,25,45,60,90]:[3,5,10,15,20]).map(x=><button type="button" key={x} className={+n===x?'primary':'secondary'} onClick={()=>num(x)}>{x}</button>)}</div><Inputs label="自定义时长（分钟）"><input type="number" min={1} max={360} required value={n} onChange={e=>num(e.target.value)}/></Inputs></>}</Form>
}
