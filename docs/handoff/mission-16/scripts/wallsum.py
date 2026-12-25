# wallsum.py <names>: what zz-wall.sh found, one line for each game
import json,sys
for n in sys.argv[1:]:
    for l in open(f'tools/zz-first-day/got/{n}.txt'):
        if l[:1]!='{': continue
        d=json.loads(l); w=d['acts'].get('wall',{}); p=w.get('p',1) or 1; m=p*6/30/60
        print(n,'seed',d['seed'],'finished' if d['finished'] else 'NOT FINISHED','| wall %ds near %d%% attacked %.1f%% calm %s at %s hurt/min %.0f downs %d | whole: downs/10min %s'%(w.get('ticks',0)//30,100*w.get('foes near',0)/p,100*w.get('attacked',0)/p,w.get('calm'),w.get('calmAt',w.get('at')),w.get('hurt',0)/m,w.get('downs',0),d['downs']))
