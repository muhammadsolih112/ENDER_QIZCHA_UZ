import http from 'node:http';
import fs from 'node:fs';
// .env faylidagi sozlamalar (masalan, INSTAGRAM_TOKEN=...) serverga o‘qiladi.
try{for(const line of fs.readFileSync('.env','utf8').split(/\r?\n/)){const m=line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);if(m&&!process.env[m[1]])process.env[m[1]]=m[2].replace(/^["']|["']$/g,'')}}catch{}
import worker from './dist/server/index.js';
http.createServer(async(req,res)=>{
 try{
 const result=await worker.fetch(new Request(new URL(req.url,'http://localhost:3000'),{headers:Object.entries(req.headers).filter(([,v])=>typeof v==='string')}));
 res.writeHead(result.status,Object.fromEntries(result.headers));
 res.end(Buffer.from(await result.arrayBuffer()));
 }catch{res.writeHead(500);res.end('Server xatosi')}
}).listen(3000,()=>console.log('http://localhost:3000'));
