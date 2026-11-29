export default {async fetch(req){
 const u=new URL(req.url),p=u.pathname.replace(/\/$/,'')||'/';
 if(['/api/videos','/api/streams'].includes(p)){
 try{return Response.json(await feed(p.split('/').pop(),u.searchParams.get('page')),{headers:{'Cache-Control':'public, max-age=25'}})}
 catch{return Response.json({error:'YouTube unavailable'},{status:503})}
 }
 if(!Object.hasOwn(assets,p))return new Response('Topilmadi',{status:404});
 const ext=p.split('.').pop(),bin=ext==='jpg'||ext==='png'||ext==='mp4';
 if(ext==='mp4'){ // Safari/iPhone videoni bo‘laklab (Range) so‘raydi
 const all=(globalThis.__mp4??={})[p]??=Uint8Array.from(atob(assets[p]),c=>c.charCodeAt(0));
 const m=/bytes=(\d*)-(\d*)/.exec(req.headers.get('range')||'');
 const head={'Content-Type':'video/mp4','Accept-Ranges':'bytes','Cache-Control':'public, max-age=3600'};
 if(!m)return new Response(all,{headers:{...head,'Content-Length':String(all.length)}});
 let a=m[1]===''?all.length-Number(m[2]):Number(m[1]),b=m[1]!==''&&m[2]!==''?Number(m[2]):all.length-1;
 if(a>=all.length||a<0)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+all.length}});
 b=Math.min(b,all.length-1);
 return new Response(all.slice(a,b+1),{status:206,headers:{...head,'Content-Range':'bytes '+a+'-'+b+'/'+all.length,'Content-Length':String(b-a+1)}});
 }
 return new Response(bin?Uint8Array.from(atob(assets[p]),c=>c.charCodeAt(0)):assets[p],{headers:{'Content-Type':{jpg:'image/jpeg',png:'image/png',js:'text/javascript; charset=utf-8'}[ext]||'text/html; charset=utf-8','Cache-Control':bin||ext==='js'?'public, max-age=300':'no-cache'}});
}};
