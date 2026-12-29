import {z} from 'zod'
const id=z.string().regex(/^[A-Za-z0-9_-]{1,90}$/).refine(v=>!(v in Object.prototype));
const title=z.string().min(1).max(100);
export const date=z.string().regex(/^[1-9]\d{3}-\d{2}-\d{2}$/).refine(value=>{
 const time=Date.parse(value+'T00:00:00Z')
 return Number.isFinite(time)&&new Date(time).toISOString().slice(0,10)===value
});
const bounded=z.number().finite().nonnegative().max(253402214399999);
const track=z.enum(['math','english','control']);
export const record=z.object({id,ts:bounded, value:z.discriminatedUnion('type',[
 z.object({type:z.literal('gone')}),
 z.object({type:z.literal('routine'),date,pids:z.array(z.union([id,z.literal(''),z.null()])).length(3),words:z.number().int().min(0).max(9999)}),
 z.object({type:z.literal('occasion'),date,title:z.string().min(1).max(32)}),
 z.object({type:z.literal('mathUnit'),done:z.boolean(),review:z.boolean(),mark:z.string().max(70)}),
 z.object({type:z.literal('chapter'),title,track,stage:z.number().int().min(0).max(3)}),
 z.object({type:z.literal('courseLink'),track,pid:id}),
 z.object({type:z.literal('pref'),exam:date,label:title,city:title,minute:bounded,rest:bounded,water:z.boolean(),school:z.boolean().optional(),since:date.optional()}),
 z.object({type:z.literal('project'),name:title,color:z.string().regex(/^#[\da-fA-F]{6}$/)}),
 z.object({type:z.literal('task'),date,title,pid:id,clock:z.string().max(5),mins:bounded,once:z.boolean().optional(),done:z.boolean(),priority:z.boolean(),order:bounded}),
 z.object({type:z.literal('monthGoal'),month:z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),title,done:z.boolean(),steps:z.array(z.object({title,done:z.boolean()})).max(12)}),
 z.object({type:z.literal('goal'),title,date,start:date,done:z.boolean()}),
 z.object({type:z.literal('sleep'),date,from:z.string().max(5),to:z.string().max(5)}),
 z.object({type:z.literal('note'),date,body:z.string().max(20000),review:z.boolean()}),
 z.object({type:z.literal('session'),title,pid:id,task:z.string().max(90),from:bounded,ms:bounded}),
 z.object({type:z.literal('timer'),title,pid:id,task:z.string().max(90),key:id,start:bounded,blocks:z.array(z.object({from:bounded,ms:bounded})).max(1000),target:bounded,rest:z.boolean()})
])});
export function validIdentity({id:key,value:v}){
 if(v.type==='gone')return true
 if(key==='timer'||key==='pref'||v.type==='timer'||v.type==='pref')return key===v.type
 if(v.type==='monthGoal'||key.startsWith('month_'))return v.type==='monthGoal'&&key==='month_'+v.month
 if(v.type==='routine'||key.startsWith('routine_'))return v.type==='routine'&&key==='routine_'+v.date
 if(key.startsWith('link_'))return v.type==='courseLink'&&key==='link_'+v.track
 if(key.startsWith('unit_')||key.startsWith('custom_'))return v.type==='chapter'
 if(key.startsWith('zy_'))return v.type==='mathUnit'
 if(key.startsWith('words_')||key.startsWith('daily_'))return v.type==='task'&&key.endsWith('_'+v.date)
 if(key.startsWith('weekly_')||key.startsWith('monthly_'))return v.type==='note'
 return true
}
