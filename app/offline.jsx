import React from 'react'
import {createRoot} from 'react-dom/client'
import Desk from './Desk'
import './globals.css'
let owner=null
try{
 const id=localStorage.getItem('zs-trusted')
 if(id!==null&&JSON.parse(localStorage.getItem('zhishi-v1:'+id))?.store?.pref)owner=id
}catch{}
createRoot(document.getElementById('desk')).render(owner!==null?<Desk uid={owner} offlineShell/>:
 <div className="offlineMissing"><h2>知时 · 自习室</h2><p>这台设备还没有可用的离线记录。请联网后重新打开。</p><button className="primary" onClick={()=>location.reload()}>重新连接</button></div>)
