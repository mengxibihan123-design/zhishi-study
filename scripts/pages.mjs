import {build} from 'esbuild'
import {mkdir,readFile,writeFile,rm,copyFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {artwork} from './artwork.mjs'
import './offline-build.mjs'

const dir='outputs/pages/'
await rm(dir,{recursive:true,force:true})
await mkdir(dir,{recursive:true})
const release=JSON.parse(await readFile('public/version.json','utf8'))
const base='desk-'+release.build
const assets=['index.html',base+'.css',base+'.js']
const files=[...artwork,'zhishi-180.png','zhishi-192.png','zhishi-512.png','manifest.webmanifest','favicon.svg']
for(const name of [...files,'version.json'])await copyFile('public/'+name,dir+name)
const app=await build({entryPoints:['app/Pages.jsx'],outfile:base+'.js',write:false,
 bundle:true,minify:true,metafile:true,format:'iife',jsx:'automatic',target:['safari16','chrome100'],
 external:artwork.map(f=>'/'+f),define:{__ZHISHI_PAGES__:'true','process.env.NODE_ENV':'"production"'}})
const deps=new Set(Object.keys(app.metafile.inputs).map(name=>name.match(/^node_modules\/([^/]+)\//)?.[1]).filter(Boolean))
const notices=[await readFile('LICENSE','utf8')]
for(const name of [...deps].sort())notices.push(name+'\n'+await readFile('node_modules/'+name+'/LICENSE','utf8'))
await writeFile(dir+'licenses.txt',notices.join('\n\n'))
for(const file of app.outputFiles){
 const css=file.path.endsWith('.css')
 const content=css?file.text.replace(/url\(["']?\/([a-z-]+\.webp)["']?\)/g,'url(./$1)'):file.text
 if(css&&/url\(["']?\//.test(content))throw Error('Root-relative assets will break Pages')
 await writeFile(dir+base+(css?'.css':'.js'),content)
}
const html=`<!doctype html>
<html lang="zh-CN"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="description" content="知时 · 自习室。专注计时、每日清单、月度目标和每周复盘。免登录，记录保存在本机。">
<meta name="theme-color" content="#634767">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="知时">
<meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; manifest-src 'self'; worker-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; object-src 'none'">
<link rel="license" href="./licenses.txt">
<link rel="manifest" href="./manifest.webmanifest">
<link rel="icon" href="./favicon.svg">
<link rel="apple-touch-icon" href="./zhishi-180.png">
<link rel="stylesheet" href="./${base}.css">
<title>知时 · 自习室</title></head>
<body><div id="desk"><div class="splash">知时</div></div><noscript>请启用 JavaScript 后打开知时。</noscript>
<script defer src="./${base}.js"></script>
</body></html>`
await writeFile(dir+'index.html',html)
const hashes={}
for(const file of [...assets,...files]){
 hashes[file]=createHash('sha256').update(await readFile(dir+file)).digest('hex')
}
const template=await readFile('scripts/pages-worker.js','utf8')
await writeFile(dir+'sw.js',template.replace('/*ASSETS*/{}',JSON.stringify(hashes)).replace('RELEASE_ID',release.build))
console.log('Pages',release.version,release.build)
