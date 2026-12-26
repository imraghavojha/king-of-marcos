"""Event-led score for the six first missions on the mixing stage.

The player holds an orchestration until a signal changes it. Write music
that can wait at that point without counting on the pace of one replay.
"""
from music.arr import Section
from music.phrasing import guitar
from music.players import exchange, road, porch_call, last_stand
from music.marcos import king, ANSWER, BACK, RANK, RANK_BACK, ASK, CROWN, PORCH, bars, hole, skins


def stair(i):
    s = Section('stair', 120, 4, 14, 'D5 D5 Eb D5 Dm C Bb D5 D5 C Gm D5 Bb A', hall='stair', wet=.54)
    s.put('bed', s.ost('cbS', 26, '0...0.....1.....0.......0...0...', 4, .77, 3, bow=True, dur=1.6), -25, -9)
    s.put('bed', s.one('gran', 0, 0, .8), -27, -8)
    s.put('power', s.ost('vcS', 38, '0..1..2...00.1..', 4, .73, 3, bow=True, only=range(2, 14)), -25, -9)
    s.put('pulse', skins(s, '....haabdr.ach'), -23, -9)
    s.put('lead', s.bari('-:.5 A3:.5 D4:1 -:6 A3:.5 D4:.75 G4:.25 -:2.5', 21, .58, -12), -26, -9)
    hole(s, 10)
    return s


def away(i):
    s = Section('away', 108, 4, 4, 'E5 E5 F E5', hall='open')
    s.put('bed', s.pad('organQ', 41, 2, .54, 1), -26, -8)
    s.put('power', s.perc({'snare': 'r...5..4..6.3.r.5...r...7.4.3.5.', 'gran': '7.........5.....'},
                          build=[(0, .44), (.7, 1), (1, .3)]), -22, -8)
    return s


def away_end(i):
    s = Section('awayEnd', 108, 4, 10, 'Em D C Em Em D Am Em C D', hall='open')
    s.put('bed', s.ost('cbP', 28, '0.....1...0.0...', 4, .75, 2), -26, -11)
    s.put('pulse', skins(s, 'abrdahbcrh'), -23, -9)
    s.put('pulse', s.perc({'clap': '....7.....5.7.......6.....7..45.'}), -28, -10)
    s.put('lead', s.bari(bars(ANSWER, BACK), 0, .75, -10), -23, -9)
    s.put('power', s.tune('horn', bars(RANK), 0, .7, 3, tr=2), -25, -8)
    return s


def home_side(i):
    s = Section('homeSide', 112, 4, 10, 'Dm Dm C Dm Bb C Dm A Gm Dm', wet=.57)
    s.put('bed', guitar(s, '-:2 D3:1 -:3 (A2):.5 D3:1.5 -:2 (C3):1 A2:1'), -25, -6)
    s.put('pulse', s.one('frame', 0, 0, .86) + s.one('frameS', 0, 1.5, .82) +
          skins(s, '.h.ahbcrdr'), -23, -10)
    s.put('lead', guitar(s, bars(ANSWER[:2], ('-:4',), BACK[2:]), 12, -12), -24, -7)
    s.put('lead', guitar(s, bars(ANSWER[2:]), 32), -25, -8)
    s.put('power', s.ost('cbS', 26, '0..0..2...0..1.0', 4, .83, 3, bow=True, only=range(3, 10)), -24, -8,
          swell=[(0,-8), (.7,-7), (.81,0), (1,0)])
    return s


def backwash(i):
    s = Section('backwash', 132, 3.5, 14, 'Gm Gm Eb F Gm F Eb D Cm Gm Eb D Gm Gm', hall='open', wet=.75)
    s.put('bed', s.tune('cb', '-:.5 Ab2:1 G2:1 D2:1 -:1 D2:1 F2:1.5', 0, .7, 3), -24, -8)
    s.put('bed', s.pad('vc', 46, 2, .37, 3, hold=2), -31, -10)
    s.put('pulse', s.ost('vcS', 43, '..0..10.0.2.1.', 4, .77, 4, bow=True, accent=14, only=range(3)), -23, -9)
    s.put('power', s.perc({'gran': '..8.....6.5...'}, build=[(0,1), (.15,1), (.21,0), (1,0)]), -26, -8)
    s.put('lead', s.tune('horn', 'G4:1 F4:.5 Eb4:2 -:2 D4:1 C4:.5 Bb3:3 -:4 D4:1 Bb3:1 G3:3 -:5 F3:2 G3:4',
                         7, .55, 3, tr=-12, vib=.02), -26, -7)
    return s


def candle(i):
    s = Section('candle', 88, 4, 4, 'Dsus2', hall='room')
    s.put('lead', guitar(s, bars(PORCH)), -30, -9)
    porch_call(s, 3)
    return s


def the_list(i):
    s = Section('list', 88, 4, 10, 'D5 Fm D5 Eb/D Dm Bb Gm A D5 D5', wet=.8)
    s.put('bed', s.pad('organP', 38, 1, .48, 1, hold=2), -30, -9)
    s.put('power', s.tune('horn', bars(CROWN[:2], ASK), 0, .48, 2, vib=.015), -26, -6)
    s.put('lead', s.slide(bars(CROWN[2:], ASK), 8, .43, drive=.87), -27, -7)
    s.put('pulse', skins(s, '....hhah..'), -28, -11)
    return s


def breach(i):
    s = Section('breach', 120, 4, 6, 'D5 Am D5 Bb F Cm', hall='open')
    from music.phrasing import ranks
    ranks(s, 0, bars(RANK, RANK_BACK[:2]), 'bed')
    s.put('pulse', s.perc({'gran': '8.........6.....', 'snare': '5...3...r.....3.'}), -26, -9)
    s.put('power', s.pad('organP', 32, 2, .6, 1, only=range(2,6)), -26, -9)
    s.put('lead', s.tune('horn', bars(RANK[2:], RANK_BACK[:2]), 8, .66, 3, vib=.03), -26, -8)
    return s


def stand(i):
    s = Section('stand', 120, 4, 15, 'Dm C Bb Dm Dm C A Bb C Dm Dm Dm C Gm Dm', hall='open')
    s.put('bed', s.ost('cbP', 26, '0..2..0...2.0...', 4, .75, 2, only=range(4, 12)), -26, -10)
    s.put('pulse', skins(s, '....da.........'), -23, -10)
    s.put('lead', s.bari(bars(BACK[:2]), 16, .8, -12, 2.55, .1), -23, -8)
    s.put('lead', guitar(s, bars(ANSWER), 28), -24, -8)
    road(s, 7, (34, 36, 38, 38, 38, 36, 31, 38))
    exchange(s, 11, BACK)
    s.put('power', s.ost('vcS', 38, '0..1..20..1.0...', 4, .7, 3, bow=True, only=[4,5,9,10]), -26, -9)
    s.put('power', s.one('gran', 12, 0, .75), -26, -8)
    last_stand(s)
    s.put('lead', s.bari(bars(ANSWER[2:]), 8, .8, -12, 2.55, .1), -23, -8)
    s.put('pulse', skins(s, '..bc...........'), -24, -11)
    hole(s, 6)
    return s


def turns(i):
    s = Section('turns', 120, 4, 5, 'D G D A D', hall='open', wet=.85)
    s.put('bed', s.pad('vc', 48, 2, .6, 4), -27, -9)
    s.put('pulse', skins(s, '..rh.'), -24, -8)
    last_stand(s, major=True)
    s.put('lead', guitar(s, 'A3:.5 D4:.75 E4:.25 F#4:1.6 -:.9 E4:.5 C#4:.75 A3:1.5 -:1.25', 8), -24, -8)
    s.put('power', s.pad('organP', 35, 2, .55, 1), -27, -10)
    return s


SCENES = {
    'question': (lambda i: king(1), 1, -19),
    'stair': (stair, 1, -21), 'away': (away, 1, -23), 'awayEnd': (away_end, 1, -18),
    'homeSide': (home_side, 1, -20), 'backwash': (backwash, 1, -21),
    'candle': (candle, 1, -32), 'list': (the_list, 1, -25),
    'breach': (breach, 1, -20), 'stand': (stand, 1, -18), 'turns': (turns, 1, -18),
}
