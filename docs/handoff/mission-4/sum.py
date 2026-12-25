import re,sys
for n in sys.argv[1:]:
    g=open(f'/tmp/glad-tools/out/{n}.txt').read()
    m0=re.search(r'seed \d.*',g)
    if not m0: print(n,'no answer:',g.strip().split('\n')[-1][:100]); continue
    t={};d={}
    for m in re.finditer(r'^(.+?)\s+(\d+) s\s+downs (\d+)',g,re.M):
        k='bowl' if m[1].startswith('The bowl') else m[1]; t[k]=t.get(k,0)+int(m[2]); d[k]=d.get(k,0)+int(m[3])
    print(m0[0][:70],'|',' '.join(f'{k} {v}/{d[k]}' for k,v in t.items() if k.strip()),'|',' '.join(m[1]+'='+m[2] for m in re.finditer(r'The bowl r(\d)\s+(\d+) s',g)))
