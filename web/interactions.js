(()=>{
 const root=document.documentElement, fine=matchMedia('(hover:hover) and (pointer:fine)'),reduce=matchMedia('(prefers-reduced-motion:reduce)');
 const enabled=()=>!reduce.matches&&root.dataset.motion!=='minimal';
 const cinematic=()=>enabled()&&root.dataset.motion==='cinematic';
 const layer=document.createElement('div');layer.className='lens-layer';layer.setAttribute('aria-hidden','true');
 const ring=document.createElement('div'),label=document.createElement('span');ring.className='focus-ring';ring.append(label);layer.append(ring);
 const dots=Array.from({length:5},(_,i)=>{const el=document.createElement('i');el.style.opacity=.58-i*.1;el.style.width=el.style.height=(4-i*.5)+'px';layer.append(el);return {el,x:0,y:0}});
 document.body.append(layer);
 let x=0,y=0,rx=0,ry=0,raf=0,active=false,card=null;
 function clear(){active=false;layer.hidden=true;cancelAnimationFrame(raf);raf=0;card?.classList.remove('lit-card');card=null}
 clear();
 function frame(){
  raf=0;if(!active||!enabled())return clear();
  rx+=(x-rx)*.32;ry+=(y-ry)*.32;
  ring.style.transform='translate3d('+rx+'px,'+ry+'px,0)';
  let dx=rx,dy=ry;
  if(cinematic())for(const dot of dots){
   dot.x+=(dx-dot.x)*.49;dot.y+=(dy-dot.y)*.49;dx=dot.x;dy=dot.y;
   dot.el.style.transform='translate3d('+dx+'px,'+dy+'px,0)';
  }
  if(Math.abs(x-dx)+Math.abs(y-dy)>.4)raf=requestAnimationFrame(frame);else layer.classList.remove('moving');
 }
 const action='a,button,summary,[role=button]';
 document.addEventListener('pointermove',e=>{
  if(!fine.matches||!enabled()||e.pointerType!=='mouse'||e.target.closest('input,textarea,select,video,iframe,dialog,[contenteditable]'))return clear();
  x=e.clientX;y=e.clientY;
  if(!active){active=true;layer.hidden=false;rx=x;ry=y;dots.forEach(d=>{d.x=x;d.y=y})}
  const target=e.target.closest(action);
  const mode=target?.matches('.gallery-item,.hero-inset')?'View':target?.matches('.film-media')?'Play':target?.matches('.project-visual')?'Open':'';
  ring.dataset.mode=mode?'lens':target?'link':'idle';
  if(label.textContent!==mode)label.textContent=mode;
  label.style.left=x>innerWidth-106?'-85px':'34px';
  const next=e.target.closest('.project-card,.skill-card,.award-card,.repo-card,.contact-profile,.metric,.item,.film-card,.signal-item');
  if(card!==next){card?.classList.remove('lit-card');card=next;card?.classList.add('lit-card')}
  if(card){const r=card.getBoundingClientRect();card.style.setProperty('--lx',x-r.left+'px');card.style.setProperty('--ly',y-r.top+'px')}
  if(cinematic())layer.classList.add('moving');
  if(!raf)raf=requestAnimationFrame(frame);
 },{passive:true});
 for(const event of ['pointerleave','pointercancel','keydown','visibilitychange','scroll'])document.addEventListener(event,clear,{passive:true});
 window.addEventListener('blur',clear);reduce.addEventListener('change',clear);fine.addEventListener('change',clear);
 document.addEventListener('pointerdown',e=>{
  if(!enabled()||e.button!==0||!e.target.closest(action)||e.target.closest('dialog'))return;
  const wave=document.createElement('i');wave.className='click-wave';wave.setAttribute('aria-hidden','true');wave.style.left=e.clientX+'px';wave.style.top=e.clientY+'px';document.body.append(wave);
  const a=wave.animate([{transform:'scale(.15)',opacity:.9},{transform:'scale(1)',opacity:0}],{duration:410,easing:'ease-out'});a.onfinish=a.oncancel=()=>wave.remove();
 },{passive:true});
 const animate=(el,frames,duration,delay=0)=>{if(enabled())el.animate(frames,{duration,delay,easing:'cubic-bezier(.22,.75,.25,1)',fill:'backwards'})};
 const rise=[{opacity:.3,translate:'0 12px'},{opacity:1,translate:'0 0'}];
 if('IntersectionObserver' in window){
  const obs=new IntersectionObserver(entries=>entries.forEach(({target:t,isIntersecting})=>{
   if(!isIntersecting)return;obs.unobserve(t);if(!enabled())return;
   if(t.matches('h2'))animate(t,[{clipPath:'inset(-12% 100% -12% -5%)'},{clipPath:'inset(-12% -5% -12% -5%)'}],650);
   else if(t.matches('.about-photo,.drone-feature-image'))animate(t,[{clipPath:'inset(10% 0 10% 0)',scale:'.97'},{clipPath:'inset(0)',scale:'1'}],800);
   else if(t.matches('.skill-tags,.tags,.film-toolkit'))[...t.children].forEach((n,i)=>animate(n,rise,380,Math.min(i*45,360)));
   else animate(t,rise,480);
  }),{threshold:.12});
  document.querySelectorAll('main .section h2,.about-photo,.drone-feature-image,.skill-tags,.tags,.film-toolkit,.repo-card,.journey-intro,.project-info,.film-info,.contact-copy').forEach(el=>obs.observe(el));
 }
 const panel=document.querySelector('#panel');
 if(panel)new MutationObserver(()=>{if(panel.firstElementChild)animate(panel,rise,280)}).observe(panel,{childList:true});
 document.querySelectorAll('dialog').forEach(d=>new MutationObserver(()=>{if(d.open){clear();animate(d,[{opacity:0,scale:'.97'},{opacity:1,scale:'1'}],260)}}).observe(d,{attributes:true,attributeFilter:['open']}));
 document.addEventListener('click',e=>{
  const btn=e.target.closest('[data-repo-view],.filters button,.repo-filter,#nextPhoto,#prevPhoto');
  if(btn)animate(btn,[{scale:'.94'},{scale:'1'}],280);
 });
})();
