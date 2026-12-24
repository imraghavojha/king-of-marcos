state: done
step: all seven steps of the brief are finished. The opening and the ending play only after the three lines in film/index.ts below
## Take over
- `content/missions/10-epiphany/`
- `content/missions/SIGNALS.md`, section 10 only
- `src/client/stage/missions/10.ts`
- `src/client/stage/film/scenes/epiphany.ts` (new)
- `tests/missions/epiphany.test.ts` (new)

What it is now, file by file, is in `content/missions/10-epiphany/NOTES.md`.
## Tested
**380 people in flight**, real level, one player, budget 33 ms a step and 40 KB/s:

| | mean ms | p95 | longest | KB/s |
|---|---|---|---|---|
| trial, all stand | 0.33 | 0.52 | 0.82 | 15 |
| flight, 0–4 s | 1.24 | 3.65 | 7.99 | 31 |
| 4–8 s | 0.83 | 1.32 | 2.38 | 27 |
| 28–32 s | 0.39 | 0.55 | 1.10 | 11 |

**`npm run lab -- 10 --seeds 3 --minutes 3 --budget 300`**: 34 of 34 finish, nobody by accident, at most 4 s of quiet.

```
10-epiphany
player       finished  by accident  quiet s   KB/s  step ms   broken rules
control      1 of 1                       0     22      5.5   
wanderer     3 of 3                       0     21      4.9   3 4
jumper       3 of 3                       4     23      4.6   1
sitter       3 of 3                       0     24      2.7   
runner       3 of 3                       0     26      3.1   
vandal       3 of 3                       0     25      2.0   
driver       3 of 3                       0     26      2.2   
speedrunner  3 of 3                       0     24      4.7   
backtracker  3 of 3                       0     26      3.4   
pacifist     3 of 3                       0     30      1.7   
pair         3 of 3                       0     26      3.2   2
trespasser   3 of 3                       0     29      1.6   1 2
  1  soldiers stacked    court                       2 games   two men in one place for 3 s   (-211, -23, 660) 4:03 jumper 3
  2  soldier frozen      court                       2 games   walks on the spot for 10 s   (-162, -26, 626) 2:41 pair 3
  3  soldiers stacked    roofs                       1 games   two men in one place for 3 s   (-337, -23, 654) 1:01 wanderer 1
  4  soldiers stacked    houses                      1 games   two men in one place for 3 s   (-200, -25, 701) 2:48 wanderer 1

34 games, 155 minutes of play in 91 s (288 s of computing). Lists: content/missions/<mission>/LAB.md
```

The four lines that are left, each played again with the group of every man written down:

| Place | Who | Whose |
|---|---|---|
| (-337,-23,654) stacked, wanderer 1 | #410 and #412, cavalry, group `hunt`, awake and idle | engine: the director's riders, outside my regions |
| (-162,-26,626) frozen, trespasser 3 in my replay at (-166,-25,627) | cavalry, group `hunt`, no path, walks against the north wall of the courthouse | engine. In other games the same riders freeze 60 to 300 m away. The lab's own example, pair 3, did not happen again in my replay |
| (-211,-23,660) stacked, jumper 3 | #415 and #417, group `houses/street`, awake and idle in the yard | engine: a street patrol after a fight |
| (-200,-25,701) stacked, wanderer 1 | #477 of the patrol `houses/street` halts for 3 s on the spot where #324 of `file0` has stood on his post for 20 s | engine: a halt on a taken place, and `unstackPosed` does not part them |

The highest value in the `step ms` column is 5.5, against a budget of 33.

**Tests**
- `tests/missions/epiphany.test.ts`: 28 of 28. The five endings, the way past the captain, a late joiner and what they see, a crew of four, save and restore, every film camera in free air, every signal in SIGNALS.md, a rewind.
- `tests/sim`: 291 of 291. `tests/stage/film/film.test.ts`: 11 of 11. Both type checks are clean.
- `tests/stage/stage.test.ts`: 25 pass, 10 fail. Five fail on an untouched `build` too. The other five play the old trial, see below. The file also skips its two rewind tests for every mission made of acts, so 10 has its own now.
- `b-game`, `c-game`, `all`, `c-signals` together: 71 pass, 7 fail. Three fail on `build` too (13 and 14). Four play the old mission 10, see below.

**Not tested:** nobody has seen it on a screen or heard it, and no person has played it. Everything about looks, light and sound is reasoned, not seen.
## Pictures, please
Hour 17.7, light snow, the real mission. All cameras are checked: free air, clear line. A silent film of real play is better than a picture wherever it says so.

| Step | Camera → target | When | What I want to know |
|---|---|---|---|
| 1 | film, first 90 s of play from the yard behind the row | act 1 | Does somebody who knows nothing find the ladder, the pin of the small awning, and then the voice? |
| 2 | (-199.5,-13.7,668.8) → (-187,-24.2,700) | act 2, 5 s after a name is called | Are 380 people one silent, kneeling crowd? Is she the brightest thing? Is the pin over the stage noticed? |
| 2 | film, (-190,-11,669.5) → (-184,-25,694), 10 s | from the shot at the pin | Is there a breath of silence, then a wave from the middle outwards? |
| 2 | (-150,-18,690) → (-133,-25,680) | 8 to 12 s after it | Does the gap look jammed, or like people sliding through each other? |
| 3 | (-176,-23.3,690) → (-154.4,-20.3,664) | act 3, her light on | Is it the only window one looks at? |
| 4 | (-178.5,-23.5,716) → (-178.5,-24.2,727) | act 4, nobody hurt | Is he large and calm under the candles? Do soldiers kneel, not cheer? |
| 4 | (-178.5,-23.5,724.6) → (-178.5,-12.5,727.8) | the same | Do ring, bridge and chain look like one thing that can fall? |
| 4 | film of somebody who rides the ring down, own eyes | `ring/falls` | Does one stay on it? Is it a fall, not a lift? |
| 6 | (-196,-22.5,690) → (-185.4,-23.8,698) | act 5, she reads | Are they a row of people who listen, or a queue? |
| 6 | film: `film/epiphany`, `film/names`, the ending | after the lines below are in | Is the lantern readable? Is the bulb in her hand's place? Is the evening light in 10.ts too strong? |
## Needs from others
**`src/client/stage/film/index.ts`** — without this neither opening nor ending plays, the mission itself does not depend on it:
```ts
import { names, star, string } from './scenes/epiphany.ts';
// SCENES: epiphany: star, names
// ENDS:   '10-epiphany': string
```
**Tests that play the old mission 10.** Remove them, mine cover the same ground:
- `tests/missions/b-game.test.ts`: "10 a player wedged inside a wall is set free", "10 the lookout shows the bench, the woman and the crowd", "10 a player who lights a wall and steps back is not hurt by it", and the half for 10 of "06 and 10 everyone who is freed reaches safety".
- `tests/stage/stage.test.ts`: "explicit courthouse phases stop when players act", "court performances progress from the objective clock…", "north scaffold uses a single awning…", "late joins reacquire an in-progress script…", "leaving the pub on the lamp tick…". They look for objectives such as "Hear the trial".

**Client**
- `lines.ts`: `cast['10-epiphany']` is `'witness'`, a person who no longer exists. Take it out. The lines of `guard`, `pageBoy` and `phone` have no place to come from yet.
- `common.ts:97`, `common.ts:39`, `venues.ts:331` and `:336`, `blocking.ts:17` and `:30`, `company.ts:65` ask for ids and a phase of the old chain. Dead code now.
- The renderer ignores `anim` for pose 6 and lets a third of them cheer. My crowd uses pose 8 to get round it.
- Pieces of a `course` are not drawn. I draw mine in 10.ts.

**Engine**, none of it stops the mission
- `nerve.ts:436`: a posed man with a wound is woken again in every tick. I set his `max` to what he has left.
- `lure.ts`: `stepTo` fills one of four shared fields per man. When a noise lured a hundred of them this cost up to 26 ms a step. I keep mine out of `s.lures`; any other mission with a crowd in pose 8 will meet it.
- The director sends `hunt` riders into places they cannot enter, where they stand in each other or walk on the spot (table above).
- Harvers' back half and its upstairs are not connected to the rest in `g.land` (z 649 to 651). Soldiers never go up there.

**Staging author:** a hand that turns a bulb, a hand on a wrist, and a captain who can let go of his sword.
## Open
- Of row 10 in SETPIECES.md: no way over the roofs to the dome, and the engine that shoots the stone is only heard.
- How bright the evening is, how far the reader's voice carries, and the timing of the silence after the shot are guesses until somebody sees and hears them.
- The captain's strength (1300, and 550 for each further player) is tried only by bots and tests.
