import {chromium} from 'playwright-core'
import {createServer} from 'node:http'
import {once} from 'node:events'
import {resolve,extname} from 'node:path'
import {pathToFileURL} from 'node:url'
import {readFile} from 'node:fs/promises'
import {existsSync} from 'node:fs'
import assert from 'node:assert/strict'

// Use the same repository subpath as Pages. Only serve files from the build.
const prefix='/zhishi-study/'
const mime={'.html':'text/html; charset=utf-8','.png':'image/png','.webp':'image/webp','.js':'application/javascript','.css':'text/css','.webmanifest':'application/manifest+json','.json':'application/json','.svg':'image/svg+xml'}
const server=createServer(async(req,res)=>{
 const url=new URL(req.url,'http://localhost')
 const name=url.pathname.slice(prefix.length)||'index.html'
 if(url.pathname.startsWith(prefix)&&/^[a-z0-9.-]+$/.test(name)&&mime[extname(name)]){
  try{
   const content=await readFile('outputs/pages/'+name)
   res.writeHead(200,{'Content-Type':mime[extname(name)]}).end(content)
   return
  }catch{}
 }
 res.writeHead(404).end()
})
const executablePath=process.env.CHROME_PATH||['/usr/bin/google-chrome','/usr/bin/chromium'].find(p=>existsSync(p))
const browser=await chromium.launch({executablePath,headless:true})
const errors=[]
let current
try{
 server.listen(0,'127.0.0.1')
 await once(server,'listening')
 const site='http://127.0.0.1:'+server.address().port+prefix
 const open=async(width,height,url=site)=>{
  const page=await browser.newPage({viewport:{width,height},locale:'zh-CN',isMobile:width<900,hasTouch:width<900})
  current=page
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',req=>{
   if(req.method()!=='GET'||(!req.url().startsWith(site)&&!(/^(file|blob|data):/.test(req.url()))))errors.push(req.method()+' '+req.url().slice(0,100))
  })
  page.setDefaultTimeout(10000)
  await page.goto(url)
  const button=(name,root=page)=>root.getByRole('button',{name,exact:typeof name==='string'})
  const start=button('开始学习 数学')
  await start.waitFor()
  const checkWidth=async()=>{
   const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth)
   assert.ok(overflow<=1,'Overflow at '+width+'px by '+overflow+'px')
  }
  await checkWidth()
  return {page,button,checkWidth}
 }
 for(const [w,h,file] of [[1440,1000,'desktop'],[390,844,'phone'],[810,1080],[320,690]]){
  const {page,button,checkWidth}=await open(w,h)
  assert.equal(await button('完成 数学').count(),0)
  await button('完成 英语单词 200 个').waitFor()
  await page.evaluate(()=>document.fonts.ready)
  if(file==='phone'){
   await button('切换日夜').click()
   await page.evaluate(async()=>{const image=new Image();image.src='./nju-night.webp';await image.decode()})
  }
  if(file)await page.screenshot({path:'outputs/preview-'+file+'.png',animations:'disabled'})
  await button('偏好设置').click()
  await checkWidth()
  await button(/^安装与离线/,page.locator('dialog')).click()
  await page.getByText('本机离线已就绪',{exact:true}).waitFor()
  if(file==='phone'){
   await button('检查更新').click()
   await page.getByText(/当前已是最新版本/).waitFor()
  }
  await button('关闭').click()
  await page.close()
  console.log('Layout and install',w)
 }
 const {page:p,button:b}=await open(390,844)
 await b('偏好设置').click()
 await b(/^每日安排/).click()
 await p.locator('dialog select').first().selectOption('p3')
 await p.locator('dialog input[type=number]').fill('100')
 await b('保存每日安排').click()
 await b('开始学习 期末复习').waitFor()
 await b('完成 英语单词 100 个').click()
 await b('恢复 英语单词 100 个').waitFor()
 await b('开始学习 英语').click()
 await b('暂停 英语').waitFor()
 await p.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
 await p.context().setOffline(true)
 await p.reload()
 await b('暂停 英语').waitFor()
 await b('恢复 英语单词 100 个').waitFor()
 await p.waitForFunction(()=>document.querySelector('.dayStudy strong')?.textContent!=='00:00:00')
 await b('沉浸模式').click()
 await p.locator('.quietRoom.still').waitFor()
 await p.locator('.quietTime').tap()
 await b('退出沉浸').click()
 await b('暂停 英语').click()
 await b('继续 英语').waitFor()
 const kept=await p.locator('.dayStudy strong').textContent()
 assert.notEqual(kept,'00:00:00')
 await p.reload()
 await b('继续 英语').waitFor()
 assert.equal(await p.locator('.dayStudy strong').textContent(),kept)
 await b('结束并记录').click()
 await b('结束并记录',p.locator('dialog')).click()
 if(await p.locator('dialog').count())await b('关闭').click()
 await b('统计').click()
 await b('每周复盘').click()
 await b('生成学习周报图片').click()
 await p.locator('.posterImg').waitFor()
 assert.equal(await p.locator('.posterImg').evaluate(img=>img.decode().then(()=>img.naturalWidth)),1080)
 assert.equal(await p.getByLabel(/显示投入最多/).isChecked(),false)
 await b('关闭').click()
 console.log('Offline revisit, resume, immersive mode, weekly image')
 await b('偏好设置').click()
 await b('备份与恢复').first().click()
 const download=p.waitForEvent('download')
 await b('导出学习数据').click()
 const backup=await (await download).path()
 const {page:q,button:c}=await open(390,844)
 await c('偏好设置').click()
 await c('备份与恢复').first().click()
 const upload=async()=>q.locator('dialog input[type=file]').setInputFiles({name:'backup.json',mimeType:'application/json',buffer:await readFile(backup)})
 await upload()
 await q.getByText(/导入预览/).waitFor()
 await c(/^确认导入/).click()
 await c('恢复 英语单词 100 个').waitFor()
 assert.equal(await q.locator('.dayStudy strong').textContent(),kept)
 await c('偏好设置').click()
 await c('备份与恢复').first().click()
 await upload()
 await c('无需导入').waitFor()
 await q.close()
 await p.close()
 const portable=await open(1280,920,pathToFileURL(resolve('outputs/zhishi.html')).href)
 await portable.button('学习统计').click()
 await portable.button('每周复盘').click()
 await portable.button('生成学习周报图片').click()
 const preview=portable.page.locator('.posterImg')
 await preview.waitFor()
 assert.equal(await preview.evaluate(img=>img.decode().then(()=>img.naturalHeight)),1350)
 assert.deepEqual(errors,[])
 console.log('New browser, JSON merge and duplicate check, portable HTML, local-only requests')
}catch(e){
 if(current&&!current.isClosed()){
  console.error((await current.locator('body').innerText()).slice(-540),errors)
  await current.screenshot({path:'outputs/test-error.png'})
 }
 throw e
}finally{
 await browser.close()
 server.close()
}
