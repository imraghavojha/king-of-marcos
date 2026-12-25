# The red tests of the trial as one patch: rows for SIGNALS.md and a real group for the film test. Usage: make-red.py <trial sha> [also: write into the shared folder]
import subprocess,sys,os,re
T=sys.argv[1]; NEXT='--next' in sys.argv; also='--here' in sys.argv; W='/tmp/kom-roads/red/'
S='content/missions/SIGNALS.md'; H='tests/missions/home-court.test.ts'
nine=['| mason/hangs, mason/up | The mason slides through the crack and hangs from its edge by his hands. Then he is up again, pulled or by himself. |']
rows=[('01','| office/cables |',['| leads | The jumper cables on their hook in the office. Used, they are in his hand. |']),
('01','| home/box |',['| buzzer, box | The buzzer in the flat opens the parcel box by the north door for as long as a hand is on it; alone it jams open after 20 s. The box can only be opened meanwhile. |']),
('01','| life/door/spoiled |',['| life/door | Prop, held with use: the door they want to carry her through. |']),
('02','| cart/moves, cart/there |',['| cart/pull | The shafts of that cart, to be pulled to the cars. It is gone once it stands there. |','| cars/horns | The horn of one car is stuck: every two seconds for fourteen, and whoever hears it walks over. |']),
('02','| harold/asked |',['| harold/knock | The door of the walk-in he sits behind, to be knocked on with use. |']),
('02','| stall/dies |',['| stall/push | The back bumper of the car that has stopped, to be pushed with use. It moves with the car. |']),
('03','| moths/up |',['| lantern | The lantern he carries. Nobody can take it. |']),
('04','| mouth/shove |',['| mouth | The two leaves in the mouth of the east tunnel, to be pushed with use until they open. |']),
('04','| grille/s |',['| grilleA, grilleB, grilleS | The three wheels that turn the bars up again, seven seconds of work: north-east, south-east, south. Active once the bars are down. |']),
('04','| tower/cut0, tower/cut1 |',['| lashing0, lashing1 | Those two lashings at its feet, 3.5 s of work each. Active once it stands. |']),
('04','| rider/horn, rider/lane0, rider/lane1 |',['| laneA0, laneB0, laneA1, laneB1 | Not things. Where that line begins and ends, for the first and the second one. |']),
('16','| life/`<id>` |',['| life/shirts, laces, english, relief, lesson, chess, receipts, birds, dog, phones | The ten of them, each a prop with its own name |']),
('09','| hang |',nine),
('04','| crowd/coins |',['| love | Not a thing. Its x is how much the crowd likes the players. |'])]
twelve={'| life/chess/sends,':'| life/chess/sends, answers, moves, wax, moved, stares, mate |','| life/tally/holds,':'| life/tally/holds, waves, takes, gives, hides, out |'}
def sheet(s):
    parts=re.split(r'(?m)^(?=## )',s)
    def put(no,after,new):
        k=next(i for i,p in enumerate(parts) if p.startswith('## '+no)); L=parts[k].split('\n')
        have={k for l in L if l.startswith('| ') for k in l.split(' | ')[0][2:].split(', ')}
        new=[n for n in new if n not in L and not all(k in have for k in n.split(' | ')[0][2:].split(', '))]
        if not new: return
        at=[i for i,l in enumerate(L) if l.startswith(after)]
        if not at:
            print(f'left out, no row {after}'); return
        L[at[0]+1:at[0]+1]=new; parts[k]='\n'.join(L)
    for no,after,new in rows: put(no,after,new)
    k=next(i for i,p in enumerate(parts) if p.startswith('## 12')); L=parts[k].split('\n')
    for i,l in enumerate(L):
        for a,b in twelve.items():
            if l.startswith(a): L[i]=b+l.split(' |',1)[1]
    parts[k]='\n'.join(L)
    return ''.join(parts)
def film(s):
    x='and then the rack holds at seven seconds and the chain at nineteen'
    if x in s and 'const events = run(g, 24, { at: UP }), rack' in s and T!='2e34ca2fb980501487d9954860124c056648d413' and NEXT:
        s=s.replace(x,'and then the rack holds at the first door and the chain at the second').replace('const events = run(g, 24, { at: UP }), rack','const events = run(g, 28, { at: UP }), rack')
    a="const set = scene.dress!(null as never, null as never)"; b="const set = scene.dress!(new Group() as never, null as never)"
    c="{ Timeline } = await import('../../src/client/stage/score.ts');"
    if b in s or 'scene.dress!(null as never' not in s: return s
    assert s.count(a)==1 and s.count(c)==1
    return s.replace(a,b).replace(c,"{ Timeline } = await import('../../src/client/stage/score.ts'), { Group } = await import('three/webgpu');")
out=''
for f,fn in ((S,sheet),(H,film)):
    o=subprocess.run(['git','show',f'{T}:{f}'],capture_output=True,text=True,check=True).stdout; n=fn(o)
    for d,t in (('a/',o),('b/',n)): os.makedirs(os.path.dirname(W+d+f),exist_ok=True); open(W+d+f,'w').write(t)
    out+=''.join((l.split('\t')[0] if l[:3] in('---','+++') else l)+'\n' for l in subprocess.run(['diff','-u','a/'+f,'b/'+f],capture_output=True,text=True,cwd=W).stdout.split('\n')[:-1])
    if also: s=open(f).read(); open(f,'w').write(fn(s))
open('tools/zz-level/red.patch','w').write(out)
