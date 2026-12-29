import {shift,day,mid,md} from './state.js'

export const monthId=month=>'month_'+month
export const monthName=month=>month.slice(0,4)+' 年 '+Number(month.slice(5))+' 月'
export const adjacentMonth=(month,offset)=>shift(month+'-01',offset<0?-1:32).slice(0,7)
export const monthEnd=month=>shift(adjacentMonth(month,1)+'-01',-1)
export function completion(goal){
 const count=goal.steps.length||1
 const done=goal.steps.length?goal.steps.filter(s=>s.done).length:Number(goal.done)
 return {count,done,percent:Math.round(100*done/count),finished:done===count}
}
export function normalizeGoal(month,title,steps,previous){
 const clean=steps.filter(s=>s.title.trim()).map(s=>({title:s.title.trim(),done:s.done}))
 return {id:monthId(month),type:'monthGoal',month,title:title.trim(),steps:clean,
  done:clean.length?clean.every(s=>s.done):!!previous?.done}
}
export function monthStatus(month,today){
 const last=monthEnd(month)
 if(today>last)return '已结束'
 if(today<month+'-01')return md(month+'-01')+' 开始'
 const remaining=Math.round((mid(last)-mid(today))/day)
 return remaining?'距月底 '+remaining+' 天':'今天是本月最后一天'
}
export function recap(goal,today){
 const {done,count,finished}=completion(goal)
 const end=monthEnd(goal.month)
 return {type:'note',id:'monthly_'+goal.month,date:today<end?today:end,review:false,
  body:['月度复盘 · '+monthName(goal.month),goal.title,finished?'目标已达成':'已完成 '+done+' / '+count+' 项',
   ...goal.steps.map(s=>(s.done?'✓ ':'○ ')+s.title),
   '','哪件事最能说明我进步了？','','还有什么没解决？','','下个月最想做成哪一件事？',''].join('\n')}
}
