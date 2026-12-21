import {readFileSync,readdirSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const files=readdirSync('dist',{recursive:true,withFileTypes:true})
 .filter(f=>f.isFile()&&!f.name.startsWith('.')&&!f.name.endsWith('.md')&&f.name!=='sw.js')
 .map(f=>((f.parentPath??f.path)+'/'+f.name).replaceAll('\\','/').replace(/^dist\//,'')).sort();
const hash=createHash('sha256');
for(const f of files) hash.update(f).update(readFileSync('dist/'+f));
const version=hash.digest('hex').slice(0,18);
writeFileSync('dist/sw.js',`
const root=self.registration.scope;
const prefix='wh-lexoria:'+root+':';
const version=prefix+'${version}';
const urls=${JSON.stringify(files)}.map(f=>new URL(f,root).href);
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(version);
 await cache.addAll(urls.map(url=>new Request(url,{cache:'reload'})));
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith(prefix)&&k!==version)await caches.delete(k);
 await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
 const req=e.request;
 if(req.method!=='GET'||!req.url.startsWith(root))return;
 const clean=req.url.split('?')[0];
 const url=clean===root?root+'index.html':clean;
 if(!urls.includes(url))return;
 e.respondWith(caches.open(version).then(async cache=>(await cache.match(url))||fetch(req)));
});
`);
console.log(files.length,'offline assets',version);
