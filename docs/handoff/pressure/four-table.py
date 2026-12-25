import json,sys,glob,re,os,math
from collections import defaultdict
S=sys.argv[1]
def L(f):return json.loads(open(f).read().strip().splitlines()[-1])
print('one game each | near min | approaches (5-30 m) per player-min near | arrive | shot on the way | melee blows per player-min near | melee hits | downs')
for c in '41':
  for m in ('02-toll-road','13-bus-loop','15-open-gym','16-first-day'):
    for w,p in(('before','b3'),('after','f3')):
        d=L(f'{S}/{p}-{m}-{c}-1.json');o=d['o'];E=d['E'];n=o['near']/300;ml=sum(v for k,v in o.items() if k.startswith('blow/melee'))
        print(c,m[:2],w,f"{n:5.1f} {len(E)/n:5.1f} {100*sum(e[2]=='strikes' for e in E)/len(E):3.0f}% ({len(E)/n*sum(e[2]=='strikes' for e in E)/len(E):.1f}/min) shot {100*sum(e[2]=='killed' for e in E)/len(E):3.0f}%  blows {ml/n:4.1f} hits {o.get('blow/melee hits',0)} of {ml}  full {100*o.get('P/full',0)/o['P']:.0f}% enough {100*o.get('P/enough',0)/o['P']:.0f}%  downs {o.get('downs',0)} start<10m {100*sum(e[0]<10 for e in E)/len(E):.0f}%", 'sent arrive',[f"{100*sum(e[2]=='strikes' for e in E if e[8]==q)/max(1,sum(e[8]==q for e in E)):.0f}% of {sum(e[8]==q for e in E)}" for q in(0,1)])
T=defaultdict(lambda:[0,0.]);
for f in glob.glob(S+'/raw/*.json'):
    m=re.match(r'([a-h])-(?:balance-)?(before|after)-(\d\d)-(\d)\.json',os.path.basename(f))
    if not m or (m[1]=='e' and m[3] in('15','16')) or m[3] in('05','06','07','08'):continue
    for g in json.load(open(f)):
        if m[3]=='09' and g['seed']==3 and m[4]=='1':continue
        t=T[(m[4],m[2])];t[0]+=sum(a['downs'] for a in g['acts']);t[1]+=sum(a['alive'] for a in g['acts'])/3000
for k,(n,t) in sorted(T.items()):print(k,n,'downs',round(n/t,2),'per ten min, chance +-',round(2*math.sqrt(n)/t,2))
