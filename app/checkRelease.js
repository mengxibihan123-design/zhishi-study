import {root} from './paths.js'
export async function checkRelease(local,enabled,refreshOffline){
 const response=await fetch(root+'version.json?check='+Date.now(),{
   cache:'no-store',credentials:'same-origin',redirect:'error',signal:AbortSignal.timeout(12000)
 })
 if(!response.ok)throw Error('version unavailable')
 const latest=await response.json()
 if(!/^\d+\.\d+(?:\.\d+)?$/.test(latest.version)||!/^\w{16}$/.test(latest.build))throw Error('invalid version')
 const different=latest.build!==local.build||latest.version!==local.version
 if(enabled){
   let timeout
   try{
     await Promise.race([refreshOffline(latest.build),new Promise((_,reject)=>{timeout=setTimeout(()=>reject(Error()),35000)})])
   }catch{return {state:'retry',latest,different}}
   finally{clearTimeout(timeout)}
 }
 return {state:different?'ready':'current',latest}
}
