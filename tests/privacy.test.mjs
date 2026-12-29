import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {build} from 'esbuild'
import {seed} from '../app/state.js'
import {dailyList} from '../app/daily.js'

test('新用户只有默认科目和偏好，没有个人任务、计时或笔记',()=>{
 const rows=seed()
 assert.ok(rows.every(row=>['project','pref'].includes(row.type)))
 const {tasks}=dailyList(rows,['2027-01-02'])
 assert.deepEqual(tasks.map(t=>t.title),['数学','英语','专业课','英语单词 200 个'])
 assert.ok(tasks.every(row=>!row.done))
})

// Run the real handlers against SQLite. Only the host's bindings are mocked.
async function fixture(t){
 const db=new DatabaseSync(':memory:')
 t.after(()=>db.close())
 db.exec(readFileSync('drizzle/0000_easy_exiles.sql','utf8'))
 const out=await build({
  stdin:{contents:`
    export * from './app/api/desk/route'
    export {env} from 'cloudflare:workers'
    export {identity} from 'next/headers'
  `,resolveDir:process.cwd()},bundle:true,write:false,platform:'node',format:'esm',
  plugins:[{name:'mock-host',setup(b){
   b.onResolve({filter:/^(cloudflare:workers|next\/(headers|navigation))$/},
    ({path})=>({path,namespace:'host'}))
   b.onLoad({filter:/.*/,namespace:'host'},({path})=>({contents:{
    'cloudflare:workers':'export const env={}',
    'next/headers':`export const identity=new Headers()
       export const headers=async()=>identity`,
    'next/navigation':'export function redirect(){throw Error("unexpected redirect")}'
   }[path]}))
  }}]
 })
 const api=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64')+'#'+t.name)
 api.env.DB={
  prepare(sql){
   const q=db.prepare(sql)
   return {bind:(...args)=>({all:()=>({results:q.all(...args)}),run:()=>q.run(...args)})}
  },
  batch(stmts){return stmts.map(stmt=>stmt.run())}
 }
 return api
}
function request(owner,body){
 return new Request('https://example.invalid/api/desk',{
  method:body?'POST':'GET',headers:{'X-Desk-Owner':owner,'X-Desk':'save','Content-Type':'application/json'},
  body:body?JSON.stringify([{id:'note',ts:1,value:{type:'note',date:'2027-01-02',body,review:false}}]):undefined
 })
}
const id='oai-authenticated-user-id'
test('默认关闭同步，即使有身份请求头或仅有数据库也不能读写',async t=>{
 const api=await fixture(t)
 api.identity.set(id,'alpha')
 assert.equal((await api.GET(request('alpha'))).status,401)
 assert.equal((await api.POST(request('alpha','test'))).status,401)
 api.env.ZHISHI_TRUSTED_AUTH='1'
 api.identity.delete(id)
 assert.equal((await api.GET(request('alpha'))).status,401)
 assert.equal((await api.POST(request('alpha','test'))).status,401)
})
test('登录只需要受信任的用户编号，切换账号后拒绝旧请求并隔离同名记录',async t=>{
 const api=await fixture(t)
 api.env.ZHISHI_TRUSTED_AUTH='1'
 api.identity.set(id,'alpha')
 assert.equal((await api.POST(request('alpha','first'))).status,200)
 api.identity.set(id,'beta')
 assert.equal((await api.GET(request('alpha'))).status,403)
 assert.equal((await api.POST(request('alpha','wrong account'))).status,403)
 assert.deepEqual(await (await api.GET(request('beta'))).json(),[])
 assert.equal((await api.POST(request('beta','second'))).status,200)
 for(const [owner,body] of [['alpha','first'],['beta','second']]){
  api.identity.set(id,owner)
  const response=await api.GET(request(owner))
  assert.equal(response.headers.get('Cache-Control'),'private, no-store')
  const rows=await response.json()
  assert.equal(rows.length,1)
  assert.equal(rows[0].value.body,body)
 }
})
