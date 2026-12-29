import React from 'react'
import {version} from '../scripts/release.mjs'

// The downloadable build replaces the online controls at bundle time.
export function useOffline(){return {portable:true,state:'ready'}}
export function useUpdates(){return null}
export function UpdatePanel(){
 return <section className="updatePanel">
   <b>知时 · 离线版 V{version}</b>
   <p>直接打开这个文件就能学习，无需登录。换设备或移动文件前，请先导出学习数据。</p>
 </section>
}
export function OfflinePanel({status}){
 return <div className="offlineInfo">
   <h3>{status}</h3>
   <p>学习记录保存在当前浏览器中。请固定文件位置，避免使用无痕窗口。清除浏览器数据可能导致记录丢失。</p>
   <p>在「偏好设置」的「备份与恢复」中导出或导入学习数据。导出的文件包含手记，请妥善保管。</p>
 </div>
}
