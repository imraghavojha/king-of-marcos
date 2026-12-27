import json,math,sys,itertools
def valid(v,i):
 x,y,z=v['inframe'][i]
 return abs(z)<1 and max(abs(x),abs(y))<=.8
def streak(w,pred):
 return max([sum(v['dt'] for v in g) for b,g in itertools.groupby(w,pred) if b]+[0])
def wrap(d):
 return math.atan2(math.sin(d),math.cos(d))
def speed(a,b):
 if b['dt']<.00001:return 0
 return math.degrees(math.hypot(wrap(b['yaw']-a['yaw']),b['pitch']-a['pitch']))/b['dt']
for path in sys.argv[1:]:
 rows=json.load(open(path))
 for label,w in itertools.groupby(rows,lambda v:v.get('step') or v.get('st') or '-'):
  w=list(w);y=[v['pos'][1] for v in w]
  h=[50*abs(v['inframe'][0][1]-sum(p[1] for p in v['inframe'][-2:])*.5) for v in w]
  rates=[(speed(a,b),b['t']) for a,b in zip(w,w[1:])]
  rate,tick=max(rates or [(0,0)])
  print(path.split('/')[-1],w[0]['t'],label,len(w),'in80',sum(valid(v,0) and valid(v,1) for v in w),'hidden',round(streak(w,lambda v:all(n&1 for n in v['hits'][:2])),3),'inside',sum(v['inside'] for v in w),'span',round(max(y)-min(y),2),'rate',round(rate,1),tick,'height%',round(min(h),1))
