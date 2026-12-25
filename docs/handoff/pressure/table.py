# table.py <mission no.>…: near, attacks and downs per act, before (be-0-) and after (be-1-), the seeds added up.
import json,sys,os
D=os.path.dirname(os.path.abspath(__file__))+'/../sent/'
def rows(f):
    out=[]
    for l in open(D+f):
        if l.startswith('{'): out.append(json.loads(l))
    return out
for m in sys.argv[1:]:
    try: a,b=rows(f'be-0-{m}.out'),rows(f'be-1-{m}.out')
    except FileNotFoundError as e: print(m,'missing',e.filename); continue
    print(f'mission {m}: games {len(a)}/{len(b)}, seconds {sum(g["seconds"] for g in a)}/{sum(g["seconds"] for g in b)}, finished {sum(bool(g["finished"]) for g in a)}/{sum(bool(g["finished"]) for g in b)}, ms a tick {[g["ms"] for g in a]}/{[g["ms"] for g in b]}')
    acts=[]
    for g in a+b:
        for k in g['order']:
            if k not in acts: acts.append(k)
    print(f'  {"act":12}{"foes near %":>16}{"men near %":>16}{"attacked %":>16}{"downs":>10}{"hurt":>14}')
    tot=[[0]*6,[0]*6]
    for k in acts+['all']:
        c=[]
        for n,gs in enumerate((a,b)):
            if k=='all': s=tot[n]
            else:
                s=[sum(g['acts'].get(k,{}).get(x,0) for g in gs) for x in ('p','foes near','men near','attacked','downs','hurt')]
                tot[n]=[x+y for x,y in zip(tot[n],s)]
            p=max(1,s[0]); c.append([round(100*s[1]/p),round(100*s[2]/p),round(100*s[3]/p),s[4],s[5]])
        print(f'  {k:12}'+''.join(f'{str(x)+" / "+str(y):>{w}}' for x,y,w in zip(c[0],c[1],(16,16,16,10,14))))
