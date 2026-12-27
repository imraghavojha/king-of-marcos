"""Solo parts. Keep the recorded bow, breath and decay in a single take."""
import numpy as np
from lib.dsp import SR, add, fade, pan, lp
from music.returns import source, index
from music.arr import line


def phrase(bus, take, pitch, at, hold, gain, seat, attack=.04, release=.14, bend=0., shade=1.):
    raw, rate = source(take['p'])
    start = max(0, round((take['on'] - .006) * rate))
    step = rate / SR * 2 ** ((pitch - take['m']) / 12)
    t = np.arange(round((hold + release) * SR)) / SR
    # One short approach to pitch. The sustained part is the player's own.
    pos = start + np.cumsum(step * 2 ** ((bend * np.maximum(0, 1 - t / .067)**2) / 12))
    pos = pos[pos < len(raw) - 1]
    y = np.interp(pos, np.arange(len(raw)), raw)
    if shade < 1:
        y = shade * y + (1 - shade) * lp(y, 1450, 2)
    y = fade(y, attack, min(release, len(y) / SR * .42))
    add(bus, pan(y, seat), SR * at, gain / max(.0001, np.max(np.abs(y))))


def duet(s, first):
    """Two individual vowels, no choir unisons. D minor opens out to C.
    The nearer singer takes a breath before the distant voice resolves."""
    bus = s.buf()
    for offset, path, m, hold, weight, seat, attack in (
            (.23, 'male3_o_straight_47.53_0', 50, 1.34, .84, -.27, .10),
            (.49, 'male6_a_slowforte_53.12_0', 53, .96, .7, .31, .065),
            (1.53, 'male6_o_pp_60.31_1', 55, .60, .55, .31, .095),
            (1.98, 'male3_u_straight_47.59_0', 48, 1.49, .71, -.27, .083),
            (2.18, 'male6_u_slowforte_53.94_0', 52, .92, .57, .31, .071)):
        take = next(r for r in index('choir') if r['p'] == 'choir/' + path + '.wav')
        phrase(bus, take, m, first + offset, hold, weight, seat, attack, .20)
    s.put('lead', bus, -24, -7)


def guitar(s, melody, start=0, tr=0, slide=False):
    """Soft round robins on the acoustic pickup. A touched string stops
    with its recorded release. Let the last slide ring into the room."""
    bus = s.buf()
    notes = line(melody)
    last = max(i for i, (m, _, _) in enumerate(notes) if m is not None)
    recent = {}
    rng = np.random.default_rng(s.seed + round(100 * start))
    at = start * s.spb
    for i, (m, beats, soft) in enumerate(notes):
        if m is not None:
            pitch = m + tr
            takes = [r for r in index('reso') if r['v'] == (1 if soft or i % 3 == 1 else 2)]
            best = min(abs(r['m'] - pitch) for r in takes)
            pool = [r for r in takes if abs(r['m'] - pitch) < best + .6]
            take = rng.choice([r for r in pool if r['p'] != recent.get(pitch)] or pool)
            repeated = pitch in recent
            recent[pitch] = take['p']
            length = beats * s.spb
            open_end = slide and i == last
            shift = rng.uniform(-.019, .028)
            time = max(0, at + shift)
            touch = (.62 if soft else 1) * (.8 if repeated or pitch >= 67 else 1)
            touch *= rng.uniform(.78, 1.05)
            if s.id in ('town0', 'candle', 'airPocket'):
                if pitch >= 67:
                    touch *= .56
                if i + 1 < len(notes) and (notes[i + 1][0] or 0) >= 67:
                    length += .66
            hold = length + (2.8 if open_end else rng.uniform(-.03, .045))
            approach = -1.25 if slide and i == 2 else 0.
            phrase(bus, take, pitch, time, hold, touch, .13, rng.uniform(.012, .029),
                   .5 if open_end else .17, approach, .48 if slide else .28)
            if not open_end and length >= .32:
                drop = take['p'].split('_vl')[0] + '_release_rr%d_1.wav' % rng.integers(1, 6)
                phrase(bus, dict(take, p=drop, on=0.), pitch, time + hold, .09, .042 * touch, .13,
                       .004, .11, shade=.28)
        at += beats * s.spb
    return bus


def ascent(s, crown, ask):
    """Three short breaths, one full cry and two different mallets in reply."""
    from music.arr import hit
    from music.sampler import note
    brass, bows, drums = s.buf(), s.buf(), s.buf()
    for bar, melody in enumerate((crown, ask, crown, ask)):
        t = s.at(bar * 4)
        for j, (m, beats, soft) in enumerate(line(melody)):
            length = beats * s.spb
            if m is not None:
                # Keep one dynamic throughout a note. Let the player shape
                # the attack rather than crossfading between recordings.
                take = min((r for r in index('horn') if r['v'] <= (4 if bar == 3 else 3)),
                           key=lambda r: abs(r['m'] - m) + .98 * abs(r['v'] - (2, 2, 3, 4)[bar]))
                weight = (.61, .64, .81, 1.)[bar] * (.56 if soft else 1)
                entry = max(0, t + s.rng.uniform(-.022, .014))
                phrase(brass, take, m, entry, length * .89, weight, -.14, .028, .13)
                if bar == 3 and not soft:
                    bass = m - 24 if m >= 52 else m - 12
                    for pitch, name, seat in ((bass + 12, 'vcS', .23), (bass, 'cbS', -.23)):
                        y = note(name, pitch, .24, .88, looped=False, rel=.18, seed=s.seed + j)
                        add(bows, pan(y, seat), (t + s.rng.uniform(.003, .022)) * SR, weight)
            t += length
    s.put('lead', brass, -22, -6)
    s.put('power', bows, -23, -9)
    for beat, name, strength in ((62.02, 'gran', .92), (62.52, 'tom2', .86)):
        add(drums, pan(hit(name, strength, s.rng), -.2 if name == 'gran' else .17), beat * s.spb * SR)
    s.put('pulse', drums, -22, -10)
    # All players lift together. Only the shared room continues to sound.
    end = round(63 * s.spb * SR)
    for group in (s.stem, s.send):
        for x in group.values():
            x[end-6000:end] *= np.linspace(1, 0, 6000)[:, None]
            x[end:] = 0


def ranks(s, start, melody, stem):
    """Three staggered entries, with real bow and bass drum in each rest."""
    from music.arr import hit
    from music.sampler import note
    # Bring back the low group and its fifth from the march. Each
    # recorded singer takes a different attack and lets go independently.
    voices = s.sing(melody, .58, 'ou', 'm', 5, fifth=True, start=start,
                    vowels='ouuoao', att=.105)
    weight, bow = s.buf(), s.buf()
    time = start * s.spb
    for j, (pitch, beats, _) in enumerate(line(melody)):
        duration = beats * s.spb
        if pitch is not None:
            # Let the front of the column land twice after the break.
            # Make room for the head and short bow between the vowels.
            space = time + duration * .75
            window = voices[round(time * SR):round((time + duration) * SR)]
            window *= np.interp(np.linspace(0, 1, len(window)),
                                [0, .48, .70, .81, 1], [1, 1, .30, .30, 1])[:, None]
            if j in (0, 2):
                add(weight, hit('gran', .79 if not j else .72, s.rng), time * SR)
            add(weight, hit('gran', s.rng.uniform(.44, .6), s.rng), space * SR)
            y = note('cbS', pitch - 12, .19 if j % 2 else .13,
                     s.rng.uniform(.64, .88), rel=.12, looped=False)
            add(bow, pan(y, -.18), (space - .018) * SR)
        time += duration
    s.put(stem, voices, -25, -6)
    s.put('pulse', weight, -25, -11)
    s.put('power', bow, -25, -9)
