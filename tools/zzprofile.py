import json,sys,math,itertools
a,b,c=[json.load(open(sys.argv[1]+'/'+n+'.json')) for n in ('bridge','profile','rider')]
for f in a,b,c:
 w=[v for v in f if v.get('st')=='climb' and v['line']==1]
 print('gun changed',sum(x['target']!=y['target'] for x,y in zip(a,f)),'reticle out',sum(max(map(abs,v['projected'][:2]))>=1 for v in w))
 for name,g in itertools.groupby(w,lambda v:v['aim']):
  g=list(g);heights=[50*max(abs(v['inframe'][0][1]-z[1]) for z in v['inframe'][-2:]) for v in g];print('slab',name,len(g),'in80',sum(max(max(abs(x) for x in p[:2]) for p in v['inframe'][:5])<=.8 for v in g),'12%',sum(h>=12 for h in heights),'min',round(min(heights),2),'inside',sum(v['inside'] for v in g),'blocked',sum(any(h&1 for h in v['hits'][:5])for v in g))
 for v in f[::36]:
  if v['sec']>13:break
  print(v['t'],v.get('step'),v.get('piece'),v.get('st'),v['aim'],*[round(v[k],2) for k in ('boom','yaw','pitch','fov')],v['hits'][:2])
