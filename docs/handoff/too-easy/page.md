# Too easy: why 02, 03, 05, 06 (and 04, 07 with four) put nobody down

One game each with the practice players, seed 1, this branch before any change (33a54867). All per player and minute; `npm run` is not needed:
`node --experimental-strip-types --no-warnings tools/lab/zz-easy.ts <mission> <crew> <seed>`. One game says where to look, not how often somebody goes down: that is the testers' count.
- **10 m / 25 m**: soldiers awake within that distance, on average. **alone**: seconds a minute with nobody awake within 25 m.
- **blows**: begun from close by + shots. **hit**: how many of them hit. **lost**: health lost.
- **back**: health given back by bandage / friend / himself / mission. **low**: the lowest health of the game. **downs**: of one player in ten minutes.

| | 10 m | 25 m | alone | blows | hit | lost | back | low | downs |
|---|---|---|---|---|---|---|---|---|---|
| 02 alone | 0.6 | 1.6 | 38 | 3.2+1.3 | 0.2+0.3 | 11 | 9/0/0/0 | 45 | 0 |
| 02 four | 0.8 | 3.7 | 29 | 2.4+1.6 | 0.3+0.1 | 15 | 6/4/3/0 | 1 | 1.0 |
| 03 alone | 0.1 | 0.7 | 45 | 1.5+0.5 | 0.5+0 | 16 | 8/0/5/0 | 43 | 0.8 |
| 03 four | 0.2 | 1.1 | 48 | 1.1+0.1 | 0.1+0 | 6 | 3/0/0/1 | 5 | 0 |
| 04 alone (right) | 1.5 | 2.3 | 23 | 8.5+0.8 | 2.1+0.2 | 39 | 23/0/0/17 | 32 | 0 |
| 04 four | 3.4 | 7.0 | 30 | 5.3+0.7 | 1.3+0.1 | 33 | 8/0/0/24 | 9 | 0 |
| 05 alone | 0.1 | 0.1 | 55 | 0+1.2 | 0+0.2 | 10 | 5/0/4/0 | 31 | 0.8 |
| 05 four | 0.1 | 0.1 | 57 | 0+0.7 | 0+0 | 19 | 3/12/0/0 | 1 | 1.3 |
| 06 alone | 0.3 | 1.4 | 43 | 0.4+2.5 | 0+0.4 | 12 | 12/0/0/0 | 32 | 0 |
| 06 four | 0.5 | 2.5 | 36 | 0.4+0.9 | 0+0 | 3 | 3/0/0/0 | 49 | 0 |
| 07 alone (right) | 0.2 | 1.0 | 37 | 1.0+4.4 | 0.2+0.2 | 27 | 10/0/9/3 | 5 | 1.5 |
| 07 four | 0.2 | 1.2 | 47 | 0.8+1.0 | 0+0 | 8 | 5/0/0/0 | 15 | 0 |
| *08 alone (right)* | 0.7 | 1.6 | 38 | 1.6+2.4 | 0.6+0.9 | 51 | 23/0/10/1 | 18 | 3.3 |
| *13 four (right)* | 1.1 | 4.4 | 12 | 2.7+5.6 | 0.1+0.3 | 22 | 11/5/1/1 | 8 | 0.9 |

**What they have in common.** The soldiers are there but do not get to him: they are shot on the way, before their first blow (`tools/lab/zz-men.ts <mission> <crew> <seed>` lists it group by group). And a group that a mission sends waits outside up to 20 s until there is room (`src/sim/acts.ts`, `arrivals()`: the act's `limit` × 1.4), so two groups that are meant together come one after the other. Damage and warnings are not the reason.

## One cause and one change each
- **02, act `batteries`** (car park). The claimants start 31–40 m off and wait 9 to 34 s, mostly for room (limit 8). Alone: 10 of 10 dead, 3 blows, no hit; `batteries`, `gate`, `stall` and `out` cost no health at all. *Change:* room for both groups, and they start at the nearer places round the car park.
- **06, acts `board` and `dark`**. `board`: the second and third way in wait 20 s each for room (limit 4), with four the third came 75 s late, in the next act. `dark`: whoever has barred both doors has also sent away the first group of each, they never came; and a full bandage is laid every 30 to 40 s in the middle of the fight. *Change:* room for all three ways; a barred group goes round to the other end; no bandage while somebody is on them.
- **04 four, act "The bowl"**. 62 health lost a minute, 42 of it given back at once: the show returns 40 to 60 % of every wound. Right for one, but four have each other. *Change:* from three players on nothing comes back in the middle of a round; between rounds the water stays. One and two: the same game to the last number.
- **07 four, acts `bed`, `dam`, `drum`**. Many men, 7 to 42 m off, and most are dead before a blow (`bed`: 9 blows in all; `drum`: no health lost). From `tide` on nobody is near for 52 to 60 s a minute. *Change, three and four only:* the second group of `bed` and `drum` comes with the first and from the other side.
- **03, acts `house` and `lane`**. `house` lasts 36 s and the group it asks for arrives only in `lane`. In `lane` the companies come from 26 to 34 m and die there (four: 50 of 84 before a blow). The hounds in `ride` do hit. *Change:* the first group sets off when `house` begins, so that it is there while he is at the bolt. That they sit among them unseen stays.
- **05, the quiet one**. The current, the reeds and the shots from the shore are the danger: alone everything happens in `sky`, with four in `ride`. *Change:* one small one, last, and only if the count asks for it: no crowd.

A correction: a progress line of mine said that the groups of 06 wait because somebody looks at the doors. That is wrong: the doors are unseen, they wait for room.
