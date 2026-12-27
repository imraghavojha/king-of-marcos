"""Parts shared by the public listening suite and the in-game stems."""
import numpy as np
from lib.dsp import SR, add, pan
from music.arr import hit
from music.returns import low_skin


def exchange(s, start, phrase):
    """Two singers. A single bent approach in the reply, then an open D."""
    from music.phrasing import duet, guitar
    duet(s, s.at(start))
    answer = guitar(s, ' | '.join(phrase[2:]), 4 * start + 8, slide=True)
    s.put('lead', answer, -24, -8)


def road(s, first, roots, crown=False):
    """One eight-bar groove. Low hand marks 3+3+2. The high hand leans
    ahead, delays the second answer, then rushes into the returning one."""
    assert len(roots) == 8 and s.bpm == 120 and first + 8 <= s.bars
    hands, bass = s.buf(), s.buf()
    answers = ((3, 9), (2, 5, 10), (3, 7, 11), (1, 4, 9, 11),
               (3, 10), (2, 5, 8, 11), (3, 7, 10, 13, 15), (1, 4))
    for b, root in enumerate(roots):
        t = s.at(first + b)
        if crown and b == 7:
            break
        for k, pos in enumerate((0, 6, 12)):
            if b == 7 and k and not crown:
                break
            size = (1, .68, .78)[k] * s.rng.uniform(.91, 1.04)
            when = t + pos * .125 + s.rng.uniform(.005, .016)
            low_skin(bass, when, root, size, .97 if crown and not b and not k else (.53 if not k else .33))
            add(hands, pan(hit('frame' if k != 1 else 'frameM', .9 * size, s.rng), -.24), when * SR)
        for j, pos in enumerate(answers[b]):
            early = s.rng.uniform(.005, .010) + (.009 if b == 6 else 0)
            gain = (.47 if j % 2 else .63) * s.rng.uniform(.9, 1.1)
            add(hands, pan(hit('frameSM' if j % 2 else 'frameS', gain, s.rng), .29),
                (t + pos * .125 - early) * SR, 10 ** (-4 / 20) if crown and b >= 4 else 1)
        if b % 2 == 1 and (not crown or b != 5) and b < 7:
            for pos, v in ((12, .68), (14, .85)):
                add(hands, pan(hit('rim', v * s.rng.uniform(.93, 1.05), s.rng), .18),
                    (t + pos * .125 - s.rng.uniform(.006, .017)) * SR, .6)
    s.put('pulse', hands, -23, -14)
    s.put('bed', bass, -28, -22)


def question_return(s, first):
    """Low D holds two beats. Only then can the bows take the pulse."""
    road(s, first, (26, 29, 26, 26, 26, 34, 31, 33), crown=True)
    s.put('power', s.one('gran', first, 0, .96), -21, -8)
    s.put('power', s.braam(first, 26, .99), -23, -7)
    s.put('bed', s.tune('cb', 'D2:2', first * 4, .68, 3, vib=0, rel=.12), -24, -12)
    s.put('pulse', s.ost('vcS', 38, '0.....1.....0...', 4, .74, 3, bow=True,
                        only=range(first + 1, first + 4), dur=1.8), -25, -8)


def porch_call(s, at):
    """First four notes of All Four down an octave, in augmentation.
    One bow slides off G into F. Leave its final D to decay on its own."""
    x = s.tune('celloSolo', 'A2:1 D3:1.5', at, .56, vib=.075, att=.06, over=.08, rel=.16)
    # A short portamento at the start of F avoids a second attack on G.
    from music.sampler import note
    y = note('celloSolo', 53, 2 * s.spb, .63, bend=[(0, 2), (.38*s.spb, 2), (.52*s.spb, 0)],
             env=[(0,.68), (.22,1), (.6,.9), (1,.68)], att=.045, rel=.24, vib=.06, seed=s.seed)
    add(x, y, (at + 2.5) * s.spb * SR)
    x += s.tune('celloSolo', 'D3:3', at + 4.5, .48, vib=.055, att=.09, rel=.46,
                shape=((0, .78), (.28, 1), (1, .3)))
    s.put('lead', x, -24, -8)


def last_stand(s, major=False):
    """The friends take the wall. Long breath, three cuts of the bow, a held fifth.
    Same rhythm on the other side of the collapse, now in D major."""
    # Leave the low plea at the entrance in the clear. The answering horn
    # comes from the other side of the street and picks up the fourth.
    third = 'F#4' if major else 'F4'
    horn = (f'-:1.25 A3:.6 D4:1.05 G4:.35 {third}:.75 -:1 '
            + ('B3:.65 D4:1.35 -:1' if major else 'E4:.65 C4:1.35 -:1'))
    s.put('lead', s.tune('horn', horn, vel=.83, players=2, tr=-12, rel=.18, att=.043,
          vib=.038, over=.01, shape=((0, .73), (.44, 1), (.84, .90), (1, .7))), -21, -9)
    bows, skin = s.buf(), s.buf()
    from music.sampler import note
    # Sixteenths from the bar line. Short up-bows lead into the weight.
    for b, (root, figures) in enumerate(zip((38, 43, 38, 45) if major else (38, 36, 34, 38),
            (((10, 0, .87), (13, 7, .66), (15, 12, .54)),
             ((0, 0, 1), (3, 7, .64), (10, 12, .86), (13, 7, .65)),
             ((0, 0, .98), (6, 7, .72), (12, 12, .94), (14, 7, .69)),
             ((0, 0, .82), (5, 7, .72), (11, 12, 1), (14, 7, .77))))):
        for pos, offset, weight in figures:
            t = s.at(b) + pos * .125 + s.rng.uniform(-.014, .013)
            stroke = note('vcS', root + offset, .13 if pos % 2 else .21, .6 + .36 * weight, att=.003,
                          looped=False, rel=.14, seed=s.seed + pos)
            add(bows, pan(stroke, -.2), t * SR, weight)
            if weight >= .82:
                add(skin, hit('gran', weight * .94, s.rng), (t + .014) * SR)
    s.put('bed', bows, -22, -11)
    s.put('pulse', skin, -23, -10)
