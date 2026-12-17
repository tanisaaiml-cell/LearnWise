import http from 'node:http';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
await import('./scripts/build-worker.mjs');
const worker=(await import('./dist/server/index.js')).default;
const origin='http://127.0.0.1:4173';
http.createServer(async(req,res)=>{
 try{
 if(req.headers.host!=='127.0.0.1:4173'){res.writeHead(403).end();return}
 const url=new URL(req.url,origin);
 if(url.origin!==origin||url.pathname==='/api/academic'){res.writeHead(503).end();return}
 const headers=new Headers(req.headers);headers.delete('oai-authenticated-user-id');
 if(url.pathname==='/api/tutor'){
 if(headers.get('origin')!==origin){res.writeHead(403).end();return}
 headers.set('oai-authenticated-user-id','loopback-demo')
 }
 let body='';req.setEncoding('utf8');for await(const chunk of req){body+=chunk;if(body.length>24000){res.writeHead(413).end();return}}
 const r=await worker.fetch(new Request(url,{method:req.method,headers,body:body||undefined}),{});
 res.writeHead(r.status,Object.fromEntries(r.headers));res.end(Buffer.from(await r.arrayBuffer()))
 }catch{res.writeHead(500).end()}
}).listen(4173,'127.0.0.1',()=>console.log('Open '+origin+'/#studio/guide · Ctrl+C to stop'))
