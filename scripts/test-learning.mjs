import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const handlers={}; const context=vm.createContext({console,state:{tasks:[],subjects:[]},esc:s=>String(s??'').replace(/[&<>"]/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[x])),head:(a,b)=>a+b,fmt:x=>x,today:()=>'2026-12-17',uid:()=>'test1',save(){},render(){},navigate(){},toast(){},confirm:()=>true,document:{addEventListener:(event,fn)=>handlers[event]=fn},$:()=>null});
vm.runInContext(fs.readFileSync('dist/v3-data.js','utf8')+'\n'+fs.readFileSync('dist/v3.js','utf8'),context);
const run=s=>vm.runInContext(s,context);
assert.equal(run('lessonBank.length'),7);assert.match(run('tutorReply("What is a TLB?",lessonBank[0])'),/translation/i);assert.match(run('tutorReply("What is a whale?",lessonBank[0])'),/cannot answer/i);assert.match(run('learningLibrary()'),/Memory management/);assert.match(run('assessmentHTML()'),/Practice by topic/);
const click=d=>handlers.click({target:{closest:()=>({dataset:d})}});
click({lask:'Quiz me'});assert.match(run('assessmentHTML()'),/Question 1 of 4/);
for(const answer of [0,1,2,3]){click({lanswer:String(answer)});click({lqnext:''})}
assert.equal(run('state.learningAttempts[0].score'),4);assert.match(run('assessmentHTML()'),/100%/);
click({lrevise:'os-memory'});click({lrevise:'os-memory'});assert.equal(context.state.tasks.length,1);assert.equal(context.state.subjects[0],'Operating Systems');
console.log('Learning tests passed: seeded library, grounded tutor, quiz scoring, feedback, duplicate-safe revision task');
