import json,sys
from collections import Counter,defaultdict
A=defaultdict(list)
for f in sys.argv[1:]:
    d=json.loads(open(f).read().strip().splitlines()[-1]);E=d['E'];c=Counter(e[2] for e in E);n=len(E)
    print(d['m'],d['crew'],'n',n,'per player-min near',round(n/(d['o']['near']/300),1),{k:f'{100*v/n:.0f}%' for k,v in c.most_common()},'mean eyes',round(sum(e[5] for e in E)/n,2))
    for e in E:
        mates=sum(1 for x in E if x is not e and abs(x[1]-e[1])<=30)
        A[d['crew']].append(e+[mates])
def show(t,key,rows):
    g=defaultdict(list)
    for e in rows:g[key(e)].append(e)
    print(' ',t,' | '.join(f"{k}: n{len(v)} strike {100*sum(e[2]=='strikes' for e in v)/len(v):.0f}% shot {100*sum(e[2]=='killed' for e in v)/len(v):.0f}%" for k,v in sorted(g.items())))
for c,r in A.items():
    print('crew',c)
    show('start m',lambda e:min(4,int(e[0]//5)),r)
    show('others who set off within 1 s',lambda e:min(4,e[9]),r)
    show('seen at the start by',lambda e:e[4],r)
    show('seconds in sight',lambda e:min(5,int(e[3])),r)
    show('start<12 & mates>=2',lambda e:(e[0]<12,e[9]>=2),r)
    show('start<12 & not seen at start',lambda e:(e[0]<12,e[4]==0),r)
