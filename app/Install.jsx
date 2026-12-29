import React,{useEffect,useState} from 'react'
import {Smartphone,CheckCircle2} from 'lucide-react'
let offer
if(typeof window!=='undefined'){
 window.addEventListener('beforeinstallprompt',event=>{
   event.preventDefault()
   offer=event
   window.dispatchEvent(new Event('zhishi-install'))
 })
 window.addEventListener('appinstalled',()=>{offer=null})
}
export function Install(){
 const [promptable,setPrompt]=useState(!!offer)
 const [added,setAdded]=useState(()=>window.matchMedia?.('(display-mode: standalone)').matches||window.navigator.standalone)
 useEffect(()=>{
   function update(){setPrompt(!!offer)}
   function installed(){setAdded(true);setPrompt(false)}
   window.addEventListener('zhishi-install',update)
   window.addEventListener('appinstalled',installed)
   return ()=>{window.removeEventListener('zhishi-install',update);window.removeEventListener('appinstalled',installed)}
 },[])
 async function install(){
   const request=offer
   if(!request)return
   offer=null;setPrompt(false)
   try{await request.prompt();if((await request.userChoice).outcome==='accepted')setAdded(true)}catch{}
 }
 return <section className="updatePanel installHelp">
  <b className="row">{added?<CheckCircle2/>:<Smartphone/>}{added?'已添加到桌面':'添加到主屏幕'}</b>
  {!added&&<>{promptable&&<button type="button" className="primary full" onClick={install}>安装知时</button>}
   <p>安卓、鸿蒙可在系统浏览器菜单中查找「安装应用」或「添加到桌面」。iPhone 和 iPad 用 Safari 打开，点分享，再选「添加到主屏幕」。没有此选项时可收藏网址。</p></>}
  <p>首次使用建议从桌面图标打开，等离线就绪后再断网。不同浏览器或桌面入口可能有各自的存储空间，换入口前先导出备份。</p>
 </section>
}
