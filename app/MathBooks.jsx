import React,{useState} from 'react'
import {CalendarPlus,Check,Bookmark,PenLine} from 'lucide-react'

export function MathBooks({books,course,change,schedule}){
 const [part,select]=useState(0),[practice,setPractice]=useState(1),[subject,switchTo]=useState(0)
 const [edit,open]=useState(''),[weak,filter]=useState(false)
 const book=books[part],group=book.groups[subject]
 const pending=book.all.filter(c=>c.data.review)
 const list=weak?pending:group.chapters
 function pick(n){select(n);if(n)setPractice(n);open('');filter(false)}
 function update(c,patch,msg){
   change([{...c.data,...patch}],msg,true)
 }
 return <div className="mathBooks">
  <div className="bookTabs">
   {[books[0],{label:'1000题',done:books[1].done+books[2].done,total:books[1].total+books[2].total,unit:'章'}].map((b,i)=>
    <button key={i} aria-pressed={i===Number(part>0)} onClick={()=>pick(i?practice:0)}>
     <span><b>{b.label}</b><small>{b.done} / {b.total} {b.unit}</small></span>
     <i><i style={{width:b.done*100/b.total+'%'}}/></i>
    </button>)}
  </div>
  {part!==0&&<div className="switch practice">{[1,2].map(n=><button key={n} className={part===n?'active':''} aria-pressed={part===n} onClick={()=>pick(n)}>{n===1?'基础篇':'强化篇'} {books[n].done}/{books[n].total}</button>)}</div>}
  <div className="bookSubjects">
   {book.groups.map((g,i)=><button key={i} aria-pressed={!weak&&subject===i} onClick={()=>{switchTo(i);filter(false);open('')}}>{g.name}<small>{g.done}/{g.chapters.length}</small></button>)}
   <button aria-pressed={weak} onClick={()=>{filter(!weak);open('')}}>待复习 {pending.length}</button>
  </div>
  {list.map(c=><React.Fragment key={c.id}>
   <div className={'mathRow'+(c.data.done?' mathDone':'')}>
    <button className="mathCheck" role="checkbox" aria-label={'完成 '+c.full} aria-checked={c.data.done} onClick={()=>update(c,{done:!c.data.done},c.data.done?'已取消完成':'已完成'+c.no)}><i>{c.data.done&&<Check/>}</i></button>
    <button className="mathName" aria-expanded={edit===c.id} aria-label={'记录进度 '+c.full} onClick={()=>open(edit===c.id?'':c.id)}>
     <span><small>{weak?c.full.split(' · ')[1].slice(0,2):''}{c.no}</small>{c.title}<PenLine/></span>
     {c.data.mark&&<em>{c.data.mark}</em>}
    </button>
    <button className="icon flagReview" aria-pressed={c.data.review} aria-label={'待复习 '+c.full} title="标记待复习" onClick={()=>{update(c,{review:!c.data.review},c.data.review?'已移出待复习':'已加入待复习');open('')}}><Bookmark/></button>
    <button className="icon" aria-label={'安排任务 '+c.full} title="安排学习" onClick={()=>schedule(course,{title:c.full,stage:c.data.review?2:0})}><CalendarPlus/></button>
   </div>
   {edit===c.id&&<form className="markEdit" onSubmit={e=>{e.preventDefault();const mark=new FormData(e.currentTarget).get('mark').trim();update(c,{mark},mark?'已保存进度':'已清除进度');open('')}}>
     <input name="mark" aria-label="学到哪里" autoFocus defaultValue={c.data.mark} maxLength={70} placeholder={part?'例如，做到第 36 题，重看第 12 题':'例如，看到第 52 页，例 6 待复习'}/>
     <button className="secondary">保存</button>
    </form>}
  </React.Fragment>)}
  {!list.length&&<p>本册暂无待复习内容。</p>}
  <p>点标题记录页码或题号，点书签标记待复习。点日历可加入学习清单。</p>
 </div>
}
