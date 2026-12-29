import { getChatGPTUser } from '../../chatgpt-auth';
import { env } from 'cloudflare:workers';
import { z } from 'zod';
export const dynamic='force-dynamic';
const json=(obj:unknown,status=200)=>Response.json(obj,{status,headers:{'Cache-Control':'private, no-store'}});
const id=z.string().regex(/^[A-Za-z0-9_-]{1,90}$/);
const title=z.string().min(1).max(100);
const date=z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const bounded=z.number().finite().nonnegative();
const track=z.enum(['math','english','control']);
const record=z.object({id,ts:bounded, value:z.discriminatedUnion('type',[
 z.object({type:z.literal('gone')}),
 z.object({type:z.literal('mathUnit'),done:z.boolean(),review:z.boolean(),mark:z.string().max(70)}),
 z.object({type:z.literal('chapter'),title,track,stage:z.number().int().min(0).max(3)}),
 z.object({type:z.literal('courseLink'),track,pid:id}),
 z.object({type:z.literal('pref'),exam:date,label:title,city:title,minute:bounded,rest:bounded,water:z.boolean()}),
 z.object({type:z.literal('project'),name:title,color:z.string().regex(/^#[\da-fA-F]{6}$/)}),
 z.object({type:z.literal('task'),date,title,pid:id,clock:z.string().max(5),mins:bounded,once:z.boolean().optional(),done:z.boolean(),priority:z.boolean(),order:bounded}),
 z.object({type:z.literal('monthGoal'),month:z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),title,done:z.boolean(),steps:z.array(z.object({title,done:z.boolean()})).max(12)}),
 z.object({type:z.literal('goal'),title,date,start:date,done:z.boolean()}),
 z.object({type:z.literal('sleep'),date,from:z.string().max(5),to:z.string().max(5)}),
 z.object({type:z.literal('note'),date,body:z.string().max(20000),review:z.boolean()}),
 z.object({type:z.literal('session'),title,pid:id,task:z.string().max(90),from:bounded,ms:bounded}),
 z.object({type:z.literal('timer'),title,pid:id,task:z.string().max(90),key:id,start:bounded,blocks:z.array(z.object({from:bounded,ms:bounded})).max(1000),target:bounded,rest:z.boolean()})
])});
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
 if(!rows.success||rows.data.some(r=>r.value.type==='monthGoal'&&r.id!=='month_'+r.value.month))return json({error:'format'},400);
 const q=env.DB.prepare('INSERT INTO desk_entries (owner,key,stamp,data) VALUES(?,?,?,?) ON CONFLICT(owner,key) DO UPDATE SET stamp=excluded.stamp,data=excluded.data WHERE excluded.stamp>desk_entries.stamp');
 await env.DB.batch(rows.data.map(r=>q.bind(who.userId,r.id,r.ts,JSON.stringify(r.value))));
 return json({ok:true});
}
