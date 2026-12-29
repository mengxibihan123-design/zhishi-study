import React,{useEffect,useContext,useState} from 'react'
import {Download,Share2,Image as ImageIcon} from 'lucide-react'
import {cn,dur,md} from './state'
import {ArtSource} from './Campus'

// Only public-facing totals and optional subject labels are painted. No account, tasks or notes.
async function weeklyImage(report,imageURL,includeNames){
 const c=document.createElement('canvas')
 c.width=1080;c.height=1350
 const g=c.getContext('2d')
 const ink='#392c45',muted='#786b7e',purple='#725382'
 function rect(x,y,w,h,r,fill){
  g.fillStyle=fill;g.beginPath()
  if(g.roundRect)g.roundRect(x,y,w,h,r);else g.rect(x,y,w,h)
  g.fill()
 }
 function text(s,x,y,size,color=ink,weight=500,align='left',max=940){
  g.font=weight+' '+size+'px system-ui, "PingFang SC", "Microsoft YaHei", sans-serif'
  g.fillStyle=color;g.textAlign=align;g.fillText(s,x,y,max)
 }
 rect(0,0,1080,1350,0,'#f8f5f9')
 rect(0,0,1080,466,0,ink)
 try{
  const image=new Image()
  image.src=imageURL
  await image.decode()
  const scale=Math.max(1080/image.width,466/image.height)
  g.drawImage(image,(1080-image.width*scale)/2,(466-image.height*scale)/2,image.width*scale,image.height*scale)
 }catch{}
 const tint=g.createLinearGradient(0,0,0,466)
 tint.addColorStop(0,'#21152f90');tint.addColorStop(.4,'#35234632');tint.addColorStop(1,'#23162ed9')
 rect(0,0,1080,466,0,tint)
 text('知 时   /   自习室',64,90,35,'#f8edf7',600)
 text('WEEKLY',1016,90,30,'#f8edf7',500,'right')
 text('学习周报',64,302,78,'white',650)
 text(report.period.replaceAll('-','.'),68,366,33,'#f9eef8')
 rect(42,405,996,300,40,'#ffffff')
 text('累计专注',90,483,35,muted)
 text(dur(report.sum),87,598,73,ink,650,'left',520)
 text('学习天数',692,483,35,muted)
 text(report.active+' 天',689,598,66,ink,650)
 text('完成任务  '+report.done+' / '+report.count,90,662,30,muted)
 text('每日专注',70,792,38,ink,650)
 const peak=Math.max(...report.daily)
 if(peak)text(md(report.days[report.daily.indexOf(peak)])+' 最长',1010,792,30,muted,500,'right')
 report.daily.forEach((value,i)=>{
  const x=127+i*137,h=peak?Math.round(value/peak*174):0
  rect(x-38,1070-Math.max(6,h),76,Math.max(6,h),15,value===peak&&peak?purple:value?'#b8a2c6':'#e6deea')
  if(value)text(dur(value),x,1047-h,25,ink,550,'center',126)
  text('周'+cn[i],x,1127,29,muted,500,'center')
 })
 rect(70,1174,940,2,0,'#e1dae5')
 if(includeNames&&report.subjects.length){
  report.subjects.slice(0,3).forEach(({name,ms},i)=>{
   const x=72+320*i
   text(name,x,1240,32,purple,600,'left',278)
   text(dur(ms),x,1295,32,ink,500,'left',278)
  })
 }else{
  text('日均专注  '+dur(report.active?report.sum/report.active:0),70,1262,36,ink,550)
  text('按学习日计算',1010,1262,30,muted,400,'right')
 }
 return new Promise((ok,fail)=>c.toBlob(blob=>blob?ok(blob):fail(Error()),'image/png'))
}
export function Poster({report,close}){
 const art=useContext(ArtSource)
 const [names,toggle]=useState(false),[image,set]=useState(null),[error,warn]=useState('')
 useEffect(()=>{
  let retired=false,url
  warn('');set(null)
  weeklyImage(report,art('nju-night.webp'),names).then(blob=>{
   if(retired)return
   url=URL.createObjectURL(blob)
   const file=new File([blob],'知时周报-'+report.days[0]+'.png',{type:'image/png'})
   set({file,url})
  }).catch(()=>{if(!retired)warn('生成失败，请使用支持图片导出的浏览器。')})
  return ()=>{retired=true;if(url)URL.revokeObjectURL(url)}
 },[names,report,art])
 async function send(){
  try{await navigator.share({files:[image.file]})}catch(e){if(e.name!=='AbortError')warn('当前浏览器无法直接分享，请先保存图片。')}
 }
 return <div className="posterView">
  <button className="textbtn" onClick={close}>返回每周复盘</button>
  {image?<img className="posterImg" src={image.url} alt="学习周报图片预览"/>:!error&&<p>正在生成周报…</p>}
  {report.subjects.length>0&&<label className="check"><input type="checkbox" checked={names} onChange={e=>{set(null);toggle(e.target.checked)}}/>显示投入最多的三个科目名称及时间</label>}
  <p>图片在本机生成，不含任务标题和手记。请预览后自行决定是否分享。</p>
  {error&&<p role="alert">{error}</p>}
  {image&&<div className="actions">
   <a className="primary" href={image.url} download={image.file.name}><Download/>保存图片</a>
   {navigator.share&&navigator.canShare?.({files:[image.file]})&&<button className="secondary" onClick={send}><Share2/>分享</button>}
  </div>}
 </div>
}
export function PosterButton({report}){
 const [active,set]=useState(null)
 if(active)return <Poster report={active} close={()=>set(null)}/>
 return <button className="secondary full" onClick={()=>set(report)}><ImageIcon/>生成学习周报图片</button>
}
