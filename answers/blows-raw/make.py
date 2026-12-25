import re,sys,os
B=sys.argv[1]; C=['c238ac1e','0a474031']
def read(c,m,n,s):
    p=f"{B}/raw/{c}-{m}-{n}-{s}.log"
    if not os.path.exists(p): return None
    L=open(p).read().splitlines()
    if not L or not L[-1].startswith('exit'): return None
    top=next((re.match(r"most at one player at once: (\d+) of all kinds, (\d+) from close by",l) for l in L if l.startswith('most at')),None)
    if not top: return {'crash':L[-1]}
    three=next(re.match(r"three or more at one player: ([\d.]+) s of all",l) for l in L if l.startswith('three or'))
    bang=[l for l in L if l.startswith('!! ')]
    return {'head':L[0],'near':int(top[2]),'all':int(top[1]),'sec':float(three[1]),'bang':bang,'exit':L[-1]}
turns=[(m,n,s) for m in ['01','02','03','04','05','06','07','08'] for n,s in [(4,1),(4,2),(1,1)]]
R={(c,*t):read(c,*t) for c in C for t in turns}
done=sum(1 for v in R.values() if v)
bang={c:sum(len(v['bang']) for k,v in R.items() if k[0]==c and v and 'bang' in v) for c in C}
worse=[]
for t in turns:
    a,b=R[('c238ac1e',*t)],R[('0a474031',*t)]
    if a and b and 'all' in a and 'all' in b:
        w=[f"{name} {b[k]} -> {a[k]}" for k,name in [('near','close by'),('all','all kinds'),('sec','seconds with three')] if a[k]>b[k]]
        if a['bang'] and len(a['bang'])>len(b['bang']): w.append(f"!! lines {len(b['bang'])} -> {len(a['bang'])}")
        if w: worse.append((t,w))
out=[]
out.append(f"FIRSTLINE")
out+=["",f"{done} of 48 games. Lines with \"!!\": {bang['c238ac1e']} on c238ac1e, {bang['0a474031']} on 0a474031.","",
"| mission | crew | seed | close by c238ac1e | close by 0a474031 | all kinds c238ac1e | all kinds 0a474031 | seconds with 3+ c238ac1e | seconds with 3+ 0a474031 | !! c238ac1e | !! 0a474031 |","|"+"---|"*11]
for m,n,s in turns:
    a,b=R[('c238ac1e',m,n,s)],R[('0a474031',m,n,s)]
    g=lambda v,k: '-' if not v else ('crash' if 'crash' in v else (str(len(v[k])) if k=='bang' else str(v[k])))
    out.append(f"| {m} | {n} | {s} | "+" | ".join(f"{g(a,k)} | {g(b,k)}" for k in ['near','all','sec','bang'])+" |")
out+=["","## Every \"!!\"",""]
for c in C:
    out.append(f"### {c}"); out.append("")
    any_=False
    for t in turns:
        v=R[(c,*t)]
        for l in (v or {}).get('bang',[]):
            out.append(f"- mission {t[0]}, {t[1]} players, seed {t[2]}: {l[3:]}"); any_=True
    if not any_: out.append("none")
    out.append("")
out+=["## Where c238ac1e has the higher number",""]
out+=[f"- mission {t[0]}, crew {t[1]}, seed {t[2]}: {', '.join(w)}" for t,w in worse] or ["nowhere"]
out+=["","## Games (length, finished, downs, restarts as the tool prints them)",""]
for k,v in R.items():
    if v: out.append(f"- {k[0]}: {v.get('head',v.get('crash'))}")
print("\n".join(out))
