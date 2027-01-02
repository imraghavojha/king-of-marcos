"""Exchange single voices of a finished pack without baking it again. Everything else stays byte for byte.
  python exchange.py decide                 judge and directors -> docs/audit/sound-exchange/voices.json and voices.md
  python exchange.py build BASE OUT         BASE and OUT are .../audio folders. OUT must be a copy of BASE and no link into it
  python exchange.py prove BASE OUT         every entry that was not to change, compared byte for byte
pack.py voice bakes the old takes from the cache: run `build` again after it. The sound folder is KOM_SOUND (the working files of the
teams); paths in the list start there. New takes are made louder or quieter to sit among the same speaker's other lines, nothing else."""
import glob, hashlib, io, json, os, re, statistics, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np, soundfile as sf, scipy.signal as S, pyloudnorm
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(HERE + '/../..'); sys.path.insert(0, HERE + '/voice')
SOUND = os.environ.get('KOM_SOUND', os.path.expanduser('~/.t3/king-of-marcos-assets/sound')); PAGE = ROOT + '/docs/audit/sound-exchange'
VOICE = ('m01-04', 'm05-08', 'm09-12', 'm13-16', 'fight', 'opening', 'engine', 'recast'); CEILING = -1.0
GUARD = 'The night guard of 9 is a man in these six takes and a woman in his other twelve. The judge wants one worker throughout the building: wait for the rest.'
FRIENDS = 'The fight director wants no new voice beside the old ones of the same friend before somebody has heard them in a row (sound-fight.md). Nobody has.'
# What the lists alone do not say. key -> why it waits although both lists have it.
HOLD = {'line.neighbour.' + k: GUARD for k in ('took-the-back-stairs-i-did-knock-you-know', 'i-m-on-nights-nobody-told-me-it-was-over', 'one-minute-i-haven-t-done-my-last-round-the-window-and-the-b',
        'hello-door-s-fine-it-s-the-wall-that-s-moved', 'my-pry-bar-s-on-ten-try-that', 'not-a-word-till-three')}
# The judge took another take than the director. For the five opening retakes the judge names the winner (sound.md).
NAMED = {'line.aadin.let-s-check-downstairs-through-the-kitchen'}
WHY = {'line.dhruv.no-no-no-no-come-on': 'The director of 1 to 4 wants another listener for this edit (m01-04/README.md).', 'film.call': 'Only with a changed picture in 1: see "The telephone in 1".',
       'line.student': 'The director hears her change age beside her other lines, and two run past their time (m13-16/README.md).', 'line.driver.there-s-the-eye': 'The director hears another age than at the bus (m13-16/README.md).'}
def read(p): return json.load(open(f'{SOUND}/{p}'))
def name(p): return os.path.basename(p)
def decide():
    import script
    said = script.lines(); where = {}
    for m in sorted(glob.glob(ROOT + '/content/missions/*/')):
        for who, t in script.missions(name(m[:-1])):
            for w in script.FRIENDS if who == 'player' else (who,): where.setdefault(f'line.{w}.{script.slug(t)}', set()).add(name(m[:-1])[:2])
    fit = {}
    for p in ('m01-04/shortlist', 'm05-08/reviewed', 'm09-12/reviewed', 'm13-16/candidates', 'fight/manifest'):
        d = read(f'directors/{p}.json')
        for x in d['selected'] if isinstance(d, dict) else d: fit.setdefault(x['key'], {})[name(x.get('file') or x['selected'])] = p
    rows = {}
    for a in read('judge/accepted.json'):
        if a['team'] not in VOICE or 'reference' in (a.get('scope') or ''): continue
        k, f = a['key'], a['file']; hear = fit.get(k, {}).get(name(f))
        if f.startswith('now/'): state, why = 'stays', a['reason']
        elif k in HOLD: state, why = 'held', HOLD[k]
        elif a['team'] == 'fight' and k.split('.')[0].split(':')[0] in ('line', 'player'): state, why = 'held', FRIENDS
        elif hear or k in NAMED: state, why = 'in', a['reason']
        else: state, why = 'held', next(v for p, v in WHY.items() if k.startswith(p))
        row = dict(key=k, text=said[k][1] if k in said else a['text'], file=f, state=state, judge=a['team'], director=hear or ('another take, the judge decides' if k in NAMED else ''), missions=sorted(where.get(k, ())), why=why)
        # A new take beats the old one that would also have passed.
        if k not in rows or rows[k]['state'] == 'stays': rows[k] = row
    unheard = [dict(key=x['key'], file=min(x['paths'], key=lambda p: p.startswith('now/')), text=x['text']) for x in read('judge/pending.json')]
    known = {name(x['file']) for p in ('accepted', 'refused', 'pending') for x in read(f'judge/{p}.json') if x.get('file')} | {name(x['file']) for x in unheard}
    for p in ('m13-16/candidates', 'fight/manifest'):
        d = read(f'directors/{p}.json')
        for x in d['selected'] if isinstance(d, dict) else d:
            f = x.get('selected') or f"directors/fight/{x['file']}"
            if name(f) not in known: unheard.append(dict(key=x['key'], file=f, text=x['text']))
    os.makedirs(PAGE, exist_ok=True); L = sorted(rows.values(), key=lambda r: (['in', 'held', 'stays'].index(r['state']), r['key']))
    json.dump(dict(voices=L, unheard=unheard), open(PAGE + '/voices.json', 'w'), ensure_ascii=False, indent=1); cell = lambda t: str(t).replace('|', '/').replace('\n', ' ')
    with open(PAGE + '/voices.md', 'w') as o:
        o.write('# Voices: what goes in\n\nWritten by `tools/audio/exchange.py decide`. Files start at the sound folder. Every line not listed keeps the recording it has.\n')
        # Everything somebody has to listen to or record, in one place.
        waits = lambda why: [r for r in L if r['state'] == 'held' and r['why'] == why]; friends, guard = waits(FRIENDS), waits(GUARD); silent = re.findall(r'^\| `(line\.[^`]+)` \| MISSING \|[^|]*\| (.*) \|$', open(PAGE + '/missions.md').read(), re.M) if os.path.exists(PAGE + '/missions.md') else []
        o.write(f'\n## For 7 January\n\n1. **The title, going round twice.** Each of its three new sections dies away, and about a second of silence follows. If that sounds like a stop, the sections have to overlap. Then **the assembled game once**, missions 1, 5 and 9 first. Nobody has heard either: every take and every piece of the score was heard alone.\n')
        o.write(f'2. **The friends in a row ({len(friends)}).** Each new fight call beside the old ones of the same friend, and the friend on the phone. Held until then, as their director asks. In with all of one speaker, or none.\n\n' + ''.join(f"   - `{r['key']}` {cell(r['text'])} ({r['file']})\n" for r in friends))
        o.write(f'3. **The night guard of 9 ({len(guard)}).** A man in these, a woman in the twelve others. One of the two has to be recorded again.\n\n' + ''.join(f"   - `{r['key']}` {cell(r['text'])} ({r['file']})\n" for r in guard))
        o.write(f'4. **Takes the judge has not heard ({len(unheard)}).**\n\n' + ''.join(f"   - `{u['key']}` {cell(u['text'])} ({u['file']})\n" for u in unheard))
        o.write(f'5. **Lines without any recording ({len(silent)}).** They show a caption and are silent.\n\n' + ''.join(f'   - `{k}` {t}\n' for k, t in silent))
        for s, head in (('in', 'In: the judge accepted it and its director chose it'), ('held', 'Held, although the judge accepted it'), ('stays', 'Stays: the recording of today passed')):
            R = [r for r in L if r['state'] == s]; o.write(f'\n## {head} ({len(R)})\n\n| Key | Words | File | Heard by | Why |\n|---|---|---|---|---|\n')
            for r in R: o.write(f"| `{r['key']}` | {cell(r['text'])} | {r['file']} | judge ({r['judge']}){', director (' + r['director'] + ')' if r['director'] else ''} | {cell(r['why'])} |\n")
    print({s: sum(r['state'] == s for r in L) for s in ('in', 'held', 'stays')}, len(unheard), 'unheard')

def level(x, r):
    """Integrated loudness after BS.1770. A word shorter than one block of .4 s is measured whole."""
    if len(x) < .4 * r: x = np.pad(x, (0, int(.4 * r) + 1 - len(x)))
    return pyloudnorm.Meter(r).integrated_loudness(np.asarray(x, np.float64))
def peak(x, r): return 20 * np.log10(np.abs(S.resample_poly(x, 4, 1)).max() + 1e-9)
def kind(k, group):
    """Whose lines a new one has to sit among: the same person, or the same contingent doing the same."""
    return ('.'.join(k.split('.')[:2]), 'line') if k.startswith('line.') else (group, 'army')
def decode(b): x, r = sf.read(io.BytesIO(b), dtype='float32', always_2d=True); return x.mean(1), r
def opus(x):
    """As pack.py does for a voice, without its cache."""
    return subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', '48000', '-ac', '1', '-i', '-', '-c:a', 'libopus', '-b:a', '36k', '-vbr', 'on', '-application', 'voip', '-map_metadata', '-1', '-fflags', '+bitexact', '-f', 'ogg', '-'], input=np.asarray(x, np.float32).tobytes(), check=True, capture_output=True).stdout
def pack(p): return json.load(open(p + '/sounds.json')), open(p + '/voice.bin', 'rb').read()
def build(base, out):
    assert not os.path.samefile(base, out), 'OUT is BASE'
    man, blob = pack(base); old = man['voice']; rows = [r for r in json.load(open(PAGE + '/voices.json'))['voices'] if r['state'] == 'in']; new = {r['key']: r for r in rows}; cut = lambda e: blob[e['v'][0]:e['v'][0] + e['v'][1]]
    groups = {k: kind(k, e['group']) for k, e in old.items()}; want = {kind(k, old.get(k, {}).get('group', k.split(':')[-1].rsplit('.', 1)[0])) for k in new}; levels = {}
    # Measuring the old lines is the long part, and they never change: kept beside the takes.
    shelf = f'{SOUND}/exchange/levels-of-old-lines.json'; kept = json.load(open(shelf)) if os.path.exists(shelf) else {}
    def measured(k):
        b = cut(old[k]); h = hashlib.sha256(b).hexdigest()[:20]; return k, h, kept[h] if h in kept else float(level(*decode(b)))
    todo = [k for k in old if groups[k] in want and (k not in new or groups[k][1] == 'army')]  # of a soldier's call there are two or three: the one that goes counts too
    save = lambda: (json.dump(kept, open(shelf + '.new', 'w')), os.replace(shelf + '.new', shelf)); os.makedirs(os.path.dirname(shelf), exist_ok=True)
    with ThreadPoolExecutor(3) as ex:
        for i in range(0, len(todo), 150):  # kept as it goes, so that a run that is ended goes on where it was
            fresh = len(kept)
            for k, h, v in ex.map(measured, todo[i:i + 150]): kept[h] = v; v > -60 and levels.setdefault(groups[k], []).append(v)
            len(kept) > fresh and save()
    log = []; data = {}
    def one(kr):
        k, r = kr; x, rate = sf.read(f"{SOUND}/{r['file']}", dtype='float32', always_2d=True); x = x.mean(1)
        if rate != 48000: x = S.resample_poly(x, 48000 // np.gcd(48000, rate), rate // np.gcd(48000, rate)).astype(np.float32)
        g = kind(k, old.get(k, {}).get('group', k.split(':')[-1].rsplit('.', 1)[0])); among = levels.get(g)
        # Nobody else of that name: every other spoken line is the company.
        aim = statistics.median(among) if among else statistics.median([v for q, l in levels.items() if q[1] == 'line' for v in l]); was = level(x, 48000); gain = min(aim - was, CEILING - peak(x, 48000)); y = x * 10 ** (gain / 20); b = opus(y)
        z, zr = decode(b)
        q = np.nonzero(np.abs(x) > np.abs(x).max() * .03)[0]
        return (b, len(y) / 48000), dict(key=k, file=r['file'], among=len(among or []), aim=round(aim, 1), low=round(min(among), 1) if among else None, high=round(max(among), 1) if among else None, dry=round(was, 1), gain=round(float(gain), 1), loudness=round(level(z, zr), 1), peak=round(float(peak(z, zr)), 1),
            seconds=round(len(y) / 48000, 3), before=old[k]['v'][2] if k in old else None, lead=round(q[0] / 48000, 3), tail=round((len(x) - q[-1]) / 48000, 3), sha=hashlib.sha256(open(f"{SOUND}/{r['file']}", 'rb').read()).hexdigest()[:16])
    with ThreadPoolExecutor(3) as ex:
        for d, l in ex.map(one, sorted(new.items())): data[l['key']] = d; log.append(l)
    parts = []; at = 0; voice = {}
    for k in sorted(set(old) | set(data)):
        b = data[k][0] if k in data else cut(old[k]); e = dict(old[k]) if k in old else dict(group='line' if k.startswith('line.') else k.split(':')[-1].rsplit('.', 1)[0], text=new[k]['text'] if k.startswith('line.') else '', lang='')
        e['v'] = [at, len(b), round(data[k][1], 3) if k in data else old[k]['v'][2]]; voice[k] = e; parts.append(b); at += len(b)
    man['voice'] = voice; man['music'] = json.load(open(out + '/sounds.json'))['music']  # the score in OUT is exchange_score.py's
    for f, b in (('voice.bin', b''.join(parts)), ('sounds.json', json.dumps(man, separators=(',', ':'), sort_keys=True).encode())):
        open(f'{out}/{f}.new', 'wb').write(b); os.replace(f'{out}/{f}.new', f'{out}/{f}')
    json.dump(log, open(PAGE + '/levels.json', 'w'), indent=1); off = [l for l in log if abs(l['loudness'] - l['aim']) > 1]
    print(len(data), 'exchanged,', sum(k not in old for k in data), 'of them new;', len(voice), 'voices,', round(at / 1e6, 2), 'MB; more than 1 dB from the company:', *(f"{l['key']} {l['loudness']} for {l['aim']} (peak {l['peak']})" for l in off), sep='\n  ')
def prove(base, out):
    (a, x), (b, y) = pack(base), pack(out); meant = {r['key'] for r in json.load(open(PAGE + '/voices.json'))['voices'] if r['state'] == 'in'}; same = other = 0; wrong = []; sha = lambda p: hashlib.sha256(open(p, 'rb').read()).hexdigest()
    for k, e in a['voice'].items():
        n = b['voice'].get(k); equal = n and x[e['v'][0]:][:e['v'][1]] == y[n['v'][0]:][:n['v'][1]] and {**e, 'v': e['v'][1:]} == {**n, 'v': n['v'][1:]}
        if k in meant: other += not equal; equal and wrong.append(k + ' did not change')
        elif equal: same += 1
        else: wrong.append(k)
    wrong += [k for k in b['voice'] if k not in a['voice'] and k not in meant] + [k for k in meant if k not in b['voice']]
    files = sorted({os.path.relpath(f, p) for p in (base, out) for f in glob.glob(p + '/**/*', recursive=True) if os.path.isfile(f)} - {'voice.bin', 'sounds.json'}); changed = [f for f in files if not (os.path.exists(f'{base}/{f}') and os.path.exists(f'{out}/{f}')) or sha(f'{base}/{f}') != sha(f'{out}/{f}')]
    print(f'{same} voices byte for byte as before, {other} exchanged, {len(meant) - other} added, {len(wrong)} wrong', wrong[:5]); print('effects', 'as before' if a['sfx'] == b['sfx'] else 'CHANGED', '; other files changed:', changed or 'none'); return bool(wrong)
if __name__ == '__main__':
    todo, *at = sys.argv[1:] or ['']; sys.exit(dict(decide=decide, build=build, prove=prove)[todo](*at)) if todo in ('decide', 'build', 'prove') else sys.exit(__doc__)
