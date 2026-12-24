# What soldiers do with their hands

A mission says who does what. The simulation keeps it (`src/sim/gesture.ts`), so it is the same for all four friends, is in every save, and ends when he is startled. The picture is `src/client/stage/gestures.ts`, the movements are `gestures.py` here and `life.py`.

## In a mission

Call `gestures(ctx, cues)` **in every tick**, for example in an act's `done`. A list of cues is enough for people who stay where they are:

```ts
import { gestures, type Cue } from '../../../src/sim/gesture.ts';

const cues: Cue[] = [
  { at: [12, 0, -4], does: 'write', look: [12, 0, -8] },                  // whoever idles nearest, at most 3 m away
  { group: 'watch', does: 'sleep' },                                       // a whole group
  { at: 'court', does: 'saw', from: 'saw/begins', until: 'saw/over' },     // between two signals. The second man joins in by himself
  { group: 'crew', does: 'drink', from: 'toast', seconds: 18 },
];
// in the act:  done: (c) => { gestures(c, cues); return over(c); }
```

A signal given again begins it again. `until` and `seconds` end it in peace: he stands up and is free for the next cue. Somebody who was startled does not sit down again.

**A scene that leads its people itself** (missions 3, 6 and 10: a timetable that sets places and poses) says it by hand, in every tick, before it moves him:

```ts
// True: he does it. With null: his hands are free. False: he is still getting up. Do not walk him anywhere then.
if (!gesture(g, i, standsThere && does === 'write' ? 'write' : null, { yaw })) return;
```

and calls `gestures(ctx)` once per tick, without a list. Tried patches for missions 3 and 10 are in `hooks/`.

**A person of the mission with a bowl:** `carries(ctx, 'old', 'bowl')`, and `carries(ctx, 'old', null)` when he has handed it over. If he goes with `{ person, to, pace: 'walk' }` he goes at 0.8 m/s with it (third number: another pace). If the scene moves him itself, it moves him at its own pace. The picture chooses the walk by his speed.

**A person of the mission with a parcel:** `carries(ctx, 'father', 'parcel')`. It is 34 by 26 by 10 cm, under the left arm with the other hand on it, and they walk at the pace of everybody. While they have it their arms are taken: no hug and no hands at the head.

**People of the town in the water:** poses of the stage, `f.actor(id, role, place, 'swim', yaw)`. `swim`: the breast stroke, the mission moves them. `afloat`: held by a life jacket, leaning back, the shoulders at the surface. Both are placed with the feet **1.24 m below the surface**, times their height over 1.76 m. `vest`: on the back on land in the same jacket, one hand on the chest, breathing hard; placed on the ground. The jacket itself is a garment and not part of the clip. A pack without these clips lets them stand.

## Which there are

| Gesture | Up from | Good to know |
|---|---|---|
| `write` `mend` | ground, full hands | the board comes with him, the net does not: lay one there |
| `nap` `sleep` | ground, lying | hears nothing for 1.5 to 2.5 s first |
| `pray` `kneel` `dice` `cook` | knees | |
| `chat` `groom` `cheer` `stare` `phone` `load` `haul` | feet | |
| `chalk` | feet | signs at 1.47 m on a door 0.67 m before him |
| `laces` `tend` | one knee | his own boot; something small held up to the light |
| `hammer` | one knee, full hands | the box comes with him. Six blows, then he feels for the next nail |
| `sweep` | feet, full hands | |
| `saw` | feet, full hands | takes two. They walk to 2.1 m from each other and keep time |
| `drink` | feet, full hands | three swallows, the back of the hand over his mouth |
| `tray` `shield` `parcel` | feet, full hands | arms only: he can stand or be walked about with it |
| `shoulder` | feet, full hands | takes two, the second one is carried. Begin it before anybody looks: there is no picture of lifting him up |
| `ledge` | the edge | place him 0.3 m from the edge, facing out. Two of them, chosen by his number |
| `swim` `float` | water | where the water is deeper than 1.24 m. He does not get anywhere by himself |
| `hurt` | stays down | also when it bangs, and with an open wound |
| `letGo` `handsUp` `beg` | — | giving up. [mercy.ts](../../../src/sim/mercy.ts) shows them by itself. What he had in his hands lies at his feet. With `handsUp` he waves a white cloth in great strokes, so that it reads from 15 m |
| `warm` | feet | both hands out to a fire 1.3 m before him |
| `stoke` | one knee, full hands | feeds a fire 0.95 m before him. The fire comes with him, flames and light too, and stays when he gets up |
| `argue` `answer` | feet | two of them, 1.15 m apart, face to face |
| `peek` | feet | his face at the window of a car whose side is 0.42 m before him, then twice at the handle |
| `drag` `push` | feet | a chest between them, 1.86 m from one to the other. He who drags looks at it and walks backwards. Whoever asks for it moves both, 0.45 m/s |
| `doze` | feet | asleep upright, both hands on his spear. Wakes as slowly as the other sleepers |
| `kick` | feet | once, 3.6 s, at a shin 0.95 m before him. It lands after one second |
| `bet` | feet | two of them, 1.15 m apart, face to face, hands struck together on the beat |
| `back` | — | one step back in fright, half a metre in 0.6 s. Not through a wall and not over an edge. Over by itself |

He gets up in 0.3 s from his feet, 0.8 s from his knees, 1.1 s from the ground, 1.7 s from lying. With full hands he puts it down first, 0.47 s. Before that lies the time until he believes it: 0.13 to 0.43 s, asleep 1.5 to 2.5 s. `slowness(does)` gives both ends in ticks.

What he held stays where he put it for two minutes, and then until nobody is within 20 m.

## Making and measuring

Everything in `gestures.py`, and the clips `bowl`, `swim`, `afloat`, `vest` and `parcel` in `../people/clips.py`, are **made by hand for this game: curves through poses, no captures, nothing taken from anywhere. CC0.** What the people hold is made of the pieces in `src/client/stage/kit.ts`.

```sh
python extend.py gestures <folder with motion.bin and motion.json> <output>    # adds them to a finished pack, no captures needed
ARMY_CACHE=<cache> python gestures_check.py [clip …]                           # measures them, 12 s, exit 1 when something is out of bounds
```

The check wants: hands within 2 cm of what they should hold, wrists not in one's own shoulder, nothing in the ground or above it, no sliding feet, no jump between two frames, no visible seam in a loop, a broom, a saw and a tray that keep their length, bristles on the ground while pushing, a hammer that meets the nail fast and not the fingers, a mug at the mouth, a face above the water. It cannot say whether it looks good.

A new one: a line in `kinds` (gesture.ts in `src/sim`), the same name and number in `MORE` (gestures.ts in `src/client/stage`), a clip with that `cls`. The test `src/client/stage/gestures.test.ts` compares the three.
