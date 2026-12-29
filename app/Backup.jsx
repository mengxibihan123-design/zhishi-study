import React,{useState,useRef,useMemo} from 'react'
import {Download,Upload,ShieldCheck} from 'lucide-react'
import {maxBackup,readBackup,planRestore,snapshot} from './backupData.js'

function exportFile(rows){
 const data=snapshot(rows)
 const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'})
 const a=document.createElement('a')
 a.href=URL.createObjectURL(blob)
 a.download='知时-'+data.date+'.json'
 a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),10000)
}

export function Backup({uid,rows,timer,restore,notify,close}){
 const [backup,setBackup]=useState(null), [prefer,setPrefer]=useState(false),[error,setError]=useState('')
 const input=useRef(null)
 const plan=useMemo(()=>{
  if(!backup)return null
  try{return planRestore(rows,backup,prefer)}catch(e){return {error:e.message}}
 },[rows,backup,prefer])
 async function load(e){
  const file=e.target.files?.[0]
  if(!file)return
  e.target.value=''
  setBackup(null);setPrefer(false);setError('')
  try{
   if(file.size>maxBackup)throw Error('备份文件超过 12 MB。')
   setBackup(readBackup(await file.text()))
  }catch(e){setError(e.message)}
 }
 function commit(){
  if(!plan?.accepted.length||timer)return
  try{
   restore(plan.accepted)
   close()
   notify('已写入 '+plan.accepted.length+' 条记录')
  }catch(e){setError(e.message)}
 }
 return <div className="backupView">
  <div className="updatePanel">
   <b className="row"><ShieldCheck/>备份包含学习数据和手记</b>
   <p>请自行妥善保管。导出文件不含账号或登录信息。{timer?'当前计时将按导出时刻截取，原计时继续运行。':''}</p>
   <button className="secondary full" onClick={()=>exportFile(rows)}><Download/>导出学习数据</button>
  </div>
  {uid?<p>为避免将本机记录同步到其他账号，导入仅在本机模式提供。</p>:<>
   <p>支持 V2.4 和 V2.5 备份。仅合并到当前浏览器，不删除其他记录。{timer?'请先结束计时再导入。':'请先导出一份当前数据。'}</p>
   <input type="file" ref={input} accept=".json,application/json" hidden onChange={load}/>
   <button className="secondary full" disabled={!!timer} onClick={()=>input.current.click()}><Upload/>选择备份文件</button>
   {(error||plan?.error)&&<p role="alert">{error||plan.error}</p>}
   {plan&&!plan.error&&<section className="restorePreview">
    <b>导入预览 · {backup.date}</b>
    <p>共 {backup.items.length} 条，新增 {plan.additions} 条，更新初始设置 {plan.defaults} 条。同一时段的重复专注已跳过 {plan.overlap} 条。</p>
    {backup.interrupted&&<p>旧备份中的计时尚未结束，仅保留已暂停的时间段。</p>}
    {plan.conflicts>0&&<><p>有 {plan.conflicts} 条记录内容不同，默认保留本机版本。</p>
    <label className="check"><input type="checkbox" checked={prefer} onChange={e=>setPrefer(e.target.checked)}/>同编号冲突时用备份覆盖</label></>}
    <div className="actions"><button className="secondary" onClick={()=>setBackup(null)}>取消</button>
    <button className="primary" disabled={!!timer||!plan.accepted.length} onClick={commit}>{plan.accepted.length?'确认导入 '+plan.accepted.length+' 条':'无需导入'}</button></div>
   </section>}
  </>}
 </div>
}
