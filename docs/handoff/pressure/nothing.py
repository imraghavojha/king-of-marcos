# nothing.py <file before> <file after>: who does nothing at a death, a blast or a fall within 12 m, soldiers only; with names at the given places.
import json,sys
from collections import Counter
for f in sys.argv[1:]:
    d=json.load(open(f)); d=d.get('games',d.get('results',d)) if isinstance(d,dict) else d
    n=Counter(); idle=Counter(); boss=Counter(); act=Counter(); acta=Counter(); held=Counter()
    for g in d:
        for t in g['terrors']:
            for p in t['people']:
                if not p['soldier']: continue
                z=p['answer']=='nothing'
                if p['who']=='boss': boss[t['act'],p['answer']]+=1
                if p['held']: held['asked']+=1; held['nothing']+=z; continue
                if p.get('eyes'): continue
                n[t['what']]+=1; idle[t['what']]+=z; acta[t['act']]+=1; act[t['act'],p['who'],p['pose']]+=z
    a,b=sum(n.values()),sum(idle.values())
    print(f"{f.split('/')[-2]}/{f.split('/')[-1]}: {len(d)} games, soldiers doing nothing {b} of {a} = {100*b/max(1,a):.0f} %; "+', '.join(f'{k} {idle[k]}/{n[k]}' for k in n),'| holding on purpose',dict(held))
    for (k,w,p),c in act.most_common(6):
        if c: print('   ',c,k,w,p,'(act asked',acta[k],')')
    if boss: print('    boss:',{f'{k[0]} {k[1]}':v for k,v in boss.items()})
