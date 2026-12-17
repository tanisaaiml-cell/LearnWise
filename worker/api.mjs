function json(obj,status=200){return new Response(JSON.stringify(obj),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}})}
const string=(s,max)=>typeof s==='string'&&s.length<=max;
const integer=(n,l,h)=>Number.isInteger(n)&&n>=l&&n<=h;
const date=s=>string(s,10)&&/^\d{4}-\d{2}-\d{2}$/.test(s);
const id=s=>string(s,80)&&/^[a-zA-Z0-9_-]+$/.test(s)&&!['__proto__','constructor','prototype'].includes(s);
const obj=o=>o!==null&&typeof o==='object'&&!Array.isArray(o);
function validate(d){
 if(!obj(d)||!string(d.name,50)||!integer(d.goal,5,480)||!obj(d.profile))return null;
 let p=d.profile;
 if(!string(p.course,70)||!string(p.semester,40)||!string(p.institution,100)||!string(p.start,5)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(p.start)||![15,25,40,50].includes(p.block)||!Array.isArray(p.days)||p.days.length>7||!p.days.every(x=>integer(x,0,6)))return null;
 if(!Array.isArray(d.subjects)||d.subjects.length>500||!d.subjects.every(s=>string(s,60))||!Array.isArray(d.tasks)||d.tasks.length>3000||!d.tasks.every(t=>obj(t)&&id(t.id)&&string(t.title,120)&&string(t.subject,60)&&(t.date===''||date(t.date))&&integer(t.minutes,5,480)&&['Low','Medium','High'].includes(t.priority)&&typeof t.done==='boolean'))return null;
 if(!Array.isArray(d.sessions)||d.sessions.length>5000||!d.sessions.every(s=>obj(s)&&date(s.date)&&integer(s.minutes,1,480)))return null;
 if(!obj(d.blockDone)||Object.keys(d.blockDone).length>3000||!Object.entries(d.blockDone).every(([k,v])=>id(k)&&integer(v,0,480)))return null;
 if(!Array.isArray(d.blockHistory)||d.blockHistory.length>5000||!d.blockHistory.every(s=>obj(s)&&date(s.date)&&integer(s.minutes,1,480)))return null;
 return {name:d.name,goal:d.goal,profile:{course:p.course,semester:p.semester,institution:p.institution,start:p.start,block:p.block,days:[...new Set(p.days)]},subjects:d.subjects,tasks:d.tasks.map(({id,title,subject,date,minutes,priority,done})=>({id,title,subject,date,minutes,priority,done})),sessions:d.sessions.map(({date,minutes})=>({date,minutes})),blockDone:d.blockDone,blockHistory:d.blockHistory.map(({date,minutes})=>({date,minutes}))};
}
export async function academic(request,env){
 const uid=request.headers.get('oai-authenticated-user-id');if(!uid)return json({error:'Sign in required'},401);
 if(!env.DB)return json({error:'Storage unavailable'},503);
 try{
 if(request.method==='GET'){let row=await env.DB.prepare('SELECT payload, revision, updated FROM academic_backup WHERE user_id = ?').bind(uid).first();return json(row?{data:JSON.parse(row.payload),revision:row.revision,updated:row.updated}:{data:null,revision:0,updated:null})}
 if(request.method!=='PUT')return json({error:'Method not allowed'},405);
 const origin=request.headers.get('origin');if(origin&&origin!==new URL(request.url).origin)return json({error:'Origin not allowed'},403);
 if(!(request.headers.get('content-type')||'').startsWith('application/json'))return json({error:'JSON required'},415);
 let size=Number(request.headers.get('content-length')||0);if(size>600000)return json({error:'Backup too large'},413);
 let raw=await request.text();if(raw.length>600000)return json({error:'Backup too large'},413);
 let req;try{req=JSON.parse(raw)}catch{return json({error:'Invalid JSON'},400)}
 if(!obj(req)||!integer(req.revision,0,1000000000))return json({error:'Invalid revision'},400);
 const d=validate(req.data);if(!d)return json({error:'Invalid academic data'},400);
 let updated=new Date().toISOString(),payload=JSON.stringify(d),result;
 if(req.revision===0)result=await env.DB.prepare('INSERT OR IGNORE INTO academic_backup(user_id,payload,revision,updated) VALUES (?, ?, 1, ?)').bind(uid,payload,updated).run();
 else result=await env.DB.prepare('UPDATE academic_backup SET payload=?, revision=revision+1, updated=? WHERE user_id=? AND revision=?').bind(payload,updated,uid,req.revision).run();
 if(!result.meta?.changes)return json({error:'Backup revision conflict'},409);
 return json({updated,revision:req.revision+1});
 }catch(e){return json({error:'Account storage is temporarily unavailable'},503)}
}
