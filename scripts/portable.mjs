import {build} from 'esbuild'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {artwork} from './artwork.mjs'
import {version} from './release.mjs'

// Embed each image once. Both the CSS and gallery read from this map.
const art={}
for(const file of artwork){
 const bytes=await readFile('public/'+file)
 art[file]='data:image/webp;base64,'+bytes.toString('base64')
}
const controls=resolve('app/PortableMode.jsx')
const result=await build({
 stdin:{resolveDir:process.cwd(),loader:'jsx',contents:`
  import React from 'react'
  import {createRoot} from 'react-dom/client'
  import Desk from './app/Desk'
  import {ArtSource} from './app/Campus'
  import './app/globals.css'
  const images=ARTWORK
  for(const [name,url] of Object.entries(images)){
    document.documentElement.style.setProperty('--image-'+name.slice(0,-5),'url('+url+')')
  }
  createRoot(document.getElementById('desk')).render(
    <ArtSource.Provider value={name=>images[name]}><Desk uid=""/></ArtSource.Provider>
  )
 `},
 define:{ARTWORK:JSON.stringify(art),'process.env.NODE_ENV':'"production"'},
 plugins:[{name:'local-controls',setup(b){
  b.onResolve({filter:/^\.\/(OfflinePanel|Update)$/},()=>({path:controls}))
 }}],
 external:artwork.map(file=>'/'+file),bundle:true,format:'iife',jsx:'automatic',
 target:'safari16',minify:true,charset:'utf8',outfile:'app.js',write:false,metafile:true
})
const js=result.outputFiles.find(f=>f.path.endsWith('.js')).text
const css=result.outputFiles.find(f=>f.path.endsWith('.css')).text
 .replace(/url\(["']?\/([a-z-]+)\.webp["']?\)/g,(_,name)=>{
   if(!art[name+'.webp'])throw Error('Missing artwork '+name)
   return 'var(--image-'+name+')'
 })
if(/url\((?!["']?data:)/.test(css)||/<\/style/i.test(css))throw Error('Unexpected CSS resource')
const dependencies=new Set(Object.keys(result.metafile.inputs)
 .map(p=>p.match(/^node_modules\/([^/]+)\//)?.[1]).filter(Boolean))
const notices=[await readFile('LICENSE','utf8')]
for(const name of [...dependencies].sort()){
 notices.push(name+'\n'+await readFile('node_modules/'+name+'/LICENSE','utf8'))
}
const icon=(await readFile('public/zhishi-180.png')).toString('base64')
const page=`<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; connect-src 'none'; base-uri 'none'; form-action 'none'">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="referrer" content="no-referrer">
<link rel="icon" href="data:image/png;base64,${icon}">
<title>知时 · 自习室 V${version}</title><style>${css}</style></head>
<body><div id="desk"></div><noscript>请用浏览器打开知时，并启用 JavaScript。</noscript>
<script>${js.replace(/<\/script/gi,'<\\/script')}</script>
<pre hidden>${notices.join('\n\n').replaceAll('&','&amp;').replaceAll('<','&lt;')}</pre>
</body></html>`
await mkdir('outputs',{recursive:true})
await writeFile('outputs/zhishi.html',page)
console.log('知时 V'+version+' → outputs/zhishi.html')
