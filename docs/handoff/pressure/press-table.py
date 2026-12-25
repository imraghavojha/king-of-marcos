import json,sys,glob
for f in sorted(glob.glob(sys.argv[1] if len(sys.argv)>1 else '/tmp/p-*.json')):
    for l in open(f):
        g=json.loads(l); print(f"\n{g['mission']} crew {g['crew']} {g['seconds']} s, fell {g['fell']}, restarts {g['restarts']}, downs/10min {g['downs']}")
        print(f"  {'act':12} danger s  attack  onway  free  any% full% enough% 2sides%  hold")
        tot={}
        for k in g['order']+['ALL']:
            r=g['acts'].get(k,{}) if k!='ALL' else tot
            if k!='ALL':
                for x,y in r.items():
                    if isinstance(y,(int,float)): tot[x]=tot.get(x,0)+y
            T=r.get('T',0)
            if T<50: continue
            h=sorted(((y,x[5:]) for x,y in r.items() if x.startswith('hold/')),reverse=True); s=max(1,r.get('hold',0))
            P=lambda x:round(100*r.get(x,0)/T)
            m=' '.join(f'{x[5:]} {round(100*y/T)}' for x,y in r.items() if x.startswith('mood/')); print(f"  {k:12} {T/5:6.0f} {r.get('T/A',0)/T:8.2f} {r.get('T/I',0)/T:6.2f} {r.get('T/F',0)/T:5.1f} {P('T/any'):4} {P('T/full'):4} {P('T/enough'):5} {P('T/sides'):6}    "+', '.join(f'{x} {round(100*y/s)}' for y,x in h[:5 if k!='ALL' else 9])+f"  [{m}] ({r.get('holdD',0)/s:.0f} m)")
