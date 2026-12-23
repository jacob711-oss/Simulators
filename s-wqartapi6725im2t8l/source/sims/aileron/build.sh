#!/bin/sh
# Join the parts into the page
cd "$(dirname "$0")"
python3 - <<'PY'
src=open('index.src.html').read()
app=''.join(open(f).read() for f in ['a1.js','a2.js','a3.js','a4.js','a5.js'])
a6=open('a6.js').read()+open('a7.js').read()+open('a8.js').read()+open('a9.js').read()+open('a10.js').read()+open('a11.js').read()+open('a12.js').read()+open('a13.js').read()+open('a14.js').read()+open('a15.js').read()+open('a16.js').read()+open('a17.js').read();k=app.rfind('boot().catch(');app=app[:k]+a6+app[k:]
open('index.html','w').write(src.replace('/*APP*/',app))
PY
