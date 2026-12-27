import {readFileSync} from 'node:fs'
import {timingSafeEqual,createHash} from 'node:crypto'
import pg from 'pg'
import worker from '../worker/index.js'
const pool=new pg.Pool({connectionString:process.env.DATABASE_URL,max:3})
const query=(sql,args)=>pool.query(sql,args)
let ready
async function setup(){
 await query('CREATE TABLE IF NOT EXISTS portfolio_state(id integer primary key,version integer not null,document text not null,updated_at text not null)')
 await query('CREATE TABLE IF NOT EXISTS portfolio_versions(version integer primary key,document text not null,updated_at text not null)')
 await query('CREATE TABLE IF NOT EXISTS portfolio_media(path text primary key, name text, mime text, content bytea)')
}
const DB={prepare(sql){
 let args=[],i=0
 sql=sql.replaceAll('?',()=>'$'+ ++i)
 if(sql.startsWith('INSERT OR IGNORE'))sql=sql.replace('INSERT OR IGNORE','INSERT')+' ON CONFLICT DO NOTHING'
 return {bind(...a){args=a;return this},async first(){return (await query(sql,args)).rows[0]},async all(){return {results:(await query(sql,args)).rows}},async run(){return {meta:{changes:(await query(sql,args)).rowCount}}}}
}}
const obj=r=>r&&({key:r.path,size:r.size,body:r.content,customMetadata:{type:r.mime,name:r.name},httpEtag:'"'+r.path+'"',writeHttpMetadata(h){h.set('Content-Type',r.mime)}})
const BUCKET={
 async put(key,bytes,opts){await query('INSERT INTO portfolio_media VALUES($1,$2,$3,$4)',[key,opts.customMetadata.name,opts.customMetadata.type,Buffer.from(bytes)])},
 async head(key){return obj((await query('SELECT path,name,mime,length(content) size FROM portfolio_media WHERE path=$1',[key])).rows[0])},
 async get(key,opts){const r=(await query('SELECT *,length(content) size FROM portfolio_media WHERE path=$1',[key])).rows[0];if(opts?.range&&r)r.content=r.content.subarray(opts.range.offset,opts.range.offset+opts.range.length);return obj(r)},
 async list(){return {objects:(await query('SELECT path,name,mime,length(content) size FROM portfolio_media LIMIT 1000')).rows.map(obj)}}
}
const digest=s=>createHash('sha256').update(s).digest()
export default {async fetch(request){
 const url=new URL(request.url)
 if(url.pathname==='/api/site'){url.pathname='/'+(url.searchParams.get('route')||'');url.searchParams.delete('route')}
 if(process.env.PUBLIC_PORTFOLIO!=='false' && (!process.env.DATABASE_URL || (process.env.ADMIN_PASSWORD||'').length<20) && !/^\/(admin|api|media)(\/|\.|$)/.test(url.pathname)){
  return worker.fetch(new Request(url,{method:request.method}),{DB:{prepare:()=>({first:async()=>null})}})
 }
 const secret=process.env.ADMIN_PASSWORD
 if(!secret||secret.length<20||!process.env.DATABASE_URL)return new Response('Configure ADMIN_PASSWORD and DATABASE_URL in Vercel.',{status:503})
 const expected='Basic '+Buffer.from('admin:'+secret).toString('base64')
 const owner=timingSafeEqual(digest(request.headers.get('authorization')||''),digest(expected))
 if(!owner&&(process.env.PUBLIC_PORTFOLIO==='false'||/^\/(admin|api)(\/|\.|$)/.test(url.pathname)))return new Response('Sign in as admin',{status:401,headers:{'WWW-Authenticate':'Basic realm="Portfolio", charset="UTF-8"','Cache-Control':'no-store'}})
 const headers=new Headers(request.headers)
 for(const k of ['oai-authenticated-user-id','oai-authenticated-user-email','authorization'])headers.delete(k)
 if(owner){headers.set('oai-authenticated-user-id','owner');headers.set('oai-authenticated-user-email','owner@portfolio.invalid')}
 await (ready??=setup().catch(e=>{ready=null;throw e}))
 const req=new Request(url,{method:request.method,headers,...(request.body?{body:request.body,duplex:'half'}:{})})
 const out=await worker.fetch(req,{DB,BUCKET,PORTFOLIO_OWNER_EMAIL:'owner@portfolio.invalid'})
 out.headers.set('Cache-Control','private, no-store')
 return out
}}
