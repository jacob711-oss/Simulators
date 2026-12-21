#!/bin/sh
# Join the five parts into the page
cd "$(dirname "$0")"
python3 - <<'PY'
src=open('index.src.html').read()
app=''.join(open(f).read() for f in ['a1.js','a2.js','a3.js','a4.js','a5.js'])
open('index.html','w').write(src.replace('/*APP*/',app))
PY
