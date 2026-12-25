import json,glob,os,sys
O=os.path.join(os.path.dirname(os.path.abspath(__file__)),'out')
def load(m,side,seeds=None):
    g=[]
    for f in sorted(glob.glob(f'{O}/acts-{m}-{side}-*.json')): g+=json.load(open(f))
    return g
def cell(g):
    d=sum(x['downs'] for x in g); s=sum(x['seconds'] for x in g); c=g[0]['crew']
    return d/c/(s/600), d, s/60, sum(x['finished'] for x in g), len(g), sum(len(x['helped']) for x in g), sum(x['restarts'] for x in g)
print('| mission | players | games b/a | downs per player per 10 min, before | after | difference | downs (game minutes) before | after | finished b | a | put at goal b/a | restarts b/a |')
print('|---|---|---|---|---|---|---|---|---|---|---|---|')
for m in ['13','03','08']:
    for c in [1,4]:
        G=[[x for x in load(m,s) if x['crew']==c] for s in ['before','after']]
        if not all(G): continue
        b,a=cell(G[0]),cell(G[1])
        print(f'| {m} | {c} | {b[4]}/{a[4]} | {b[0]:.2f} | {a[0]:.2f} | {a[0]-b[0]:+.2f} | {b[1]} in {b[2]:.1f} | {a[1]} in {a[2]:.1f} | {b[3]}/{b[4]} | {a[3]}/{a[4]} | {b[5]}/{a[5]} | {b[6]}/{a[6]} |')
for MM in ['13','03','08']:
    print(f'\nMission {MM} by act (b = before, a = after)\n')
    print('| players | act | downs/10 min b | a | downs (player minutes) b | a | attacks b | a | longest quiet s b (seed) | a (seed) |')
    print('|---|---|---|---|---|---|---|---|---|---|')
    for c in [1,4]:
        acts={}
        for i,s in enumerate(['before','after']):
            for g in load(MM,s):
                if g['crew']!=c: continue
                for r in g['acts']:
                    if r['act']=='end': continue
                    acts.setdefault(r['act'],[[],[]])[i].append((r,g['seed']))
        for n,(B,A) in acts.items():
            def v(L):
                if not L: return ('-','-','-','-')
                d=sum(r['downs'] for r,_ in L); pm=sum(r['seconds'] for r,_ in L)*c/60; q,sd=max((r['quiet'],s) for r,s in L)
                return (f'{d/pm*10:.1f}',f'{d} in {pm:.1f}',f"{100*sum(r['attacks'] for r,_ in L)/max(1,sum(r['alive'] for r,_ in L)):.0f}%",f'{q:.0f} ({sd})')
            x,y=v(B),v(A)
            print(f'| {c} | {n} | {x[0]} | {y[0]} | {x[1]} | {y[1]} | {x[2]} | {y[2]} | {x[3]} | {y[3]} |')
