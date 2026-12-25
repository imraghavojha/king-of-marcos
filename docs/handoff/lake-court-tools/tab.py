import json,sys,glob,os
from statistics import median
S='reports/play05/'
for d in sys.argv[1].split(','):
    for crew in ('1','4'):
        G=[json.loads(open(f).read().strip().split('\n')[-1]) for f in sorted(glob.glob(S+d+'/'+crew+'-*.json')) if os.path.getsize(f)]
        if not G: continue
        print(f"\n{d}, crew {crew}: {len(G)} games, finished {sum(g['finished'] for g in G)}, helped {sum(g['helped'] for g in G)}, restarts {sum(g['restarts'] for g in G)}, minutes {' '.join('%d:%02d'%divmod(int(g['seconds']),60) for g in G)}, downs per 10 min {[g['downs'] for g in G]}")
        print('act      s   foe near  attacked  hp/min  downs  calm(max)  foes  men')
        for a in (sys.argv[2].split(',') if len(sys.argv)>2 else ['shore','coats','hall','lake','sky','house','reeds','far','ride','call','lamp']):
            R=[g['acts'][a] for g in G if a in g['acts']]
            if not R: continue
            t=lambda k: sum(r.get(k,0) for r in R)
            p=max(1,t('p')); m=t('ticks')/1800
            print(f"{a:6} {t('ticks')/30/len(R):5.0f} {100*t('foes near')/p:6.0f} % {100*t('attacked')/p:7.1f} % {t('hurt')/m/int(crew):6.0f} {t('downs'):5.0f}  {median(r['calm'] for r in R):5.0f} ({max(r['calm'] for r in R):.0f})  {t('foes')/p:5.1f} {t('men')/p:5.1f}")
