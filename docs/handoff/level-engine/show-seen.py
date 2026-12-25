# show-seen.py <dir with reports/ran ids file> : table before/after of who saw which step of 08 "death". Reads jobs-a.txt.
import json,os,sys,collections
R='reports/ran/'; jobs=dict(l.split() for l in open(sys.argv[1]) if len(l.split())==2)
act=sys.argv[2] if len(sys.argv)>2 else 'death'
for side in ('before','after'):
    games=[]
    for s in '123':
        p=f"{R}{jobs[f'seen-{side}-{s}']}/seen-{s}.json"
        if os.path.exists(p): games+=[g for g in json.load(open(p))['told'] if act in g['place']]
        else: print('missing',p)
    n=collections.defaultdict(lambda: collections.defaultdict(list)); order=[]; has=collections.defaultdict(lambda: collections.defaultdict(set)); all_=collections.defaultdict(set)
    for g in games:
        all_[g['seed']].add(g['habit'])
        for l in g['looks']: has[l['step']][g['seed']].add(g['habit'])
        for l in g['looks']:
            if l['step'] not in order: order.append(l['step'])
        for st in {l['step'] for l in g['looks']}:
            ls=[l for l in g['looks'] if l['step']==st]
            if not all(l['seen'] for l in ls): n[st][g['seed']].append(g['habit']+' %d%%'%(100*min(l['share'] for l in ls)))
    print('==',side,len(games),'games; never began:',[g['habit'] for g in games if g['never']])
    for st in order: print(f"  {st:10}", ' | '.join(f"{len(has[st][s])-len(n[st][s])} saw it"+(', missed: '+', '.join(n[st][s]) if n[st][s] else '')+(', never came to it: '+', '.join(sorted(all_[s]-has[st][s])) if all_[s]-has[st][s] else '') for s in (1,2,3)))
