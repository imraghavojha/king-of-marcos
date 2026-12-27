import json,sys,math,pathlib
p=pathlib.Path(sys.argv[1])
for side in (0,1):
 def rows(f):
  return {round(r[0]*60):r for r in json.loads(f.read_text())[side]}
 ref=rows(p/'60-0-1080.json')
 for f in sorted(p.glob('*-*-*.json')):
  w=rows(f)
  def compare(start,end):
   keys=[i for i,r in w.items() if start<=r[1]<end and i in ref]
   return max([(round(math.dist(w[i][2:5],ref[i][2:5]),3),w[i][1]) for i in keys],default=(0,0))
  print(side,f.stem,'ramp',compare(1080,1228),'whole',compare(1015,1316),'warn',sum(v[44]>.5 for v in w.values() if len(v)>44 and v[44]!=None))
