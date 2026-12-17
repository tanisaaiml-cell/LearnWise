export async function handle(req,env,http){
 const origin=req.headers.get('origin'),allowed=(env.LEARNWISE_ORIGINS||'').split(',').map(x=>x.trim());
 if(!origin||!allowed.includes(origin))return new Response(null,{status:403});
 const headers={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'authorization,apikey,content-type','Access-Control-Allow-Methods':'POST,OPTIONS','Cache-Control':'no-store','Vary':'Origin'};
 const send=(status,obj)=>Response.json(obj,{status,headers});
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
 const authorization=req.headers.get('authorization');
 if(!authorization?.startsWith('Bearer '))return send(401,{error:'Sign in first.'});
 if(req.method!=='POST'||!req.headers.get('content-type')?.startsWith('application/json'))return send(400,{error:'Invalid request.'});
 try{
 const auth={authorization,apikey:env.SUPABASE_ANON_KEY,'Content-Type':'application/json'};
 const user=await http(env.SUPABASE_URL+'/auth/v1/user',{headers:auth});
 if(!user.ok||!(await user.json()).id)return send(401,{error:'Sign in again.'});
 const raw=await req.text();if(raw.length>18000)return send(413,{error:'Shorten the request.'});
 const {prompt}=JSON.parse(raw);
 if(typeof prompt!=='string'||!prompt.trim())return send(400,{error:'Missing question.'});
 if(!env.GEMINI_API_KEY)return send(503,{error:'Gemini is not configured.'});
 const quota=await http(env.SUPABASE_URL+'/rest/v1/rpc/learnwise_take_call',{method:'POST',headers:auth,body:'{}'});
 if(!quota.ok)return send(503,{error:'Check the database migration.'});
 if(await quota.json()!==true)return send(429,{error:'Daily study limit reached.'});
 const model=env.GEMINI_MODEL||'gemini-2.5-flash';
 if(!/^[a-z0-9.-]+$/.test(model))return send(500,{error:'Check model settings.'});
 const r=await http('https://generativelanguage.googleapis.com/v1beta/models/'+model+':generateContent',{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':env.GEMINI_API_KEY},body:JSON.stringify({contents:[{role:'user',parts:[{text:prompt}]}],generationConfig:{maxOutputTokens:3000}}),signal:AbortSignal.timeout(50000)});
 if(!r.ok)return send(502,{error:'Gemini request failed. Check model, access and quota.'});
 const answer=(await r.json()).candidates?.[0]?.content?.parts?.filter(p=>!p.thought).map(p=>p.text).join('').trim();
 return answer?send(200,{answer}):send(502,{error:'No answer returned.'});
 }catch{return send(500,{error:'Study agent unavailable.'})}
}
