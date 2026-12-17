state.exams ??= [];
state.reviewLog ??= [];
let examFilter='', reviewMode='all';
const shiftDate=(date,n)=>{let d=new Date(date+'T12:00:00');d.setDate(d.getDate()+n);return isoDay(d)};
const dayGap=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/86400000);
function reviewRows(subject='',now=today()){
 return allLessons().filter(l=>!subject||l.subject===subject).map(l=>{
 const attempts=state.learningAttempts.filter(a=>a.id===l.id),last=attempts.at(-1),score=last?pct(last):null;
 const logs=state.reviewLog.filter(r=>r.id===l.id&&(!last||r.date>=last.date&&r.attempt===attempts.length));
 const exam=state.exams.find(x=>x.subject===l.subject&&x.date>=now);
 const interval=score===null?1:score<70?1:score<90?3:7;
 const base=logs.at(-1)?.date||last?.date;
 let due=base?shiftDate(base,Math.min(21,interval*2**Math.min(4,logs.length))):now;
 if(exam&&base&&base<shiftDate(exam.date,-1)&&due>=exam.date)due=shiftDate(exam.date,-1);
 const reason=!last&&!logs.length?(state.learningRead.includes(l.id)?'Check recall':'Start here'):due<now?'Overdue':due===now?'Due today':'Next review';
 return {l,score,due,reason,attempts,last,exam}
 }).sort((a,b)=>a.due.localeCompare(b.due)||(a.score??101)-(b.score??101))
}
function reviewTask(r){return state.tasks.find(t=>!t.done&&t.subject===r.l.subject&&t.title==='Review: '+r.l.title)}
function addReview(r){
 if(reviewTask(r))return false;
 if(!state.subjects.includes(r.l.subject))state.subjects.push(r.l.subject);
 state.tasks.push({id:uid(),title:'Review: '+r.l.title,subject:r.l.subject,date:r.due<today()?today():r.due,priority:r.score!==null&&r.score<70?'High':'Medium',minutes:getProfile().block,done:false});return true
}
function revisionLink(){
 let rows=reviewRows(),n=rows.filter(r=>r.due<=today()).length;
 return '<div class="rev-short"><div><strong>Exam & revision studio</strong><p>'+n+' topics to start or revisit today</p></div><button class="choice" data-view="revision">View revision plan</button></div>'
}
function revisionHTML(){
 const now=today(),subjects=[...new Set([...allLessons().map(l=>l.subject),...state.exams.map(e=>e.subject)])];
 if(!subjects.includes(examFilter))examFilter='';
 const rows=reviewRows(examFilter),tested=rows.filter(r=>r.last),weak=tested.filter(r=>r.score<70),due=rows.filter(r=>r.due<=now),strong=tested.length-weak.length;
 const exams=state.exams.filter(x=>!examFilter||x.subject===examFilter).sort((a,b)=>a.date.localeCompare(b.date));
 const next=exams.find(x=>x.date>=now);
 const series=state.learningAttempts.filter(a=>rows.some(r=>r.l.id===a.id)).slice(-8);
 const shown=reviewMode==='due'?due:reviewMode==='weak'?weak:rows;
 const progress=rows.length?Math.round(strong/rows.length*100):0;
 return `<div class="rev">
 <section class="illustrated-banner planner-banner"><div class="banner-body"><small>EXAM & REVISION STUDIO</small><h2>Little habits.<br>Big growth.</h2><p>${next?esc(next.subject)+' · '+(next.date===now?'Exam today':dayGap(now,next.date)+' days until your exam'):'Choose an exam date to guide your revision.'}</p><button class="primary" data-exam="">＋ Add exam</button></div></section>
 <div class="rev-head"><h1>My revision plan</h1><select id="revSubject" aria-label="Filter by subject"><option value="">All subjects</option>${subjects.map(s=>'<option '+(s===examFilter?'selected':'')+'>'+esc(s)+'</option>').join('')}</select></div>
 <div class="rev-grid"><section class="panel"><h3>Exam readiness</h3><div class="rev-body"><div class="goal-ring" style="--goal:${progress}%"><div><b>${rows.length?progress+'%':'—'}</b><small>on target</small></div></div><div><strong>${strong} of ${rows.length} topics</strong><p>${weak.length} below target · ${rows.length-tested.length} untested</p></div></div><p>Share of library topics with a latest quiz score of at least 70%. This measures practice coverage, not predicted marks.</p></section>
 <section class="panel"><h3>Recent quiz scores</h3>${series.length?'<div class="rev-bars">'+series.map((a,i)=>`<button data-trend="${esc(a.id)}" title="${esc(lessonBy(a.id).title)} · ${fmt(a.date)} · ${pct(a)}%" aria-label="${esc(lessonBy(a.id).title)} ${pct(a)}% on ${fmt(a.date)}"><b>${pct(a)}%</b><i style="height:${Math.max(3,pct(a)*.85)}px"></i><small>${i+1}</small></button>`).join('')+'</div><p>Oldest to newest · Select a bar to see the topic.</p>':'<p>Finish a quiz to see your scores here.</p><button class="choice" data-view="assessments">Start practice</button>'}</section></div>
 ${exams.length?'<section class="panel"><h3>Exam dates</h3>'+exams.map(x=>`<div class="rev-line"><div><b>${esc(x.subject)}</b><p>${esc(x.date)} · ${x.date<now?'Past exam':x.date===now?'Today':dayGap(now,x.date)+' days left'}</p></div><button class="choice" data-exam="${esc(x.subject)}">Edit</button><button class="linkbtn" data-drop-exam="${esc(x.subject)}">Remove</button></div>`).join('')+'</section>':''}
 <section class="panel"><div class="rev-head"><h3>Review queue</h3><button class="primary" data-plan-due ${due.some(r=>!reviewTask(r))?'':'disabled'}>Plan today’s topics</button></div>
 <div class="rev-controls">${[['all','All',rows],['due','Due & new',due],['weak','Below 70%',weak]].map(([k,label,list])=>`<button class="choice ${reviewMode===k?'selected':''}" data-rev-mode="${k}">${label} · ${list.length}</button>`).join('')}</div>
 ${shown.map(r=>{let {l,score,last,attempts}=r,delta=attempts.length>1?score-pct(attempts.at(-2)):null;
 return `<article class="rev-topic" id="rev-${esc(l.id)}"><div class="rev-line"><div><small>${esc(l.subject)}</small><h3>${esc(l.title)}</h3><p>${r.reason} · ${fmt(r.due)}${delta===null?'':' · '+(delta>0?'+':'')+delta+' pts since previous quiz'}</p></div><strong>${score===null?'Untested':score+'%'}</strong></div>
 ${last?.missed?.length?'<details><summary>Review '+last.missed.length+' missed question(s)</summary>'+last.missed.map(m=>'<p><b>'+esc(m.question)+'</b><br>Your answer was '+esc(m.answer)+'. Correct answer — '+esc(m.correct)+'<br>'+esc(m.why)+'</p>').join('')+'</details>':''}
 <div class="rev-controls"><button class="choice" data-lopen="${esc(l.id)}">Study</button>${l.quiz.length?'<button class="choice" data-lquiz="'+esc(l.id)+'">Quiz</button>':''}${reviewTask(r)?'<button class="linkbtn" data-view="planner">In planner</button>':'<button class="linkbtn" data-plan-one="'+esc(l.id)+'">＋ Add to planner</button>'}${r.due<=now?'<button class="linkbtn" data-reviewed="'+esc(l.id)+'">Mark reviewed</button>':''}</div></article>`}).join('')||'<p>No topics in this filter. Choose another view or add a lesson.</p>'}
 <details><summary>How are dates chosen?</summary><p>New topics start today. Quiz scores below 70%, from 70–89%, and 90% or above set the next review in 1, 3, or 7 days. Marking a review doubles the interval up to 21 days. An upcoming exam can bring the next review forward to the day before it. Planner tasks keep their own deadlines.</p></details>
 <button class="linkbtn" data-view="library">Open learning library</button></section><p>Exam dates, review history and quiz results stay in this browser.</p></div>`
}
document.addEventListener('change',e=>{if(e.target.id==='revSubject'){examFilter=e.target.value;reviewMode='all';render()}});
document.addEventListener('submit',e=>{
 if(e.target.id!=='examForm')return;e.preventDefault();
 const {subject,date}=Object.fromEntries(new FormData(e.target));
 state.exams=state.exams.filter(x=>x.subject!==subject);state.exams.push({subject,date});
 examFilter=subject;reviewMode='all';save();closeModal();render();toast('Exam date saved')
});
document.addEventListener('click',e=>{
 const d=e.target.closest('button')?.dataset;if(!d)return;
 if('exam'in d){
 const item=state.exams.find(x=>x.subject===d.exam);
 const subjects=[...new Set(allLessons().map(l=>l.subject).concat(item?[item.subject]:[]))];
 modal(`<h2>Exam date</h2><form id="examForm"><label class="field">Library subject<select name="subject">${subjects.filter(s=>!item||s===item.subject).map(s=>'<option '+(s===(d.exam||examFilter)?'selected':'')+'>'+esc(s)+'</option>').join('')}</select></label><label class="field">Date<input type="date" required name="date" min="${today()}" value="${esc(item?.date||'')}"></label><p>Saving replaces the previous exam date for this subject.</p><div class="modalactions"><button type="button" data-close class="choice">Cancel</button><button class="primary">Save exam</button></div></form>`);return
 }
 if(d.dropExam){if(!confirm('Remove this exam date?'))return;state.exams=state.exams.filter(x=>x.subject!==d.dropExam)}
 else if(d.revMode)reviewMode=d.revMode;
 else if(d.trend){reviewMode='all';render();const el=document.getElementById('rev-'+d.trend);el?.scrollIntoView({block:'center'});el?.classList.add('rev-highlight');return}
 else if('planDue'in d||d.planOne){const added=reviewRows(examFilter).filter(r=>d.planOne?r.l.id===d.planOne:r.due<=today()).filter(addReview);toast(added.length+' review tasks added to your planner')}
 else if(d.reviewed){state.reviewLog.push({id:d.reviewed,date:today(),attempt:state.learningAttempts.filter(a=>a.id===d.reviewed).length});if(!state.learningRead.includes(d.reviewed))state.learningRead.push(d.reviewed);toast('Next review scheduled')}
 else return;
 save();render()
});
