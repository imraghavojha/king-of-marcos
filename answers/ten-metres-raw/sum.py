import json,sys
S=sys.argv[1]
D={'13':['rain','queue','tower','out'],'14':['store','gun','learned']}
ck=lambda t:f"{int(t//60)}:{int(t%60):02d}"
def calc(g,m,c):
    rows=[dict(r,seed=x['seed']) for x in g for r in x['acts'] if r['act']!='end']
    d=sum(x['downs'] for x in g); secs=sum(x['seconds'] for x in g)
    dr=[r for r in rows if r['act'] in D[m]]
    q=max(rows,key=lambda r:r['quiet'])
    ad={}
    for r in rows: ad[r['act']]=ad.get(r['act'],0)+r['downs']
    top=max(ad,key=ad.get)
    return [f"{d/c/(secs/600):.2f} ({d} downs)", f"{sum(x['finished'] for x in g)} of {len(g)}", str(sum(x['restarts'] for x in g)), str(sum(len(x['helped']) for x in g)),
      f"{ck(min(x['seconds'] for x in g))} to {ck(max(x['seconds'] for x in g))}, mean {ck(secs/len(g))}",
      f"{100*sum(r['attacks'] for r in dr)/sum(r['alive'] for r in dr):.0f}%", f"{sum(r['hurt'] for r in dr)/(sum(r['seconds'] for r in dr)*c/60):.0f}",
      f"{q['quiet']:.0f} s, {q['act']} at {ck(q['quietAt'])}, seed {q['seed']}", f"{top} ({ad[top]})"]
for m in ['13','14']:
  for c in [1,4]:
    for w in ['before','after','ten']:
      p=f"{S}/ten-{m}-{c}.json" if w=='ten' else f"{S}/old/{w}-{m}-{c}.json"
      try: g=json.load(open(p))
      except FileNotFoundError: continue
      print(m,c,w,' | '.join(calc(g,m,c)))
      if w=='ten':
        for x in g:
          big=[(r['act'],r['downs']) for r in x['acts'] if r['downs']>10]
          if big:
            rest=[y for y in g if y is not x]
            print('  BIG seed',x['seed'],big,'with',calc(g,m,c)[0],'without',calc(rest,m,c)[0])
          print('  seed',x['seed'],ck(x['seconds']),x['finished'],'downs',x['downs'],'re',x['restarts'],'helped',[(ck(t),a) for t,a in x['helped']],'acts',[(r['act'],r['downs']) for r in x['acts'] if r['downs']])
