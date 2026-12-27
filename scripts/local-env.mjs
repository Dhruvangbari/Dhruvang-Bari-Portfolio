import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
export function localEnv(){
const sqlite=new DatabaseSync(':memory:');sqlite.exec(readFileSync(new URL('../drizzle/0000_portfolio_cms.sql',import.meta.url),'utf8'));
const DB={prepare(sql){let params=[];return {bind(...v){params=v;return this},async first(){return sqlite.prepare(sql).get(...params)||null},async all(){return {results:sqlite.prepare(sql).all(...params)}},async run(){const res=sqlite.prepare(sql).run(...params);return {meta:{changes:Number(res.changes)}}}}}};
const objects=new Map();
function object(key,entry,range){if(!entry)return null;let bytes=entry.bytes;const full=bytes.length;if(range)bytes=bytes.slice(range.offset,range.offset+range.length);return {key,size:full,httpMetadata:entry.options.httpMetadata,customMetadata:entry.options.customMetadata,httpEtag:'"'+key+'"',body:new Blob([bytes]).stream(),writeHttpMetadata(headers){for(const [k,v] of Object.entries(entry.options.httpMetadata||{}))headers.set(k==='contentType'?'Content-Type':k==='cacheControl'?'Cache-Control':k,v)}};}
const BUCKET={async put(key,bytes,opts){objects.set(key,{bytes:new Uint8Array(bytes),options:opts})},async head(key){return object(key,objects.get(key))},async get(key,opts){return object(key,objects.get(key),opts?.range)},async list(){return {objects:[...objects].map(([k,v])=>object(k,v)),truncated:false}}};
return {DB,BUCKET,PORTFOLIO_OWNER_EMAIL:'preview-owner@example.test'};
}
