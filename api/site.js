import {DB,BUCKET} from '../worker/storage.js'
import {timingSafeEqual,createHash} from 'node:crypto'
import worker from '../worker/index.js'
const digest=s=>createHash('sha256').update(s).digest()
export default {async fetch(request){
 const minimum=process.env.ADMIN_ALLOW_11_CHAR_PASSWORD==='true'?11:20
 const url=new URL(request.url)
 if(url.pathname==='/api/site'){url.pathname='/'+(url.searchParams.get('route')||'');url.searchParams.delete('route')}
 if(process.env.PUBLIC_PORTFOLIO!=='false' && (!process.env.BLOB_READ_WRITE_TOKEN || (process.env.ADMIN_PASSWORD||'').length<minimum) && !/^\/(admin|api|media)(\/|\.|$)/.test(url.pathname)){
  return worker.fetch(new Request(url,{method:request.method}),{DB:{prepare:()=>({first:async()=>null})}})
 }
 const secret=process.env.ADMIN_PASSWORD
 if(!secret||secret.length<minimum||!process.env.BLOB_READ_WRITE_TOKEN)return new Response('Configure ADMIN_PASSWORD and BLOB_READ_WRITE_TOKEN in Vercel.',{status:503})
 const expected='Basic '+Buffer.from('admin:'+secret).toString('base64')
 const owner=timingSafeEqual(digest(request.headers.get('authorization')||''),digest(expected))
 if(!owner&&(process.env.PUBLIC_PORTFOLIO==='false'||/^\/(admin|api)(\/|\.|$)/.test(url.pathname)))return new Response('Sign in as admin',{status:401,headers:{'WWW-Authenticate':'Basic realm="Portfolio", charset="UTF-8"','Cache-Control':'no-store'}})
 const headers=new Headers(request.headers)
 for(const k of ['oai-authenticated-user-id','oai-authenticated-user-email','authorization'])headers.delete(k)
 if(owner){headers.set('oai-authenticated-user-id','owner');headers.set('oai-authenticated-user-email','owner@portfolio.invalid')}
 const req=new Request(url,{method:request.method,headers,...(request.body?{body:request.body,duplex:'half'}:{})})
 const out=await worker.fetch(req,{DB,BUCKET,PORTFOLIO_OWNER_EMAIL:'owner@portfolio.invalid'})
 if(owner||url.searchParams.has('preview')||/^\/(admin|api)(\/|\.|$)/.test(url.pathname))out.headers.set('X-Robots-Tag','noindex, nofollow')
 out.headers.set('Cache-Control','private, no-store')
 return out
}}
