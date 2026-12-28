import {metadata,sitemap} from './seo.js'
import {SCHEMA,DEFAULT_DOCUMENT,DEFAULT_HTML,ASSETS} from './files.js'
const MAX_BODY=550_000;
const json=(body,status=200,headers={})=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...headers}});
const error=(message,status=400)=>json({error:message},status);
const isOwner=(request,env)=>Boolean(request.headers.get('oai-authenticated-user-id')&&env.PORTFOLIO_OWNER_EMAIL&&request.headers.get('oai-authenticated-user-email')?.toLowerCase().trim()===String(env.PORTFOLIO_OWNER_EMAIL).toLowerCase().trim());
const originOK=(request,url)=>request.headers.get('origin')===url.origin;
const docJson=data=>JSON.stringify(data).replace(/</g,'\\u003c').replace(/>/g,'\\u003e').replace(/&/g,'\\u0026');
const text=(v,max=6000)=>typeof v==='string'&&v.length<=max;
const isMedia=v=>/^assets\/[\w./-]+$/.test(v)&&!v.includes('..')||/^\/media\/[\w.-]+$/.test(v);
function validUrl(v,kind){if(!text(v,3000))return false;if(!v)return true;if(isMedia(v))return true;try{const u=new URL(v);return u.protocol==='https:'||kind==='url'&&['mailto:','tel:'].includes(u.protocol);}catch{return false;}}
function validateField(f,v){
 if(!text(v,f.kind==='text'?6000:3000))throw new Error('Invalid value for '+f.label+'.');
 if(['image','url','video'].includes(f.kind)&&!validUrl(v,f.kind))throw new Error(f.label+': use an HTTPS URL or a media upload.');
 if(f.kind==='select'&&!f.options.some(([k])=>k===v))throw new Error('Invalid option for '+f.label+'.');
 return v;
}
function normalize(raw){
 if(!raw||typeof raw!=='object'||!raw.fields||!raw.collections||!raw.theme||!raw.sections||!Array.isArray(raw.order))throw Error('Invalid portfolio content.');
 const doc={fields:{},collections:{},sections:{},order:[],theme:{}};
 for(const fields of Object.values(SCHEMA.static))for(const f of fields){doc.fields[f.key]=validateField(f,raw.fields[f.key]??f.default);}
 for(const g of SCHEMA.groups){
  const col=raw.collections[g.id];if(!Array.isArray(col)||col.length>200)throw Error('Invalid or too many '+g.label+' entries.');
  const ids=new Set();
  doc.collections[g.id]=col.map(item=>{
    if(!item||!g.templates[item.template]||typeof item.id!=='string'||!/^[\w-]{1,80}$/.test(item.id)||ids.has(item.id)||!item.values||typeof item.values!=='object')throw Error('Invalid item in '+g.label+'.');
    ids.add(item.id);const values={};for(const f of g.templates[item.template].fields)values[f.key]=validateField(f,item.values[f.key]??f.default);
    return {id:item.id,template:item.template,enabled:item.enabled!==false,values};
  });
 }
 for(const s of SCHEMA.sections)doc.sections[s.id]=!DEFAULT_DOCUMENT.order.includes(s.id)&&s.id!=='highlights'?true:raw.sections[s.id]!==false;
 if(raw.order.length!==DEFAULT_DOCUMENT.order.length||new Set(raw.order).size!==DEFAULT_DOCUMENT.order.length||raw.order.some(s=>!DEFAULT_DOCUMENT.order.includes(s)))throw Error('Invalid layout order.');
 doc.order=raw.order.slice();
 if(!/^#[a-fA-F0-9]{6}$/.test(raw.theme.accent))throw Error('Choose a valid accent color.');
 const enumValue=(v,allowed,name)=>{if(!allowed.includes(v))throw Error('Invalid '+name+'.');return v;};
 doc.theme={accent:raw.theme.accent,motion:enumValue(raw.theme.motion,['cinematic','standard','minimal'],'motion'),density:enumValue(raw.theme.density,['comfortable','compact'],'spacing'),typeScale:enumValue(raw.theme.typeScale,['normal','large','compact'],'type scale'),heroCrop:enumValue(String(raw.theme.heroCrop),['25','50','58','75','100'],'photo crop')};
 if(JSON.stringify(doc).length>MAX_BODY)throw Error('Portfolio content is too large.');
 return doc;
}
// Migrate saved pre-cleanup documents without overwriting unrelated owner edits.
function readDocument(serialized){
 const doc=JSON.parse(serialized)
 if(Object.hasOwn(doc.fields,'568_href')){
  for(const key of Object.keys(doc.fields))if(!Object.hasOwn(DEFAULT_DOCUMENT.fields,key))delete doc.fields[key]
  for(const key of ['635_text0','640_text0','564_text0'])doc.fields[key]=DEFAULT_DOCUMENT.fields[key]
  doc.collections.films=doc.collections.films.filter(item=>!/^films-[1-8]$/.test(item.id))
 }
 return doc
}
async function state(env){const row=await env.DB.prepare('SELECT version, document, updated_at FROM portfolio_state WHERE id = 1').first();return row?{version:row.version,document:readDocument(row.document),updated_at:row.updated_at}:{version:0,document:DEFAULT_DOCUMENT,updated_at:null};}
async function save(req,env){
 if(Number(req.headers.get('content-length')||0)>MAX_BODY)return error('Content is too large.',413);
 const raw=await req.text();if(raw.length>MAX_BODY)return error('Content is too large.',413);
 let value;try{value=JSON.parse(raw);}catch{return error('Invalid JSON.');}
 if(!Number.isInteger(value.version)||value.version<0)return error('Invalid version.');
 let document;try{document=normalize(value.document);}catch(e){return error(e.message);}
 const next=value.version+1,stamp=new Date().toISOString(),serialized=JSON.stringify(document);
 let result;
 if(value.version===0)result=await env.DB.prepare('INSERT OR IGNORE INTO portfolio_state (id, version, document, updated_at) VALUES (1, ?, ?, ?)').bind(next,serialized,stamp).run();
 else result=await env.DB.prepare('UPDATE portfolio_state SET version = ?, document = ?, updated_at = ? WHERE id = 1 AND version = ?').bind(next,serialized,stamp,value.version).run();
 if(!result.meta?.changes)return error('Another session has published a newer version. Refresh the studio before trying again.',409);
 // The current document remains authoritative, even if history archival is temporarily unavailable.
 try{await env.DB.prepare('INSERT OR IGNORE INTO portfolio_versions (version, document, updated_at) VALUES (?, ?, ?)').bind(next,serialized,stamp).run();}catch(e){console.error('Portfolio revision archive failed',String(e));}
 return json({version:next,updated_at:stamp});
}
const typeExt={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/gif':'gif','video/mp4':'mp4','video/webm':'webm'};
function checkSignature(bytes,type){
 const s=(i,n)=>String.fromCharCode(...bytes.slice(i,i+n));
 if(type==='image/jpeg')return bytes[0]===255&&bytes[1]===216&&bytes[2]===255;
 if(type==='image/png')return bytes[0]===137&&s(1,3)==='PNG'&&bytes[4]===13&&bytes[5]===10;
 if(type==='image/webp')return s(0,4)==='RIFF'&&s(8,4)==='WEBP';
 if(type==='image/gif')return /^GIF8[79]a$/.test(s(0,6));
 if(type==='video/mp4')return s(4,4)==='ftyp';
 if(type==='video/webm')return bytes[0]===0x1a&&bytes[1]===0x45&&bytes[2]===0xdf&&bytes[3]===0xa3;
 return false;
}
async function upload(req,env){
 const type=(req.headers.get('content-type')||'').split(';')[0].trim().toLowerCase(),ext=typeExt[type];
 if(!ext)return error('Upload JPG, PNG, WebP, GIF, MP4 or WebM.',415);
 const max=type.startsWith('video/')?4*1024*1024:4*1024*1024;
 if(Number(req.headers.get('content-length')||0)>max)return error('File exceeds size limit.',413);
 if(!req.body)return error('No file provided.');
 const reader=req.body.getReader();let size=0,chunks=[];
 try{for(;;){const {value,done}=await reader.read();if(done)break;size+=value.byteLength;if(size>max){await reader.cancel();return error('File exceeds size limit.',413);}chunks.push(value);}}finally{reader.releaseLock();}
 if(size<12)return error('The uploaded file is not valid.');
 let bytes=new Uint8Array(size),offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length;}chunks=[];
 if(!checkSignature(bytes,type))return error('File contents do not match the selected file type.',415);
 let name='Upload.'+ext;try{name=decodeURIComponent(req.headers.get('x-file-name')||name).replace(/[\r\n\x00-\x1f]/g,'').slice(0,180);}catch{}
 const key='media/'+crypto.randomUUID()+'.'+ext;
 await env.BUCKET.put(key,bytes,{httpMetadata:{contentType:type,cacheControl:'public, max-age=31536000, immutable'},customMetadata:{name,type}});
 return json({url:'/'+key,name,type,size},201);
}
async function serveMedia(req,env,path){
 if(!/^\/media\/[\w.-]+$/.test(path))return new Response('Not found',{status:404});
 const key=path.slice(1),head=await env.BUCKET.head(key);if(!head)return new Response('Not found',{status:404});
 let range=null;const r=req.headers.get('Range');
 if(r){const m=r.match(/^bytes=(\d*)-(\d*)$/);if(!m||(!m[1]&&!m[2]))return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+head.size}});
 let start=m[1]?Number(m[1]):Math.max(0,head.size-Number(m[2])),end=m[1]&&m[2]?Math.min(Number(m[2]),head.size-1):head.size-1;
 if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||start>=head.size||end<start)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+head.size}});range={offset:start,length:end-start+1};}
 const obj=req.method==='HEAD'?head:await env.BUCKET.get(key,range?{range}:undefined);if(!obj)return new Response('Not found',{status:404});
 const headers=new Headers();obj.writeHttpMetadata(headers);headers.set('ETag',obj.httpEtag);headers.set('Accept-Ranges','bytes');headers.set('X-Content-Type-Options','nosniff');headers.set('Content-Length',String(range?range.length:head.size));if(range)headers.set('Content-Range','bytes '+range.offset+'-'+(range.offset+range.length-1)+'/'+head.size);
 return new Response(req.method==='HEAD'?null:obj.body,{status:range?206:200,headers});
}
function asset(path,req){const item=ASSETS[path];if(!item)return new Response('Not found',{status:404});const [type,encoding,value]=item;const body=encoding==='base64'?Uint8Array.from(atob(value),c=>c.charCodeAt(0)):value;return new Response(req.method==='HEAD'?null:body,{headers:{'Content-Type':type,'Cache-Control':path.startsWith('/assets/')?'public, max-age=86400':'no-cache','X-Content-Type-Options':'nosniff'}});}
export default {async fetch(req,env){
 const url=new URL(req.url),path=url.pathname,owner=isOwner(req,env);
 try{
  if(path==='/admin'||path==='/admin/'){
   if(!owner){if(!req.headers.get('oai-authenticated-user-id'))return new Response(null,{status:302,headers:{Location:'/signin-with-chatgpt?return_to=%2Fadmin','Cache-Control':'no-store'}});return new Response('Owner access required.',{status:403,headers:{'Content-Type':'text/plain; charset=utf-8'}});}
   if(req.method!=='GET'&&req.method!=='HEAD')return error('Method not allowed',405);
   return new Response(req.method==='HEAD'?null:ASSETS['/admin.html'][2],{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Frame-Options':'SAMEORIGIN'}});
  }
  if(path.startsWith('/api/admin/')){
   if(!owner)return error('Sign in with the portfolio owner account.',403);
   if(!['GET','HEAD'].includes(req.method)&&!originOK(req,url))return error('Invalid request origin.',403);
   if(path==='/api/admin/content'&&req.method==='GET')return json(await state(env));
   if(path==='/api/admin/content'&&req.method==='PUT')return await save(req,env);
   if(path==='/api/admin/upload'&&req.method==='POST')return await upload(req,env);
   if(path==='/api/admin/media'&&req.method==='GET'){
    const items=[];let cursor;do{const list=await env.BUCKET.list({prefix:'media/',limit:100,include:['customMetadata','httpMetadata'],cursor});for(const obj of list.objects)items.push({url:'/'+obj.key,name:obj.customMetadata?.name||obj.key.split('/').pop(),type:obj.customMetadata?.type||obj.httpMetadata?.contentType||'application/octet-stream',size:obj.size});cursor=list.truncated?list.cursor:undefined;}while(cursor&&items.length<1000);return json({items});
   }
   if(path==='/api/admin/history'&&req.method==='GET'){const r=await env.DB.prepare('SELECT version, updated_at FROM portfolio_versions ORDER BY version DESC LIMIT 100').all();return json({items:r.results||[]});}
   if(path==='/api/admin/revision'&&req.method==='GET'){const v=Number(url.searchParams.get('version'));if(!Number.isInteger(v)||v<1)return error('Invalid version.');const row=await env.DB.prepare('SELECT version, document, updated_at FROM portfolio_versions WHERE version = ?').bind(v).first();return row?json({version:row.version,document:readDocument(row.document),updated_at:row.updated_at}):error('Version not found.',404);}
   return error('Not found.',404);
  }
  if(path.startsWith('/media/')&&['GET','HEAD'].includes(req.method))return await serveMedia(req,env,path);
  if(path==='/index.html')return new Response(null,{status:308,headers:{Location:'/'}});
  if((path==='/'||path==='/sitemap.xml')&&['GET','HEAD'].includes(req.method)){
   let doc=DEFAULT_DOCUMENT;
   try{doc=(await state(env)).document;}catch(e){console.error('Unable to read portfolio document',String(e));}
   if(path==='/sitemap.xml')return new Response(req.method==='HEAD'?null:sitemap(doc),{headers:{'Content-Type':'application/xml; charset=utf-8'}});
   const html=DEFAULT_HTML.replace(/__SEO_HEAD__|__CMS_DOCUMENT__/g,key=>key==='__SEO_HEAD__'?metadata(doc):docJson({owner,document:doc}));
   return new Response(req.method==='HEAD'?null:html,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
  }
  if(path==='/admin.html')return new Response(null,{status:302,headers:{Location:'/admin'}});
  if(!['GET','HEAD'].includes(req.method))return error('Method not allowed.',405);
  return asset(path,req);
 }catch(e){console.error('Portfolio request failed',path,String(e));return path.startsWith('/api/')?error('Server error. Your previous published content is unchanged.',500):new Response('Temporarily unavailable. Please refresh.',{status:503});}
}};
