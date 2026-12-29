import React,{useRef,useState} from 'react'
import {RefreshCw,CheckCircle2,CloudOff,Download} from 'lucide-react'
import {release} from './buildInfo'
import {install} from './OfflinePanel'
import {checkRelease} from './checkRelease'

export function useUpdates(offline){
 const [result,set]=useState({state:'idle'})
 const running=useRef(false)
 async function run(){
   if(running.current)return
   if(!navigator.onLine){set({state:'offline'});return}
   running.current=true
   set({state:'busy'})
   try{
     const out=await checkRelease(release,offline.enabled,install)
     set({...out,enabled:offline.enabled})
     if(offline.enabled)offline.recheck()
   }catch{set({state:navigator.onLine?'error':'offline'})}
   finally{running.current=false}
 }
 return {result,run}
}
export function UpdatePanel({updates,offline,timer,status,uid}){
 const {result,run}=updates
 const state=result.enabled!==undefined&&result.enabled!==offline.enabled?'idle':result.state
 const ready=state==='ready'
 const [warning,warn]=useState('')
 const busy=state==='busy'||['checking','busy'].includes(offline.state)
 const blocked=timer?'请先结束计时，记录保存后再更新。':status.includes('不足')||status==='尚未保存'?'请先确认学习数据已保存。':uid&&status!=='云端已同步'?'请等到云端同步完成后再更新。':''
 const messages={
  busy:offline.enabled?'正在检查版本和本机离线资源…':'正在检查最新版本…',
  ready:'发现新版本 V'+result.latest?.version+'，'+(offline.enabled?'离线资源已就绪。':'准备好后可刷新页面。'),
  retry:(result.different?'发现新版本，':'')+'离线资源尚未更新成功，请保持联网再试。',
  current:'当前已是最新版本。'+(offline.enabled?'本机离线资源已核对。':''),
  offline:'当前离线，联网后再检查即可。',
  error:'暂时无法获取版本，请检查网络和登录状态后重试。'
 }
 function apply(e){
  if(blocked||busy)return
  const form=e.currentTarget.closest('dialog')?.querySelector('form')
  if(form&&[...form.elements].some(x=>x.type==='checkbox'?x.checked!==x.defaultChecked:x.tagName==='INPUT'&&x.value!==x.defaultValue)){
    warn('偏好设置有修改，请先保存再更新。');return
  }
  if(!navigator.onLine){warn('请联网后再更新。');return}
  window.location.reload()
 }
 const Icon=state==='current'?CheckCircle2:state==='offline'?CloudOff:RefreshCw
 return <section className="updatePanel">
   <div className="between"><b>知时 <span>V{release.version}</span></b>
   <button type="button" className="secondary" disabled={busy} onClick={()=>{warn('');run()}}><Icon className={state==='busy'?'checkingNow':''}/>{state==='busy'?'正在检查':state==='retry'?'重试更新':'检查更新'}</button></div>
   {state!=='idle'&&<p role="status">{messages[state]}{ready&&(blocked||warning)}</p>}
   {ready&&<button type="button" className="primary full" disabled={!!blocked||busy} onClick={apply}><Download/>刷新并更新</button>}
 </section>
}
