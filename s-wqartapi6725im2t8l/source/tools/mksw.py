#!/usr/bin/env python3
"""Build sw.js for the hidden site folder: precache every page and file so the whole site works offline."""
import os, json, time
TOK=open('/home/user/work/token.txt').read().strip() if os.path.exists('/home/user/work/token.txt') else 's-wqartapi6725im2t8l'
ROOT=f'/home/user/simulators/{TOK}'
files=[]
for d,ds,fs in os.walk(ROOT):
    rel=os.path.relpath(d,ROOT)
    if rel.split(os.sep)[0] in ('source','.git'):ds[:]=[];continue
    for f in fs:
        if f in ('sw.js','.nojekyll') or f.endswith(('.sql','.md')):continue
        p=os.path.normpath(os.path.join(rel,f)).replace(os.sep,'/')
        if f=='index.html':p=p[:-10] or './'
        if p.startswith('google') :continue
        files.append(p if p!='.' else './')
files=sorted(set(files),key=lambda p:(p!='./',p.count('/'),p))
LIBS=["https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js","https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js",
"https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/highlight.min.js","https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/styles/atom-one-dark.min.css",
"https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.9/katex.min.js","https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.9/katex.min.css"]
FONT="https://fonts.googleapis.com/css2?family=Oxanium:wght@500;700&family=IBM+Plex+Sans:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500&display=swap"
V='sims-off-'+time.strftime('%Y%m%d%H%M')
js=f"""// Offline support: on first visit, the whole site (every page, picture and library) is saved in the browser, so it works with no internet.
const V='{V}',FILES={json.dumps(files)},LIBS={json.dumps(LIBS)},FONT={json.dumps(FONT)};
const save=(c,u,o)=>fetch(u,o).then(r=>{{if(r.ok||r.type==='opaque')return c.put(u,r)}}).catch(()=>{{}});
async function fonts(c){{try{{const r=await fetch(FONT);if(!r.ok)return;const css=await r.clone().text();await c.put(FONT,r);const us=[...css.matchAll(/url\\((https:[^)]+)\\)/g)].map(m=>m[1]);await Promise.all(us.map(u=>save(c,u)))}}catch(e){{}}}}
async function fill(){{const c=await caches.open(V);const all=[...FILES,...LIBS];for(let i=0;i<all.length;i+=6)await Promise.all(all.slice(i,i+6).map(u=>save(c,u,{{cache:'reload'}})));await fonts(c);
  const cl=await self.clients.matchAll({{includeUncontrolled:true}});cl.forEach(x=>x.postMessage({{offline:'ready'}}))}}
self.addEventListener('install',e=>{{e.waitUntil(caches.open(V).then(c=>c.addAll(['./']).catch(()=>{{}})));self.skipWaiting()}});
self.addEventListener('activate',e=>{{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V&&k.startsWith('sims-')).map(k=>caches.delete(k)))).then(()=>self.clients.claim()).then(fill))}});
self.addEventListener('message',e=>{{if(e.data==='fill')e.waitUntil(fill())}});
self.addEventListener('fetch',e=>{{const r=e.request,u=new URL(r.url);if(r.method!=='GET')return;
  const mine=u.origin===location.origin&&u.pathname.startsWith('/Simulators/'),fonts=/fonts\\.(googleapis|gstatic)\\.com$/.test(u.hostname),libs=u.hostname==='cdnjs.cloudflare.com';
  if(!mine&&!fonts&&!libs)return;
  if(r.mode==='navigate'||r.destination==='document'){{e.respondWith(fetch(r).then(res=>{{if(res.ok){{const c=res.clone();caches.open(V).then(x=>x.put(r,c))}}return res}}).catch(()=>caches.match(r,{{ignoreSearch:true}}).then(m=>m||caches.match(new URL('index.html',r.url).href,{{ignoreSearch:true}})).then(m=>m||caches.match(u.pathname.endsWith('/')?u.pathname:u.pathname+'/')).then(m=>m||caches.match('./'))));return}}
  e.respondWith(caches.match(r,{{ignoreSearch:!fonts}}).then(m=>{{const net=fetch(r).then(res=>{{if(res.ok||res.type==='opaque'){{const c=res.clone();caches.open(V).then(x=>x.put(r,c))}}return res}}).catch(()=>m);return m||net}}))}});
"""
open(f'{ROOT}/sw.js','w').write(js)
print(len(files),'files,',V)
