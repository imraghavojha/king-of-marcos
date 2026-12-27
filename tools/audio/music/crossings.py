"""Second set of mission scores. Durations describe the musical phrases.
Changes of player, withheld beats and cuts follow the mission signals."""
from music.arr import Section
from music.phrasing import guitar
from music.marcos import RANK, ANSWER, BACK, bars, skins


def trestle(i):
    s = Section('trestle', 100, 4, 5, 'Gm G5 Eb D G5', hall='open')
    s.put('bed', s.sing(bars(RANK), .51, 'u', 'm', 4, tr=5, fifth=True, vowels='uoua'), -26, -8)
    s.put('pulse', s.perc({'gran': '7.....5...6....4', 'snare': '...4.r..6...4.3.'}), -26, -10)
    s.put('lead', s.tune('vc', 'Bb3:2 A3:1 G3:3 -:1 Eb3:1 D3:4', 5, .48, 3), -24, -8)
    return s


def handhold(i):
    s = Section('handhold', 100, 4, 7, 'Gm Eb Cm D Gm F Gm', hall='open')
    s.put('bed', s.ost('cbS', 28, '0..0..2...1.....', bow=True, vel=.66, only=range(5)), -25, -8)
    s.put('pulse', s.perc({'frame': '....7..6.....9..', 'frameSM': '.4.......3.5..4.....3....5.3....'},
                          build=[(0,.6), (.56,1), (.7,0), (1,0)]), -23, -10)
    s.put('lead', guitar(s, bars(ANSWER[:2]), 4, -7), -25, -9)
    s.put('power', guitar(s, 'D4:2 -:1 G4:1', start=24), -25, -8)
    return s


def spoon(i):
    s = Section('spoon', 80, 4, 2, 'A5 Bb', hall='room', wet=.42)
    s.put('bed', guitar(s, 'A3:1', start=3.25), -30, -9)
    s.put('lead', s.tune('celloSolo', 'Bb3:.25 A3:.5', 3.75, .32, vib=.04, att=.14), -29, -9)
    return s


def air(i):
    s = Section('airPocket', 60, 4, 8, 'Dsus2 Dsus2 C Dsus2 Gsus2 Dsus2 C D5', wet=.83)
    s.put('bed', s.tune('cb', 'D2:7 -:1 C2:3 E2:4 -:1 G2:3 A2:5 D2:6', 0, .33, 2, att=.5), -29, -6)
    s.put('lead', s.tune('vln', 'A5:5 -:2 E6:3 -:4 D6:5 -:2 A5:6', 0, .29, vib=.015,
                         att=.6, shape=((0,.2),(.6,1),(1,.25))), -30, -5)
    s.put('pulse', guitar(s, 'E5:1 -:1 A4:1 -:2 D4:1 (E4):1 -:1 A3:1', start=7), -27, -5)
    s.put('power', s.pad('vla', 58, 2, .33, 2, only=range(3,8)), -30, -6)
    return s


def stage_fall(i):
    s = Section('stageFall', 156, 3, 8, 'Gm Gm D Gm Eb Cm D D', hall='room')
    # The last downbeat belongs to the actor.
    s.put('bed', s.ost('cbP', 30, '0...2..10...0...1...2...', only=range(7)), -25, -9)
    s.put('power', s.tune('bsn', 'G2:1 D3:.5 -:1.5 A2:1 -:2 Bb2:2 A2:1 G2:2 -:1', 6, .52,
                          legato=False), -25, -9)
    return s


def understudy(i):
    s = Section('understudy', 156, 3, 7, 'Gm Gm D Gm Eb Cm D', hall='room')
    s.put('bed', s.tune('bsn', 'G2:1 D3:.5 -:1.5 A2:1 -:2 Bb2:2 A2:1 G2:2 -:1', 6, .52,
                        legato=False), -25, -9)
    s.put('pulse', s.perc({'frame': '9.....5..4..', 'frameSM': '..5.6...4.5.'}), -25, -11)
    s.put('lead', s.bari('D3:.5 G3:.75 C4:.25 Bb3:1.5 G3:1 F3:.5 D3:1.5 -:1 G3:.5 A3:.5 Bb3:1 '
                         'C4:1 D4:1 G4:1 Eb4:1.5 D4:.5 C4:1 Bb3:2 A3:1 G3:2 -:1', 0, .65, 0, 2), -23, -9)
    return s


def eight(i):
    s = Section('eightBelow', 96, 4, 8, 'Cm Cm Ab/C Fm/C Cm G/C Db/C C5', hall='room')
    s.put('bed', s.tune('cb', 'C2:8 C2:7 -:1 C2:8 C2:4', 0, .51, 3), -26, -9)
    # Successive phrases last eight, seven, six, five and four beats.
    fall = 'C4:1 Bb3:1 G3:1 F3:1 Eb3:1 D3:1 C3:1 G2:1'.split()
    notes = ' '.join(' '.join(fall[:n]) for n in range(8,3,-1))
    s.put('pulse', s.tune('vcS', notes, 0, .72, 3, legato=False, rel=.09), -24, -9)
    s.put('lead', s.tune('vla', 'G3:4 Ab3:3 C4:3 D4:2 Eb4:2 G4:2 Ab4:1 Bb4:1 C5:3', 7, .55, 3), -25, -8)
    s.put('power', s.ost('vlnS', 65, '0..1..2.', bow=True, only=range(4,8)), -27, -9)
    return s


def kerb(i):
    s = Section('kerb', 152, 4, 16, 'Gm F C Gm Gm Dm C F Gm F C Gm Bb C Gm Gm', hall='open')
    s.put('bed', s.bari(bars(BACK, ANSWER), 0, .63, -7, 2.7), -24, -9)
    s.put('pulse', skins(s, 'hbadcrha........'), -23, -9)
    s.put('power', s.ost('cbS', 30, '0..0..10..2...1.', bow=True, only=range(11)), -25, -9)
    return s


def flight(i):
    s = Section('flight', 152, 4, 4, 'Gm C F Gm', hall='open')
    # On the jump, the major sixth comes out of the running figure.
    flight = 'G3:1 C4:.5 E4:1.5 D4:1 G4:2 F4:.5 E4:.5 D4:1 C4:1 G3:2 -:1'
    s.put('lead', s.slide(flight, 0, .67), -23, -8)
    s.put('bed', s.tune('horn', flight, 0, .62, 3, tr=-12), -26, -8)
    return s


def page(i):
    s = Section('keepPlace', 54, 4, 4, 'Am Am F Am', hall='room', wet=.48)
    # Begin after the whispered warning. Two isolated breaths in the bow.
    s.put('lead', s.tune('vlnT', 'E5:1.5 -:6.5 C5:1.25', 2.5, .25, 2, att=.29,
                         shape=((0,.3),(.46,1),(1,.1))), -31, -9)
    s.put('bed', s.tune('celloSolo', 'A2:2 -:9 D3:1.5', 1, .3, vib=.04, att=.34), -30, -10)
    return s


def near_end(i):
    s = Section('nearEnd', 104, 4, 13, 'D5 Dm C D5 Bb C Dm C Gm Am Dm D5 A', hall='open')
    s.put('bed', s.sing(bars(RANK, RANK[:2]), .5, 'u', 'm', 5, fifth=True, vowels='uoaou'), -26, -8)
    s.put('bed', s.tune('cb', 'D2:6 -:2 C2:4 G2:4 A2:4 D2:4 A2:4', 24, .47, 2), -26, -7)
    s.put('pulse', skins(s, '..habdhcahbr.'), -24, -9)
    s.put('lead', s.bari(bars(BACK), 16, .62, -12, 2.1), -25, -9)
    s.put('power', s.ost('vcS', 38, '0..0..1...2...1.', bow=True, only=range(4,12)), -26, -9)
    return s


def trade(i):
    s = Section('trade', 104, 4, 6, 'Dm C Bb Dm Gm D5', hall='open')
    s.put('bed', s.tune('horn', bars(ANSWER[:2]), 0, .66, 3, tr=-12), -25, -7)
    s.put('lead', guitar(s, bars(RANK, RANK[:2])), -26, -7)
    s.put('pulse', skins(s, 'abrdah'), -24, -9)
    s.put('power', s.ost('cbS', 26, '0..0..1...0.0...', bow=True, only=range(4)), -25, -8)
    return s


def cables(i):
    s = Section('cables', 120, 4, 10, 'Cm Cm Ab G Cm Fm Bb G Cm Ab', hall='open')
    s.put('bed', s.ost('cbP', 28, '0.........1.....0......1........', pan_=-.42, att=.018, rel=.22), -27, -10)
    s.put('bed', s.ost('cbP', 34, '......1.......0.....1.......0...', pan_=.42, att=.022, rel=.18), -28, -10)
    arch = 'G3:1 C4:2 Eb4:1 D4:2 C4:2 Ab3:1 C4:1 F4:2 G4:2 D4:2'
    s.put('power', s.tune('vc', arch, 9, .5, 3), -27, -7)
    s.put('power', s.tune('vla', arch, 9, .49, 2, tr=12), -28, -8)
    s.put('lead', guitar(s, bars(ANSWER[:2]), 30, tr=-2), -27, -7)
    s.put('pulse', s.perc({'rim': '...4.5....4...6.'}, build=[(0,0),(.68,0),(.75,1),(1,.6)]), -29, -10)
    return s


def glass(i):
    s = Section('outGlass', 126, 4, 10, 'Em D C Em Am G D Em C D', hall='room')
    s.put('bed', s.ost('cbP', 28, '0...1.0..2.1', div=3, accent=6, dur=1.2), -25, -10)
    s.put('pulse', s.perc({'frame': '8....6...7.. 7..5....6...', 'frameS': '..5.6..4...5 .45..6....65',
                           'rim': '.....4....5. ..5.....4...'}, div=3, human=.006), -23, -10)
    s.put('lead', s.bari(bars(ANSWER, BACK[:2]), 0, .65, -10, 2.4), -24, -9)
    s.put('power', s.ost('vcS', 40, '0.10..2.10.1', bow=True, div=3, accent=6, only=range(4,8)), -25, -8)
    return s


def sun(i):
    s = Section('sunRun', 126, 4, 3, 'E D E', hall='open')
    run = 'B3:.5 E4:1 A4:.5 G#4:1.5 E4:.5 F#4:1 A4:1 B4:1.5 G#4:.5 E4:2 -:2'
    s.put('lead', s.slide(run, 0, .68), -23, -8)
    s.put('bed', s.tune('horn', run, 0, .63, 3, tr=-12), -25, -7)
    s.put('pulse', s.perc({'clap': '......7..4..', 'frame': '8....6...7..'}, div=3), -25, -9)
    return s


CROSSINGS = {
    'trestle': (trestle, 1, -22), 'handhold': (handhold, 1, -22),
    'spoon': (spoon, 1, -32), 'airPocket': (air, 1, -28),
    'stageFall': (stage_fall, 1, -25), 'understudy': (understudy, 1, -23), 'eightBelow': (eight, 1, -22),
    'kerb': (kerb, 1, -21), 'flight': (flight, 1, -18),
    'keepPlace': (page, 1, -34), 'nearEnd': (near_end, 1, -22),
    'trade': (trade, 1, -20), 'cables': (cables, 1, -24),
    'outGlass': (glass, 1, -21), 'sunRun': (sun, 1, -19),
}
