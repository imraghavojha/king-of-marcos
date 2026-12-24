import json,glob,re,sys
rows={}
for f in glob.glob((sys.argv[1] if len(sys.argv)>1 else '/tmp/kom-roads')+'/*.json'):
    m=re.match(r'.*/(before|after|named)-(.*)-(\d)-(\d)\.json',f); t=open(f).read().strip().split('\n')[-1]
    if not t.startswith('{'): continue
    rows[(m[2],m[3],m[4],m[1])]=json.loads(t)
for k,d in sorted(rows.items()):
    A=d['acts']; S=lambda n:sum(v.get(n,0) for v in A.values())
    print(k,'min %.1f'%(d['seconds']/60),'fin',d['finished'],'downs',sum(d['fell']),'per10 %s'%d['downs'],'outside %d/%d'%(S('outside'),S('player seconds')),'hunts',S('hunts'),'hunter beside',S('downs, a hunter beside'),{a:v['outside'] for a,v in A.items() if v.get('outside',0)>8})
