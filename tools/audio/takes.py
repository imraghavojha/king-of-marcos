"""Which recording does each line of each mission play: an exchanged one, the one it always had, or none?
  python takes.py [.../assets/built/audio] [--write]     counts per mission and everything that is missing; --write: every line, into docs/audit/sound-exchange/missions.md
Reads the words out of the code (voice/script.py) and the directors' sheets, which also know the five lines the code puts together."""
import glob, json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(HERE + '/../..'); sys.path.insert(0, HERE + '/voice')
import script
PAGE = ROOT + '/docs/audit/sound-exchange'; SHEETS = ('docs/audit/voice/m01-04', 'tools/audio/voice/directors/m05-08', 'tools/audio/voice/directors/m09-12', 'docs/audit/sound/m13-16')
def key(w, t): return f'line.{w}.{script.slug(t)}'
def each(pairs): return {key(w, t): t for who, t in pairs if t and '${' not in t for w in (script.FRIENDS if who == 'player' else (who,))}
def told():
    """Mission, or what belongs to all of them -> key -> words."""
    out = {os.path.basename(d[:-1]): each(script.missions(os.path.basename(d[:-1]))) for d in sorted(glob.glob(ROOT + '/content/missions/[0-9]*/'))}
    for s in SHEETS:
        for r in json.load(open(f'{ROOT}/{s}/sheet.json')):
            m = next((m for m in out if m[:2] == r['mission'][:2]), None)
            # Only what the code puts together from a name and a sentence: the sentence has to be there still.
            if m and r['key'].startswith('line.') and r['key'] not in out[m] and not any(r['key'] in o for o in out.values()) and any(r['text'] in open(f, encoding='utf8').read() for f in glob.glob(f'{ROOT}/content/missions/{m}/*.ts')) and r['speaker'] != 'jailer': out[m][r['key']] = r['text']
    return out | {'the friends, everywhere': each(script.crew()), 'films': each(script.scenes()), 'places': each(script.places())}
if __name__ == '__main__':
    at = [a for a in sys.argv[1:] if a[0] != '-']; pack = json.load(open((at[0] if at else ROOT + '/assets/built/audio') + '/sounds.json'))['voice']
    new = {l['key']: l for l in json.load(open(PAGE + '/levels.json'))}; files = {r['key']: r['file'] for r in json.load(open(PAGE + '/voices.json'))['voices'] if r['state'] == 'in'}; gone = []; doc = []; total = {}
    # In the pack and of the length of the chosen take. Anything else is called what it is.
    state = lambda k: 'MISSING' if k not in pack else 'old' if k not in files else 'new' if k in new and abs(pack[k]['v'][2] - new[k]['seconds']) < .002 else 'NOT EXCHANGED'
    for m, L in told().items():
        S = {k: state(k) for k in L}; total |= S; n = {s: list(S.values()).count(s) for s in ('new', 'old', 'MISSING', 'NOT EXCHANGED')}
        print(f"{m:26} {len(L):4} lines  {n['new']:3} new  {n['old']:4} old  {n['MISSING']} missing" + (f"  {n['NOT EXCHANGED']} NOT EXCHANGED" if n['NOT EXCHANGED'] else '')); gone += [f'{m}  {k}  “{L[k]}”' for k in L if S[k] in ('MISSING', 'NOT EXCHANGED')]
        doc.append(f"\n## {m}\n\n{n['new']} new, {n['old']} old, {n['MISSING']} missing.\n\n| Key | Take | Seconds | Words |\n|---|---|---:|---|\n" + ''.join(f"| `{k}` | {files[k] if S[k] == 'new' else S[k]} | {pack[k]['v'][2] if k in pack else ''} | {t.replace('|', '/')} |\n" for k, t in sorted(L.items(), key=lambda e: (S[e[0]] == 'old', e[0]))))
    print('\nWithout a recording:', *(gone or ['nothing']), sep='\n  '); others = [k for k in files if k not in total]; print('\nExchanged, and not a line of a mission (soldiers, cries):', len(others), '' if all(state(k) == 'new' for k in others) else 'NOT ALL IN THE PACK')
    if '--write' in sys.argv: open(PAGE + '/missions.md', 'w').write('# Every line and the take it plays\n\nWritten by `tools/audio/takes.py --write`. A line that occurs in two missions stands in both.\n' + ''.join(doc))
    sys.exit(bool([g for g in total.values() if g == 'NOT EXCHANGED']))
