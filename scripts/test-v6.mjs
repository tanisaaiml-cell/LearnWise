import vm from 'node:vm';import fs from 'node:fs';import assert from 'node:assert/strict';
import {handle} from '../supabase/functions/study-agent/handler.mjs';
const events={},state={subjects:[],tasks:[]};let i=0;
const c=vm.createContext({window:{learnwiseConfig:{url:'',publishableKey:''}},document:{addEventListener:(k,f)=>events[k]=f},esc:String,engine:()=>'Library',state,uid:()=>String(++i),today:()=>'2026-12-17',fmt:String,save(){},render(){}});
const run=s=>vm.runInContext(s,c);run(fs.readFileSync('dist/v6.js','utf8'));assert.match(run('agentView()'),/Local demo/);
for(const m of [15,30,45,60]){
 const p=run('agentDraft=draftGoal("Trees",'+m+',"2026-12-18",null,"Local rules")');assert.equal(p.steps.reduce((n,s)=>n+s.minutes,0),m);assert(p.steps.every(x=>x.minutes>=5))}
for(let i=0;i<2;i++)events.click({target:{closest:()=>true}});assert.equal(state.tasks.length,3);
assert.throws(()=>run('draftGoal("x",30,"today","[]","Gemini")'));
const env={LEARNWISE_ORIGINS:'https://test.org',SUPABASE_URL:'https://db.supabase.co',SUPABASE_ANON_KEY:'fake',GEMINI_API_KEY:'fake-secret'};
const req=()=>new Request('https://db.supabase.co/functions/v1/study-agent',{method:'POST',headers:{origin:'https://test.org',authorization:'Bearer fake','Content-Type':'application/json'},body:JSON.stringify({prompt:'Explain trees'})});
assert.equal((await handle(req(),{},fetch)).status,403);
assert.equal((await handle(req(),env,async()=>new Response('',{status:401}))).status,401);
let quota=false;
const http=async(url,o)=>{if(url.endsWith('/user'))return Response.json({id:'1'});if(url.includes('rpc'))return Response.json(quota);assert.equal(o.headers['x-goog-api-key'],'fake-secret');return Response.json({candidates:[{content:{parts:[{text:'Answer'}]}}]})};
assert.equal((await handle(req(),env,http)).status,429);quota=true;assert.deepEqual(await (await handle(req(),env,http)).json(),{answer:'Answer'});
console.log('V6 demo, time allocation, deduplication, simulated Auth, quota and Gemini passed');
