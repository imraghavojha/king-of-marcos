import json,glob,sys
# acts.py <folder> [act …]: one row for each act, alone and with four, in the terms of reports/gameplay/acts.md
d=sys.argv[1]; want=sys.argv[2:]
for crew in (1,2,3,4):
    G=[json.loads(open(f).read().strip().split('\n')[-1]) for f in sorted(glob.glob(f'{d}/{crew}-*.json')) if open(f).read().strip()]
    if not G: continue
    print(f'crew {crew}: {len(G)} games, finished {sum(bool(g["finished"]) for g in G)}, minutes '+' '.join(f'{g["seconds"]/60:.1f}' for g in G)+', helped '+' '.join(str(g['helped']) for g in G)+', downs/10min each player '+' '.join(str(g['downs']) for g in G)+', fell '+' '.join(str(sum(g['fell'])) for g in G))
    order=[]
    for g in G:
        for a in g['order']:
            if a not in order: order.append(a)
    print('  act        sec(min-max)      foes near%  attacked%  hurt/min  downs  calm(max)  each game: sec/near/att/hurt/calm')
    for a in order:
        if want and a not in want: continue
        R=[g['acts'][a] for g in G if a in g['acts']]
        t=lambda k: sum(r.get(k,0) for r in R)
        p=t('p') or 1; s=[r['ticks']/30 for r in R]; mins=sum(r['ticks'] for r in R)/1800*crew
        print(f"  {a:10} {sum(s)/len(s):4.0f} ({min(s):.0f}-{max(s):.0f})".ljust(32)+f"{100*t('foes near')/p:5.0f} {100*t('attacked')/p:10.1f} {t('hurt')/mins:10.1f} {t('downs'):7} {max(r['calm'] for r in R):8}   "+(' '.join(f"{r['ticks']/30:.0f}/{100*r.get('foes near',0)/(r.get('p') or 1):.0f}/{100*r.get('attacked',0)/(r.get('p') or 1):.0f}/{r.get('hurt',0)/(r['ticks']/1800*crew):.0f}/{r['calm']}" for r in R) if want else ''))
