import React,{createContext,useContext} from 'react'
import {Check,Sun,Moon} from 'lucide-react'

export const ArtSource=createContext(file=>'/'+file)

export function SceneryPicker({campus,select,dark}){
 const art=useContext(ArtSource)
 return <div className="sceneryPicker">
 {[[true,'南京大学'],[false,'经典自习室']].map(([value,label])=>
  <button type="button" onClick={()=>select(value)} key={label} aria-pressed={campus===value}>
   <img src={art((value?'nju-':'plum-')+(dark?'night':'day')+'.webp')} alt=""/>
   <span>{label}{campus===value&&<Check/>}</span>
  </button>)}
 </div>
}
export function Gallery({campus,dark,setTheme}){
 const art=useContext(ArtSource)
 return <div className="campusGallery">
  <img src={art((campus?'nju-':'snow-')+(dark?'night':'day')+'.webp')} alt={(campus?'南京大学鼓楼校区北大楼':'经典自习室 · 梅雪')+(dark?'月夜':'晨光')+'插画'}/>
  <div className="between">
   <div><b>{campus?'鼓楼 · 北大楼':dark?'梅雪 · 月夜':'梅雪 · 晨光'}</b><small>{campus?'校园插画':'经典自习室'}</small></div>
   <div className="switch"><button className={!dark?'active':''} onClick={()=>setTheme('day')}><Sun/>晨光</button><button className={dark?'active':''} onClick={()=>setTheme('night')}><Moon/>夜读</button></div>
  </div>
 </div>
}
