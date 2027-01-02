"""Four coats on the rail, in a fight. Concert D minor, 72, 4/4.

Each of the two long cues is five twenty-bar sections. Entries in the other
cues can follow each other in any order. A slash in the score is a breath.
"""
from .hands import hands, AIR
from .players import Desk

# Bass at the start of each bar. A dash leaves the floor to a skin.
ROOTS = {
    'approach': ('DD-A DD-B G-AD','D-B- D-AG A--D','-DDA B-DA GAD-'),
    'combat': (
        'DDDB DDGA DDFG BBQD DDAD',
        'DDAA GGDD BBDD AG-A DD-D',
        'BBD- GADD DDFB GGAG A-AD',
        'DDDD QDGD BBDD FFGA D-AD',
        'GGDA BFG- DDDD AAGB D-AD',
    ),
    'chase': (
        'DDGD DDFC BBDG DDGA DDAD',
        'D-AD GGBB FCDG DAAD G-AD',
        'DDFC DBBG GDDD AGGD DD-D',
        'GGGG DDAA BCFD AAGB G-AD',
        'DDAD GGDD B-AD FCGG A-DD',
    ),
    'captains': ('DDAQ DDGG BAD-', 'DBDD GGAD BA-D', 'DGAD DDBB AA-D'),
    'champion': ('DDGD DDBA DDAD','GGDD BBDD A-AD','DDBA GGDD B-AD'),
    'herald': ('DD-A BGAD DA-D','D-BG D-DA B-AD','D-AD GGDD A-DD'),
    'archivist': ('D--Q D--A B--D','--DA B--D Q-D-', 'D-A- G--B -AD-'),
    'king': ('D-DD QD-A BBAD','D-GD AADD Q-AD','DDDD G-BB AA-D'),
    'stadium': ('DDGB DFGD B-AD','GGBB D-AD GGDD','DDDA BGGD D-AD'),
}
BASS = dict(D=38, A=33, B=34, G=31, F=41, C=36, Q=39)
# Offsets, pitches and lengths. The jump up a fifth and catch a semitone
# higher belong to the friends. The army takes this in double time.
LINES = {
    'rail': '0 D4 1.5 / 1.5 A4 .5 / 2 Bb4 2 / 4 A4 .5 / 4.5 F4 2.5 / 8 E4 1.5 / 9.5 A3 .5 / 10 D4 4',
    'over': '0 D4 1.5 / 1.5 A4 .5 / 2 Bb4 1.7 / 4.5 A4 .7 / 5.25 E4 1.25',
    'press': '0 D4 .65 / .75 A4 .23 / 1 Bb4 1.15 / 2.5 A4 .28 / 3 D4 .64',
    'low': '0 E4 1.5 / 1.5 A3 .4 / 2 D4 2.7',
    'knock': '0 D4 .28 / .75 D4 .24 / 1 Bb3 1.5 / 3.5 A3 .43 / 4 D4 1.18',
    'latch': '0 A3 .65 / .75 Bb3 .24 / 1 A3 2.2 / 4 E4 .34 / 4.5 F4 1.6',
    'edge': '0 D4 .53 / .75 F4 .25 / 1 E4 .7 / 2.5 A3 .46 / 3 Bb3 .7 / 4 A3 1.64',
    'turn': '0 F4 .57 / .75 E4 .23 / 1 D4 .82 / 2.75 C4 .25 / 3 A3 .5 / 4 D4 .55',
    'road': '0 D4 .31 / .75 A3 .21 / 1 C4 .31 / 1.75 D4 .68 / 3 F4 .3 / 3.5 E4 .25 / 4 D4 1.6',
    'skip': '0 G3 .26 / .5 A3 .29 / 1 Bb3 .38 / 2.75 D4 .22 / 3 C4 .32 / 3.75 A3 1.6',
    'name': '0 D4 1.86 / 2.5 A3 .34 / 3 Bb3 2.73',
    'down': '0 F4 1.2 / 1.5 E4 .38 / 2 D4 2.1 / 5 A3 1.53',
    'reins': '0 D4 .36 / .66 A4 .28 / 1 Bb4 .84 / 2.66 A4 .26 / 3 F4 1.6',
    'call': '0 A4 .57 / .67 Bb4 .31 / 1 A4 1.32 / 3.33 F4 .33 / 3.67 E4 .32 / 4 D4 1.42',
    'ink': '0 D4 1.45 / 2 Bb4 1.75 / 4.5 F4 1.76',
    'fall': '0 Eb4 1.65 / 2 D4 2.78',
}
# One identifying sound lives in bed so the director cannot hide it with the lead.
# instrument, octave shift, dB, first call in each section
MARKS = {
    'approach': ('reso',-12,-2,('latch','low','ink')),
    'combat': ('short',-12,-3,('press','knock','turn','edge','skip')),
    'chase': ('elec',-12,1,('road','edge','turn','skip','press')),
    'captains': ('tbnS',-12,1,('knock','press','edge')),
    'champion': ('horn',-12,1,('reins','latch','reins')),
    'herald': ('recorder',0,-3,('call','over','call')),
    'archivist': ('piano',12,-3,('ink','fall','ink')),
    'king': ('tuba',-24,2,('name','fall','name')),
    'stadium': ('pluck',-12,0,('skip','road','turn')),
}
# Solo fragments with space for the field to answer. Time in bars.
SOLOS = {
    'approach': ('2.5 low 8 ink', '1.5 latch 7.5 down', '3 over 9 low'),
    'combat': ('1 over 5.5 low 10 edge 14.5 knock 18 low',
               '2 latch 6.5 turn 11 over 16 edge',
               '1 down 5 skip 9.5 low 14.5 latch 18 press',
               '2 press 4.5 fall 8 knock 13.5 over 17 turn',
               '1 skip 5.5 turn 10 rail 16 down'),
    'chase': ('1 press 4.5 road 9 low 12.5 turn 17 latch',
              '1 low 5 skip 8.5 road 13 over 17 edge',
              '2 down 6.5 latch 10.5 press 15 knock 18 low',
              '2 skip 6 edge 9.5 road 14.5 low 17 turn',
              '1 turn 4.5 press 8.5 latch 12 road 16 over'),
    'captains': ('2 over 7 low','1.5 edge 6.5 latch 10 knock','3 skip 8 low'),
    'champion': ('2 press 5 low 9 reins','1.5 skip 6.5 over','3 down 7.5 press 10 low'),
    'herald': ('2 edge 6 call 9 low','2.5 low 7 latch','2 over 6.5 edge 10 call'),
    'archivist': ('2 latch 8 fall','3 ink 9 low','1.5 low 7.5 down'),
    'king': ('2 over 7.5 fall','2 down 6 name 9 low','2 rail 8 fall'),
    'stadium': ('1.5 road 5 low 9 press','2 over 7.5 skip','2 turn 6 road 9 low'),
}
SINGERS = {
    'approach':('recorder',0,-4), 'combat':('celloSolo',-12,-3), 'chase':('reso',0,0),
    'captains':('reso',0,1), 'champion':('elec',-12,1), 'herald':('reso',-12,1),
    'archivist':('celloSolo',-12,-2), 'king':('celloSolo',-12,1), 'stadium':('horn',-12,0),
}


def phrase(d, bus, at, name, player, side):
    from music.arr import midi
    inst, shift, gain = player
    for j, event in enumerate(LINES[name].split('/')):
        offset, note, length = event.split()
        duration = float(length)
        strength = .92 if note=='Bb4' else .8 if j==0 else .64 if duration<.5 else .74
        catch = -.56 if note=='Bb4' else -.17 if j==0 else 0
        if inst in ('piano','short','tbnS','pluck'):
            catch = 0
        d.play(bus, inst, at+float(offset), midi(note)+shift, duration, strength, side, catch, gain)


def floor(d, b, root):
    cue, i, t = d.cue, d.section, 4*b
    low = root-12 if root>=38 else root
    thin = b in AIR[i]
    if cue == 'archivist':
        d.play('bed','cb',t+.25,low,2.4,.56,0,-.13)
        if b%3 == 1:
            d.play('bed','reso',t+3,57,.35,.57,-.34)
        return
    if cue == 'king':
        d.play('bed','cb',t,low,2.7 if b%2==0 else 1.3,.76,0,-.2,1)
    else:
        d.play('bed','cbP',t,low,1.7 if thin else 1.22,.94,0,0,4)
    if thin and cue!='chase':
        return
    fret = root if root>=38 else root+12
    if cue == 'approach':
        d.play('bed','short',t+2.5,fret,.35,.52,.12)
    elif cue == 'combat':
        for j in ((.75,1.5,3),(.5,1.75,2.5),(.75,2,2.75),(1,1.5,3.5),(.5,1.25,3))[i]:
            if b%4==3 and j>2:
                continue
            d.play('bed','reso',t+j,fret if j<2 else 45,.18 if j<2 else .35,.68,-.22,0,1)
    elif cue == 'chase':
        # Alternate downstroke and choke, slip half a beat on the last wheel.
        stroke = ((.5,1.25,1.75,2.5,3.5),(.75,1,2,2.75,3.25),(.25,.75,1.5,2.25,3),(.5,1.5,2,2.5,3.75),(.5,1,1.75,2.5,3.25))[i]
        for j, offset in enumerate(stroke):
            if b%4==3 and j>=4:
                break
            palm = j%2 or (b+i)%4==2
            d.play('bed','elec' if palm else 'short',t+offset,fret if j%3 else 45,
                   .13 if palm else .24,.72 if palm else .62,.16,0,1 if palm else -2)
    else:
        offsets = {'captains':(.75,2.5), 'champion':(.66,1.66,3.5), 'herald':(1.33,2.67),
                   'king':(1.5,3.5), 'stadium':(.75,1.5,2.75)}[cue]
        for j, offset in enumerate(offsets):
            d.play('bed','reso',t+offset,fret if not j else 45,.25 if j==0 else .48,.69,-.22)


def score(cue, i):
    roots = ROOTS[cue][i].replace(' ','')
    d = Desk(cue,i,len(roots))
    hands(d)
    inst, shift, gain, calls = MARKS[cue]
    mark = (inst,shift,gain)
    phrase(d,'bed',.01,calls[i],mark,.15)
    phrases = SOLOS[cue][i].split()
    for j, (bar, name) in enumerate(zip(phrases[::2],phrases[1::2])):
        singer = SINGERS[cue]
        if j%2 and cue in ('champion','herald','king','captains','chase','archivist'):
            singer = mark
        if cue=='combat' and j%2:
            singer = ('horn', -12, 0) if i==3 else ('reso',0,0)
        phrase(d,'lead',float(bar)*4,name,singer,-.16 if singer==mark else .17)
    for b, r in enumerate(roots):
        if r == '-':
            continue
        root = BASS[r]
        floor(d,b,root)
        # The column arrives in breaths. Its long notes span the quiet places
        # in the dance. A bar later a different hand takes the accent.
        if (b+i)%4 in (0,2) and b not in AIR[i] and (cue!='combat' or b%4==2):
            voice = {'approach':'celloSolo','archivist':'recorder','herald':'portative',
                     'captains':'tbn','champion':'horn','king':'tuba','stadium':'tbnS',
                     'combat':'tbn','chase':'celloSolo'}[cue]
            n = root+24 if voice=='recorder' else root+12 if voice in ('horn','portative','hornS') else root
            d.play('power',voice,b*4+1.5,n,.58 if b%4 else 1.68,.72,-.19,-.19,-1)
            if voice.endswith('S') and b%4==0:
                d.play('power',voice,b*4+2.25,n+7,.3,.68,-.24)
        if cue in ('combat','chase') and (b+i)%4 in (0,1,2):
            for beat in ((1.5,3) if cue=='combat' else (1,2.5,3.5)):
                d.play('pulse','cbP',b*4+beat,root-12 if root>=38 else root,.36,.77,0,0,2)
        if cue=='combat' and b in (0,12):
            phrase(d,'power',b*4,'press',('short',0,-7),-.19)
    # The four players must remain audible against the lead in the hot mix.
    d.channels['pulse'] *= 1.32 if cue not in ('approach','archivist') else .94
    if cue in ('king','champion','archivist','stadium'):
        d.channels['lead'] *= .67
    if cue in ('approach','herald','champion'):
        d.channels['power'] *= .76
    return d
