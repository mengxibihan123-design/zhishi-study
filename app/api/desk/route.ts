import {record,validIdentity} from '../../records.js';
import { getChatGPTUser } from '../../chatgpt-auth';
import { env } from 'cloudflare:workers';
import { z } from 'zod';
export const dynamic='force-dynamic';
const json=(obj:unknown,status=200)=>Response.json(obj,{status,headers:{'Cache-Control':'private, no-store'}});
export async function GET(req: Request){
 const who=await getChatGPTUser();
 if(!who)return json({error:'auth'},401);
 const requested=req?.headers.get('x-desk-owner');
 if(requested!==encodeURIComponent(who.userId))return json({error:'account'},403);
 if(!env.DB)return json({error:'storage'},503);
 const read=env.DB.prepare('SELECT key,stamp,data FROM desk_entries WHERE owner=?').bind(who.userId);
 type Entry={key:string,stamp:number,data:string}
 const result=await read.all<Entry>();
 return json(result.results.map(r=>({id:r.key,ts:r.stamp,value:JSON.parse(r.data)})));
}
export async function POST(req: Request) {
 const who=await getChatGPTUser();
 if(!who)return json({error:'auth'},401);
 const requested=req?.headers.get('x-desk-owner');
 if(requested!==encodeURIComponent(who.userId))return json({error:'account'},403);
 if(!env.DB)return json({error:'storage'},503);
 if(req.headers.get('x-desk')!=='save' || !req.headers.get('content-type')?.startsWith('application/json'))return json({error:'type'},400);
 const rows=z.array(record).min(1).max(80).safeParse(await req.json().catch(()=>null));
 if(!rows.success||rows.data.some(r=>!validIdentity(r)))return json({error:'format'},400);
 const q=env.DB.prepare('INSERT INTO desk_entries (owner,key,stamp,data) VALUES(?,?,?,?) ON CONFLICT(owner,key) DO UPDATE SET stamp=excluded.stamp,data=excluded.data WHERE excluded.stamp>desk_entries.stamp');
 await env.DB.batch(rows.data.map(r=>q.bind(who.userId,r.id,r.ts,JSON.stringify(r.value))));
 return json({ok:true});
}
