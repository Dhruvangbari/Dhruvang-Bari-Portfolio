(() => {
  "use strict";
  const S=window.PORTFOLIO_SCHEMA,D=window.PORTFOLIO_DEFAULT;
  if(!S||!D)return;
  let data=D, owner=false;
  try { const v=JSON.parse(document.getElementById('cms-data').textContent); data=v.document||D;owner=!!v.owner; } catch {}
  const preview=new URLSearchParams(location.search).get('preview')==='1';
  if(preview&&window.parent!==window){try{const val=sessionStorage.getItem('portfolio-preview-v1');if(val)data=JSON.parse(val);}catch{}}
  if(owner&&!preview)document.getElementById('owner-admin').hidden=false;
  const safe=(v,media=false)=>{
    if(typeof v!=='string')return '';
    v=v.trim();if(!v)return '';
    if(/^assets\/[a-zA-Z0-9_./-]+$/.test(v)&&!v.includes('..'))return v;
    if(/^\/media\/[a-zA-Z0-9_.-]+$/.test(v))return v;
    try {const u=new URL(v);if(u.protocol==='https:'||(!media&&['mailto:','tel:'].includes(u.protocol)))return u.href;}catch{}
    return '';
  };
  const apply=(root,fields,vals)=>{
    fields.forEach(f=>{
      const v=vals[f.key]??f.default; if(!f.node)return;
      const match='[data-cms-node="'+f.node+'"]', el=root.matches?.(match)?root:root.querySelector(match);
      if(!el)return;
      if(f.kind==='text'){
        const n=[...el.childNodes].filter(n=>n.nodeType===3)[f.index];if(!n)return;
        if(n.textContent.trim()!==v)n.textContent=(n.textContent.match(/^\s*/)?.[0]||'')+v+(n.textContent.match(/\s*$/)?.[0]||'');
      }else if(f.kind==='image'){
        const src=safe(v,true);if(src&&el.getAttribute('src')!==src){el.setAttribute('src',src);el.removeAttribute('srcset');el.removeAttribute('sizes');}
      }else if(f.kind==='url'){
        const href=safe(v);if(href)el.setAttribute('href',href);
      }else if(f.kind==='alt')el.setAttribute('alt',v);
    });
  };
  for(const [id,fields] of Object.entries(S.static)){
    const root=document.querySelector('[data-cms-section="'+id+'"]');if(root)apply(root,fields,data.fields||{});
  }
  if(data.fields?.page_title)document.title=data.fields.page_title;
  if(data.fields?.page_description)document.querySelector('meta[name=description]')?.setAttribute('content',data.fields.page_description);
  const map={};
  const categoryLabels={vision:'AI & Computer vision',iot:'Embedded & IoT',automation:'Industrial automation',web:'Web & Software',creative:'Creative technology',other:'Other repositories'};
  function youtube(url){try{const u=new URL(url);let id;if(u.hostname==='youtu.be')id=u.pathname.split('/')[1];else if(['youtube.com','www.youtube.com','m.youtube.com'].includes(u.hostname)){id=u.searchParams.get('v')||u.pathname.match(/^\/(?:shorts|embed)\/([\w-]{11})/)?.[1];}return /^[\w-]{11}$/.test(id||'')?{id,kind:u.pathname.startsWith('/shorts/')?'shorts':'watch'}:null;}catch{return null;}}
  S.groups.forEach(g=>{
    const container=document.querySelector('[data-cms-collection="'+g.id+'"]');if(!container)return;
    const templates=Object.fromEntries([...container.children].filter(el=>el.dataset.cmsTemplate).map(el=>[el.dataset.cmsTemplate,el.cloneNode(true)]));
    const collection=data.collections?.[g.id]||D.collections[g.id];
    container.replaceChildren();
    for(const item of collection){
      if(item.enabled===false||!templates[item.template]||!g.templates[item.template])continue;
      const el=templates[item.template].cloneNode(true),vals=item.values||{},fields=g.templates[item.template].fields;
      apply(el,fields,vals);
      const title=el.querySelector('h3')?.textContent.trim()||g.templates[item.template].name;
      if(g.id==='projects'){
        el.dataset.category=vals.category||el.dataset.category;
        el.querySelectorAll('[data-project]').forEach(button=>{button.dataset.project=item.id;button.setAttribute('aria-label','View '+title+' project');});
        const cover=safe(vals.cover,true);
        if(cover){const visual=el.querySelector('.project-visual');visual.style.setProperty('--custom-cover','url('+JSON.stringify(cover)+')');visual.classList.add('custom-cover');}
        map[item.id]={title:vals.detail_title||title,type:vals.detail_type||'',description:vals.detail_description||'',points:(vals.detail_points||'').split('\n').filter(Boolean),stack:(vals.detail_stack||'').split('\n').filter(Boolean),status:vals.detail_status||'',source:safe(vals.detail_source),sourceLabel:vals.detail_sourceLabel||'Project source'};
      }else if(g.id==='photos'){
        el.dataset.caption=vals.caption||el.dataset.caption;
      }else if(g.id==='films'){
        const link=el.querySelector('.film-media'),dest=safe(vals.videoUrl),yt=youtube(dest),img=link.querySelector('img');
        if(dest){
          const orig=link.href;link.href=dest;el.querySelector('.film-link').href=dest;
          link.setAttribute('aria-label','Watch '+title);link.dataset.videoTitle=title;
          if(yt){const prev=link.dataset.videoId;link.dataset.videoId=yt.id;link.dataset.videoKind=yt.kind;const originalField=fields.find(f=>f.kind==='image');if(prev!==yt.id&&originalField&&vals[originalField.key]===originalField.default)img.src='https://i.ytimg.com/vi/'+yt.id+'/hqdefault.jpg';}
          else{delete link.dataset.videoId;delete link.dataset.videoKind;if(dest.startsWith('/media/')||/\.(mp4|webm)(\?|$)/i.test(dest)){link.dataset.videoSrc=dest;el.querySelector('.film-link').textContent='Open video';}else el.querySelector('.film-link').textContent='Watch video';}
        }
      }else if(g.id==='repos'){
        el.dataset.repoCategory=vals.category||el.dataset.repoCategory;
        const cat=el.querySelector('.repo-category');if(cat&&categoryLabels[el.dataset.repoCategory])cat.textContent=categoryLabels[el.dataset.repoCategory];
        el.dataset.repoSearch=(title+' '+el.textContent+' '+el.querySelector('.repo-link')?.getAttribute('href')).toLowerCase();
        el.querySelector('.repo-link')?.setAttribute('aria-label','View '+title+' repository on GitHub');
      }
      container.append(el);
    }
  });
  window.cmsProjectDetails=map;
  const main=document.querySelector('main'),order=(data.order||D.order).filter(id=>D.order.includes(id));
  for(const id of order){const el=document.getElementById(id);if(el)main.append(el);}
  for(const id of [...D.order,'highlights']){const el=document.getElementById(id);if(el)el.hidden=data.sections?.[id]===false;}
  document.querySelectorAll('#navlinks a,.nav-contact,.signal-strip a,.actions a,.hero-inset').forEach(a=>{const href=a.getAttribute('href');if(href?.startsWith('#')&&document.getElementById(href.slice(1))?.hidden)a.hidden=true;});
  // Keep the archive counts accurate as the owner edits projects.
  const repos=[...document.querySelectorAll('.repo-card')];
  document.querySelectorAll('[data-repo-filter]').forEach(btn=>{const n=btn.querySelector('span');if(n)n.textContent=btn.dataset.repoFilter==='all'?repos.length:repos.filter(x=>x.dataset.repoCategory===btn.dataset.repoFilter).length;});
  const count=document.querySelector('.signal-count strong');if(count){const n=[...count.childNodes].find(x=>x.nodeType===3);if(n)n.textContent=repos.length;}
  const summary=document.querySelector('#repositories .section-head p');if(summary&&data.fields){summary.textContent=summary.textContent.replace(/all \d+ public repositories/i,'all '+repos.length+' public repositories');}
  const theme=data.theme||D.theme;
  const root=document.documentElement;const accent=/^#[0-9a-f]{6}$/i.test(theme.accent)?theme.accent:D.theme.accent;
  root.style.setProperty('--cms-accent',accent);
  root.style.setProperty('--cms-hero-crop',Math.min(100,Math.max(0,Number(theme.heroCrop)||58))+'%');
  root.dataset.motion=theme.motion||'cinematic';root.dataset.density=theme.density||'comfortable';root.dataset.typeScale=theme.typeScale||'normal';
  if(preview)root.dataset.preview='true';
})();
