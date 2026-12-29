// Stable book / volume / subject / number keys, independent of general self-reviews.
const calculus=['函数极限与连续','数列极限','一元微分学 · 概念','一元微分学 · 计算','微分的几何应用','中值定理、微分等式与不等式','微分的物理应用','一元积分学 · 概念与性质','一元积分学 · 计算','积分的几何应用','积分等式与不等式','积分的物理应用','多元函数微分学','二重积分','微分方程']
const linear=['行列式','矩阵','向量组','线性方程组','特征值与特征向量','二次型']
const advanced=['行列式','余子式与代数余子式','矩阵运算','矩阵的秩','线性方程组','向量组','特征值与特征向量','相似理论','二次型']
export const editions=[
 ['lecture','基础30讲','讲',linear],
 ['basic','1000题·基础篇','章',linear],
 ['advanced','1000题·强化篇','章',advanced]
]
export function mathBooks(rows){
 const saved=new Map(rows.filter(r=>r.type==='mathUnit').map(r=>[r.id,r]))
 return editions.map(([code,label,unit,algebra])=>{
  const groups=[calculus,algebra].map((titles,i)=>{
   const name=i?'线性代数':'高等数学'
   const chapters=titles.map((title,j)=>{
    const id='zy_'+code+'_'+(i?'la':'calc')+'_'+(j+1)
    const data=saved.get(id)||{id,type:'mathUnit',done:false,review:false,mark:''}
    const no='第'+(j+1)+unit
    return {id,title,no,data,full:label+' · '+(i?'线代':'高数')+no+' '+title}
   })
   return {name,chapters,done:chapters.filter(c=>c.data.done).length}
  })
  const all=groups.flatMap(g=>g.chapters)
  return {code,label,unit,groups,all,done:all.filter(c=>c.data.done).length,total:all.length}
 })
}
export function bookReview(books){
 return books.flatMap(b=>b.all).filter(c=>c.data.review).map(c=>({id:c.id,title:c.full,stage:2}))
}
