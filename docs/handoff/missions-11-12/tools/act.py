import json,sys,glob
name=sys.argv[1]
for pat in sys.argv[2:]:
    for crew in (1,4):
        R=[json.loads(l) for f in glob.glob(pat) for l in open(f) if l[0]=='{']
        W=[(d,d['acts'][name]) for d in R if d['crew']==crew and name in d['acts'] and name!=d['order'][-1]]
        if not W: continue
        P=sum(w.get('p',0) for _,w in W) or 1; T=sum(w['ticks'] for _,w in W)/1800
        print(name,'crew',crew,len(W),'games | seconds',sorted(w['ticks']//30 for _,w in W),'| near %d%%'%(100*sum(w.get('foes near',0) for _,w in W)/P),'attacked %d%%'%(100*sum(w.get('attacked',0) for _,w in W)/P),'health/min %.0f'%(sum(w.get('hurt',0) for _,w in W)/crew/T),'downs/10min %.1f'%(sum(w.get('downs',0) for _,w in W)/crew/T*10),'quiet',sorted(w['calm'] for _,w in W))
