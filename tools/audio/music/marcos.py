"""Original music for King of Marcos. Four families of phrases and their auditions.

Use the project sampler. All durations in these phrases are quarter notes.
No imported performances of a tune. See tools/audio/CREDITS.md for instrument credits.
"""
import numpy as np
from music.players import exchange, road, porch_call, question_return, last_stand
from music.phrasing import guitar
from music.arr import Section, line, hit
from lib.dsp import SR, add, pan

# The first four pitches belong to the whole crew. Let the first half beat go by.
ANSWER = (
    '-:.5 A3:.5 D4:.75 G4:.25 F4:1.5 -:.5',
    'D4:.5 (C4):.25 A3:1.25 -:.5 G3:.5 A3:1',
    '-:.5 A3:.5 D4:.75 G4:.25 F4:1 C5:.5 A4:.5',
    'G4:.75 F4:.25 D4:2 -:1',
)
BACK = (
    '-:.5 A3:.5 D4:.75 G4:.25 F4:1.5 -:.5',
    'E4:.5 (D4):.25 A3:1.25 -:.5 G3:.5 C4:1',
    'D4:.75 F4:.25 G4:1.5 (F4):.5 E4:.5 C4:.5',
    'A3:.5 D4:2.5 -:1',
)
# The army closes down by a semitone then steps down a fourth. The end
# of the return is the rhythm the friends steal in the breach.
RANK = (
    'Eb3:1 D3:1.5 A2:1.5', '-:1 A2:1 C3:2',
    'Eb3:1 D3:1.5 A2:1.5', 'Bb2:2 A2:1 -:1',
)
RANK_BACK = (
    'G3:1 F3:1.5 C3:1.5', '-:1 Eb3:1 D3:2',
    'C3:.75 (Bb2):.25 A2:1.5 Eb3:.5 D3:1', 'D3:2.5 -:1.5',
)
CROWN = (
    'D3:1.5 -:.5 A3:2', '-:1 Ab3:.5 F3:1.5 E3:1',
    'D3:1.5 -:.5 A3:2', 'Eb4:1 D4:2 -:1',
)
ASK = (
    'D3:1.5 -:.5 A3:2', '-:1 Bb3:.5 F3:1.5 E3:1',
    'G3:1.5 -:.5 C4:1.5 (Bb3):.5', 'A3:2 -:2',
)
# A note allowed to die away is part of this line. Never loop the sample.
PORCH = (
    '-:1 D3:1.5 (A3):.5 E4:1', 'C4:2.5 -:1.5',
    '-:.5 A3:.5 D3:2 -:1', '-:2 (C4):.5 A3:1.5',
)
WINDOW = (
    'F3:1.5 (C4):.5 G4:1.5 (E4):.5', 'D4:2 -:2',
    '-:1.5 A3:.5 E4:.75 (C4):.25 G3:1', 'D3:3 -:1',
)


def bars(*parts):
    measures = [b for phrase in parts for b in phrase]
    for b in measures:
        if abs(sum(d for _, d, _ in line(b)) - 4) > .0001:
            raise ValueError('Incomplete bar ' + b)
    return ' | '.join(measures)


def skins(s, plan):
    """Two players, interlocking open and stopped frame heads. A reply can
    anticipate the lead, but the pair do not wander from one another.
    Each group of eight is two beats. The final three groups exchange the accent.
    """
    patterns = {
        'a': ('9..4..7. ..6...5.', '.35.54.. 74.35..5'),
        'b': ('8..5.7.. 6..7..9.', '.54.5.36 .45.75..'),
        'c': ('9.....5. 7..4.6..', '..6.5..4 .46.6.35'),
        'd': ('8..6..8. .7.5..6.', '.45.54.6 7.6.35.4'),
        'r': ('8....8.. ..8....9', '..645..6 45..645.'),
        'h': ('7....... ..5.....', '...4..3. ....4...'),
        '.': ('.' * 16, '.' * 16),
    }
    if len(plan) != s.bars:
        raise ValueError(plan)
    out = s.buf()
    for bar, symbol in enumerate(plan):
        for hand, pattern in enumerate(patterns[symbol]):
            for step, stroke in enumerate(pattern.replace(' ', '')):
                if stroke == '.':
                    continue
                v = int(stroke) / 9
                drum = ('frameS' if v >= .65 else 'frameSM') if hand else ('frame' if v >= .65 else 'frameM')
                # The higher hand leans into the beat, the bass sits back.
                t = s.at(bar, step / 4) + (.006 if not hand else -.007) + s.rng.normal(0, .003)
                y = hit(drum, min(1, v * s.rng.uniform(.94, 1.04)), s.rng)
                add(out, pan(y, .32 if hand else -.19), t * SR, .68 if hand else 1)
    return out


def hole(s, bar):
    """All players release into a shared breath, including the room return."""
    a, b = (round(s.at(i) * SR) for i in (bar, bar + 1))
    n = round(.045 * SR)
    for bus in (s.stem, s.send):
        for x in bus.values():
            x[a-n:a] *= np.linspace(1, 0, n)[:, None]
            x[a:b] = 0
            x[b:b+n] *= np.linspace(0, 1, n)[:, None]


def friends(version):
    # Two ways of meeting. A starts with the players, B with a home instrument.
    b = bool(version)
    s = Section('crew' + str(version), 108 if b else 120, 4, 16,
                'Dm C Bb Dm Dm C Gm A Bb C Dm Dm Dm C Gm Dm', wet=.72)
    s.put('pulse', skins(s, '....hachabcrdabr' if b else '....hdr.........'), -23, -11)
    s.put('power', s.perc({'clap': '.' * 128 + '....7......4..6.....7.......6.45',
                           'gran': '.' * 128 + '8...............6.....7.........'}), -28, -9)
    s.put('bed', s.ost('cbP', 26, '0..2..0...2.0...', 4, .7, 1, only=range(4, 16)), -29, -14)
    s.put('bed', s.sub(26, .45, 245, '9.....6...7.....'), -33, -21,
          swell=[(0, -25), (.24, -18), (.4, -4), (.5, 0), (1, -2)])
    if b:
        s.put('lead', guitar(s, bars(ANSWER, BACK)), -24, -6)
        s.put('lead', s.slide(bars(ANSWER, BACK), 32, .63), -24, -6)
        s.put('power', s.bari(bars(RANK, RANK_BACK), 32, .64, 0, 2.1), -29, -11)
    else:
        last_stand(s)
        s.put('lead', s.bari(bars(BACK, ANSWER), 16, .76, -12, 2.7, .13), -23, -11)
        s.put('lead', guitar(s, bars(ANSWER), 32), -26, -6)
        exchange(s, 12, BACK)
        road(s, 8, (34, 36, 38, 38, 38, 36, 31, 38))
        s.put('power', s.ost('vcS', 38, '0..1..20..1.0...', 4, .69, 2, bow=True, only=range(8, 12)), -27, -9)
        s.put('lead', s.bari(bars(ANSWER[2:]), 8, .76, -12, 2.7, .13), -23, -11)
        s.put('pulse', skins(s, '..bc............'), -24, -11)
        hole(s, 7)
    return s


def army(version):
    b = bool(version)
    s = Section('ranks' + str(version), 84 if b else 92, 4, 12,
                'D5 Am D5 Bb F Cm D5 D5 D5 Am D5 D5', hall='open' if b else 'cathedral', wet=.95)
    s.put('bed', s.gurdy(38, .45, '7.....4...6.....' if b else None), -32, -12, eq=[('lp', 2350)])
    voice = bars(RANK, RANK_BACK) if b else bars(RANK, RANK_BACK, RANK)
    s.put('lead', s.sing(voice, .58, 'ou', 'm', 5, fifth=True,
                         vowels='ouuoao', att=.12), -26, -5)
    if b:
        from music.phrasing import ranks
        ranks(s, 32, bars(RANK), 'lead')
        s.put('pulse', s.perc({'snare': '5...3...r.....3.5...3.....5..r..',
                               'gran': '8.........6.....7.....5.........'},
                              build=[(0,.3), (.5,.8), (.85,1), (1,.35)]), -26, -9)
        s.put('power', s.tune('tbn2', bars(RANK_BACK, RANK), 16, .58, 3, vib=.02), -27, -8)
        s.put('power', s.ost('cbS', 26, '0...0.0...2.....', 4, .65, 2, bow=True, only=range(4, 8)), -26, -9)
    else:
        s.put('pulse', s.perc({'gran': '.' * 64 + '7.............4.6...............'}), -30, -5)
        s.put('power', s.pad('organQ', 45, 2, .5, 1, only=range(4, 12)), -29, -7)
        s.put('bed', s.alone('celloSolo', '-:14 A3:6 -:6 Eb3:4 D3:6 -:12'), -34, -3)
    return s


def king(version):
    b = bool(version)
    s = Section('crown' + str(version), 120 if b else 72, 4, 16 if b else 10,
                'D5 Fm D5 Eb/D Dm Bb Gm A D5 Fm D5 Eb/D Dm Bb Gm A', hall='cathedral')
    s.put('bed', s.pad('organP', 32, 1, .6, 1, hold=2), -32, -10)
    if b:
        s.put('pulse', s.ost('vcS', 38, '0..00.1...0.2.1.', 4, .62, 3, bow=True,
                             only=range(4, 7)), -26, -10)
        s.put('pulse', s.perc({'gran': '8.......4.......', 'snare': '.' * 128 + '3...r...5.3...3.'}), -26, -8)
        from music.phrasing import ascent
        s.put('power', s.tune('tbn', bars(CROWN), 32, .68, 2, vib=0), -25, -6)
        question_return(s, 8)
        ascent(s, bars(CROWN), bars(ASK))
        # Leave beat four clear before the rest, including the snare tail.
        end = round(27 * s.spb * SR)
        for group in (s.stem, s.send):
            for bus in group.values():
                bus[end-3200:end] *= np.linspace(1, 0, 3200)[:, None]
                bus[end:round(s.at(7) * SR)] = 0
        hole(s, 7)
    else:
        s.put('lead', s.tune('celloSolo', bars(CROWN, ASK), 0, .52, vib=.09, glide=.045, att=.11), -26, -3)
        s.put('power', s.tune('horn', bars(ASK), 16, .53, 2, vib=.025), -29, -6)
        s.put('pulse', s.one('gran', 4, 0, .48) + s.one('gran', 6, 0, .55), -34, -3)
        s.put('lead', s.tune('organQ', 'D3:1.5 -:.5 A3:2 -:4', 32, .45, vib=0), -30, -4)
    return s


def town(version):
    b = bool(version)
    s = Section('town' + str(version), 66 if b else 60, 4, 8, 'Dsus2', hall='stair' if b else 'room', wet=1.25)
    pickup = ('-:.5 A3:.5 D4:.75 G4:.25 F4:1.5 -:.5', 'D4:3 -:1')
    phrase = bars(WINDOW, PORCH) if b else bars(PORCH, WINDOW[:2], pickup)
    plucked = guitar(s, phrase)
    if not b:
        level = np.interp(np.arange(len(plucked)) / SR, [0, 17.86, 17.97, 18.46, 19.15], [1, 1, .56, .56, 1])
        plucked *= level[:, None]
        porch_call(s, 14)
    s.put('lead', plucked, -29, -6 if b else -9)
    # Bass strings of the same instrument, under just two answers.
    s.put('bed', guitar(s, '-:5 D3:2 -:10 G3:2 -:13', tr=-5), -37, -11)
    return s


SKETCHES = {'friends': friends, 'army': army, 'king': king, 'town': town}
