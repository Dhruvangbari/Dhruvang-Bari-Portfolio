const home='https://dhruvang-bari-studio.vercel.app/'
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
function image(src){
 return new URL(/^(assets\/|\/media\/)/.test(src)?src:'assets/hero.webp',home).href
}
export function metadata(doc){
 const f=doc.fields
 const title=escape(f.page_title||'Dhruvang Bari | Developer and Drone Photographer')
 const description=escape(f.page_description||f['562_text0'])
 const photo=image(f['570_src'])
 const person={'@type':'Person','@id':home+'#dhruvang',name:'Dhruvang Bari',url:home,image:photo,
 jobTitle:'Developer and drone photographer',homeLocation:{'@type':'Place',name:'Boisar, Palghar, Maharashtra, India'},
 knowsAbout:['Computer vision','ESP32','Internet of Things','Drone photography','Video editing'],
 sameAs:[565,566,567,568].map(i=>f[i+'_href']).filter(v=>/^https:\/\//.test(v))}
 const schema={'@context':'https://schema.org','@type':'ProfilePage',url:home,name:f.page_title,mainEntity:person}
 return `<title>${title}</title>
<meta name="description" content="${description}">
<link rel="canonical" href="${home}">
<meta name="robots" content="index,follow,max-image-preview:large">
<meta property="og:type" content="profile">
<meta property="og:url" content="${home}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:image" content="${escape(photo)}">
<meta property="og:image:alt" content="${escape(f['570_alt']||person.name)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${title}">
<meta name="twitter:description" content="${description}">
<meta name="twitter:image" content="${escape(photo)}">
<script type="application/ld+json">${JSON.stringify(schema).replaceAll('<','\\u003c')}</script>`
}
export function sitemap(doc){
 const photos=doc.sections.gallery?doc.collections.photos.filter(p=>p.enabled).map(p=>Object.entries(p.values).find(([k])=>k.endsWith('_src'))?.[1]):[]
 const urls=[...new Set([doc.fields['570_src'],...photos].filter(Boolean).map(image))]
 return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"><url><loc>${home}</loc>${urls.map(src=>'<image:image><image:loc>'+escape(src)+'</image:loc></image:image>').join('')}</url></urlset>`
}
