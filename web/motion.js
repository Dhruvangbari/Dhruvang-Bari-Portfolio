(() => {
  const root=document.documentElement, reduced=matchMedia('(prefers-reduced-motion: reduce)');
  if(reduced.matches||root.dataset.motion==='minimal')return;
  const stage=document.getElementById('stage');
  if(stage){const overlay=document.createElement('div');overlay.className='viewfinder-overlay';overlay.setAttribute('aria-hidden','true');const scan=document.createElement('div');scan.className='scan-bar';overlay.append(scan);stage.append(overlay);}
  document.querySelectorAll('.gallery-item').forEach(el=>{const corner=document.createElement('i');corner.className='lens-corners';corner.setAttribute('aria-hidden','true');el.append(corner);});
  if(root.dataset.motion==='cinematic'&&'IntersectionObserver' in window){
    const groups=['.skill-grid','.milestone-awards','.film-grid','.timeline','.contact-profiles'];
    const obs=new IntersectionObserver(entries=>{for(const entry of entries){if(entry.isIntersecting){entry.target.classList.add('motion-visible');obs.unobserve(entry.target);}}},{threshold:.08,rootMargin:'0px 0px 40px'});
    groups.forEach(sel=>document.querySelectorAll(sel).forEach(group=>[...group.children].forEach((el,i)=>{el.classList.add('motion-reveal');el.style.setProperty('--motion-delay',Math.min(i,5)*65+'ms');obs.observe(el);})));
    document.querySelectorAll('.gallery-item').forEach((el,i)=>{el.classList.add('motion-reveal');el.style.setProperty('--motion-delay',Math.min(i,4)*55+'ms');obs.observe(el);});
  }
})();

// Animate the owner's current text, retaining the original accessible heading.
(() => {
 const root=document.documentElement, home=document.querySelector('#home');
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 if(!home||reduce.matches||root.dataset.motion==='minimal'||!Element.prototype.animate)return;
 const rich=root.dataset.motion==='cinematic', small=matchMedia('(max-width:700px)').matches;
 const speed=(small?.72:1)*(rich?1:.78), active=new Set();
 const play=(node,frames,delay=0,duration=620)=>{
   if(!node||reduce.matches)return;
   const anim=node.animate(frames,{duration:duration*speed,delay:delay*speed,easing:'cubic-bezier(.18,.78,.22,1)',fill:'backwards'});
   active.add(anim); anim.finished.then(()=>active.delete(anim),()=>active.delete(anim));
   return anim;
 };
 reduce.addEventListener('change',()=>{if(reduce.matches)for(const a of active)a.cancel()});
 const rise=[{opacity:0,transform:'translateY(15px)'},{opacity:1,transform:'translateY(0)'}];
 home.classList.add('opening-sequence');
 const h=home.querySelector('h1');
 h.setAttribute('aria-label',[...h.children].map(n=>n.textContent.trim()).join(' '));
 let index=0;
 for(const line of h.querySelectorAll('.name-line')){
   line.setAttribute('aria-hidden','true');
   if(!rich||line.textContent.length>18||/[^a-zA-Z. ]/.test(line.textContent)){play(line,rise,90+index*32);index+=5;continue}
   for(const node of [...line.childNodes]){
     if(node.nodeType!==3)continue;
     const frag=document.createDocumentFragment(),letters=[];
     for(const c of node.data){
       if(c===' '){frag.append(c);continue}
       const span=document.createElement('span');span.className='opening-letter';span.textContent=c;frag.append(span);letters.push(span);
     }
     node.replaceWith(frag);
     letters.forEach(letter=>play(letter,[{opacity:0,transform:'translateY(.38em) rotate(5deg)'},{opacity:1,transform:'none'}],50+index++*32,550));
   }
   play(line.querySelector('.period'),[{opacity:0,transform:'scale(.2)'},{opacity:1,transform:'scale(1.25)',offset:.7},{opacity:1,transform:'scale(1)'}],440,380);
 }
 play(home.querySelector('.intro-line'),rise,0,480);
 play(home.querySelector('.hero-statement'),[{opacity:0,clipPath:'inset(-8% 0 105% -5%)'},{opacity:1,clipPath:'inset(-8% -5% -8% -5%)'}],290,660);
 play(home.querySelector('.hero-detail'),rise,430);
 home.querySelectorAll('.actions a,.hero-profiles a,.hero-foot').forEach((el,i)=>play(el,rise,490+i*48,460));
 const stage=home.querySelector('.hero-stage');
 play(stage,[{opacity:.25,clipPath:'inset(0 45% 0 45% round 8px)'},{opacity:1,clipPath:'inset(0 0 0 0 round 8px)'}],0,850);
 if(rich)play(stage.querySelector('.portrait img'),[{scale:'1.10',filter:'saturate(.3)'},{scale:'1',filter:'saturate(.87)'}],0,1280);
 stage.querySelectorAll('.stage-top,.stage-bottom').forEach((el,i)=>play(el,rise,450+i*100));
 const strip=document.querySelector('.signal-strip');
 if(strip&&'IntersectionObserver' in window){
   const obs=new IntersectionObserver(entries=>{
     if(!entries[0].isIntersecting)return;
     obs.disconnect();
     strip.querySelectorAll('.signal-item').forEach((el,i)=>play(el,rise,60*i,520));
   });obs.observe(strip);
 }
 if(rich&&matchMedia('(hover:hover) and (pointer:fine)').matches){
   stage.addEventListener('pointerenter',()=>play(stage.querySelector('.portrait-frame'),[{transform:'scale(.96)',opacity:.45},{transform:'scale(1)',opacity:1}],0,460));
 }
})();
