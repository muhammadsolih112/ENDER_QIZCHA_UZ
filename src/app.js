const kind=location.pathname.startsWith('/strimlar')?'streams':'videos',home=window.ENDER_HOME??location.pathname==='/';
const grid=document.querySelector('#cards'),more=document.querySelector('#more'),statusLine=document.querySelector('#status');
const reducedMotion=false; // animatsiyalar har doim yoqilgan
let cursor=null,items=[],busy=false,expanded=false;
let lastCards;
const revealed=new Set();
document.documentElement.classList.add('js');

// --- Kartalar: qator bo‘yicha 70 ms farq bilan, 18 px pastdan ko‘tarilib ochiladi ---
let revealQueue=[],revealTimer=0;
const cardObserver='IntersectionObserver' in window?new IntersectionObserver(entries=>{
 for(const entry of entries)if(entry.isIntersecting){revealQueue.push(entry.target);cardObserver.unobserve(entry.target)}
 if(revealQueue.length&&!revealTimer)revealTimer=requestAnimationFrame(flushReveal);
},{threshold:.12,rootMargin:'0px 0px -4% 0px'}):null;
function flushReveal(){
 revealTimer=0;
 const batch=revealQueue.splice(0).map(el=>({el,box:el.getBoundingClientRect()}));
 batch.sort((a,b)=>Math.round(a.box.top-b.box.top)||a.box.left-b.box.left);
 batch.forEach(({el},i)=>{
  el.style.setProperty('--delay',Math.min(i,9)*70+'ms');
  el.classList.remove('pending');el.classList.add('shown');
  revealed.add(el.dataset.id);
  el.addEventListener('animationend',()=>el.classList.remove('shown'),{once:true});
 });
}
function render(){
 const list=home?items.slice(0,3):items;
 const state=JSON.stringify(list);more.hidden=!cursor||home;if(state===lastCards)return;lastCards=state;
 grid.replaceChildren();
 for(const v of list){
 const a=document.createElement('a');a.className='panel card';a.href='https://www.youtube.com/watch?v='+v.id;
 const pic=document.createElement('img');pic.src='https://i.ytimg.com/vi/'+v.id+'/hqdefault.jpg';pic.alt='';pic.loading='lazy';
 const t=document.createElement('strong');t.textContent=v.title; a.append(pic,t);
 if(v.live){const badge=document.createElement('b');badge.className='onair';badge.textContent='● JONLI';a.append(badge)}
 a.dataset.id=v.id;a.dataset.title=v.title;
 if(cardObserver&&!reducedMotion&&!revealed.has(v.id)){a.classList.add('pending');cardObserver.observe(a)}
 grid.append(a)}
 more.hidden=!cursor||home;
}
async function update(append=false){
 if(busy)return;busy=true;more.disabled=true;
 try{const res=await fetch('/api/'+kind+(append?'?page='+encodeURIComponent(cursor):''));if(!res.ok)throw Error();
 const data=await res.json();if(append){expanded=true;items.push(...data.items.filter(v=>!items.some(old=>old.id===v.id)));cursor=data.next}
 else if(expanded){const ids=new Set(data.items.map(v=>v.id));items=[...data.items,...items.filter(v=>!ids.has(v.id)).map(v=>({...v,live:false}))]}
 else{items=data.items;cursor=data.next}
 render();statusLine.textContent=kind==='streams'?(items.some(v=>v.live)?'Kanal hozir jonli efirda.':'Hozir faol jonli efir ko‘rinmayapti.'):'';
 }catch{statusLine.textContent='YouTube bilan bog‘lanib bo‘lmadi. Oxirgi yuklangan ro‘yxat ko‘rsatilmoqda.'}
 finally{busy=false;more.disabled=false}
}
const observer='IntersectionObserver' in window?new IntersectionObserver(entries=>{
 for(const entry of entries)if(entry.isIntersecting){entry.target.classList.add('arrived');observer.unobserve(entry.target)}
},{threshold:.08}):null;
document.querySelectorAll('.about,.row,.catalog-head').forEach(el=>observer?.observe(el));
// Stream Room: avval sarlavha, keyin surat 20 px pastdan ko‘tariladi
const room=document.querySelector('.stream-room');
if(room){if('IntersectionObserver' in window){const ro=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){room.classList.add('in');ro.disconnect()}},{threshold:.18});ro.observe(room)}else room.classList.add('in')}
const progress=document.querySelector('.progress');
const topBar=document.querySelector('body>header');
function scrollProgress(){const max=document.documentElement.scrollHeight-innerHeight;progress.style.transform='scaleX('+(max?Math.min(1,Math.max(0,scrollY/max)):0)+')';topBar?.classList.toggle('scrolled',scrollY>12)}
addEventListener('scroll',scrollProgress,{passive:true});scrollProgress();

// --- Video pleyer (fon 3D sahnasi dialog ochiq paytda to‘xtaydi) ---
const dialog=document.querySelector('.player'),screen=document.querySelector('#screen');
let savedScroll=0,hideCover=null;
function openVideo(card){
 savedScroll=scrollY;
 const img=card.querySelector('img'),from=(img||card).getBoundingClientRect();
 document.querySelector('#playing').textContent=card.dataset.title;
 document.querySelector('#watch').href=card.href;
 const frame=document.createElement('iframe');frame.title=card.dataset.title;frame.allow='autoplay; encrypted-media; fullscreen; picture-in-picture';frame.referrerPolicy='strict-origin-when-cross-origin';
 frame.src='https://www.youtube.com/embed/'+card.dataset.id+'?playsinline=1&autoplay=1';
 // Tanlangan videoning aynan o‘sha muqovasi pleyer ustida turadi, YouTube tayyor bo‘lgach yo‘qoladi.
 const cover=new Image();cover.className='cover';cover.alt='';cover.src=img?.currentSrc||img?.src||'';
 screen.replaceChildren(frame,cover);
 dialog.classList.add('opening');
 dialog.showModal();
 window.EnderWorld?.pause?.('video');
 const to=screen.getBoundingClientRect();
 const fly=cover.cloneNode();fly.className='fly';
 const box=r=>({left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'});
 Object.assign(fly.style,box(from));dialog.append(fly);
 const anim=fly.animate([{...box(from),borderRadius:'12px'},{...box(to),borderRadius:'0px'}],{duration:280,easing:'cubic-bezier(.2,.8,.25,1)',fill:'forwards'});
 let opened=false,ready=false;
 const finish=()=>{if(opened)return;opened=true;dialog.classList.remove('opening');setTimeout(()=>fly.remove(),230)};
 anim.onfinish=finish;setTimeout(finish,400);
 hideCover=()=>{if(ready)return;ready=true;setTimeout(()=>{cover.classList.add('gone');setTimeout(()=>cover.remove(),450)},opened?120:420)};
 frame.addEventListener('load',()=>hideCover?.(),{once:true});
 setTimeout(()=>hideCover?.(),6000);
}
grid?.addEventListener('click',event=>{
 const card=event.target.closest('a[data-id]');
 if(!card||event.ctrlKey||event.metaKey||event.shiftKey||typeof dialog.showModal!=='function')return;
 event.preventDefault();
 openVideo(card);
});
document.querySelector('#close').onclick=()=>dialog.close();
dialog.addEventListener('close',()=>{
 hideCover=null;screen.replaceChildren(); // iframe o‘chiriladi — ovoz to‘xtaydi
 dialog.querySelectorAll('.fly').forEach(f=>f.remove());dialog.classList.remove('opening');
 window.EnderWorld?.resume?.('video');
 const y=savedScroll;window.scrollTo({top:y,behavior:'instant'});requestAnimationFrame(()=>window.scrollTo({top:y,behavior:'instant'}));
});
dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});

// --- Telefonda bosish effekti (bitta bosishda pleyer ochiladi) ---
grid?.addEventListener('pointerdown',event=>{
 const card=event.target.closest('.card');if(!card)return;
 card.classList.remove('pressed');void card.offsetWidth;card.classList.add('pressed');
 setTimeout(()=>card.classList.remove('pressed'),260);
});

// --- Kompyuterda: kursor tomonga ko‘pi bilan 4° egilish ---
if(matchMedia('(hover:hover) and (pointer:fine)').matches&&!reducedMotion){
 grid?.addEventListener('pointermove',event=>{
  if(event.pointerType!=='mouse')return;
  const card=event.target.closest('.card');if(!card)return;
  const box=card.getBoundingClientRect();
  let nx=(event.clientX-box.left)/box.width*2-1,ny=(event.clientY-box.top)/box.height*2-1;
  const len=Math.hypot(nx,ny);if(len>1){nx/=len;ny/=len}
  card.classList.add('hovering');
  card.style.setProperty('--ry',(nx*4).toFixed(2)+'deg');
  card.style.setProperty('--rx',(-ny*4).toFixed(2)+'deg');
 });
 grid?.addEventListener('pointerout',event=>{
  const card=event.target.closest('.card');if(card&&!card.contains(event.relatedTarget)){card.classList.remove('hovering');card.style.removeProperty('--rx');card.style.removeProperty('--ry')}
 });
}

if(grid){items=JSON.parse(document.querySelector('#initial').textContent);render();update();more.onclick=()=>update(true);setInterval(()=>{if(!document.hidden)update()},60000)}

// --- Jonli 3D skin: salomlashish harakati ---
// Bir sikl 4.2 s: ko‘tarish 0.7 s → ikki marta silkitish 1.4 s → tushirish 0.7 s → tanaffus 1.4 s.
window.EnderPose=function(t){
 const s=t%4.2,ease=x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2,step=(a,b,x)=>{const k=Math.min(1,Math.max(0,(x-a)/(b-a)));return k*k*(3-2*k)};
 let raise=0,wave=0;
 if(s<.7)raise=ease(s/.7);
 else if(s<2.1){raise=1;const p=(s-.7)/1.4;wave=Math.sin(p*Math.PI*4)*step(0,.16,p)*(1-step(.84,1,p))}
 else if(s<2.8)raise=1-ease((s-2.1)/.7);
 return {raise,wave};
};
const studio=document.querySelector('.studio'),stage=studio.querySelector('.stage');
const figure=studio.querySelector('.figure'),arm=studio.querySelector('.armWave'),head=studio.querySelector('.head');
let poseFrame=0,viewer=null;
function cssPose(now,start){
 const t=(now-start)/1000,p=EnderPose(t);
 arm.style.transform='rotateZ('+(p.raise*146+p.wave*21)+'deg) rotateX('+(-14*p.raise)+'deg)';
 head.style.transform='rotateZ('+(-(p.raise*9.5+p.wave*1.5))+'deg)';
 figure.style.transform='translateY('+(-2*Math.sin(t*1.6))+'px) rotateX(-7deg) rotateY(-18deg)';
 poseFrame=requestAnimationFrame(n=>cssPose(n,start));
}
function openProfile(){
 if(typeof studio.showModal!=='function')return;
 studio.showModal();
 window.EnderWorld?.pause?.('profile');
 cancelAnimationFrame(poseFrame);
 if(!viewer&&window.EnderWorld?.skin){viewer=window.EnderWorld.skin(stage);if(viewer)stage.classList.add('has3d')}
 if(viewer)viewer.start();
 else{const start=performance.now();cssPose(start,start)}
}
function stopProfile(){cancelAnimationFrame(poseFrame);poseFrame=0;viewer?.stop();window.EnderWorld?.resume?.('profile')}
studio.addEventListener('close',stopProfile);
studio.addEventListener('click',e=>{if(e.target===studio)studio.close()});
document.querySelectorAll('.portrait').forEach(button=>button.onclick=openProfile);
studio.querySelector('.studio-close').onclick=()=>studio.close();
window.EnderProfile={state:()=>({open:studio.open,mode:viewer?'webgl':'css',cssAnimating:!!poseFrame,...(viewer?.state()||{})})};

// --- Stream Room videosi: ekranga kirganda o‘zi o‘ynaydi, chiqqanda to‘xtaydi ---
const roomVideo=document.querySelector('.room-video'),roomSound=document.querySelector('.room-sound');
if(roomVideo){
 roomVideo.muted=true;
 const tryPlay=()=>{const p=roomVideo.play();if(p&&p.catch)p.catch(()=>{})};
 if('IntersectionObserver' in window){new IntersectionObserver(es=>{for(const e of es){if(e.isIntersecting)tryPlay();else roomVideo.pause()}},{threshold:.35}).observe(roomVideo)}else tryPlay();
 document.addEventListener('visibilitychange',()=>{if(document.hidden)roomVideo.pause()});
 roomSound?.addEventListener('click',()=>{roomVideo.muted=!roomVideo.muted;roomSound.setAttribute('aria-pressed',String(!roomVideo.muted));roomSound.setAttribute('aria-label',roomVideo.muted?'Ovozni yoqish':'Ovozni o‘chirish');tryPlay()});
}
