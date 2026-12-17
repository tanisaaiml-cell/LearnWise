let answerMode='auto',gemKey='',answerBusy=false,answerSource=null;
const supported=()=>['available','downloadable','downloading'].includes(coachAI.available);
const engine=()=>answerMode==='notes'?'Library':typeof cloudUser!=='undefined'&&cloudUser&&answerMode==='auto'?'Supabase Gemini':gemKey?'Gemini':supported()?'On-device AI':'Library';
function answerSettings(){
return '<div class="answer-tools"><button class="linkbtn" data-engine>Answer settings</button><button class="linkbtn" data-fresh>Clear chat</button></div><p class="muted">'+(engine()==='Library'?'Searching all lessons. Choose Answer settings for generated answers.':engine().includes('Gemini')?'Gemini receives your question and recent chat. Check important facts.':'AI answers on this device. Your browser may download a model.')+'</p>'
}
function settingsAnswers(){
modal(`<h2>Tutor answers</h2><form id="answerConfig"><label class="field">Answer source<select name="provider"><option value="auto" ${engine()==='On-device AI'?'selected':''}>${engine()==='Supabase Gemini'?'Supabase Gemini':'On-device AI'} ${supported()||engine()==='Supabase Gemini'?'':'(unavailable)'}</option><option value="cloud" ${engine()==='Gemini'||!supported()&&answerMode!=='notes'&&!cloudUser?'selected':''}>Gemini</option><option value="notes" ${answerMode==='notes'?'selected':''}>Library only</option></select></label><div id="gemField"><label class="field">Gemini API key<input name="token" type="password" autocomplete="off" maxlength="240" placeholder="${gemKey?'Leave blank to keep this key':'Enter your key here'}"></label><p>LearnWise keeps the key in this tab’s memory until you refresh or disconnect. Each question goes through the private LearnWise server to Google with recent chat and the open lesson title. API usage may cost money.</p><a class="linkbtn" href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer">Get a Gemini key</a></div><p id="answerNotice" role="status"></p><div class="modalactions"><button class="choice" type="button" data-close>Cancel</button><button class="primary">Save</button></div></form>`);
const f=$('#answerConfig');const update=()=>{$('#gemField').hidden=f.provider.value!=='cloud';$('#answerNotice').textContent=f.provider.value==='auto'&&!supported()&&!cloudUser?'This browser has no available model. Use Gemini or library search.':gemKey&&f.provider.value!=='cloud'?'Saving will disconnect Gemini.':''};f.provider.onchange=update;update();
f.onsubmit=e=>{e.preventDefault();if(f.provider.value==='auto'&&!supported()&&!cloudUser)return;const k=f.token.value.trim()||gemKey;if(f.provider.value==='cloud'&&!k){$('#answerNotice').textContent='Enter a Gemini API key.';return}gemKey=f.provider.value==='cloud'?k:'';answerMode=f.provider.value;f.reset();closeModal();render()}
}
function findLesson(q){
 let t=q.toLowerCase().replace(/datastructures?/g,'data structures');
 if(/decision trees?/.test(t))return lessonBy('ml-tree');
 if(/\b(trees?|bst|inorder|preorder|postorder)\b/.test(t))return lessonBy('ds-trees');
 const direct=allLessons().find(l=>t.includes(l.title.toLowerCase()));if(direct)return direct;
 const terms=t.match(/[a-z0-9]+/g)?.filter(w=>w.length>=3&&!['how','why','what','are','the','with','does','tell','give','explain','want','about','topic','example','and','for','this','from','please','you','can','data','structures'].includes(w))||[];
 const candidates=allLessons().map(l=>({l,n:terms.reduce((n,w)=>n+(l.title.toLowerCase().split(/\W+/).includes(w)?4:l.notes.toLowerCase().split(/\W+/).includes(w)?1:0),0)})).sort((a,b)=>b.n-a.n);
 return candidates[0]?.n?candidates[0].l:lessonBy(answerSource)||currentLesson()
}
function libraryAnswer(q){
 const l=findLesson(q);answerSource=l.id;
 const full=l.id==='ds-trees'||q.toLowerCase().includes(l.title.toLowerCase());
 const reply=full?l.notes+'\n\n'+l.example:tutorReply(q,l);
 return {label:'Library · '+l.title,text:reply.startsWith('I cannot answer')?'I couldn’t find that in the library. Open Answer settings to enable generated answers.':reply,lesson:l.id}
}
async function generateAnswer(mode,prompt){
 if(mode==='Supabase Gemini')return (await supa('/functions/v1/study-agent','POST',{prompt})).answer;
 if(mode==='Gemini'){
 const res=await fetch('/api/tutor',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({key:gemKey,prompt}),signal:AbortSignal.timeout(65000)});
 const json=await res.json();if(!res.ok||!json.answer)throw Error(json.error||'No response.');return json.answer
 }
 const model=await globalThis.LanguageModel.create();
 try{return await model.prompt(prompt)}finally{model.destroy()}
}
async function tutorAsk(q){
 q=q.trim();if(!q||answerBusy)return;
 const thread=tutorThread,mode=engine(),history=thread.filter(x=>!x.error).slice(-6).map(x=>[x.role,x.text.slice(0,900)]);
 const prompt='You are LearnWise, a supportive university tutor. Answer the latest question directly in English, even if it changes the subject. For computer science topics explain the concept, give a worked example and include code when requested. Use plain text. Only use the open lesson for ambiguous questions. Be clear about uncertainty.\n'+JSON.stringify({openLesson:currentLesson().title,recentConversation:history,question:q});
 thread.push({role:'user',text:q});answerBusy=true;render();$('.chat-learning')?.scrollTo(0,99999);
 try{const reply=mode==='Library'?libraryAnswer(q):{label:mode+' · Generated',text:await generateAnswer(mode,prompt)};if(!reply.text?.trim())throw Error();thread.push({...reply,role:'assistant'})}
 catch(e){thread.push({role:'assistant',label:'Generation unavailable',error:true,text:(mode==='Gemini'&&e.message.startsWith('Gemini')?e.message:'Unable to generate an answer. Check Answer settings or try again.')});thread.push({...libraryAnswer(q),role:'assistant'})}
 finally{answerBusy=false;if(tutorThread===thread)tutorThread=thread.slice(-18);if(view==='tutor'){render();$('.chat-learning')?.scrollTo(0,99999);$('#ltutorform input')?.focus({preventScroll:true})}}
}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||answerBusy)return;if('engine'in b.dataset)settingsAnswers();if('fresh'in b.dataset){tutorThread=[];answerSource=null;render()}if(b.dataset.retry)tutorAsk(b.dataset.retry)});
