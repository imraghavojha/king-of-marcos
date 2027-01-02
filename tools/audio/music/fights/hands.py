"""Palm, heel, stick. Each cell takes one bar. Lowercase is the return stroke."""
from .players import Desk

# A rest is a dot. The four beats can be divided differently within a single bar.
CELLS = {
    'approach': ('D... ..m. W... ....', 'K..m .... ..d. ...w', 'M..m .... D... ..m.', 'D... .... .... ..w.'),
    'combat': ('K..m ..D. K..t .m..', 'K..m .k.. D... .t.m', 'D... K..k ..M. K.t.', 'K..D ..m. .k.t D...'),
    'chase': ('K.m. .kd. K.m. d.km', 'K..d .km. D..m K.k.', 'D.k. m..K ..m. K.dm', 'K.d. K..m .k.d ..Mm'),
    'captains': ('D... ..D. M.m. K...', 'K... ..d. .M.. D..m', 'D..m ..K. ...d M...', 'K... D.d. M..m ..D.'),
    'champion': ('K..tm D..tm K... D.m.', 'K..tm K..tm D..m ...m', 'D.m. K..tm K..tm D...', 'K..tm .D.. K..tm .D..'),
    'herald': ('K.. w.m D.. w..', 'D.. ..w K.m .w.', 'K.m D.. ..w K..', 'D.. m.w ..m K..'),
    'archivist': ('D... .... .w.. ....', 'W... ...w K... ....', 'D... .w.. .... ..m.', 'M... .... D... w...'),
    'king': ('G... .... K..d ....', 'D... .k.. .... D...', 'K... .... ..D. .m..', 'G... .... ...k D...'),
    'stadium': ('K..m ..M. D... ..m.', 'K... M..m .d.. D.m.', 'D..m ..K. D.m. .t..', 'K..m .d.. ..M. D...'),
}
ANSWER = {
    'approach': ('.... ...m O... ....','.... .... ...m ....'),
    'combat': ('.... R..r ..t. S...', '..t. S... ..r. ...t'),
    'chase': ('..a. R.a. ...a R..a','..a. S..a .a.a ..S.'),
    'captains': ('R.r. ...r S... ...r','..r. S... R.r. S...'),
    'champion': ('.... ...r O... .r..','O... ...r .... R..r'),
    'herald': ('..h ..h ... O..','O.. ..h ... ..h'),
    'archivist': ('.... .... .... ..o.', '.... .... M... ....'),
    'king': ('.... .... O... ...r','.... ...r O... ....'),
    'stadium': ('...s S..s ..ss S...','..ss S... .ss. S.ss'),
}
# Shape down a run of four bars. A skipped stroke makes room for the next phrase.
PATHS = (
    '0102 0113 2031 2213 1032',
    '2210 3020 2133 0112 2031',
    '3130 1202 0001 2031 1303',
    '0323 0221 1103 3023 1012',
    '2011 3102 3203 2013 3021',
)
AIR = (
    (3, 7, 12, 18), (1, 6, 11, 15), (2, 5, 10, 16), (3, 6, 9, 17), (1, 7, 11, 13),
)


def hands(d: Desk):
    cue, i = d.cue, d.section
    for b in range(d.bars):
        # The previous cut always took the last quarter away, even during
        # pursuit. Carry the written cell into the next downbeat instead.
        moving = cue in ('combat', 'chase', 'champion', 'captains', 'stadium')
        thin = b in AIR[i] and not (moving and b == d.bars-1)
        choice = int(PATHS[i].replace(' ','')[b])
        for channel, grid in (('pulse', CELLS[cue][choice]), ('power', ANSWER[cue][(b+i)%2])):
            if channel == 'power' and (thin or (cue != 'stadium' and b%4 == 2)):
                continue
            for q, unit in enumerate(grid.split()):
                for j, sign in enumerate(unit):
                    if sign == '.' or (thin and q >= 2):
                        continue
                    if sign.islower() and d.rng.random() < .17:
                        continue
                    at = b*4 + q + j/len(unit)
                    vel = (.93 if q == 0 else .79) if sign.isupper() else (.52 if j > 1 else .42)
                    vel *= d.rng.uniform(.91,1.06)
                    if b%4 == 3:
                        vel *= .88
                    if channel == 'power' and sign == 'S' and b%4 == 1:
                        d.hit(channel,at-.052,'S',.45,-.002)
                    d.hit(channel, at, sign.upper(), vel, .014 if channel=='power' else .008*(j%2))
        if cue in ('combat','chase'):
            # In the space left by the bass player, keep a foot pressing
            # under the wheel. Move from a half-time lurch to straight eighths.
            running = cue == 'chase'
            if running or (b+i)%4 in (0,1):
                for j in range(8):
                    if (not running and j in (0,2,5)) or (thin and j in (1,3)):
                        continue
                    d.hit('pulse', b*4+j/2, 'M' if j%2 else 'K',
                          (.57 if j%2 else .69) * (1 if running else .8), .011)
            if running:
                for j in (1,3,5,7):
                    d.hit('pulse', b*4+j/2, 'A', .86 if j==5 else .63, -.013)
            elif b%4==1:
                d.hit('pulse', b*4+2.48, 'O', .75)
        if b%4 == 3 and b+1 < d.bars and cue in ('combat','chase'):
            for j, skin in enumerate(('mTO','trO','mMO','tDO')[(b//4+i)%4]):
                d.hit('pulse',b*4+3.49+.167*j,skin.upper(),.4+.19*j)
        if cue in ('captains','stadium') and not thin:
            if b%4 == (0 if cue=='captains' else 1):
                d.field(4*b+2,(i+b//4)%3,-24 if cue=='stadium' else -26)
            elif b%4==2:
                d.field(4*b+.75,3+(b//4+i)%2,-21)
        if cue == 'captains' and b%4==2:
            for j in range(5):
                d.hit('pulse',b*4+3.39+.112*j,'S',.34+.108*j)
        if cue == 'herald' and b%4==3:
            d.hit('pulse',b*4+3.67,'W',.74)
        if cue == 'king' and b%4==2:
            d.hit('pulse',b*4+3.67,'D',.61)
        if cue == 'stadium' and not thin:
            for offset in (1,3):
                d.hit('pulse',4*b+offset,'C',.8,.023)
        if cue == 'champion' and b%4 in (0,3):
            d.hit('pulse',4*b+.78,'B',.74)
