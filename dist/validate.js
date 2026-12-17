const validateAcademic=(()=>{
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

return validate;})();