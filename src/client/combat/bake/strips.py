"""Muted fixed-step capture. Every picture is a distinct 1/60 s render, with no HUD."""
import subprocess as sp
from pathlib import Path
import base64,json,sys
out=Path('refs/shots/combat/fourth')
out.mkdir(exist_ok=True,parents=True)
for tag in sys.argv[1:]:
    q='only=render,characters,combat'+(',vehicles&parked=0' if tag in ('extra','car') else '')+'&hour=14&tier=low&res=640x360&strip='+tag
    cmd=['node','tools/bench/shot.mjs','--query',q,'--size','640x360','--eval','src/client/combat/bake/strips.js','--wait','10']
    proc=sp.Popen(cmd,stdout=sp.PIPE,stderr=sp.STDOUT,text=True)
    with (out/(tag+'.log')).open('w') as log:
        for line in proc.stdout:
            if line.startswith('PLAY image '):
                _,_,name,data=line.strip().split()
                (out/(name+'.jpg')).write_bytes(base64.b64decode(data))
            else:
                log.write(line); log.flush()
                if line.startswith('PLAY '):print(line[:180],flush=True)
    if proc.wait():print((out/(tag+'.log')).read_text()[:1300]);sys.exit(1)
