"""The score. Three original themes carry it: HOME (the roommates, pentatonic, slide guitar and fiddle),
HOST (the army, narrow and modal, sung in fifths) and KING (a rising fifth). Each cue is a set of sections
that can follow each other in any allowed order; each section is split into bed / pulse / lead / power stems."""
from math import log10
from music.arr import Section

H1 = 'A4:1.5 C5:.5 D5:2 | C5:1 A4:1 G4:2 | F4:1.5 G4:.5 A4:1 C5:1 | G4:4'
H2 = 'A4:1.5 C5:.5 D5:1 F5:1 | E5:1.5 D5:.5 C5:2 | A4:1 G4:.5 F4:.5 G4:1 E4:1 | D4:4'
H1M = 'A4:1.5 B4:.5 D5:2 | B4:1 A4:1 F#4:2 | E4:1.5 F#4:.5 A4:1 B4:1 | A4:4'
H2M = 'A4:1.5 B4:.5 D5:1 F#5:1 | E5:1.5 D5:.5 B4:2 | A4:1 F#4:.5 E4:.5 F#4:1 E4:1 | D4:4'
HOST = 'D3:2 D3:1 Eb3:1 | F3:3 Eb3:1 | D3:2 C3:1 Bb2:1 | C3:4 | D3:2 F3:1 G3:1 | A3:3 G3:1 | F3:1 Eb3:1 C3:2 | D3:4'
HOSTP = 'Dm Bb Gm C Dm F Cm Dm'
KING = 'D3:3 A3:1 | Bb3:3 A3:1 | G3:2 Bb3:1 A3:1 | F3:2 E3:2 | D3:3 A3:1 | D4:3 C4:1 | Bb3:1 A3:1 G3:1 E3:1 | D3:4'
KINGP = 'Dm Bb Gm A Dm F A Dm'
UP = [(0, -8), (1, 0)]; ARC = [(0, -4), (.5, 0), (1, -5)]; IN = [(0, -14), (.35, 0), (1, 0)]

# ---------------------------------------------------------------- quiet dread, D minor, 56
def dread(i):
    P = ['Dm Dm Bb/D Bb/D Gm/D Gm/D Dm Dm', 'Dm Dm Dm C/D Bb/D Bb/D Dsus Dm', 'Gm Gm Dm/F Dm/F Eb Eb Dm Dm', 'Dm F/D Bb/D Gm/D Dm F/D Asus Dm', 'Dm Dm Eb/D Eb/D Dm Dm Bb/D Dm', 'Bb Bb F/A F/A Gm Gm Dm Dm'][i]
    s = Section(f'dread{i}', 56, 4, 8, P, wet=1.5)
    s.put('bed', s.sub(26, .6, 170), -39, -30); s.put('bed', s.pad('arco', 38, 1, .25, 2, hold=2), -40, -8)
    s.put('bed', s.pad(['vcT', 'vlaT', 'vc', 'vcT', 'vlaT', 'vla'][i], [50, 57, 50, 53, 60, 57][i], 2, .15, 3, hold=2), -41, -5, swell=ARC)
    if i in (1, 4): s.put('bed', s.choir(50, 2, .2, 'u', 'm', 6), -41, -3)
    if i in (2, 5): s.put('bed', s.pad('organQ', 50, 2, .4, 1, hold=2), -43, -4)
    s.put('pulse', s.perc([{'gran': '4.......2.......' + '.' * 16}, {'frame': '3..2............' + '.' * 16}, {'gran': '4...............'}, {'frame': '3..2....2.......', 'gran': '3...............' + '.' * 16}, {'gran': '4..3............'}, {'frame': '..2.....3..2....'}][i], 4, .015), -40, -3)
    if i in (0, 3): s.put('lead', s.slide(['-:6 A4:2 (G4):1 F4:3 | -:8 D4:1 (F4):1 G4:2 F4:4', None, None, 'A4:1.5 C5:.5 D5:4 -:6 (C5):1 A4:1 G4:4 -:6 F4:1 E4:1 D4:4'][i], 0, .4), -37, -2)
    if i == 1: s.put('lead', s.tune('harmonica', '-:4 A4:3 G4:1 F4:4 -:8 D4:2 E4:2 F4:3 E4:1 D4:4', 0, .5, vib=.15, att=.15, rel=.8), -40, -1)
    if i == 2: s.put('lead', s.tune('recorder', '-:2 D4:2 F4:3 Eb4:1 D4:6 -:4 G4:3 F4:1 Eb4:4 D4:6', 0, .5, vib=.05, att=.1, rel=.6), -39, -1)
    if i == 4: s.put('lead', s.tune('psaltery', '-:8 A5:8 -:4 Bb5:6 A5:2', 0, .5, vib=0, att=.4, rel=1.5), -44, 0)
    if i == 5: s.put('lead', s.tune('celloSolo', '-:2 D4:4 C4:2 A3:4 Bb3:3 C4:1 D4:8 A3:6', 0, .35, vib=.18, glide=.09, att=.12, rel=.8), -38, -4)
    s.put('power', s.pad('tbn', 45, 2, .15, 3, hold=2), -38, -5, swell=UP); s.put('power', s.pad('vcS' if 0 else 'cb', 33, 1, .3, 2, hold=2), -37, -8)
    return s

# ---------------------------------------------------------------- approach, D minor, 92
def approach(i):
    P = ['Dm Dm Dm C Bb Bb Gm A5', 'Dm Dm F C Dm Dm Bb C', HOSTP, 'Dm C Bb Gm Dm C Eb Dm', 'Gm Gm Dm Dm Eb Eb A Asus'][i]
    s = Section(f'approach{i}', 92, 4, 8, P, wet=1.1)
    s.put('bed', s.gurdy(50, .5, [None, '5.......', '6..3....', None, '5...3...'][i]), -33, -10, eq=[('lp', 3200)]); s.put('bed', s.sub(26, .4, 220), -33, -20); s.put('bed', s.pad('vla', 57, 2, .25, 3, hold=2), -35, -6, swell=ARC)
    s.put('pulse', s.ost('horsepulse', 38, ['0.0.1.0.0.2.1.0.', '0..0..1.0..0.2..', '0.0.0.1.0.0.2.1.', '0..1..0.2..1..0.', '0.0.1.2.0.0.2.1.'][i], 4, .55, 1), -28, -9)
    s.put('pulse', s.perc([{'frame': '6..3..4.', 'taiko': '5...............'}, {'frame': '6..3..4.6..34.4.', 'dark': '..2...2...2.3.2.'}, {'frame': '7..3..5.', 'taiko': '6.......4.5.....', 'tamb': '....4.......4...'}, {'frame': '6.44..4.', 'gran': '6.........4.....'}, {'taiko': '6..4..5.6..45.5.', 'frameM': '4.3.4.334.3.4.33'}][i]), -26, -8)
    if i in (0, 3): s.put('lead', s.bari(['D2:3 F2:1 G2:2 F2:2 D2:3 C2:1 D2:4 | Bb1:3 D2:1 F2:4 | G2:2 F2:2 E2:4', None, None, 'D2:1.5 A2:.5 G2:2 C2:3 E2:1 Bb1:3 D2:1 G2:4 D2:1.5 A2:.5 C3:2 C2:4 Eb2:3 F2:1 D2:4'][i], 0, .55, tr=12 if i == 3 else 0, drive=1.8, trem=.35), -29, -7)
    if i == 1: s.put('lead', s.tune('fiddle', 'D4:3 E4:1 F4:4 A4:3 G4:1 E4:4 D4:2 F4:2 A4:4 Bb4:2 A4:2 G4:4', 0, .5, vib=.15, glide=.05), -30, -5)
    if i == 2: s.put('lead', s.sing(HOST, .45, 'o', 'm', 8, fifth=True), -30, -3)
    if i == 4: s.put('lead', s.slide('G4:3 (F4):1 D4:4 -:4 F4:2 A4:2 Bb4:3 A4:1 G4:4 A4:8', 0, .5), -29, -4)
    s.put('power', s.pad('horn', 53, 3, .45, 4, hold=2), -29, -6, swell=UP); s.put('power', s.bass('tuba', 26, .45, ((0, 3),)), -30, -8); s.put('power', s.ost('vcS', 38, '0010' if i % 2 else '0001', 2, .5, 3), -30, -8)
    if i in (2, 4): s.put('power', s.tune('tbn2', HOST, 0, .5, 4, 0, vib=0), -28, -6)
    return s

# ---------------------------------------------------------------- combat, D minor, 138
OST = ['0010021001200210', '0.00100.0.002010', '0020^00102001020', '00.00.10.0020010']
TURN = {'combat': (3, 9, 11), 'seven': (2,)}
def combat(i):
    P = ['Dm Dm Dm C Bb Bb C C', HOSTP, 'Dm Dm F F Gm Gm A A', 'Bb Bb C C Dm Dm Dm Dm', 'Dm Eb Dm C Dm Eb Gm A', 'Gm Gm Dm Dm Bb C Dm Dm', 'Dm Dm Dm Dm C C Bb A',
         'Gm Gm Eb Eb F F D D', 'Dm C Bb C Dm C Bb A', 'Eb Eb Dm Dm Eb F Gm A', 'Dm Dm Gm Gm C C F A', 'Dm Bb F C Dm Bb Gm A'][i]
    s = Section(f'combat{i}', 138, 4, 8, P, wet=.8)
    # What the bows do changes every bar or two, and so does how hard.
    arc = ((.45, .6, .8, .9, .5, .7, .85, 1), (.35, .4, .6, .75, .95, .8, .5, .9), (.8, .5, .9, .6, .4, .65, .9, 1), (.4, .7, 1, .85, .45, .6, .8, 1), (.3, .55, .7, .9, 1, .75, .45, .9), (.6, .9, 1, .7, .35, .6, .85, .95))[i % 6]
    # Everybody breathes with them. In one bar of the eight nearly everything is gone.
    hole = (4, 0, 4, 4, 7, 4)[i % 6]; wave = [(0, 20 * log10(arc[0]))] + [((b + k) / 8, 26 * log10(v) - (9 if b == hole else 0)) for b, v in enumerate(arc) for k in (.12, .88)] + [(1.3, 0)]
    s.put('bed', s.sub(26, .5, 420, '9.7.8.7.', 2), -29, -20, swell=wave); s.put('bed', s.pad('vcT', 50, 2, .5, 3, hold=2), -29, -8, swell=wave); s.put('bed', s.gurdy(50, .6, '7..4..6.'), -32, -12)
    s.bows(i, OST[i % 4], OST[(i + 1) % 4], ('sssllstt', 'ppssslls', 'slslssst', 'ttsslsss', 'pslslltt', 'llssttss')[i % 6],
           arc, -22)
    if i in (2, 4, 7, 9, 11): s.put('pulse', s.ost('vlnS', 62, OST[(i + 2) % 4], 4, .6, 3, .1, only=(2, 3, 6, 7) if i % 2 else (4, 5, 7)), -28, -7)
    G = [{'taiko': '9..5..7.9..5.77.', 'frame': '3.363.363.363636'}, {'taiko': '9.....7...8.5...', 'frameM': '6.446.446.446.55'}, {'taiko': '9..8..8.8..8.8.8', 'snare': '3.3.r.3.3.3.r.33'}, {'gran': '9.......8.......', 'taiko': '..6.6.6...6.6.66', 'stick': '4.434.434.434.44'}, {'taiko': '9.7.9..79.7.9777', 'dark': '4.4.4.4.4.4.4.4.'}, {'taiko': '9..5..7.', 'frame': '5.46', 'march': '....r.......6.r.'}, {'taiko': '9...............', 'frame': '6..4..5.6..4..5.'},
         {'taiko': '9...8.8.9...8.88', 'snare': '3.r.3.3.3.r.3.33'}, {'gran': '9.....8.9.......', 'frame': '5.445.445.445.45', 'clap': '....5.......5...'}, {'taiko': '9999....8888..77', 'frameM': '....4.44....4444'}, {'taiko': '9..5..9.7..5..8.', 'dar': '5.445.445.445.45'}, {'taiko': '9..7..8.9..7.888', 'stick': '4.44'}][i]
    s.put('pulse', s.perc(G), -20, -9, swell=wave)
    if i in (0, 1): s.put('lead', s.tune('horn', HOST, 0, .5, 2, 12, vib=.03, glide=.02), -27, -3); s.put('lead', s.sing(HOST, .7, 'oa', 'm', 10, fifth=True), -25, -4)
    if i == 2: s.put('lead', s.tune('fiddle', 'D5:.5 E5:.5 F5:1 E5:.5 D5:.5 A4:1 | D5:.5 E5:.5 F5:.5 G5:.5 A5:2 | F5:.5 G5:.5 A5:1 G5:.5 F5:.5 C5:1 | F5:.5 E5:.5 D5:.5 C5:.5 A4:2 | G4:.5 A4:.5 Bb4:1 D5:1 G5:1 | F5:.5 D5:.5 Bb4:1 G4:2 | A4:.5 C#5:.5 E5:1 A5:1 G5:1 | E5:4', 0, .8, 2, 0, glide=.03), -24, -6)
    if i == 3: s.put('lead', s.choir(62, 4, .8, 'a', 'f', 9), -25, -3); s.put('lead', s.tune('vln', 'D5:4 F5:4 E5:4 G5:4 F5:2 G5:2 A5:4 D6:8', 0, .8, 5, 0, vib=.1), -24, -4)
    if i == 4: s.put('lead', s.bari('D2:.75 D2:.75 F2:.5 D2:1 C2:1 | Eb2:.75 Eb2:.75 G2:.5 Eb2:2 | D2:.75 D2:.75 F2:.5 A2:1 G2:1 | C2:.75 C2:.75 E2:.5 G2:2 | D2:.75 D2:.75 F2:.5 D2:1 C2:1 | Eb2:.75 Eb2:.75 G2:.5 Bb2:2 | G2:.75 G2:.75 Bb2:.5 G2:2 | A2:1.5 G2:.5 E2:2', 0, .85, 0, 4), -22, -12)
    if i == 5: s.put('lead', s.slide(H1 + ' | ' + H2, 0, .75), -23, -5); s.put('lead', s.tune('fiddle', H1 + ' | ' + H2, 0, .7, 2, 0, glide=.05), -27, -5)
    if i == 6: s.put('lead', s.sing('D3:3 Eb3:1 D3:4 F3:3 Eb3:1 D3:4 E3:3 F3:1 E3:4 F3:2 D3:2 E3:4', .5, 'u', 'm', 10), -26, -2)
    if i == 7: s.put('lead', s.tune('vc', 'G3:3 Bb3:1 | D4:3 C4:1 | Bb3:2 G3:2 | Eb4:4 | C4:3 D4:1 | A3:4 | D4:2 C4:1 A3:1 | F#3:4', 0, .9, 6, 0, vib=.08, glide=.03), -22, -6); s.put('lead', s.tune('vlnT', 'G5:4 Bb5:4 G5:4 Bb5:4 A5:4 C6:4 A5:4 F#5:4', 0, .7, 4), -28, -4)
    if i == 8: s.put('lead', s.bari(' '.join(['D2:.5 D2:.5 -:.5 F2:.5 D2:.5 A2:.5 G2:1', 'C2:.5 C2:.5 -:.5 E2:.5 C2:.5 G2:.5 E2:1', 'Bb1:.5 Bb1:.5 -:.5 D2:.5 Bb1:.5 F2:.5 D2:1', 'C2:.5 C2:.5 -:.5 E2:.5 G2:1 E2:1', 'D2:.5 D2:.5 -:.5 F2:.5 D2:.5 A2:.5 G2:1', 'C2:.5 C2:.5 -:.5 E2:.5 C2:.5 G2:.5 E2:1', 'Bb1:.5 Bb1:.5 -:.5 D2:.5 F2:1 G2:1', 'A2:1 C#3:1 E3:2']), 0, .85, 0, 3.6), -22, -11); s.put('lead', s.tune('erhu', '-:16 A4:.5 D5:.5 F5:1 E5:.5 D5:.5 C5:1 | E5:1 C5:.5 G4:.5 C5:2 | D5:.5 F5:.5 D5:1 Bb4:2 | C#5:2 A4:2', 0, .8, glide=.04), -24, -6)
    if i == 9: s.put('lead', s.sing('Eb3:4 G3:4 D3:4 F3:4 Eb3:3 F3:1 F3:4 G3:3 Bb3:1 A3:4', .85, 'aeo', 'm', 12, fifth=True), -23, -3); s.put('lead', s.tune('horn', 'Eb4:4 G4:4 F4:4 A4:4 Bb4:4 A4:4 D5:4 C#5:4', 0, .85, 5), -25, -5)
    if i == 10: s.put('lead', s.tune('fiddle', 'D5:.5 C5:.5 A4:1 C5:.5 D5:.5 F5:1 | A5:1 G5:.5 F5:.5 D5:2 | G5:.5 F5:.5 D5:1 Bb4:.5 D5:.5 G5:1 | Bb5:1 A5:1 G5:2 | E5:.5 G5:.5 C6:1 G5:.5 E5:.5 C5:1 | E5:1 D5:1 C5:2 | F5:.5 A5:.5 C6:1 A5:1 F5:1 | E5:2 C#5:2', 0, .85, 2, 0, glide=.03), -23, -6)
    if i == 11: s.put('lead', s.tune('vln', 'D5:3 F5:1 | Bb5:4 | A5:3 F5:1 | G5:2 E5:2 | F5:3 A5:1 | D6:4 | Bb5:2 G5:2 | C#6:4', 0, .9, 6), -23, -4); s.put('lead', s.tune('horn', 'D4:4 F4:4 C4:4 E4:4 D4:4 F4:4 G4:4 A4:4', 0, .9, 6), -24, -4); s.put('lead', s.choir(65, 4, .85, 'a', 'f', 10), -26, -2)
    # The whole brass belongs to the moment in which it turns (TURN in src/client/audio/music.ts plays these three then, and only then). Otherwise the weight is wood, skin and low strings.
    if i in TURN['combat']:
        s.put('power', s.pad('horn', 57, 3, .85, 4, env=((0, 1), (.3, .75), (1, .9)), hold=2), -23, -6); s.put('power', s.pad('tbn', 50, 3, .85, 3, env=((0, 1), (.3, .7), (1, .9)), hold=2), -24, -7)
        s.put('power', s.bass('tuba', 26, .8, ((0, 1.5), (1.5, .5), (2, 2)), 2), -24, -10); s.put('power', s.braam(0, 26, 3), -19, -6)
    else:
        s.put('power', s.ost('cbS', 26, ('0..0..0.0.......', '0.....0.0..0....', '0..0....0.0.....')[i % 3], 4, .85, 3, 0), -26, -9, swell=wave); s.put('power', s.ost('vc', 38, '0...', 1, .8, 4, -.2, 2.6, rel=.4, att=.02, looped=True), -26, -8, swell=UP)
        s.put('power', s.perc([{'giant': '8.....6.8.......'}, {'gran': '8.........6.....'}, {'giant': '8..6....8..6..5.'}][i % 3]), -26, -8, swell=wave)
    if i == 3: s.put('power', s.tune('tpt', 'D5:3 C5:1 | D5:4 | E5:3 D5:1 | E5:4 | F5:3 E5:1 | D5:4 | A4:2 C5:2 | D5:4' if i == 3 else 'G4:3 A4:1 | Bb4:4 | A4:3 G4:1 | F4:4 | D5:3 C5:1 | E5:4 | F5:2 E5:2 | D5:4', 0, .8, 3, 0, vib=.02), -25, -5)
    if i in TURN['combat']: s.put('power', s.riser(6, 8), -31, -6)
    return s

# ---------------------------------------------------------------- combat in seven, G minor, 7/8, eighth = 264
def seven(i):
    P = ['Gm', 'Gm Gm Eb F', 'Cm Cm Gm Gm Eb Eb D D', 'Gm Bb F Cm Gm Bb Eb D', 'Gm Ab Gm F'][i]
    s = Section(f'seven{i}', 132, 3.5, 12 if i != 2 else 16, P, wet=.7)
    s.put('bed', s.gurdy(43, .7, '9..5..6.7.4.5.'), -26, -12); s.put('bed', s.sub(31, .5, 500, '9.6.7.8.6.8.6.', 4), -26, -20)
    s.put('pulse', s.ost('vcS', 43, '0.00100.0.1.2.', 4, .75, 4, -.2, accent=14), -23, -9); s.put('pulse', s.ost('cbS', 31, '0.....0...0...', 4, .8, 2), -25, -10)
    s.put('pulse', s.perc([{'frame': '9..4..6.5.7.4.'}, {'taiko': '9.....7...7...', 'dar': '6.446.4.446.4.'}, {'taiko': '9..5..8.5.8.5.', 'snare': '..3...r.3...r.'}, {'taiko': '9.....8...8...', 'frameM': '5.445.4.545.44'}, {'taiko': '9.8.7.9.9.8.77', 'stick': '4.4.4.4.4.4.44'}][i]), -20, -10)
    if i in (0, 4): s.put('lead', s.bari(' '.join((['G2:.75 G2:.75 Bb2:.5 C3:.5 Bb2:.5 G2:.5', 'G2:.75 G2:.75 F2:.5 D2:1 F2:.5'] if i == 0 else ['G2:.75 G2:.75 Bb2:.5 D3:.5 C3:.5 Bb2:.5', 'Ab2:.75 Ab2:.75 C3:.5 Eb3:1 C3:.5', 'G2:.75 G2:.75 Bb2:.5 G2:1.5', 'F2:.75 F2:.75 A2:.5 C3:1 A2:.5']) * (6 if i == 0 else 3)), 0, .85, 0, 4), -22, -12)
    if i == 1: s.put('lead', s.tune('erhu', ' '.join(['G4:1 Bb4:.5 A4:.5 G4:1.5', 'D5:1 C5:.5 Bb4:.5 C5:1.5', 'Eb5:1 D5:.5 C5:.5 Bb4:1.5', 'A4:1 Bb4:.5 A4:.5 F4:1.5'] * 3), 0, .8, 1, 0, glide=.04), -25, -6)
    if i == 2: s.put('lead', s.tune('horn', 'C4:3.5 Eb4:2 D4:1.5 Bb3:3.5 G3:3.5 G4:2 F4:1.5 Eb4:3.5 D4:7 C4:3.5 Eb4:2 G4:1.5 Bb4:3.5 G4:3.5 Ab4:2 G4:1.5 Eb4:3.5 F#4:7', 0, .85, 5, 0), -24, -5); s.put('lead', s.choir(60, 4, .75, 'a', 'm', 9), -26, -3)
    if i == 3: s.put('lead', s.tune('fiddle', ' '.join(['G4:.5 A4:.5 Bb4:1 D5:.5 C5:1', 'D5:.5 F5:.5 D5:1 Bb4:1.5', 'C5:.5 A4:.5 F4:1 A4:.5 C5:1', 'Eb5:.5 D5:.5 C5:1 G4:1.5', 'G4:.5 A4:.5 Bb4:1 D5:.5 G5:1', 'F5:.5 D5:.5 Bb4:1 D5:1.5', 'Eb5:.5 G5:.5 Eb5:1 Bb4:1.5', 'D5:1 F#4:1 A4:1.5', 'G4:3.5 Bb4:3.5 A4:3.5 G4:3.5']), 0, .85, 2, 0, glide=.03), -24, -6)
    if i in TURN['seven']: s.put('power', s.pad('tbn', 50, 3, .85, 4, env=((0, 1), (.4, .6), (1, .8))), -24, -7); s.put('power', s.bass('wartuba', 31, .85, ((0, 1.5), (1.5, 1), (2.5, 1)), 2), -24, -11); s.put('power', s.braam(0, 31, 2.5), -20, -6); s.put('power', s.pad('horn', 58, 3, .8, 4), -25, -6)
    else: s.put('power', s.ost('cbS', 31, '0..0..0.0.0...', 4, .85, 3), -23, -9); s.put('power', s.pad('vcT', 46, 2, .7, 4, env=((0, .4), (1, 1))), -26, -7, swell=UP); s.put('power', s.perc({'giant': '8.....6...7...'}), -23, -8)
    return s

# ---------------------------------------------------------------- near defeat, D minor, 63
def defeat(i):
    P = ['Dm Dm Bb Bb Gm Gm A A', 'Bb F/A Gm Dm/F Eb Bb/D A Dm', 'Dm C/D Bb/D Gm/D Dm C/D Asus A', 'Gm Dm/F Eb Bb/D Cm Gm/Bb A A'][i]
    s = Section(f'defeat{i}', 63, 4, 8, P, wet=1.6, hall='cathedral')
    s.put('bed', s.pad('vc', 50, 2, .3, 4), -31, -6, swell=ARC); s.put('bed', s.pad('vla', 58, 2, .25, 4), -32, -5, swell=ARC); s.put('bed', s.sub(26, .3, 140), -33, -25)
    s.put('pulse', s.perc([{'gran': '6..4............'}, {'gran': '5...............', 'frame': '......2.....2...'}, {'gran': '6..4....5..3....'}, {'taiko': '5..4............'}][i], 4, .01), -29, -5)
    if i == 0: s.put('lead', s.tune('celloSolo', 'D4:3 E4:1 F4:4 D4:3 C4:1 Bb3:4 G3:2 Bb3:2 D4:3 C4:1 C#4:3 D4:1 E4:4', 0, .5, vib=.2, glide=.08, att=.08, rel=.5), -29, -3)
    if i == 1: s.put('lead', s.sing('D4:4 C4:4 Bb3:4 A3:4 G3:4 Bb3:4 A3:3 C#4:1 D4:4', .4, 'uo', 'm', 10, att=.2), -30, 0); s.put('lead', s.tune('vln', 'F5:4 F5:3 E5:1 D5:4 D5:3 A4:1 G5:4 F5:4 E5:4 D5:4', 0, .35, 4, 0, att=.15, rel=.6), -33, -2)
    if i == 2: s.put('lead', s.slide('D4:2 F4:2 E4:4 D4:2 F4:2 G4:4 A4:3 (G4):1 E4:4 D4:4 C#4:4', 0, .45), -30, -2)
    if i == 3: s.put('lead', s.tune('fiddle', 'Bb4:3 A4:1 F4:4 G4:3 F4:1 D4:4 Eb4:3 D4:1 Bb4:2 G4:2 A4:4 C#5:4', 0, .45, vib=.18, glide=.07, att=.08, rel=.5), -30, -2); s.put('lead', s.choir(69, 3, .3, 'u', 'f', 8), -34, 0)
    s.put('power', s.pad('horn', 53, 3, .45, 4), -28, -4, swell=UP); s.put('power', s.pad('tbn', 45, 3, .4, 4), -30, -5, swell=UP); s.put('power', s.bass('cb', 28, .6, players=3), -30, -8)
    return s

# ---------------------------------------------------------------- victory, D major, 80
def victory(i):
    P = ['D D/F# G D Bm G A A', 'G D/F# Em D G Bm A D', 'D A/C# Bm G D/F# G A D', 'Bm G D A Bm G A D'][i]
    s = Section(f'victory{i}', 80, 4, 8, P, wet=1.2)
    s.put('bed', s.pad('vc', 50, 2, .4, 4), -28, -6); s.put('bed', s.pad('vla', 60, 3, .35, 4), -28, -5); s.put('bed', s.pad('organQ', 50, 3, .4, 1), -34, -4)
    s.put('pulse', s.ost('cithara', 62, '0121^0121', 2, .5, 1), -30, -5); s.put('pulse', s.perc([{'frame': '5.....3.4.......'}, {'frame': '5..3..4.5..3..4.', 'tamb': '....3.......3...'}, {'taiko': '7.....5.6.......', 'frame': '..3...3...3...33'}, {'frame': '5.....3.4.....3.'}][i]), -28, -6)
    L = [H1M + ' | ' + H2M, H2M + ' | ' + H1M, H1M + ' | ' + H2M, None][i]
    if i == 0: s.put('lead', s.slide(L, 0, .55), -26, -3)
    if i == 1: s.put('lead', s.tune('fiddle', L, 0, .6, 1, 0, vib=.17, glide=.06), -26, -4)
    if i == 2: s.put('lead', s.tune('vln', L, 0, .8, 6, 0, vib=.1), -23, -4); s.put('lead', s.tune('horn', L, 0, .75, 5, -12), -24, -4); s.put('lead', s.choir(64, 4, .7, 'a', 'f', 9), -27, -2)
    if i == 3: s.put('lead', s.tune('harmonica', 'F#4:3 E4:1 D4:4 A4:3 F#4:1 E4:4 F#4:2 D4:2 B4:4 A4:2 E4:2 D4:4', 0, .5, vib=.15, att=.08), -29, -3); s.put('lead', s.slide('-:4 D5:2 B4:2 -:4 C#5:2 A4:2 -:4 G4:2 B4:2 -:4 A4:4', 0, .45), -30, -2)
    s.put('power', s.pad('horn', 57, 3, .65, 4), -25, -5); s.put('power', s.pad('tbn', 50, 3, .6, 3), -26, -6); s.put('power', s.bass('tuba', 26, .6), -27, -8)
    if i == 2: s.put('power', s.one('clash', 0, 0, .6), -28, -4); s.put('power', s.riser(6, 8), -30, -4)
    return s

# ---------------------------------------------------------------- the Quartermaster, A phrygian swagger, 104
def quarter(i):
    P = ['Am Am Bb Am Am Am G Am', 'Am Bb Am G F G Am Am', 'Dm Dm Am Am Bb Bb E E', 'Am Am Bb Bb C Bb Am Am', 'F G Am Am F G E E'][i]
    s = Section(f'quarter{i}', 104, 4, 8, P, wet=.6, hall='gym'); f = .67 / 4
    s.put('bed', s.gurdy(45, .6, '8...5.6.8...6...'), -28, -12); s.put('bed', s.sub(33, .4, 300), -30, -20)
    s.put('pulse', s.bass('cbP', 33, .8, ((0, 1), (1.5, .5, 7, .8), (2, 1, 0), (3, .5, 7, .8), (3.5, .5, 12, .7)), 1, looped=False), -24, -14)
    s.put('pulse', s.perc([{'gran': '8.....5.8.......', 'frame': '..4.6..4..4.6.44', 'clap': '....7.......7...'}, {'gran': '8.....5.8...6...', 'dar': '6.436.436.436.46', 'anvil': '....6.......6...'}, {'taiko': '8..6..7.8..6..77', 'brake': '..5...5...5...5.'}, {'gran': '8.....5.8.......', 'frameM': '5.445.445.445.44', 'tamb': '....6.......6...'}, {'taiko': '9.......8.......', 'snare': '..3.r.3...3.r.33'}][i]), -21, -12)
    R = ['A1:.75 A1:.25 C2:.5 D2:.5 Eb2:.5 D2:.5 C2:1', 'A1:.75 A1:.25 C2:.5 E2:.5 D2:.5 C2:.5 G1:1', 'Bb1:.75 Bb1:.25 D2:.5 F2:.5 D2:1 Bb1:1']
    if i in (0, 3): s.put('lead', s.bari(' '.join([R[0], R[1], R[2], R[1], R[0], R[1], 'G1:.75 G1:.25 B1:.5 D2:.5 B1:1 G1:1', 'A1:4'] if i == 0 else [R[0], R[1], R[2], R[2], 'C2:.75 C2:.25 E2:.5 G2:.5 E2:1 C2:1', R[2], R[0], 'A1:4']), 0, .8, 12, 2.6), -22, -10)
    if i == 1: s.put('lead', s.tune('erhu', 'A4:1.5 Bb4:.5 C5:1 A4:1 | D5:1 C5:.5 Bb4:.5 F4:2 | A4:1.5 C5:.5 E5:1 C5:1 | D5:1 B4:.5 A4:.5 G4:2 | F4:1 A4:1 C5:1 A4:1 | B4:1 D5:1 G4:2 | A4:3 G4:.5 Bb4:.5 | A4:4', 0, .7, glide=.05, vib=.1), -25, -6)
    if i == 2: s.put('lead', s.slide('D4:1.5 F4:.5 A4:2 | G4:1 F4:1 D4:2 | A4:1.5 C5:.5 E5:2 | D5:1 C5:1 A4:2 | Bb4:2 D5:2 | C5:1 Bb4:1 F4:2 | G#4:2 B4:2 | E4:4', 0, .7), -24, -5)
    if i == 4: s.put('lead', s.sing('F3:4 G3:4 A3:3 Bb3:1 A3:4 F3:4 G3:4 E3:4 G#3:4', .75, 'oa', 'm', 10, fifth=True), -25, -4)
    s.put('power', s.bass('wartuba', 33, .8, ((0, 1), (2, 1)), 2), -24, -12); s.put('power', s.pad('tbn', 52, 3, .8, 4, env=((0, 1), (.2, .45), (1, .6))), -25, -8); s.put('power', s.pad('horn', 57, 3, .75, 4), -26, -7)
    if i in (2, 4): s.put('power', s.braam(0, 33, 2.4), -20, -7)
    return s

# ---------------------------------------------------------------- the Champion, E minor, galloping 12/8, 126
def champion(i):
    P = ['Em Em C D Em Em C B', 'Em D C D Em D C B', 'Am Am Em Em C D B B', 'C D Em Em C D G B', 'Em Em F F Em Em D B'][i]
    s = Section(f'champion{i}', 126, 4, 8, P, wet=1.2, hall='stadium')
    s.put('bed', s.pad('vcT', 52, 2, .5, 3), -28, -7); s.put('bed', s.sub(28, .4, 380, '9.78.79.78.7', 3), -27, -20)
    s.put('pulse', s.ost('vcS', 40, '0.01.00.01.2', 3, .75, 4, -.2, accent=3), -22, -8); s.put('pulse', s.ost('vlaS', 52, '0.12.10.12.1', 3, .65, 3, .3, accent=3), -25, -8)
    s.put('pulse', s.perc([{'taiko': '9.68.69.68.6', 'march': '4.45.44.45.4'}, {'timpD': '9.....7.....', 'taiko': '9.68.69.68.6', 'snare': '3.35.33.35.r'}, {'taiko': '9..7..9..7.7', 'frame': '5.55.55.55.5'}, {'taiko': '9.68.69.6888', 'tamb': '...5.....5..'}, {'gran': '9.....8.....', 'stick': '5.45.45.45.4', 'anvil': '...6.....6..'}][i], 3), -20, -9)
    F = 'E4:1.33 E4:.33 G4:.34 B4:2 | A4:.67 G4:.33 F#4:1 E4:2 | G4:1.33 G4:.33 A4:.34 C5:2 | A4:.67 B4:.33 A4:1 F#4:2 | E4:1.33 E4:.33 G4:.34 B4:2 | E5:.67 D5:.33 B4:1 G4:2 | C5:1.33 B4:.33 A4:.34 G4:2 | F#4:2 D#4:2'
    if i in (0, 1): s.put('lead', s.tune(['tpt', 'horn'][i], F, 0, .9, 4, [0, 0][i], vib=.02, over=.02), -22, -4)
    if i == 1: s.put('lead', s.tune('vln', F, 0, .8, 4, 12), -26, -4)
    if i == 2: s.put('lead', s.tune('fiddle', 'A4:.67 B4:.33 C5:1 E5:2 | D5:.67 C5:.33 B4:1 A4:2 | B4:.67 C5:.33 B4:1 G4:2 | E4:4 | C5:.67 D5:.33 E5:1 G5:2 | F#5:.67 E5:.33 D5:1 A4:2 | B4:2 D#5:2 | F#5:4', 0, .85, 2, 0, glide=.03), -23, -5)
    if i == 3: s.put('lead', s.choir(64, 4, .9, 'a', 'f', 9, env=((0, 1), (1, .85))), -25, -3); s.put('lead', s.sing('C3:4 D3:4 E3:3 F#3:1 E3:4 C3:4 D3:4 G3:4 F#3:4', .85, 'a', 'm', 10, fifth=True), -25, -4)
    if i == 4: s.put('lead', s.bari('E2:.67 E2:.33 E2:.67 G2:.33 E2:.67 D2:.33 E2:1 | E2:.67 E2:.33 G2:.67 A2:.33 B2:1 G2:1 | F2:.67 F2:.33 F2:.67 A2:.33 F2:2 | F2:.67 A2:.33 C3:1 A2:2 | E2:.67 E2:.33 E2:.67 G2:.33 E2:.67 D2:.33 E2:1 | E2:.67 G2:.33 B2:1 G2:2 | D2:.67 D2:.33 F#2:1 A2:2 | B1:4', 0, .85, 0, 3.6), -22, -10)
    s.put('power', s.pad('horn', 59, 3, .85, 4), -24, -6); s.put('power', s.pad('tbn', 52, 3, .85, 4, env=((0, 1), (.3, .6), (1, .85))), -24, -7); s.put('power', s.bass('tuba', 28, .85, ((0, 1.67), (1.67, .33), (2, 2)), 3), -24, -10); s.put('power', s.braam(0, 28, 2.5), -20, -6); s.put('power', s.riser(6, 8), -29, -6)
    return s

# ---------------------------------------------------------------- the Herald, G minor waltz, theatrical, 156
def herald(i):
    P = ['Gm Gm D D Cm Cm D Gm', 'Eb Bb Cm D Eb F D D', 'Gm F Eb D Gm F D Gm', 'Cm Gm D Gm Cm Eb D D', 'Gm Gm Ab Ab Gm Gm D D'][i]
    s = Section(f'herald{i}', 156, 3, 16, P, wet=.8, hall='gym')
    s.put('bed', s.pad('portative', 58, 3, .4, 1), -30, -8); s.put('bed', s.gurdy(43, .5, '7...4.4.....'), -32, -10)
    s.put('pulse', s.bass('cbP', 31, .8, ((0, 1),), 1, looped=False), -25, -12); s.put('pulse', s.ost('citharaN', 62, '.12', 1, .7, 1), -25, -8); s.put('pulse', s.ost('vlaS', 55, '..1.2.', 2, .55, 3, .3), -27, -8)
    s.put('pulse', s.perc([{'gran': '7.....', 'tamb': '..4.4.'}, {'frame': '7..34.', 'dark': '..3.33'}, {'taiko': '8...6.', 'snare': '..4.r.'}, {'gran': '8.....8.....', 'frameS': '..4.44..4444'}, {'taiko': '9...7.9..77.', 'anvil': '......6.....'}][i], 2), -22, -10)
    W = 'G4:1 A4:.5 Bb4:.5 D5:1 | C5:.5 Bb4:.5 A4:1 G4:1 | F#4:1 A4:1 C5:1 | Bb4:.5 A4:.5 F#4:1 D4:1 | Eb4:1 G4:1 C5:1 | D5:.5 C5:.5 Bb4:1 C5:1 | A4:1 F#4:1 A4:1 | G4:3'; W2 = 'Bb4:2 G4:1 | F4:2 D4:1 | Eb4:1 G4:1 C5:1 | D5:2 C5:1 | Bb4:2 G4:1 | A4:1 C5:1 F5:1 | D5:3 | F#4:3'
    if i == 0: s.put('lead', s.tune('recorderT', W + ' | ' + W, 0, .7, 1, 12, vib=.05, over=.01), -26, -5)
    if i == 1: s.put('lead', s.tune('fiddle', W2 + ' | ' + W2, 0, .7, 1, 0, glide=.05), -25, -5); s.put('lead', s.tune('bsn', W2 + ' | ' + W2, 0, .7, 1, -12), -28, -7)
    if i == 2: s.put('lead', s.tune('tpt', W + ' | ' + W, 0, .85, 3, 0, over=.0), -23, -5); s.put('lead', s.tune('vln', W + ' | ' + W, 0, .8, 4, 12), -26, -5)
    if i == 3: s.put('lead', s.choir(62, 4, .8, 'a', 'f', 9, hold=1), -26, -3); s.put('lead', s.tune('horn', 'C4:3 G4:3 F#4:3 G4:3 Eb4:3 G4:3 A4:3 F#4:3 ' * 2, 0, .85, 5), -24, -5)
    if i == 4: s.put('lead', s.bari(('G2:1 G2:.5 Bb2:.5 G2:1 | D3:1 C3:1 Bb2:1 | Ab2:1 Ab2:.5 C3:.5 Ab2:1 | Eb3:1 C3:1 Ab2:1 | G2:1 G2:.5 Bb2:.5 G2:1 | D3:1 Bb2:1 G2:1 | D2:1 F#2:1 A2:1 | C3:1 A2:1 F#2:1 ') * 2, 0, .8, 0, 3), -23, -10)
    s.put('power', s.pad('tbn', 50, 3, .8, 4, env=((0, 1), (.5, .5), (1, .6))), -25, -7); s.put('power', s.bass('tuba', 31, .8, ((0, 1),), 3), -24, -9); s.put('power', s.pad('horn', 58, 3, .75, 4, hold=2), -26, -6)
    if i in (2, 4): s.put('power', s.braam(0, 31, 2.2), -20, -6); s.put('power', s.braam(8, 31, 2.2), -22, -6)
    return s

# ---------------------------------------------------------------- the Archivist, C minor, organ and choir, 72 with double-time engine
def archivist(i):
    P = ['Cm Cm Ab Ab Fm Fm G G', 'Cm Bb Ab G Cm Bb Ab G', 'Fm Cm Db Ab Fm Cm G G', 'Ab Bb Cm Cm Ab Bb G G', 'Cm Db Cm Bb Cm Db G Cm'][i]
    s = Section(f'archivist{i}', 72, 4, 8, P, wet=1.3, hall='cathedral')
    s.put('bed', s.pad('organ', 55, 4, .7, 1), -26, -6); s.put('bed', s.bass('organP', 24, .8, players=1), -27, -8); s.put('bed', s.pad('vcT', 48, 2, .4, 3), -31, -6)
    s.put('pulse', s.ost('vcS', 36, '0.0010010.0020010.0010012.1.2010'[:32], 8, .65, 3, -.2, accent=8), -25, -8); s.put('pulse', s.ost('citharaN', 60, '0^012', 2, .5, 1, .3), -30, -5)
    s.put('pulse', s.perc([{'gran': '7.......5.......'}, {'taiko': '8..5..6.8..5..66', 'frameM': '4.334.33'}, {'taiko': '8.....7.8.......', 'frame': '..4.4..4..4.4.44'}, {'taiko': '9..6..8.9..6.888', 'anvil': '........5.......'}, {'taiko': '9.7.8..79.7.8.77', 'stick': '4.44'}][i]), -23, -7)
    A = 'C4:3 D4:1 | Eb4:4 | C4:2 Ab3:2 | Eb4:4 | F4:3 Eb4:1 | C4:4 | B3:2 D4:2 | G4:4'
    if i == 0: s.put('lead', s.sing(A, .6, 'oaeu', 'm', 10, tr=-12, fifth=False), -25, -1); s.put('lead', s.bells('C5:16 G4:16'), -31, -2)
    if i == 1: s.put('lead', s.tune('organ', 'C5:.5 D5:.5 Eb5:.5 G5:.5 ' * 2 + 'Bb4:.5 D5:.5 F5:.5 D5:.5 ' * 2 + 'Ab4:.5 C5:.5 Eb5:.5 C5:.5 ' * 2 + 'G4:.5 B4:.5 D5:.5 B4:.5 ' * 2 + 'Eb5:.5 D5:.5 C5:.5 G4:.5 ' * 2 + 'F5:.5 D5:.5 Bb4:.5 F4:.5 ' * 2 + 'Eb5:.5 C5:.5 Ab4:.5 Eb4:.5 ' * 2 + 'D5:.5 B4:.5 G4:.5 D4:.5 ' * 2, 0, .8, vib=0, over=0), -25, -4)
    if i == 2: s.put('lead', s.choir(68, 4, .75, 'a', 'f', 10, hold=1), -25, -1); s.put('lead', s.sing('F3:4 G3:4 Ab3:4 Eb3:4 F3:4 G3:4 G3:4 B3:4', .7, 'o', 'm', 10), -26, -2)
    if i == 3: s.put('lead', s.sing('Ab3:2 C4:2 Bb3:2 D4:2 C4:3 D4:1 Eb4:4 Ab3:2 C4:2 Bb3:2 F4:2 D4:4 B3:4', .85, 'ae', 'm', 12, fifth=False), -24, -2); s.put('lead', s.tune('horn', 'Ab3:4 Bb3:4 C4:8 Ab3:4 Bb3:4 G3:8', 0, .8, 5, 12), -25, -4)
    if i == 4: s.put('lead', s.tune('vln', 'C5:1 Eb5:1 G5:2 | Ab5:2 F5:2 | G5:1 Eb5:1 C5:2 | D5:2 Bb4:2 | Eb5:1 G5:1 C6:2 | Db6:2 Ab5:2 | G5:2 B5:2 | C6:4', 0, .85, 6), -24, -3); s.put('lead', s.bells('C5:8 C5:8 C5:8 G4:8'), -31, -2)
    s.put('power', s.pad('tbn', 48, 3, .8, 4), -24, -5); s.put('power', s.pad('horn', 58, 3, .8, 4), -25, -4); s.put('power', s.bass('wartuba', 24 + 12, .8, players=2), -26, -8)
    if i in (1, 3, 4): s.put('power', s.braam(0, 24, 4), -20, -4)
    return s

# ---------------------------------------------------------------- the King, D minor, 120
def king(i):
    P = [KINGP, 'Dm Dm Eb Eb Dm Dm C A', 'Bb Bb F F Gm Gm A A', KINGP, 'Dm F C Gm Bb F A A', 'Dm Dm Dm Dm Bb Bb A A'][i]
    s = Section(f'king{i}', 120, 4, 8 if i < 5 else 8, P, wet=1.1, hall='cathedral')
    s.put('bed', s.pad('organ', 53, 3, .7, 1, hold=2), -28, -7); s.put('bed', s.sub(26, .5, 380, '9.7.8.7.', 2), -26, -20); s.put('bed', s.gurdy(50, .6, '8..5..7.'), -31, -10)
    s.put('pulse', s.ost('vcS', 38, OST[i % 4], 4, .75, 4, -.3), -23, -9); s.put('pulse', s.ost('vlnS', 62, OST[(i + 2) % 4], 4, .6, 3, .3), -27, -7)
    s.put('pulse', s.perc([{'taiko': '9.....7.8.......', 'gran': '9...............', 'frame': '..4.4.4...4.4.44'}, {'taiko': '9..6..8.9..6.88.', 'anvil': '....7.......7...'}, {'taiko': '9...8...9...8.88', 'snare': '3.3.r.3.3.3.r.33'}, {'taiko': '9.79..799.79.799', 'timpD': '9...............'}, {'taiko': '9..7..8.', 'stick': '5.445.44', 'tamb': '....6.......6...'}, {'gran': '9.......7.......'}][i]), -20, -7)
    if i in (0, 3): s.put('lead', s.tune('horn', KING, 0, .9, 6, 12), -22, -4); s.put('lead', s.sing(KING, .85, 'oa', 'm', 12, fifth=(i == 3)), -24, -3)
    if i == 1: s.put('lead', s.bari('D2:.5 D2:.25 D2:.25 F2:.5 D2:.5 A2:.5 G2:.5 F2:1 | D2:.5 D2:.25 D2:.25 F2:.5 D2:.5 C2:1 D2:1 | Eb2:.5 Eb2:.25 Eb2:.25 G2:.5 Eb2:.5 Bb2:.5 Ab2:.5 G2:1 | Eb2:2 G2:2 | D2:.5 D2:.25 D2:.25 F2:.5 D2:.5 A2:.5 G2:.5 F2:1 | D2:.5 D2:.25 D2:.25 F2:.5 D2:.5 C3:1 A2:1 | C2:1 E2:1 G2:2 | A2:2 E2:2', 0, .9, 0, 4), -22, -12)
    if i == 2: s.put('lead', s.choir(65, 4, .9, 'a', 'f', 10), -24, -2); s.put('lead', s.tune('tpt', 'D5:3 F5:1 | D5:4 | C5:3 A4:1 | C5:4 | Bb4:3 D5:1 | G5:4 | E5:3 C#5:1 | A4:4', 0, .9, 4), -24, -5)
    if i == 4: s.put('lead', s.slide(H1 + ' | ' + H2, 0, .8, 0), -23, -4); s.put('lead', s.tune('vln', H1 + ' | ' + H2, 0, .8, 6, 12), -26, -4)
    if i == 5: s.put('lead', s.sing('D3:4 A3:4 G3:3 F3:1 D3:4 D3:4 Bb3:4 A3:8', .5, 'u', 'm', 12), -27, 0); s.put('lead', s.bells('D4:16 D4:16'), -30, -2)
    b = i != 5
    s.put('power', s.pad('tbn', 50, 3, .9 if b else .4, 4, hold=2), -23 if b else -30, -6); s.put('power', s.pad('horn', 57, 3, .9 if b else .4, 4, hold=2), -24 if b else -31, -5); s.put('power', s.bass('tuba', 26, .9 if b else .5, ((0, 2), (2, 2)), 3), -24 if b else -30, -9)
    if b: s.put('power', s.braam(0, 26, 3), -19, -5); s.put('power', s.braam(4, 26 + 0, 2.5), -21, -5); s.put('power', s.one('clash', 0, 0, .8), -29, -4)
    s.put('power', s.riser(6, 8), -28, -5); return s

# ---------------------------------------------------------------- the Four Captains: one section per contingent, one shared tempo and key so any survivor can take over
CAP = 'D4:1.5 F4:.5 G4:1 A4:1 | Bb4:1.5 A4:.5 F4:2 | G4:1.5 F4:.5 Eb4:1 F4:1 | D4:4 | F4:1.5 G4:.5 A4:1 C5:1 | D5:1.5 C5:.5 A4:2 | Bb4:1 A4:1 G4:1 Eb4:1 | D4:4'
def captains(i):
    s = Section(f'captains{i}', 116, 4, 8, 'Dm Bb Eb Dm F Dm Eb Dm', wet=1.0, hall='open' if i == 2 else 'hall')
    s.put('bed', s.sub(26, .5, 340, '9.6.7.6.', 2), -27, -18); s.put('bed', s.pad('vcT', 50, 2, .5, 3, hold=2), -30, -6)
    if i == 0:  # pilgrims: skins, clappers, a litany in fifths
        s.put('pulse', s.perc({'frame': '8..5.6..8.5.6.55', 'frameS': '..4...4...4...4.', 'clap': '....6.......6..6', 'gran': '8.......6.......'}), -20, -8); s.put('pulse', s.ost('vlaS', 50, '0.01', 2, .6, 3), -27, -8)
        s.put('lead', s.sing(CAP, .8, 'oaei', 'm', 12, tr=-12, fifth=True), -22, -3); s.put('lead', s.tune('recorder', CAP, 0, .7, 2, 0, vib=.05), -29, -5)
    if i == 1:  # the Red Boar: rope snares and two bare trumpets
        s.put('pulse', s.perc({'snare': '8.436.4r8.436.rr', 'march': '..4...4...4...4.', 'gran': '9.....6.9...6...'}), -20, -10); s.put('pulse', s.ost('cbS', 38, '0.000.01', 4, .8, 3), -23, -12)
        s.put('lead', s.tune('tpt', CAP, 0, .9, 3, 0, vib=.0, over=.0, legato=False), -22, -6); s.put('lead', s.tune('tbn', CAP, 0, .85, 3, -12, vib=.0), -25, -7)
    if i == 2:  # Saint Orsola: kettledrums at the gallop, hunting horns
        s.put('pulse', s.perc({'timpD': '9.678.679.678.66', 'taiko': '9...6...9...6.7.', 'tamb': '4.4.4.4.'}), -20, -8); s.put('pulse', s.ost('vlnS', 62, '0.120.12', 4, .65, 4, .3), -25, -7)
        s.put('lead', s.tune('horn', 'D4:.5 A4:.25 D5:.25 F5:1 D5:1 A4:1 | Bb4:1 F4:1 D4:2 | Eb4:.5 Bb4:.25 Eb5:.25 G5:1 Eb5:2 | D5:1 A4:1 D4:2 | F4:.5 C5:.25 F5:.25 A5:1 F5:1 C5:1 | D5:1 A4:1 F4:2 | Eb5:1 Bb4:1 G4:1 Eb4:1 | D4:4', 0, .95, 5, 0), -21, -4)
    if i == 3:  # the Guild: iron, wood, and a reed pipe over a work song
        s.put('pulse', s.perc({'anvil': '8.......7.....5.', 'brake': '..5.6...5.5.6.55', 'tom': '9..6..8.9..6..77', 'stick': '4.4.4.4.4.4.4.44'}), -20, -10); s.put('pulse', s.bass('cbP', 38, .85, ((0, 1), (1.5, .5), (2, 1), (3.5, .5)), 2, looped=False), -23, -12)
        s.put('lead', s.tune('ob', CAP, 0, .9, 2, 12, vib=.18), -24, -6); s.put('lead', s.sing('D3:3 D3:1 F3:3 F3:1 G3:3 G3:1 D3:4 F3:3 F3:1 A3:3 A3:1 G3:3 Eb3:1 D3:4', .85, 'oa', 'm', 9), -25, -5)
    if i == 4:  # the Lantern Brothers: everything stops but a bell, a breath and one low string
        s.put('pulse', s.perc({'giant': '6...............5...............'}), -27, -3); s.put('lead', s.bells('D4:12 Eb4:4 D4:16'), -27, -2); s.put('lead', s.tune('arco', CAP, 0, .5, 1, -24, vib=.05, glide=.06), -28, -4); s.put('lead', s.choir(50, 2, .3, 'u', 'm', 7), -31, -1)
        s.put('power', s.pad('arco', 38, 2, .6, 4), -28, -4); s.put('power', s.riser(6, 8), -33, -4); return s
    s.put('power', s.pad('tbn', 50, 3, .85, 4, env=((0, 1), (.25, .55), (1, .8))), -24, -6); s.put('power', s.pad('horn', 57, 3, .8, 4, hold=2), -25, -5); s.put('power', s.bass('tuba', 26, .85, ((0, 1.5), (2, 2)), 3), -24, -9); s.put('power', s.braam(0, 26, 2.6), -20, -6); s.put('power', s.one('clash', 0, 0, .7), -30, -5)
    return s

# ---------------------------------------------------------------- night stadium, E minor pentatonic, 108, drumline
def stadium(i):
    P = ['Em Em Em Em G G A A', 'Em G A Em Em G D A', 'C D Em Em C D A A', 'Em Em D D C C A A', 'Em'][i]
    s = Section(f'stadium{i}', 108, 4, 8, P, wet=1.2, hall='stadium')
    s.put('bed', s.sub(28, .7, 420, '9.6.7.6.', 2), -27, -16); s.put('bed', s.pad('vlaT', 64, 2, .4, 3, hold=2), -32, -4)
    s.put('pulse', s.perc([{'kick': '9.......9.......', 'clap': '....8.......8...', 'march': '4.446.444.446.4r'}, {'kick': '9..5..7.9.......', 'clap': '....8.......8...', 'march': '4r446.444r446.46', 'tom2': '..........6.6.7.'}, {'taiko': '9.......9.......', 'march': '6.4r6.4r6.446.rr', 'cym': '4...4...4...4...'}, {'taiko': '9..7..8.9..7..88', 'snare': '..4.r.4...4.r.44', 'clap': '....8.......8...'}, {'march': '6r4464r46r446464', 'tom2': '7.....6.7..6..6.', 'kick': '9.......9.......'}][i]), -21, -8)
    s.put('pulse', s.ost('horsepulse', 40, '0.0.1..00.0.2.1.', 4, .65, 1), -27, -10)
    if i in (0, 3): s.put('lead', s.bari('E2:1 G2:.5 A2:.5 B2:1 A2:.5 G2:.5 | E2:1.5 D2:.5 E2:2 | E2:1 G2:.5 A2:.5 D3:1 B2:1 | E2:4 | G2:1 B2:.5 D3:.5 B2:1 G2:1 | G2:2 A2:2 | A2:1 C#3:.5 E3:.5 C#3:1 A2:1 | A2:4' if i == 0 else 'E2:1.5 E2:.5 G2:1 A2:1 | B2:2 G2:2 | D2:1.5 D2:.5 F#2:1 A2:1 | D3:2 A2:2 | C2:1.5 C2:.5 E2:1 G2:1 | C3:2 G2:2 | A2:1.5 A2:.5 C#3:1 E3:1 | A2:4', 0, .8, 0, 3, .25), -22, -8)
    if i == 1: s.put('lead', s.slide('B4:1.5 D5:.5 E5:2 | D5:1 B4:1 G4:2 | A4:1.5 B4:.5 C#5:1 E5:1 | B4:4 | B4:1.5 D5:.5 E5:1 G5:1 | F#5:1 E5:1 D5:2 | A4:1.5 B4:.5 A4:1 F#4:1 | E4:4', 0, .75), -23, -3)
    if i == 2: s.put('lead', s.tune('horn', 'G4:3 E4:1 F#4:3 A4:1 B4:4 E4:4 G4:3 C5:1 A4:3 D5:1 C#5:4 E5:4', 0, .85, 6, 0), -23, -3); s.put('lead', s.choir(64, 3, .8, 'o', 'm', 10), -26, -2)
    s.put('power', s.pad('tbn', 52, 3, .8, 4, hold=2), -25, -5); s.put('power', s.pad('horn', 59, 3, .8, 4, hold=2), -26, -4); s.put('power', s.bass('tuba', 28, .8, ((0, 2), (2.5, .5), (3, 1)), 3), -25, -8)
    if i in (2, 3): s.put('power', s.braam(0, 28, 2.6), -20, -4)
    return s

# ---------------------------------------------------------------- the library, F lydian / A aeolian, 54, candlelight
def library(i):
    """Somebody who must not be heard. One string that trembles, and then nothing, for longer than is comfortable. No voices, no chords, no pulse."""
    P = ['Am Am Fmaj7 Fmaj7 Dm Dm Em Em', 'Dm Am/C Bb F/A Gm Dm/F E E', 'Am Em/G F C/E Dm Am/C Esus E', 'F F Em Em Dm Dm Am Am', 'Am'][i]
    s = Section(f'library{i}', 54, 4, 8, P, wet=1.7, hall='cathedral')
    s.put('bed', s.sub(33, .3, 110), -46, -25, swell=[[(0, -30), (.2, 0), (.45, -30), (1, -30)], [(0, -30), (.5, -30), (.75, 0), (1, -24)], [(0, 0), (.25, -30), (1, -30)], [(0, -30), (.3, -4), (.5, -30), (.8, -30), (1, -6)], [(0, -30), (.6, -8), (1, -30)]][i])
    s.put('lead', s.alone(*[('celloSolo', '-:3 E4:5 -:11 F4:4 (E4):3 -:6'), ('fiddle', '-:9 A4:6 -:8 Bb4:5 -:4'), ('celloSolo', '-:1 A3:7 -:12 C4:3 B3:6 -:3'), ('fiddle', '-:5 E5:4 -:13 D5:6 -:4'), ('celloSolo', '-:12 E4:9 -:11')][i], .3, .65, [-.35, .4, -.2, .25, 0][i]), -40, 1)
    # A second one, a half tone beside it, for one breath.
    s.put('lead', s.alone(*[('fiddle', '-:21 F5:3 -:8'), ('celloSolo', '-:24 A3:4 -:4'), ('fiddle', '-:22 C5:3 -:7'), ('celloSolo', '-:20 Eb4:3 -:9'), ('fiddle', '-:17 F5:3 -:12')][i], .22, .8, [.45, -.4, .3, -.45, .4][i]), -45, 2)
    s.put('pulse', s.tune('cithara', ['A2:16 -:12 E3:4', '-:18 D3:14', '-:9 A2:14 -:9', 'F2:20 -:4 E2:8', '-:6 A2:26'][i], 0, .3, vib=0, att=.002, rel=2.5, looped=False), -45, 0)
    s.put('power', s.pad('cb', 33, 1, .25, 1, only=[(6, 7), (3,), (7,), (2, 7), (5,)][i], env=((0, .1), (.7, 1), (1, .2))), -38, -4)
    return s

# ---------------------------------------------------------------- still water: fog, no pulse, whole-tone drift, 50
def water(i):
    P = ['Dsus2 Dsus2 Bbmaj7 Bbmaj7 Gm7 Gm7 Dsus2 Dsus2', 'Ebmaj7 Ebmaj7 Dsus2 Dsus2 Cm7 Cm7 Asus Asus', 'Gm7 Gm7 Bbmaj7 Bbmaj7 Fadd9 Fadd9 Dsus Dsus'][i]
    s = Section(f'water{i}', 50, 4, 8, P, wet=2.0, hall='cathedral')
    s.put('bed', s.pad('vlnT' if i == 1 else 'vln', 69, 2, .12, 4, hold=2), -42, 0, swell=ARC); s.put('bed', s.pad('vla', 57, 3, .15, 3, hold=2), -41, -2); s.put('bed', s.sub(26, .8, 120), -40, -20)
    s.put('pulse', s.perc({'gong': '2...............' + '.' * 48, 'gran': '........2.......' + '.' * 16}, 4, .02), -43, 0)
    if i == 0: s.put('lead', s.choir(69, 2, .15, 'u', 'f', 8, hold=2), -41, 2)
    if i == 1: s.put('lead', s.slide('-:4 G4:6 (F4):2 -:4 E4:4 -:4 Eb5:4 D5:8', 0, .3), -39, 0)
    if i == 2: s.put('lead', s.tune('psaltery', 'D5:8 F5:8 A5:6 G5:2 A5:8', 0, .3, vib=0, att=.6, rel=2), -44, 0); s.put('lead', s.tune('ob', '-:8 D5:3 C5:1 A4:4 -:4 G4:4 A4:8', 0, .3, vib=.08, att=.15, rel=.8), -41, 0)
    s.put('power', s.pad('tbn', 41, 2, .2, 4, hold=2), -36, -4, swell=UP); s.put('power', s.pad('arco', 33, 1, .5, 3, hold=2), -35, -6, swell=UP); return s

# ---------------------------------------------------------------- the long drive, G dorian, 152, train beat
def chase(i):
    P = ['Gm Gm Gm F Gm Gm Bb C', 'Gm Bb F C Gm Bb F C', 'Eb Eb F F Gm Gm C C', 'Gm Gm C C Eb F Gm Gm', 'Cm Cm Gm Gm F F D D'][i]
    s = Section(f'chase{i}', 152, 4, 8 if i != 1 else 16, P, wet=.6)
    s.put('bed', s.pad('vcT', 55, 2, .5, 3), -29, -8); s.put('bed', s.sub(31, .3, 350), -30, -20)
    s.put('pulse', s.perc([{'kick': '9...8...', 'snareT': '3.363.36'}, {'kick': '9...8...', 'snareT': '3.363.363.363636', 'tamb': '..4...4.'}, {'taiko': '9.......8.....7.', 'snareT': '3.363.36'}, {'kick': '9..69...9..69.6.', 'snare': '3.363.363.36r.36'}, {'taiko': '9..8..8.', 'snareT': '4.464.46'}][i], human=.005), -21, -14)
    s.put('pulse', s.bass('cbP', 31, .8, ((0, 1), (1, 1, 7, .8), (2, 1), (3, 1, 7, .85)), 1, looped=False), -23, -16); s.put('pulse', s.ost('vcS', 43, '0.01', 4, .6, 3), -26, -10)
    s.put('pulse', s.ost('reso', 55, '01210121', 4, .55, 1, .35), -28, -12)
    if i in (0, 3): s.put('lead', s.bari('G2:.5 G2:.5 Bb2:1 C3:1 D3:1 | C3:.5 Bb2:.5 G2:3 | G2:.5 G2:.5 Bb2:1 D3:1 F3:1 | C3:2 A2:2 | G2:.5 G2:.5 Bb2:1 C3:1 D3:1 | F3:.5 D3:.5 Bb2:3 | Bb2:1 D3:1 F3:2 | E3:2 C3:2', 0, .8, 0, 2.6, .2), -22, -9) if i == 0 else s.put('lead', s.tune('horn', 'G4:3 Bb4:1 | D5:4 | E5:3 D5:1 | C5:4 | Bb4:2 G4:2 | A4:2 C5:2 | D5:4 | G4:4', 0, .85, 5), -24, -6)
    if i == 1: s.put('lead', s.tune('fiddle', 'G4:.5 A4:.5 Bb4:.5 C5:.5 D5:1 G5:1 | F5:.5 D5:.5 C5:.5 Bb4:.5 F4:2 | A4:.5 C5:.5 F5:.5 C5:.5 A4:1 F4:1 | G4:.5 E4:.5 G4:.5 C5:.5 E5:2 | G5:.5 F5:.5 D5:.5 F5:.5 G5:1 D5:1 | Bb4:.5 D5:.5 F5:.5 D5:.5 Bb4:2 | C5:.5 A4:.5 F4:.5 A4:.5 C5:1 F5:1 | E5:1 C5:1 G4:2 | ' * 2, 0, .85, 2, 0, glide=.02, over=.01), -23, -8)
    if i in (2, 4): s.put('lead', s.slide('G4:3 Bb4:1 | Eb5:4 | A4:3 C5:1 | F5:4 | D5:3 C5:1 | Bb4:2 G4:2 | C5:2 E5:2 | G5:4' if i == 2 else 'Eb5:2 D5:1 C5:1 | G4:4 | D5:2 C5:1 Bb4:1 | G4:4 | A4:2 C5:2 | F5:4 | D5:2 F#4:2 | A4:4', 0, .8), -23, -6)
    s.put('power', s.pad('horn', 58, 3, .8, 4, hold=2), -25, -7); s.put('power', s.pad('tbn', 50, 3, .8, 3, hold=2), -26, -8); s.put('power', s.bass('tuba', 31, .8, ((0, 2), (2, 2)), 2), -25, -11)
    if i in (2, 4): s.put('power', s.braam(0, 31, 2), -20, -8)
    return s

# ---------------------------------------------------------------- main theme and finale
def theme(i):
    P = ['Dm Dm C C Bb Bb Asus A', 'Dm C Bb F Gm Dm Asus Dm', HOSTP, 'Dm F C G Bb F A Dm'][i]
    s = Section(f'theme{i}', 72, 4, 8, P, wet=1.4)
    s.put('bed', s.pad('vc', 48, 2, .35, 4, hold=2), -31, -6); s.put('bed', s.pad('vla', 58, 2, .3, 4, hold=2), -32, -5); s.put('bed', s.sub(26, .4, 160), -34, -22)
    s.put('pulse', s.perc([{'gran': '5..3............'}, {'frame': '5.....3.4.......'}, {'taiko': '6.....4.5.......', 'frame': '..2...2...2...22'}, {'taiko': '8..5..6.8..5..66', 'frame': '..3...3...3...33'}][i]), [-34, -31, -27, -24][i], -5)
    if i < 2: s.put('lead', s.slide(H1 + ' | ' + H2 if i else 'A4:3 (C5):1 D5:4 -:4 C5:2 A4:2 G4:6 F4:2 E4:8', 0, .5), -28, -2)
    if i == 1: s.put('lead', s.tune('celloSolo', 'D3:4 E3:4 F3:3 G3:1 A3:4 Bb3:3 A3:1 F3:4 E3:4 D3:4', 0, .4, vib=.15), -31, -4)
    if i == 2: s.put('lead', s.sing(HOST, .55, 'oa', 'm', 12, fifth=True), -27, -1); s.put('lead', s.tune('tbn', HOST, 0, .5, 4), -30, -4)
    if i == 3: s.put('lead', s.tune('vln', H1 + ' | ' + H2, 0, .85, 6, 0), -23, -4); s.put('lead', s.tune('fiddle', H1 + ' | ' + H2, 0, .8, 1, 0, glide=.06), -26, -4); s.put('lead', s.choir(64, 4, .75, 'a', 'f', 10), -26, -2)
    g = [-8, -5, -2, 0][i]
    s.put('power', s.pad('horn', 57, 3, [.35, .45, .6, .85][i], 5, hold=2), -24 + g, -5); s.put('power', s.pad('tbn', 50, 3, [.3, .4, .6, .85][i], 4, hold=2), -25 + g, -6); s.put('power', s.bass('tuba', 26, .7, players=3), -26 + g, -8)
    if i == 3: s.put('power', s.braam(0, 26, 4), -20, -5); s.put('power', s.one('clash', 0, 0, .7), -28, -4)
    return s

def finale(i):
    P = ['D D G D Bm G A A', 'D A/C# Bm G D/F# G A D', 'Bm G D A G D/F# Em A', KINGP, 'Bb C Dm Dm Bb C D D', 'D A/C# Bm G D/F# G A D', 'G D G D G A D D'][i]
    s = Section(f'finale{i}', [76, 80, 84, 88, 88, 84, 72][i], 4, 8, P, wet=1.4, hall='cathedral' if i in (3, 4) else 'hall'); q = i in (0, 6)
    s.put('bed', s.pad('vc', 50, 2, .35 if q else .6, 4, hold=2), -31 if q else -26, -6); s.put('bed', s.pad('vla', 60, 3, .3 if q else .6, 4, hold=2), -31 if q else -26, -5)
    if i in (3, 4, 5): s.put('bed', s.pad('organ', 55, 4, .7, 1, hold=2), -28, -6)
    if not q: s.put('pulse', s.perc([{}, {'frame': '5..3..4.5..3..44'}, {'taiko': '7..5..6.7..5..66', 'frame': '..3...3.'}, {'taiko': '9.....7.8..6..77', 'gran': '9...............'}, {'taiko': '9..7..8.9..7.888', 'snare': '3.3.r.3.3.3.r.33'}, {'taiko': '9..6..7.8..6..77', 'tamb': '....4.......4...', 'cym': '4...............'}][i]), [-30, -27, -24, -21, -21, -21][i], -6); s.put('pulse', s.ost('vcS', 38, '0010' if i in (3, 4) else '0121', 2 if i < 3 else 4, .6, 4), -26, -7)
    else: s.put('pulse', s.ost('cithara', 62, '0.1.2.1.', 4, .4, 1), -35, -3)
    F1 = H1M + ' | ' + H2M
    if i == 0: s.put('lead', s.slide(F1, 0, .45), -28, -2)
    if i == 1: s.put('lead', s.tune('fiddle', F1, 0, .65, 1, 0, glide=.06, vib=.17), -26, -4); s.put('lead', s.tune('horn', 'D4:4 C#4:4 B3:4 B3:4 A3:4 B3:4 C#4:4 D4:4', 0, .5, 4), -30, -4)
    if i == 2: s.put('lead', s.tune('vln', 'F#5:3 E5:1 | D5:4 | A5:3 F#5:1 | E5:4 | B5:3 A5:1 | F#5:4 | G5:2 E5:2 | A5:4', 0, .75, 6), -24, -4); s.put('lead', s.choir(62, 4, .6, 'a', 'f', 10), -28, -2)
    if i == 3: s.put('lead', s.tune('horn', KING, 0, .9, 6, 12), -23, -3); s.put('lead', s.sing(KING, .85, 'oa', 'm', 12, fifth=True), -24, -2)
    if i == 4: s.put('lead', s.tune('vln', 'D5:3 F5:1 E5:3 G5:1 F5:2 E5:2 D5:4 Bb5:3 A5:1 G5:3 E5:1 F#5:4 A5:4', 0, .9, 6), -23, -3); s.put('lead', s.choir(66, 4, .9, 'a', 'f', 10), -25, -1); s.put('lead', s.tune('tpt', 'D5:4 E5:4 F5:4 A5:4 D5:4 E5:4 F#5:8', 0, .85, 4), -25, -4)
    if i == 5: s.put('lead', s.tune('vln', F1, 0, .9, 6, 12), -24, -3); s.put('lead', s.tune('horn', F1, 0, .9, 6), -23, -3); s.put('lead', s.slide(F1, 0, .8), -26, -3); s.put('lead', s.sing(F1, .8, 'a', 'm', 12, tr=-12), -26, -1)
    if i == 6: s.put('lead', s.slide('B4:3 (A4):1 F#4:4 B4:3 D5:1 A4:4 G4:2 B4:2 A4:2 E4:2 D4:8', 0, .4), -29, -1)
    v = [.35, .5, .65, .9, .95, .95, .3][i]; g = [-9, -5, -3, 0, 0, 0, -10][i]
    s.put('power', s.pad('horn', 57, 3, v, 5, hold=2), -24 + g, -5); s.put('power', s.pad('tbn', 50, 3, v, 4, hold=2), -25 + g, -6); s.put('power', s.bass('tuba', 26, v, players=3), -26 + g, -8)
    if i in (3, 4, 5): s.put('power', s.braam(0, 26, 4), -20, -4); s.put('power', s.one('clash', 0, 0, .8), -27, -4)
    if i in (2, 3, 4): s.put('power', s.riser(6, 8), -28, -4)
    return s

# ---------------------------------------------------------------- transitions: short hits that cover a change of cue
def hits(i):
    k = [26, 26, 31, 28, 24, 26][i]; ch = ['Dm', 'D5', 'Gm', 'Em', 'Cm', 'D'][i]
    s = Section(f'hits{i}', 120, 4, 1 if i != 5 else 2, ch, wet=1.4)
    if i == 1:
        s.put('power', s.perc({'gran': '7...............'}), -26, -2); s.put('power', s.pad('arco', 38, 1, .4, 3), -34, -4); return s
    s.put('power', s.braam(0, k, 2.2 if i != 5 else 3.5), -18, -4); s.put('power', s.one('taiko', 0, 0, 1), -20, -6); s.put('power', s.one('clash', 0, 0, .7), -27, -4)
    if i == 5: s.put('power', s.choir(62, 4, .8, 'a', 'f', 9), -23, -2); s.put('power', s.pad('horn', 62, 3, .85, 5), -22, -4)
    return s

# cue: (builder, sections, loudness of the whole cue in LUFS with all stems open, bars between exits)
CUES = {'dread': (dread, 6, -31), 'approach': (approach, 5, -24), 'combat': (combat, 12, -17), 'seven': (seven, 5, -17), 'defeat': (defeat, 4, -25), 'victory': (victory, 4, -21),
 'quarter': (quarter, 5, -18), 'champion': (champion, 5, -17), 'herald': (herald, 5, -18), 'archivist': (archivist, 5, -18), 'king': (king, 6, -16.5), 'captains': (captains, 5, -17), 'stadium': (stadium, 5, -18), 'library': (library, 5, -36),
 'water': (water, 3, -33), 'chase': (chase, 5, -17.5), 'theme': (theme, 4, -23), 'finale': (finale, 7, -19), 'hits': (hits, 6, -17)}

from music.scenes import SCENES
CUES.update(SCENES)

from music.crossings import CROSSINGS
CUES.update(CROSSINGS)
