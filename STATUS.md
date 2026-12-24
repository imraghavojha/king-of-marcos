state: ready
step: life in mission 12: all ten are in, tested and measured; the change of shape for the author is described below
## Take over
**All ten small situations of mission 12**, one row each in `content/missions/12-quiet-floor/NOTES.md`, part "Life". Signals: `content/missions/SIGNALS.md`, section 12, part "Life".
New: `content/missions/12-quiet-floor/life.ts`, `src/client/stage/missions/12-life.ts`, `tests/missions/life-12.test.ts`.
The lines that hook them in, and nothing else of the author's:
- `content/missions/12-quiet-floor/index.ts`: one import; `const house = alive((c) => ears(hushed(c)), door, readers, (c) => called(c, blind), life);` instead of `alive(ears, door, readers, blind)`; `...things,` in `props`, after `names`.
- `src/client/stage/missions/12.ts`: one import; `life(f, dark(f));` after `house(f);`.

The people whom the author asked for are the first four: the copyist (4), two men with a chest (4), the sleeper (5), the priest whose lamp comes out of the shelves (3). They keep to the rules of `ears.ts`: the same numbers for hearing and seeing, a man rings and no sound does. What is new about them: whoever has his hands full puts it down first (2 to 3 s), and that is the second one has.
`hushed(c)` is new as a rule: under something louder than a foot (the chest, the snoring, the voice, the music) nobody hears a foot. Shots are never covered.
## Tested
- `tests/sim` on the untouched first commit (0295c5f): 633 of 644. These 11 fail there, before any change of mine: one player who leaves takes the mission along; whoever runs across the floor is found; a beaten man hides out of sight and comes back; a piece takes panels out of a building at its start; a pedestrian cannot walk through an empty sedan; when half are down one runs for his pay; the Guild gives up when its sergeant falls; a driver turns a boat under walking passengers; a column with its back to the gun; contingents change movement; a shot brings the nearest.
- `tests/stage/people-in-mission.test.ts` fails here for want of `assets/built/characters/people`, which is not in the packs of this machine.
- `tests/missions/life-12.test.ts`: 27 of 27. For each of the ten: it runs without a player, on the floor and through nothing; passed by, watched, used and spoiled, it ends. All together: the same after a checkpoint is loaded twice, and somebody who joins late sees the same things in the same places.
- `tests/missions/quiet-floor.test.ts` 13 of 13; `every-4.test.ts` for mission 12, 3 of 3 (late joiner, four players, checkpoints); types clean.
- `tests/stage/stage.test.ts`: the same 4 fail before and after. One is in this mission and not mine: act `names` puts `benchLamp` twice (`12.ts`, once in `quietFloor`, once by `candle`).

| `npm run lab -- 12` | before | after |
|---|---|---|
| `--seeds 3 --budget 300`, broken rules | 2 (cannot finish: sitter 2; soldiers stacked: backtracker 2) | none, in two runs |
| habits that finish | all 3 of 3, sitter 2 of 3 | all 3 of 3 |
| quiet, seeds 1 to 4 / 1 to 6 | 4 of 4 / 5 of 6 | 3 of 4 / 5 of 6 |
| quiet, seeds 1 to 11 | 10 of 11, 6:48 on average | 10 of 11, 7:15 on average |
| `moments 12` | no big moment | the same, word for word |
| `curve 12`, seeds 1 and 2 | 9:55, 8:20 | 9:21, 11:16 |
| somebody in sight within 16 m on the way to the list (quiet, seeds 1 2 5 8 9 11) | 34 to 57 % of the time | 57 to 73 % |

- After the first four alone (630caf8) the same lab had 2 broken rules in one seed, sitter 2, and trespasser finished 2 of 3. That place is the trap under the steps, see below.
- The quiet one who does not get through (seed 4 now, 6 and 13 before) always sits in the same trap, and it was there before: ducked beside the southern novice on 5, about (-406, 56). The novice sees his lamp at two metres and rings every few seconds, the Archivist stands beside him, and the bot freezes as long as he is near. A person would creep away.
- What it costs to ignore all of it: 27 s on average for the careful bot, but in single seeds (5, 11) two minutes, because it goes round the men on 4. Taking one situation out changes the average by about 10 s (exam, chest), and that is less than chance does here.
- After these runs one line of the voice was changed: it no longer turns the head of a novice on 5. Tests, types, `curve`, the long lab and quiet with 6 seeds ran again after that, seeds 7 to 11 did not.
- Longest stretches without a new face: 36 to 56 s on 5 from the stair to the window with the sleeper, and about 40 s on the north-east stair past 6. The 10 to 15 s that the author wants are reached on 2, 3 and 4, not there.
## Pictures, please
**One film of 60 s in which nobody shoots.** Act `quiet`, night as in the mission, the player far off in the Quad and not in the picture. Everything runs from the start of the act; the seconds are those after it (read off the simulation to 2 s). Metres, camera then target; each camera stands free and sees its target.
1. 0:03 to 0:15 the chest, coming towards us: (-398.6, 14.5, 41.5), (-396.8, 13.5, 34)
2. 0:20 to 0:29 the woman comes out from behind her pillar and pushes a book through: (-398.6, 4.8, 36.5), (-394.4, 4.1, 32)
3. 0:29 to 0:38 behind the wall the novice gives thanks and carries it off: (-397.4, 4.6, 26.5), (-394.3, 3.7, 29)
4. 0:39 to 0:49 the exam, corrected and held to the candle: (-399.2, 14.6, 39.6), (-402.2, 13.9, 37)
5. 0:49 to 0:59 the lamp comes out of the shelves, goes in, and he stands before the gap: (-400, 10.2, 15.8), (-404, 9.8, 13.9)
6. 1:02 to 1:12 chess, the answer from across the Quad and the move: (-388, 14.8, 68), (-383.9, 14.2, 65.6)

To look at: does the copyist sit or stand at his table, do four hands meet the chest (they are 0.95 m from its middle), is the blanket on the sleeper or beside him, do the strokes behind the student lie on the wall and not in it.
## Needs from others
- **Sound** (`src/client/audio/told.ts`): none of the signals of the part "Life" has a sound yet, and in this mission each of them is one. The most important: the feet and the wood of the chest between `life/chest/up` and `/down`; the snoring (8 s on, 5 s off, from the tick: `(tick / 30) % 13 < 8`; without a pause for 90 s after `/covered` and `/father`); the voice out of the ceiling; nine seconds of music from something very small. **As long as they are silent nobody can know that he may be loud there.**
- **Residents** (`src/client/stage/people.ts`): a woman of about sixty with a bag of books, who hides behind a pillar, walks, and pushes something through a slot at chest height; a student who holds up a flat hand and waves on. I use `elder` and `student` with the poses there are (`hide`, `bag`, `work`, `listen`, `beckon`, `cower`, `kerb`). A flat raised hand does not exist; `listen` stands in for it.
- **Models**: loudspeaker, microphone, chessboard and headphones are put together from others (cooler, phone, stripes, candles, cups).
- **Author of mission 12**, seen on the way: the second novice, `NOVICES[1]` at (-404, 17.4, 26), stands inside the lifts. `maps` (-412, 9.6) and `atlas` (-403, 68) stand in the edge of a shelf. The brothers do not find my dead, because `body()` in `ears.ts` knows only `BROTHERS`. The southern novice should stop ringing while the Archivist stands beside you. Under the terrace steps at about (-378, -2, 32) soldiers and whoever hides there cannot reach each other; that is where "cannot finish" comes from.
## Open
**What I could not judge.** Whether it is fun: bots do not show that, and nobody has played it. Whether any of it looks right: nothing was rendered here. Whether the ten read without words, above all the shoes, the headphones and the chess. Whether a player understands that noise covers him, as long as there is no noise. Whether shoes left behind make it too easy: the bots use none of these things.

**For the author: the one change to the shape that would help most.** `curve 12` finds the same kind of play, indoors and on foot, for 5:53 at a stretch from 0:33 on, in both games (before my work 4:38 and 3:42 in one of two). docs/GAMEPLAY.md section 7 allows three minutes, and asks for one outside between two floors. The house has it already: **go from 3 to 4 over the roof, not up the stair.**
- *Where.* East of the landing on 3 lies a flat roof at the same height, 8.6: x -390 to -379, z -10 to 30, 11 by 40 metres, empty. The glass is at x -390.6, four steps from the landing (-393, 8.6, 17.8). The wall of floor 4 stands over it at x about -389, its floor is at 13.0, so the climb is 4.4 m.
- *How.* The upper flight from 3 to 4 at (-397.3, 8.6, 20.3) is stuffed with shelves that they carried down. One pane beside the landing stands open. Out, twenty metres along the wall, up by the scaffold of the window cleaners at (-388.6, 8.6, 25), and in at (-390, 13, 25), beside the lifts, where the men with the chest begin.
- *Why it is another kind of play.* Inside, sound gives you away and light hardly does. Outside it is the other way round: in the wind nobody hears a foot (one line in `covers()` of `life.ts`, reach about 24 round (-385, 8.6, 10)), but a lamp held up is seen by the two on the steps and in the circle, and by whoever plays chess across the Quad. One may run for once, and has to do it in the dark. The city, the Quad and the candles of 7 are seen together, once, in the middle.
- *When.* The bots are on 3 between 1:15 and 1:45. Sixty to seventy-five seconds outside from about 1:30 would leave one minute inside before it and, by these games, about three from there to the list. It adds a minute, no wave and no door.
- *What it needs.* An opening in the glass and one in the wall of 4, a ladder or climb of 4.4 m, and the way of the red line. The rope still passes the landing on 3, so cutting it stays possible. Not checked: whether the engine lets one climb there, and what the bots make of it.

- Of my earlier work these four files are not in `build`: `balance2/all-09-12.txt`, `balance2/sum-09-12.txt`, `balance3/answers-11 12 13.txt`, `balance3/sum-11 12 13.txt`. They are still in the history of this branch (commit 3a09b498), nothing is lost.
