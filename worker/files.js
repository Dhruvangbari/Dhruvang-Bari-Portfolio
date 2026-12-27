import {readFileSync,readdirSync} from 'node:fs'
import {extname} from 'node:path'
const read=name=>readFileSync('web/'+name,'utf8')
export const SCHEMA=JSON.parse(read('cms-schema.json')),DEFAULT_DOCUMENT=JSON.parse(read('cms-default.json')),DEFAULT_HTML=read('index.html')
export const ASSETS=Object.create(null)
const types={'.js':'application/javascript','.css':'text/css','.html':'text/html','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.woff':'font/woff','.txt':'text/plain'}
for(const name of readdirSync('web',{recursive:true})){
 const ext=extname(name)
 if(!types[ext]||['base.html','index.html'].includes(name))continue
 Object.defineProperty(ASSETS,'/'+name,{get:()=>[types[ext],'raw',ext==='.html'?read(name):readFileSync('web/'+name)]})
}
