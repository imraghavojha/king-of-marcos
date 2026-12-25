import json,glob,sys
R=[json.loads(l) for f in sorted(glob.glob(sys.argv[1])) for l in open(f) if l.startswith('{')]
for crew in (1,4):
    g=[d for d in R if d['crew']==crew]; T=sum(d['seconds'] for d in g); D=sum(sum(d['fell']) for d in g)/crew
    for d in g:
        r=d['acts'].get('run',{}); print(' crew',crew,'seed',d['seed'],d['seconds'],'s | finished',d['finished'],'| restarts',d['restarts'],'| downs',sum(d['fell']),'| run %d s, at the wheel %d%%'%(r.get('ticks',0)/30,100*r.get('drives',0)/max(1,r.get('p',1))),'|',{k:v['downs'] for k,v in d['acts'].items() if v.get('downs')})
    if T: print('  crew',crew,len(g),'games: downs per ten minutes each %.1f'%(D/T*600))
