(() => {
  "use strict";
  document.documentElement.classList.add('js');
  const $ = (q, root=document) => root.querySelector(q);
  const $$ = (q, root=document) => Array.from(root.querySelectorAll(q));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const menuBtn = $('#menuBtn'), navlinks = $('#navlinks');
  const hideMenu = () => { navlinks.classList.remove('open'); menuBtn.setAttribute('aria-expanded','false'); menuBtn.setAttribute('aria-label','Open navigation'); };
  menuBtn.addEventListener('click', () => {
    const isOpen = navlinks.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded',String(isOpen));
    menuBtn.setAttribute('aria-label',isOpen?'Close navigation':'Open navigation');
  });
  $$('#navlinks a').forEach(link => link.addEventListener('click',hideMenu));
  document.addEventListener('pointerdown', e => { if(navlinks.classList.contains('open') && !e.target.closest('.nav')) hideMenu(); }, {passive:true});
  document.addEventListener('keydown', e => { if(e.key==='Escape'&&navlinks.classList.contains('open')) hideMenu(); });
  const progress = $('#progress');
  const navAnchors = $$('#navlinks a');
  const navSections = navAnchors.map(a=>$(a.getAttribute('href'))).filter(el=>el&&!el.hidden).sort((a,b)=>a.compareDocumentPosition(b)&4?-1:1);
  let scheduled=false;
  const updateScroll=()=>{
    scheduled=false;
    const max=document.documentElement.scrollHeight-innerHeight;
    progress.style.width=(max>0?Math.min(100,scrollY/max*100):0)+'%';
    let active=navSections[0];
    for(const section of navSections){if(section.getBoundingClientRect().top<=145)active=section;}
    navAnchors.forEach(a=>{if(active&&a.getAttribute('href')==='#'+active.id)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
  };
  addEventListener('scroll',()=>{if(!scheduled){scheduled=true;requestAnimationFrame(updateScroll);}}, {passive:true});
  addEventListener('resize',updateScroll,{passive:true});updateScroll();

  // Scroll entrances are one-time, and never block interaction or no-JS fallback.
  const revealEls=$$('.reveal');
  if('IntersectionObserver' in window && !reduced.matches && document.documentElement.dataset.motion!=='minimal'){
    const observer=new IntersectionObserver(entries=>{
      entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('visible');observer.unobserve(e.target);}});
    },{threshold:.05,rootMargin:'0px 0px 100px 0px'});
    revealEls.forEach(el=>observer.observe(el));
  }else revealEls.forEach(el=>el.classList.add('visible'));

  // Filter portfolio projects.
  const filterButtons=$$('.filters button');
  const cards=$$('.project-card');
  filterButtons.forEach(button=>button.addEventListener('click',()=>{
    const filter=button.dataset.filter;
    filterButtons.forEach(b=>{b.classList.toggle('active',b===button);b.setAttribute('aria-pressed',String(b===button));});
    cards.forEach(card=>{
      const show=filter==='all'||card.dataset.category===filter;
      card.hidden=!show;
      if(show)card.classList.add('visible');
    });
    updateScroll();
  }));

  const projects={
    neo:{title:'NEO RGB Studio',type:'IoT · Personal build',description:'A connected desktop lighting system built around an ESP32 and addressable RGB LEDs. The goal is to make the entire workspace respond naturally to what is happening on the computer.',points:['Real-time display synchronization and audio-reactive lighting modes.','Interactive brightness and coverage tuning, with special handling for near-black screen content.','Experimenting with stable frame delivery, color accuracy and flicker reduction.'],stack:['ESP32','WS2812B','PC software','Serial communication'],status:'A personal prototype being refined for smoother, more accurate lighting.'},
    drone:{title:'PlutoFlightAR',type:'AR · Team prototype',description:'An augmented reality drone flight simulator developed around Unity and responsive touch controls. Team Crazzy presented an AR-based drone simulation at the SYNERGY 2026 Hardware Simulation Hackathon.',points:['A landscape-first interface with a simplified controller overlay.','Flight state and physics logic for responsive movement.','Team-based hardware simulation, iterative development and presentation.'],stack:['Unity','C#','AR','Flight physics'],status:'The team achieved 1st Runner-Up at SYNERGY 2026, according to a teammate’s public LinkedIn post. The project visual is an illustrative simulator mockup.',source:'https://in.linkedin.com/in/sarasbari',sourceLabel:'View the team’s public update'},
    deepfake:{title:'Deepfake detection ecosystem',type:'AI / Blockchain · Recursion 7.0',description:'A Team Crazzy hackathon project focused on identifying AI-generated or manipulated images and videos, and recording authenticity information using blockchain for media judged original.',points:['Media analysis at upload and blockchain-backed verification records.','The team described an ecosystem including a REST API, web interface, Flutter mobile app, browser extension and developer SDK.','Hash-based integrity checks, architecture planning and scalable verification were areas of exploration.'],stack:['AI / ML','Blockchain','REST API','Flutter','Web'],status:'A collaborative hackathon prototype. The team reported a Top 30 selection from more than 2,000 teams at Recursion 7.0; detection accuracy has not been independently benchmarked here.',source:'https://in.linkedin.com/in/saras-bari-5b54b3278',sourceLabel:'View the team’s public update'},
    csi:{title:'ESP32 CSI human detection',type:'IoT · Experiment',description:'A wireless sensing experiment using Channel State Information (CSI) from an ESP32, exploring changes in Wi-Fi signals as a possible way to infer human presence.',points:['Capture CSI samples from Wi-Fi communication using an ESP32 development board.','Stream and inspect data with a Python serial workflow.','Explore signal variations and practical limitations of camera-free sensing.'],stack:['ESP32','Wi-Fi CSI','Python','Serial'],status:'Experimental work; presence-detection performance has not been claimed or benchmarked.'}
  };
  Object.assign(projects,window.cmsProjectDetails||{});
  const projectDialog=$('#projectDialog'), dialogBody=$('#dialogBody');
  const make = (tag,cls,content) => {const el=document.createElement(tag);if(cls)el.className=cls; if(content)el.textContent=content;return el;};
  const openProject = key => {
    const p=projects[key]; if(!p)return;
    dialogBody.replaceChildren();
    dialogBody.append(make('div','eyebrow',p.type),make('h2','',p.title),make('p','',p.description),make('h3','','Project highlights'));
    const list=make('ul');p.points.forEach(t=>list.append(make('li','',t)));dialogBody.append(list,make('h3','','Technology'));
    const tags=make('div','tags');p.stack.forEach(t=>tags.append(make('span','',t)));dialogBody.append(tags,make('h3','','Project status'),make('p','',p.status));if(p.source){const link=make('a','dialog-source',p.sourceLabel||'Project source');link.href=p.source;link.target='_blank';link.rel='noopener noreferrer';dialogBody.append(link);}projectDialog.showModal();
  };
  $$('[data-project]').forEach(el=>el.addEventListener('click',()=>openProject(el.dataset.project)));
  $('#closeDialog').addEventListener('click',()=>projectDialog.close());
  projectDialog.addEventListener('click', e=>{if(e.target===projectDialog)projectDialog.close();});

  const photoDialog=$('#photoDialog'), photoFull=$('#photoFull'), photoCaption=$('#photoCaption');
  const photos=$$('.gallery-item');let currentPhoto=0;
  function displayPhoto(index){
    currentPhoto=(index+photos.length)%photos.length;
    const item=photos[currentPhoto];
    photoFull.src=$('img',item).getAttribute('src');
    photoFull.alt=$('img',item).alt;
    photoCaption.textContent=item.dataset.caption+' · '+(currentPhoto+1)+' / '+photos.length;
    if(!reduced.matches && typeof photoFull.animate==='function')photoFull.animate([{opacity:.45,transform:'scale(.985)'},{opacity:1,transform:'scale(1)'}],{duration:320,easing:'cubic-bezier(.2,.7,.3,1)'});
  }
  photos.forEach((item,index)=>item.addEventListener('click',()=>{displayPhoto(index);photoDialog.showModal();}));
  $('#closePhoto').addEventListener('click',()=>photoDialog.close());
  $('#prevPhoto').addEventListener('click',()=>displayPhoto(currentPhoto-1));
  $('#nextPhoto').addEventListener('click',()=>displayPhoto(currentPhoto+1));
  photoDialog.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'){e.preventDefault();displayPhoto(currentPhoto-1);}if(e.key==='ArrowRight'){e.preventDefault();displayPhoto(currentPhoto+1);}});
  photoDialog.addEventListener('click',e=>{if(e.target===photoDialog)photoDialog.close();});
  for(const dialog of [projectDialog,photoDialog]){
    new MutationObserver(()=>{document.body.style.overflow=(projectDialog.open||photoDialog.open)?'hidden':'';}).observe(dialog,{attributes:true,attributeFilter:['open']});
  }

  $('#copyHandle').addEventListener('click',async()=>{
    const status=$('#copyStatus');
    try{await navigator.clipboard.writeText(document.querySelector('a.contact-profile[href*="instagram.com"] small')?.textContent||'@dhruvang_bari_28');status.textContent='Instagram handle copied.';}
    catch{status.textContent='Instagram: '+(document.querySelector('a.contact-profile[href*="instagram.com"] small')?.textContent||'@dhruvang_bari_28');}
  });

  // Pointer accent retains the system cursor for precision and keyboard usability.
  const finePointer=matchMedia('(hover:hover) and (pointer:fine)');
  // Camera-like close-ups follow a desktop pointer, never move the actual hit target.
  $$('.gallery-item,.about-image,.project-card,.repo-card,.award-card').forEach(card=>{
    card.addEventListener('pointermove',e=>{
      if(!finePointer.matches||reduced.matches)return;
      const r=card.getBoundingClientRect();
      const x=Math.max(-.5,Math.min(.5,(e.clientX-r.left)/r.width-.5));
      const y=Math.max(-.5,Math.min(.5,(e.clientY-r.top)/r.height-.5));
      card.style.setProperty('--pan-x',(-x*12)+'px');
      card.style.setProperty('--pan-y',(-y*12)+'px');
      card.style.setProperty('--spot-x',(x+.5)*100+'%');
      card.style.setProperty('--spot-y',(y+.5)*100+'%');
    });
    card.addEventListener('pointerleave',()=>{card.style.setProperty('--pan-x','0px');card.style.setProperty('--pan-y','0px');});
  });
  $$('.button,.nav-contact').forEach(button=>{
    button.addEventListener('pointermove',e=>{
      if(!finePointer.matches||reduced.matches)return;
      const r=button.getBoundingClientRect();
      button.style.setProperty('--spot-x',((e.clientX-r.left)/r.width*100)+'%');
      button.style.setProperty('--spot-y',((e.clientY-r.top)/r.height*100)+'%');
    });
  });
    // Lightweight, pointer-responsive constellation on the photo's surrounding frame.
  const stage=$('#stage'), canvas=$('#network'), ctx=canvas.getContext('2d');
  const lowMotionDevice = matchMedia('(max-width: 700px), (pointer: coarse)');
  if(!ctx)return;
  let width=0,height=0,particles=[],raf=0,visible=true,px=null,py=null;
  const rand=(a,b)=>a+Math.random()*(b-a);
  function resizeCanvas(){
    const dpr=Math.min(1.75,window.devicePixelRatio||1);
    width=stage.clientWidth;height=stage.clientHeight;
    canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    particles=Array.from({length:Math.min(33,Math.round(width/16))},()=>({x:rand(0,width),y:rand(0,height),vx:rand(-.18,.18),vy:rand(-.18,.18),r:rand(.8,1.8)}));
    draw(false);
  }
  function draw(move=true){
    ctx.clearRect(0,0,width,height);
    for(const p of particles){
      if(move){p.x+=p.vx;p.y+=p.vy;if(p.x<0||p.x>width)p.vx*=-1;if(p.y<0||p.y>height)p.vy*=-1;}
      ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fillStyle='#9ebdf999';ctx.fill();
    }
    for(let i=0;i<particles.length;i++){
      for(let j=i+1;j<particles.length;j++){
        const a=particles[i],b=particles[j],d=Math.hypot(a.x-b.x,a.y-b.y);
        if(d<105){ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.strokeStyle='rgba(149,181,247,'+(1-d/105)*.24+')';ctx.lineWidth=.7;ctx.stroke();}
      }
      if(px!==null){const p=particles[i],d=Math.hypot(p.x-px,p.y-py);if(d<105){ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(px,py);ctx.strokeStyle='rgba(155,189,255,'+(1-d/105)*.4+')';ctx.stroke();}}
    }
  }
  function frame(){raf=0;draw();if(visible&&!reduced.matches&&document.documentElement.dataset.motion!=='minimal'&&!lowMotionDevice.matches&&!document.hidden)raf=requestAnimationFrame(frame);}
  function decide(){if(visible&&!reduced.matches&&document.documentElement.dataset.motion!=='minimal'&&!lowMotionDevice.matches&&!document.hidden){if(!raf)raf=requestAnimationFrame(frame);}else if(raf){cancelAnimationFrame(raf);raf=0;}}
  new ResizeObserver(resizeCanvas).observe(stage);
  new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;decide();}).observe(stage);
  document.addEventListener('visibilitychange',decide);
  reduced.addEventListener('change',decide);
  lowMotionDevice.addEventListener('change',decide);
  stage.addEventListener('pointermove',e=>{
    if(reduced.matches||document.documentElement.dataset.motion==='minimal'||lowMotionDevice.matches||e.pointerType==='touch')return;
    const rect=stage.getBoundingClientRect();px=e.clientX-rect.left;py=e.clientY-rect.top;
    stage.style.setProperty('--mouse-x',px+'px');stage.style.setProperty('--mouse-y',py+'px');
    stage.style.setProperty('--hero-pan-y',((.5-py/height)*9)+'px');
    stage.style.setProperty('--hero-pan-x',((.5-px/width)*9)+'px');
  });
  stage.addEventListener('pointerleave',()=>{px=py=null;stage.style.setProperty('--hero-pan-x','0px');stage.style.setProperty('--hero-pan-y','0px');});
  resizeCanvas();decide();
})();
