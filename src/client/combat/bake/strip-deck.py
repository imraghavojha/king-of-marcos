"""Build an offline inspection deck from the queued browser's 60 Hz contact sheets."""
from pathlib import Path
from base64 import b64encode
import json,sys
root=Path('refs/shots/combat/fourth')
labels=dict(pistol='Pistol',revolver='Revolver',pumpShotgun='Pump shotgun',doubleBarrel='Double barrel',autoShotgun='Auto shotgun',
  huntingRifle='Hunting rifle',leverAction='Lever action',carbine='Carbine',battleRifle='Battle rifle',fiftyCal='.50 rifle',
  beltFed='Belt-fed',grenadeLauncher='Grenade launcher',crossbow='Crossbow',grenade='Grenade',dynamite='Dynamite',
  firework='Firework',propane='Propane',stud='Stud wall',brick='Brick',palisade='Palisade',glass='Glass',car='Sedan',
  levy='Levy',mail='Mail',knight='Knight')
rows=[]
def uri(path):return 'data:image/jpeg;base64,'+b64encode(path.read_bytes()).decode()
def row(group,key,name,frames,length,start,detail):
    path=root/f'raw-{key}.jpg'
    if path.exists():rows.append(dict(group=group,key=key,name=name,img=uri(path),frames=frames,n=length,zero=start,detail=detail))
    contact=root/f'first-{key}.jpg'
    if group=='Hits' and contact.exists():
        rows.append(dict(group='First contact',key='first-'+key,name=name,img=uri(contact),frames=[-2,0,1,2,3,5,8,10],
                         n=8,zero=1,detail='Opening shot · sampled',sample=True))
for f in ('all','extra'):
    for line in (root/f'{f}.log').read_text().splitlines():
        if not line.startswith('PLAY data '):continue
        m=json.loads(line[10:])
        w=m['weapon']
        if 'unit' in m:
            unit={'manAtArms':'mail'}.get(m['unit'],m['unit'])
            result='Out of range' if m['out'] else f"{m['shots']} shots · {m['hit'] or 'blast'}" if m['kill']>=0 else 'Survived'
            if m['shots']==1:result=result.replace('1 shots','1 shot')
            row('Hits',f"{w}-{m['d']}-{unit}",f"{labels[w]} · {m['d']} m · {labels[unit]}",[-11,0,2,6,12,22,34,48],60,11,result)
        elif 'id' in m:
            target=m['id']
            frames=[-2,0,6,24,78,174,182,224] if target=='car' and w=='carbine' else [-2,0,6,24,78,148,156,224] if target=='car' else [-2,0,2,6,14,31,62,139]
            row('Cover',f'damage-{target}-{w}',labels[target]+' · '+('30 rounds' if w=='carbine' else 'Grenade'),frames,240,5,'Delayed ignition' if target=='car' else str(m['breaks'])+' panels broken')
        else:
            row('Recovery','kick-'+w,labels[w],[-1,0,2,5,10,16,26,47],60,6,'No shell' if m['ejected']<0 else f"Case at +{m['ejected']}f")
for w in ('grenade','dynamite','propane','firework'):
    row('Flight','flight-'+w,labels[w],[0,3,6,9,12,16,20,24],25,0,'Tracking lens')
if '--smoke' in sys.argv:
    rows=[next(r for r in rows if r['group']==name) for name in ('Hits','First contact','Recovery','Flight','Cover')]
name='mini.html' if '--smoke' in sys.argv else 'index.html'
(root/name).write_text(Path('src/client/combat/bake/viewer.html').read_text().replace('/*ITEMS*/[]',json.dumps(rows,separators=(',',':'))))
print(len(rows),'recordings')
