import vm from 'node:vm';import fs from 'node:fs';import assert from 'node:assert/strict';
let i=0;const state={name:'',tasks:[],subjects:[],blockDone:{},blockHistory:[]};
const ctx=vm.createContext({state,document:{addEventListener(){}},today:()=>'2026-12-17',isoDay:d=>d.toISOString().slice(0,10),getProfile:()=>({block:25}),uid:()=>String(++i),fmt:String,esc:String,render(){},toast(){},save(){},navigate(){},$:()=>null,pending:()=>state.tasks.filter(t=>!t.done),taskRemaining:t=>t.minutes-(state.blockDone[t.id]||0)});
const run=s=>vm.runInContext(s,ctx);
for(const f of ['v3-data','v3','v4','v5'])run(fs.readFileSync('dist/'+f+'.js','utf8'));
assert.match(run('teamScreen()'),/Suggested session/);
for(const n of [15,25,50,90])for(const gentle of [true,false])for(const rest of [true,false]){
const p=run('buildTeam('+n+',"",'+rest+','+gentle+')');assert.equal(p.steps.reduce((s,x)=>s+x.minutes,0)+p.left,n);assert(p.steps.every(x=>x.minutes>0&&(!gentle||x.minutes<=10)))}
run('state.studyTeam=buildTeam(25,"Operating Systems",false,false);teamComplete(teamNext())');
assert.equal(run('teamNext().kind'),'quiz');run('teamQuizComplete(teamNext().ref,1,4)');assert(run('teamNext().extra'));
state.tasks.push({id:'test',title:'Draft report',subject:'OS',minutes:40,priority:'High',date:'2026-12-17',done:false});
run('state.studyTeam=buildTeam(50,"OS",false,false);teamComplete(teamNext());teamComplete(teamNext())');
assert.equal(state.blockDone.test,40);assert(state.tasks[0].done);
let calls=0;ctx.LanguageModel={create:async()=>({prompt:async input=>{calls++;assert(!input.includes('private journal'));return 'advice'},destroy(){}})};
state.moods=[{note:'private journal'}];run('state.studyTeam=buildTeam(25,"Machine Learning",false,false)');await run('teamCoach()');assert.equal(calls,3);assert.equal(run('coachAI.text'),'advice');
console.log('Session limits, handoffs, block accounting and mocked model chain passed');
