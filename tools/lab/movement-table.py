"""python3 tools/lab/movement-table.py <join> <output.md> <movement-*.json.gz>...
A case in the archive is one continuous fault. A visible second is 30 distinct body ticks.
"""
import collections, gzip, json, pathlib, re, sys
from collections import Counter, defaultdict
kinds = 'tow lift float jerk through snap statue slide'.split()
def clean(s):
    for i,n in enumerate(('raghav','dhruv','mohit','aadin')):
        s=re.sub(n,'friend '+chr(65+i),s,flags=re.I)
    return s.replace('|','/').replace('\n',' ')
def duration(row):
    return row['to']-row['from']+1
def exposure(rows):
    by=defaultdict(list)
    for r in rows: by[(r['game'],r['key'])].append((r['from'],r['to']))
    ticks=0
    for ranges in by.values():
        end=-1
        for lo,hi in sorted(ranges):
            ticks+=max(0,hi-max(lo-1,end)); end=max(end,hi)
    return ticks
def group(rows,fn):
    d=defaultdict(list)
    for r in rows: d[fn(r)].append(r)
    return sorted(((exposure(a),k,a) for k,a in d.items()),key=lambda e:(-e[0],e[1]))
def time(t):
    return f'{t/30:.2f}'
def guess(by,rows):
    main=Counter()
    for r in rows: main[r['kind']]+=duration(r)
    k=main.most_common()[0][0]
    if 'swept/' in by: return 'Replace the forced path with an impact, a velocity field or a route the player can run.'
    if 'carried/' in by: return 'Attach the weight to the bearers and inherit their velocity on release.'
    if k=='statue': return 'Feed the nearby blow to each actor’s reaction state and check the brace or stagger on film.'
    if k=='slide': return 'Lock the supporting shoe to its contact until toe-off and match stride to measured speed.'
    if k=='snap': return 'Blend from the previous pelvis transform through a supported recovery before standing.'
    if k=='through': return 'Sweep the proposed displacement against current solids and slide to the last free point.'
    if k=='float': return 'Recheck support after motion and integrate gravity until an actual floor or hand takes the load.'
    if k=='lift': return 'Require an upward impulse or a measured rise of the support before adding height.'
    if k=='tow': return 'Retain entry velocity and integrate drag, friction and gravity at each tick.'
    if 'glance' in by or 'lanes' in by or 'ranks' in by: return 'Blend the formation offset into steering before contact and keep the resulting velocity.'
    if 'posed' in by: return 'Advance the staged root from its previous pose at a bounded acceleration and verify the client blend.'
    if 'mover' in by: return 'Accelerate along the route from current velocity and brake before a blocked segment.'
    return 'Limit the change of speed at the motion request and distinguish an actual hit from a commanded stop.'
def spot(r):
    return f"{r['game']} {r['act']}/{r['step']} {r['key']} {time(r['from'])}–{time(r['to']+1)} s"
def describe(r):
    size=r['size']
    return f"{size:.3g} {r['unit']} {r['detail']}"
def build(tree,files):
    games={}
    for f in files:
        with (gzip.open(f) if f.endswith('.gz') else open(f)) as file:
            g=json.load(file)
        n=int(g['mission'][:2]); code=f"{n:02}.{g['crew']}.{g['seed']}"
        if code in games: raise ValueError('duplicate '+code)
        games[code]=g
        for r in g['cases']:
            r.update(game=code,mission=n)
    allrows=[r for g in games.values() for r in g['cases']]
    lines=[]; out=lines.append
    out('# Movement audit · '+tree)
    out(f"\n{len(games)}/48 games returned, {sum(g['finished'] for g in games.values())} finished. {len(allrows):,} continuous findings, {time(exposure(allrows))} visible body seconds after overlaps within each body are removed. No sequence is approved by this count.")
    out('\nGame codes read mission.crew.seed. Seconds are from game start. p0–p3 are friends A–D, s is a soldier or mounted unit, v is a horse, a is a staged person. Each source is the last observed position assignment, or a marked fallback if none was observed. A writer is a lead for review, not proof of the root cause.')
    out('\n## Coverage and cases')
    out('\n|Mission|Finished/returned|'+'|'.join(kinds)+'|Body s|')
    out('|---|---|'+'---:|'*9)
    for n in range(1,17):
        gs=[g for key,g in games.items() if int(key[:2])==n]
        rows=[r for g in gs for r in g['cases']]
        count=Counter(r['kind'] for r in rows)
        out(f"|{n:02}|{sum(g['finished'] for g in gs)}/{len(gs)}|"+'|'.join(str(count[k]) if gs else '—' for k in kinds)+'|'+(time(exposure(rows)) if gs else '—')+'|')
    out('\n'+str(sum(g['frames'] for g in games.values()))+' headless player frames at 60 Hz. '+str(sum(g['gravity'] for g in games.values()))+' unsupported player ticks matched the native 18 m/s² fall instead of the 9.81 ±25% band. Those are separate from float. '+str(sum(g['film'] for g in games.values()))+' scene ticks omitted because the gameplay lens is unavailable.')
    for code,g in games.items():
        errs=[str(x) for x in (g.get('stopped'),g['stage'] if g['stage']!='yes' else '',g['drawing'] if not g['frames'] or '60 Hz' not in g['drawing'] else '') if x]
        if not g['finished'] or errs: out(f"\n* {code} at tick {g['ticks']} · {', '.join(errs) or 'time limit'}")
    out('\n## Places to replay')
    out('\nEach row groups one act, step, fault and writer across the returned games. The longest continuous example gives the time, peak tick and location. Body seconds cover the group. Size is the peak in that example, except lift which reports the largest upward step.')
    for n in range(1,17):
        rows=[r for r in allrows if r['mission']==n]
        out(f'\n### Mission {n:02}\n')
        if not rows: out('No findings returned. Check coverage above.'); continue
        out('|Body s|Fault|Game, act/step, body, seconds|Peak tick · xyz m|Size|Writer|\n|---:|---|---|---|---|---|')
        for ticks,_,rs in group(rows,lambda r:(r['kind'],r['act'],r['step'],r['by']))[:10]:
            r=max(rs,key=lambda r:(duration(r),r['size']))
            out(f"|{time(ticks)}|{r['kind']}|{spot(r)}|{r['tick']} · "+', '.join(f'{v:.2f}' for v in r['at'])+f"|{describe(r)}|`{r['by']}`|")
    out('\n## Causes across the campaign\n')
    out('Ranked by distinct visible body seconds for each writer. A simultaneous second attributed to two writers contributes to both. The proposed repairs are hypotheses.\n')
    out('|Body s|Cases|Source|Most frequent faults|Proposed repair|\n|---:|---:|---|---|---|')
    for ticks,by,rs in group(allrows,lambda r:r['by']):
        out(f"|{time(ticks)}|{len(rs)}|`{by}`|"+', '.join(f'{k} {c}' for k,c in Counter(r['kind'] for r in rs).most_common(3))+f"|{guess(by,rs)}|")
    return '\n'.join(clean(line.replace('|','~pipe~')).replace('~pipe~','|') if '\n' not in line else line for line in lines)+'\n'
if __name__=='__main__':
    pathlib.Path(sys.argv[2]).write_text(build(sys.argv[1],sys.argv[3:]))
