import vm from 'node:vm';import fs from 'node:fs';import assert from 'node:assert/strict';
let i=0;const state={subjects:[],notes:[{body:'PRIVATE NOTE'}],moods:[{note:'PRIVATE MOOD'}],name:'PRIVATE ID',tasks:[]},listeners={};
const ctx=vm.createContext({state,document:{addEventListener:(k,f)=>(listeners[k]??=[]).push(f)},cloudUser:null,cloudPanel:()=>'',esc:x=>String(x).replaceAll('<','&lt;'),engine:()=>'Library',uid:()=>String(++i),today:()=>'2026-12-17',save(){},toast(){},render(){},navigate(){},view:'guide'});
const run=s=>vm.runInContext(s,ctx);
for(const f of ['v3-data','v3','v7'])run(fs.readFileSync('dist/'+f+'.js','utf8'));
const click=d=>listeners.click.forEach(fn=>fn({target:{closest:s=>s==='button'?{dataset:d}:null}}));
assert.match(run('guideView()'),/Start lesson/);run("guideStart(lessonBy('ds-trees'))");click({guideQuiz:''});
for(const a of [1,0,0]){click({lanswer:String(a)});click({lqnext:''})}
assert.equal(state.guidedReports.length,1);assert.equal(state.guidedReports[0].score,2);assert.equal(state.learningAttempts.length,1);
assert.match(run('guideView()'),/Download report/);
const html=run('guideResult(state.guidedReports[0])');assert.match(html,/67%/);assert(!html.includes('PRIVATE'));
click({guideRetry:''});assert.equal(run('quizRun.index'),0);
const obj={lesson:'Lesson',example:'Example',quiz:[1,2,3].map(n=>({question:'Question '+n,options:['a','b','c'],correct:0,reason:'Explanation'}))};
ctx.raw=JSON.stringify(obj);assert.equal(run("validateGuide(raw,'Trees','DS','Test').cards.length"),3);
obj.quiz[0].correct=5;ctx.raw=JSON.stringify(obj);assert.throws(()=>run("validateGuide(raw,'Trees','DS','Test')"));
console.log('Guided quiz, score, privacy, retry and generated lesson validation passed')
