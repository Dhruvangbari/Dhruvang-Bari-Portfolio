import {get,put,list,head,BlobNotFoundError,BlobPreconditionFailedError} from '@vercel/blob'
const access='private', current='cms/current.json'
const revision=n=>'history/'+String(999999999-n).padStart(9,'0')+'.json'
async function read(path){
 const file=await get(path,{access,useCache:false})
 if(!file)return null
 return {...await new Response(file.stream).json(),etag:file.blob.etag}
}
const save=(path,row,options={})=>put(path,JSON.stringify(row),{access,contentType:'application/json',addRandomSuffix:false,...options})
export const DB={prepare(sql){
 let args=[]
 return {
 bind(...values){args=values;return this},
 first(){return read(sql.includes('portfolio_state')?current:revision(args[0]))},
 async all(){
 const {blobs}=await list({prefix:'history/',limit:100})
 return {results:blobs.map(b=>({version:999999999-Number(b.pathname.slice(8,-5)),updated_at:b.uploadedAt.toISOString()}))}
 },
 async run(){
 const [version,document,updated_at]=args,row={version,document,updated_at}
 if(sql.includes('portfolio_versions'))await save(revision(version),row)
 else {
 const old=await read(current)
 if((old?.version??0)!==version-1)return {meta:{changes:0}}
 try{await save(current,row,old?{allowOverwrite:true,ifMatch:old.etag}:{})}
 catch(e){if(e instanceof BlobPreconditionFailedError||(!old&&(await read(current))))return {meta:{changes:0}};throw e}
 }
 return {meta:{changes:1}}
 }
 }
}}
const types={jpg:'image/jpeg',png:'image/png',gif:'image/gif',webp:'image/webp',mp4:'video/mp4',webm:'video/webm'}
function item(b,body){
 const type=types[b.pathname.split('.').pop()]
 return {key:b.pathname,size:b.size,body,httpEtag:'"'+b.pathname+'"',customMetadata:{type,name:b.pathname.slice(6)},writeHttpMetadata(h){h.set('Content-Type',type)}}
}
export const BUCKET={
 async put(key,data,opts){await put(key,Buffer.from(data),{access,contentType:opts.customMetadata.type,addRandomSuffix:false})},
 async head(key){try{return item(await head(key))}catch(e){if(e instanceof BlobNotFoundError)return null;throw e}},
 async get(key,opts){
 const f=await get(key,{access})
 if(!f)return null
 const r=opts?.range
 return item(f.blob,r?new Uint8Array(await new Response(f.stream).arrayBuffer()).subarray(r.offset,r.offset+r.length):f.stream)
 },
 async list({prefix,limit,cursor}){const out=await list({prefix,limit,cursor});return {objects:out.blobs.map(b=>item(b)),truncated:out.hasMore,cursor:out.cursor}}
}
