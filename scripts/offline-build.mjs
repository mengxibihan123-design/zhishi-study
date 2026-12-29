import {build} from 'esbuild'
import {readFile,writeFile,readdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {version} from './release.mjs'
import {artwork} from './artwork.mjs'
const fingerprint=createHash('sha256')
for(const dir of ['app','worker','public','scripts']){
 for(const file of (await readdir(dir,{recursive:true,withFileTypes:true})).filter(f=>f.isFile()).map(f=>f.parentPath+'/'+f.name).sort()){
  if(['app/buildInfo.js','public/desk-shell.js','public/desk-shell.css','public/sw.js','public/version.json'].includes(file))continue
  fingerprint.update(file).update(await readFile(file))
 }
}
fingerprint.update(await readFile('package-lock.json'))
const release={version,build:fingerprint.digest('hex').slice(0,16)}
await writeFile('app/buildInfo.js','export const release='+JSON.stringify(release)+'\n')
await writeFile('public/version.json',JSON.stringify(release))
await build({entryPoints:['app/offline.jsx'],outfile:'public/desk-shell.js',bundle:true,
 minify:true,jsx:'automatic',format:'iife',target:'safari16',external:artwork.map(file=>'/'+file),
 define:{'process.env.NODE_ENV':'"production"'}})
const digest=b=>createHash("sha256").update(b).digest("hex")
const assets={}
for (const name of ['desk-shell.js','desk-shell.css',...artwork,'zhishi-180.png','favicon.svg','manifest.webmanifest','zhishi-192.png','zhishi-512.png']){
 assets['/'+name]=digest(await readFile('public/'+name))
}
const template=await readFile('scripts/offline-worker.js','utf8')
await writeFile('public/sw.js',template.replace('BUILD_ID',release.build).replace('/*MANIFEST*/{}',JSON.stringify(assets)).replace('VERSION_ID',digest(template+JSON.stringify(assets)).slice(0,16)))
