"""Every spoken line of the game, read out of its own code, so that new ones are picked up by running this again: the missions, what friends call out and the friend
on the phone says (src/sim/crew.ts, answers.ts), and the words in the film scenes. python voice/script.py [PACK] prints what there is, and what that pack does not have yet."""
import glob, json, os, re, sys, unicodedata
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../..'))
# speaker: (Kokoro voice used as the reference, semitones, how much feeling)
class Cast(dict):
    """Someone the missions added since: a steady voice until they are cast here."""
    def __missing__(s, who): return ('bm_daniel', -1.5, .5)
CAST = Cast({'raghav': ('am_michael', .5, .55), 'aadin': ('am_puck', 0, .55), 'dhruv': ('am_liam', -.5, .5), 'mohit': ('am_eric', 0, .55), 'neighbour': ('af_heart', -.5, .6), 'cobbler': ('im_nicola', -1, .5),
 'quartermaster': ('bm_george', -1.5, .5), 'herald': ('bm_fable', -1, .7), 'champion': ('am_onyx', -2, .5), 'cook': ('am_echo', 1, .5), 'mechanic': ('am_adam', -1, .45), 'driver': ('af_sarah', -1, .5), 'archivist': ('bm_lewis', -1, .35),
 'student': ('af_nova', 0, .5), 'captain': ('bm_daniel', -1, .55), 'king': ('bm_lewis', -2, .45), 'ybarra': ('ef_dora', -2, .5), 'phone': ('af_nova', 0, .32),
 # The people of the town.
 'walt': ('am_santa', -1, .5), 'rosa': ('af_aoede', -.5, .6), 'teo': ('am_puck', 2, .5), 'okafor': ('bf_emma', -1.5, .5), 'ana': ('af_sky', .5, .55), 'father': ('am_echo', -.5, .7), 'mate': ('am_adam', .5, .5), 'ranger': ('af_alloy', -1, .5), 'teacher': ('bf_isabella', -1, .4), 'caller': ('af_river', 0, .45), 'held': ('af_kore', 0, .5), 'spectator': ('am_fenrir', 1, .6),
 # The people who came: none of them has English as his first language, and none is a clown.
 'oldhand': ('pm_santa', -1, .45), 'guard': ('em_alex', -.5, .65), 'marshal': ('bm_george', 0, .45), 'sergeant': ('pm_alex', -1.5, .7), 'levy': ('em_santa', .5, .45), 'surgeon': ('im_nicola', .5, .4), 'steward': ('bm_fable', -.5, .35), 'scribe': ('bm_lewis', .5, .35), 'reader': ('bm_daniel', .5, .3), 'priest': ('bm_george', -2.5, .7),
 'clerk': ('pm_alex', 0, .35), 'homesick': ('ff_siwis', -5, .45), 'dryer': ('em_alex', -2, .45), 'looter': ('am_onyx', 0, .5), 'pageBoy': ('bf_lily', 1, .4), 'prompter': ('bm_fable', .5, .35), 'stagehand': ('am_fenrir', 0, .5), 'master': ('em_santa', -2, .5), 'groom': ('pm_santa', .5, .45), 'keeper': ('bm_daniel', 1, .35),
 'pilgrimCaptain': ('im_nicola', -1.5, .5), 'boarCaptain': ('am_fenrir', -2, .55), 'orsolaCaptain': ('bm_fable', 0, .55), 'guildCaptain': ('am_echo', -2, .5), 'lanternCaptain': ('bm_lewis', -.5, .3)})
# Five who live on the hill of mission 9 and lend what they have, and an oven that is polite to everybody. Then three from the host.
CAST.update({'bethann': ('af_jessica', -1, .5), 'imani': ('af_kore', -1, .5), 'luis': ('am_onyx', 1, .5), 'ofelia': ('pf_dora', -1, .5), 'phil': ('am_santa', .5, .45), 'oven': ('bf_alice', 0, .2), 'ines': ('ef_dora', 0, .55),
 'spearman': ('hm_omega', -1, .5), 'porter': ('pm_alex', -2.5, .5), 'penitent': ('pm_santa', -2, .4)})
# Heard, and never seen speaking: the loudspeaker of the library, a boy who is asleep, a sergeant with a flag, a priest who calls numbers.
CAST.update({'ceiling': ('af_bella', -1, .3), 'sleeper': ('am_puck', 1.5, .4), 'flagman': ('am_fenrir', -1.5, .8), 'usher': ('bm_fable', -2, .5)})
# Mission 4 on the way home: one who cannot walk any more, and one with a list and a horse.
CAST.update({'prisoner': ('af_sky', -2, .5), 'rider': ('im_nicola', -2.5, .4)})
# Proposed and not heard yet: the man in the walk-in of mission 2, thirty-one years in the house, and the one who runs the theatre in 16.
CAST.update({'harold': ('am_santa', -2, .35), 'owner': ('bm_george', .5, .4)})
# Mission 1, not heard yet: the neighbour who overtakes everybody on the way to the clubhouse and calls back to them.
CAST.update({'ahead': ('am_liam', 1, .75)})
FRIENDS = ('raghav', 'aadin', 'dhruv', 'mohit')
def slug(t): return re.sub(r'^-|-$', '', re.sub(r'[^a-z0-9]+', '-', unicodedata.normalize('NFKD', t.lower())))[:60]
def spelled(t): return t.replace('’', "'").replace('…', '...')
def text(p): return open(ROOT + '/' + p, encoding='utf8').read()
Q = r"""(?P<q{0}>['"`])(?P<t{0}>(?:\\.|(?!(?P=q{0})).)*)(?P=q{0})"""
# Somebody who has been awake for two days and is glad to hear you says it a little slower than a line is read.
SLOW = {'phone': .9}
# The message on the telephone in the pub, mission 10, is not from your friend. It is for somebody else, who does not pick up.
OTHER = {'line.phone.hi-it-s-me-again-pick-up-okay-i-ll-try-tomorrow': ('af_heart', -1.5, .35)}
def cast(id, who): return OTHER.get(id) or CAST[who]
def plain(t): return t.replace("\\'", "'").replace('\\"', '"')
def missions(only='*'):
    """`{ speaker, line }` in either order, and `say('aadin', '...')`, which most of them use, or `must(...)` for what nobody may miss."""
    for f in sorted(glob.glob(ROOT + f'/content/missions/{only}/*.ts')):
        s = open(f, encoding='utf8').read(); a, b = Q.format(1), Q.format(2)
        for m in re.finditer(r'speaker:\s*' + a + r'\s*,\s*line:\s*' + b + r'|\b(?:say|must)\(\s*' + Q.format(3) + r'\s*,\s*' + Q.format(4), s): yield (m['t1'] or m['t3'], plain(m['t2'] or m['t4'] or ''))
        # A visible ammunition pickup can give any player a spoken direction (pointOutAmmo).
        for item in re.finditer(r"reward:\s*['\"]ammo['\"][^{}]*?\bhint:\s*" + a, s):
            yield 'player', plain(item['t1'])
        # Mission 15 calls the same helper `line`.
        if re.search(r'const line = \(speaker: string, line: string\)', s):
            for m in re.finditer(r'\bline\(\s*' + a + r'\s*,\s*' + b, s): yield m['t1'], plain(m['t2'])
        # `he('...')` where he is one person, a list of lines handed to one person, and a list somebody reads from.
        for own in re.finditer(r"const (\w+) = \((?:line|text)[^)]*\)[^=]*=> say\('(\w+)', \w+\)", s):
            for m in re.finditer(r'\b' + own[1] + r'\(\s*' + a, s): yield own[2], plain(m['t1'])
        for own in re.finditer(r"\[([^\[\]]*)\]\.map\(\((\w+)\)(?:: \w+)? => say\('(\w+)', \2\)\)", s):
            for m in re.finditer(a, own[1]): yield own[3], plain(m['t1'])
        for own in re.finditer(r"speaker: '(\w+)', line: (\w+)\[", s):
            for m in re.finditer(a, re.search(r'\b' + own[2] + r'\b[^=\n]* = \[(.*?)\n?\]', s + ''.join(open(g, encoding='utf8').read() for g in glob.glob(os.path.dirname(f) + '/lines.ts')), re.S)[1]): yield own[1], plain(m['t1'])
        for m in re.finditer(r'line:\s*' + a + r'\s*,\s*speaker:\s*' + b, s): yield (m['t2'], plain(m['t1']))
def crew():
    """What one of you calls out, and what comes over the phone when there is nobody but you."""
    s = text('src/sim/crew.ts'); want = s[s.index('const WANTS'):s.index('/** The friend on the phone')]; ring = s[s.index('const PHONE'):s.index('} as const', s.index('const PHONE'))]; q = r"'((?:[^'\\]|\\.)*)'"
    for m in re.finditer(r'\w+: \[' + q + ', ' + q + r'\]', want): yield 'player', plain(m[1]); yield 'phone', plain(m[2])
    for row in re.finditer(r'\w+: \[(.*)\]', ring):
        for m in re.finditer(q, row[1]): yield 'phone', plain(m[1])
    for m in re.finditer(r'item\.hint\s*\?\?[^;]*?\?\s*' + q, s): yield 'player', plain(m[1])
    for m in re.finditer(r"say\(g, " + q + r", '(\w+)'\)", s): yield m[2], plain(m[1])
    for m in re.finditer(r'^\s+line: ' + q, text('src/sim/answers.ts'), re.M): yield 'player', plain(m[1])
def scenes():
    for f in sorted(glob.glob(ROOT + '/src/client/stage/film/scenes/*.ts')):
        # The three words on the phone in the first one are cut to its picture: voice/call.py.
        for m in re.finditer(r"speaker: '(\w+)', text: '((?:[^'\\]|\\.)*)'", open(f, encoding='utf8').read()):
            if m[1] != 'phone': yield m[1], plain(m[2])
def places():
    """What belongs to a place and not to a story: the ceiling of the library, a number called over a square. They stand where they are heard, in the tables of the sound itself."""
    for m in re.finditer(r"\bsays\('(\w+)', '((?:[^'\\]|\\.)*)'", text('src/client/audio/detail.ts')): yield m[1], plain(m[2])
def lines():
    """id -> (who says it, words). `player` is whoever of the four is standing there, so each of them has said it."""
    out = {}
    for who, t in [*missions(), *crew(), *scenes(), *places()]:
        if not t or '${' in t: continue
        for w in FRIENDS if who == 'player' else (who,): out[f'line.{w}.{slug(t)}'] = (w, t)
    return out
def called(): return {f'line.{w}.{slug(t)}' for who, t in crew() if who == 'player' for w in FRIENDS}
if __name__ == '__main__':
    L = lines(); print(len(L), 'lines'); print('no voice of their own:', sorted({w for w, _ in L.values()} - set(CAST)))
    if sys.argv[1:]: have = json.load(open(os.path.join(sys.argv[1], 'sounds.json')))['voice']; new = [k for k in L if k not in have]; print(len(new), 'not in this pack:'); print('\n'.join(new)); print('packed, and nobody says it any more:', len([k for k in have if k.startswith('line.') and k not in L]))
