export async function tutor(request){
 const send=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
 if(!request.headers.get('oai-authenticated-user-id'))return send({},401);
 if(request.method!=='POST'||request.headers.get('origin')!==new URL(request.url).origin||!request.headers.get('content-type')?.startsWith('application/json'))return send({},403);
 try{
 const raw=await request.text();if(raw.length>20000)return send({},413);
 const {key,prompt}=JSON.parse(raw);
 if(typeof key!=='string'||!/^[\w-]{15,240}$/.test(key)||typeof prompt!=='string'||!prompt.trim())return send({error:'Gemini needs a valid API key and question.'},400);
 const root='https://generativelanguage.googleapis.com/v1beta/models',headers={'x-goog-api-key':key,'Content-Type':'application/json'};
 const error=r=>send({error:r.status===429?'Gemini quota reached. Please try later.':[400,401,403].includes(r.status)?'Gemini rejected the request. Check your key and model access.':'Gemini is unavailable. Please try again.'},502);
 const list=await fetch(root+'?pageSize=100',{headers,signal:AbortSignal.timeout(10000)});if(!list.ok)return error(list);
 const models=(await list.json()).models?.filter(m=>/^models\/gemini-\d+(\.\d+)?-flash(-lite)?$/.test(m.name)&&m.supportedGenerationMethods?.includes('generateContent')).sort((a,b)=>b.name.localeCompare(a.name,undefined,{numeric:true}));
 const model=models?.find(m=>m.name.endsWith('-flash'))||models?.[0];if(!model)return send({error:'Gemini Flash is unavailable for this key.'},503);
 const r=await fetch(root+'/'+model.name.slice(7)+':generateContent',{method:'POST',headers,body:JSON.stringify({contents:[{role:'user',parts:[{text:prompt}]}]}),signal:AbortSignal.timeout(50000)});
 if(!r.ok)return error(r);
 const answer=(await r.json()).candidates?.[0]?.content?.parts?.filter(p=>!p.thought).map(p=>p.text).join('\n').trim();
 return answer?send({answer}):send({error:'Gemini returned no answer. Try rephrasing.'},502)
 }catch{return send({error:'Gemini could not complete the request.'},502)}
}
