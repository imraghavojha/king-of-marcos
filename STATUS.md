state: working
step: the patches again on build 552917b: all nine missions played before and after, 02 10 12 15 made anew

Based on build c18095e (all my work on mission 16 is in it).

## Take over

- `tools/lab/arrow.ts`, new. `node --experimental-strip-types --no-warnings tools/lab/arrow.ts 05`, or `all`. What it does stands at its top.
- `tests/needs/arrow/arrow.test.ts`: its judge on games that never took place, so the right answer is known.
- `tests/needs/arrow/NN.patch`, one for each mission that has a fault of its own. `git apply tests/needs/arrow/13.patch`; each applies alone to build c18095e. They touch nothing but how a marker is found, except 15, which also opens a door.
- `tests/needs/arrow/engine.patch`: the first of the two faults below, mended once for all missions. See Needs from others.
- `tests/needs/arrow/WITHOUT-AN-ARROW.md`: what four games do instead, and what light, sound or a person could do at the five worst places.

## The two faults behind nearly all of them

1. **The marker turns round exactly on the line it leads people to.** “Nearer than 3 m: the next point, else this one” flips in every tick for whoever stands there. Mission 10’s list jumped 553 times in six games, mission 2’s ramp 399 times in one. A line needs two edges: in at three metres, out at six.
2. **It points at the thing and not at the way in.** On a roof, behind bars, behind a wall, up a ladder: the marker hangs in the air, and nobody sees the door or the stair.

## Where the arrow lies

96 games: sixteen missions, seeds 1 to 3, alone and with four. Seconds are what one player loses, the average of all six games of a mission; "alone, four" are the two crews. The marker is hidden nearer than five metres and shown for four seconds or while Tab is held, so a player loses more than the lab's person, who always knows where it is. Several findings at one place are one line, with the largest of them. Everything above four and a half seconds:

| s lost | alone, four | mission, act | what | place | first at | games | whose fault | patch |
|---|---|---|---|---|---|---|---|---|
| 75 | 85, 66 | 13 queue | no nearer | the group on the top deck (-622 25 -28) | 5:18 | 6 of 6 | marker: 11 m above a broken stair, the good one is 40 m on | 13 |
| 51 | 0, 103 | 12 dark | to and fro, somebody else’s, no nearer | stair tower, third floor (-397 9 19) | 7:06 | 1 of 6 | marker: turns round on the landing it leads to | 12 |
| 47 | 88, 6 | 16 king | no nearer, arrives, and nothing, to and fro | the attic, foot of the last ladder (-4 17 -11) | 5:23 | 6 of 6 | marker: at the foot and not up the ladder; hidden nearer than 5 m, so there is none | 16 |
| 46 | 20, 72 | 11 gold | arrives, and nothing, to and fro, no nearer | at the wall across the street (-1097 19 18) | 20:03 | 2 of 6 | marker: the end of this side of the street, where they already stand | 11 |
| 34 | 26, 42 | 15 officers | leads nowhere | the banner on the roof (-1327 32 213) | 8:58 | 6 of 6 | marker: over the roof, the door and stair are never shown; the door is shut | 15 |
| 31 | 33, 29 | 04 Below | leads nowhere | under the stand, behind bars (1323 -36 -182) | 0:03 | 6 of 6 | marker: 40 m past bars that are shut | 04 |
| 30 | 41, 18 | 15 ridge | no nearer | the way up to Holland (-1472 26 -188) | 10:45 | 4 of 6 | not the marker: half a kilometre, and the lab’s car hangs at −1372 18 177 |  |
| 29 | 33, 25 | 02 out | no nearer, to and fro | the broken wall, in the truck (2672 -32 -411) | 2:44 | 5 of 6 | marker: the road behind the wall and not the gap in it | 02 |
| 26 | 42, 10 | 05 call | no nearer | the lamp (587 -37 -154) | 8:08 | 4 of 6 | not the marker: they defend it |  |
| 24 | 25, 22 | 15 ready | no nearer, arrives, and nothing | the horn (-1119 25 37) | 0:22 | 6 of 6 | marker: at the horn on its ledge, 5 m up, not at a stair | 15 |
| 23 | 18, 29 | 12 quiet | to and fro, somebody else’s, no nearer | stair tower, third floor (-397 9 19) | 0:24 | 4 of 6 | marker: as above | 12 |
| 21 | 12, 29 | 16 wall | no nearer, arrives, and nothing | the gate (-315 -7 42) | 1:07 | 6 of 6 | not the marker: they wait for the towers. The goal says so |  |
| 18 | 24, 12 | 13 rain | no nearer | the bus (-593 13 -45) | 0:21 | 5 of 6 | not the marker: the lab’s person hops on a stair |  |
| 16 | 8, 24 | 03 home | no nearer | the wash (2346 -28 -352) | 7:09 | 4 of 6 | not the marker: the scene there takes a minute |  |
| 15 | 11, 19 | 12 dark | no nearer, to and fro | stair tower, seventh floor (-413 27 13) | 4:17 | 6 of 6 | marker: people in the cellar are sent to the front doors | 12 |
| 15 | 0, 30 | 16 king | to and fro, somebody else’s, arrives, and nothing | the rope in the roof (-13 23 -10) | 5:07 | 3 of 6 | marker: “up” ends the moment somebody ducks | 16 |
| 15 | 22, 7 | 09 drive | no nearer | the van, last bend (111 -36 124) | 10:25 | 5 of 6 | not the marker: they wait at the raised hand, and it has to stay there |  |
| 14 | 13, 16 | 04 The bowl | no nearer, arrives, and nothing | the bowl (1302 -36 -192) | 12:14 | 5 of 6 | not the marker: a fight. One game got lost in a car outside |  |
| 14 | 21, 7 | 16 class | no nearer, stays behind | the last seat (-17 5 -15) | 7:17 | 5 of 6 | marker: stays on the seat when somebody sits in it (3 s); the rest is a walk | 16 |
| 14 | 0, 28 | 12 dark | to and fro, no nearer | stair tower, fifth floor (-399 17 5) | 3:29 | 2 of 6 | marker: as above | 12 |
| 13 | 21, 4 | 10 market | no nearer | the market (-212 -25 708) | 0:34 | 5 of 6 | not the marker: the crowd stands in the way |  |
| 12 | 0, 23 | 05 ride | stays behind | the cable car (597 -31 -178) | 6:07 | 5 of 6 | not the marker: they sit in the cabin it shows |  |
| 10 | 0, 20 | 06 star | no nearer | the scoreboard (625 -21 79) | 6:59 | 3 of 6 | marker: under the rope while others still hang on it | 06 |
| 10 | 16, 4 | 08 battle | no nearer | the stage (146 -34 258) | 4:23 | 6 of 6 | not the marker: a fight, they are knocked off it |  |
| 10 | 7, 13 | 14 store | no nearer | the store window (-713 12 156) | 2:27 | 6 of 6 | not the marker: the lab’s person on rubble |  |
| 9 | 18, 1 | 05 far | no nearer | the lamp (587 -37 -154) | 5:57 | 2 of 6 | not the marker: they swim |  |
| 9 | 10, 9 | 08 storm | no nearer | the stage (146 -34 258) | 1:31 | 5 of 6 | not the marker: a fight |  |
| 9 | 18, 0 | 02 out | to and fro | foot of the ramp (2619 -19 -428) | 6:26 | 1 of 6 | marker: turns round on the foot of the ramp | 02 |
| 9 | 18, 0 | 05 lamp | no nearer | the lamp (587 -37 -154) | 9:37 | 2 of 6 | not the marker: in a car |  |
| 8 | 17, 0 | 12 quiet | to and fro | front doors (-406 3 35) | 0:23 | 1 of 6 | marker: as above | 12 |
| 8 | 0, 16 | 09 drive | to and fro | the van, a bend before (110 -36 152) | 6:47 | 1 of 6 | marker: jumps to the end of the road and back when somebody gets out for a moment; no better change found, see below |  |
| 8 | 10, 5 | 05 lake | no nearer | the spring (794 -39 -477) | 1:57 | 6 of 6 | not the marker: under water, a dive takes its time |  |
| 7 | 6, 9 | 10 wire | no nearer | the wire (-155 -21 662) | 4:15 | 5 of 6 | not the marker: roofs, the lab’s person falls |  |
| 7 | 9, 5 | 06 dark | no nearer | the seats (576 -30 88) | 7:29 | 5 of 6 | not the marker: the goal is to hold out |  |
| 7 | 11, 2 | 12 dark | to and fro, somebody else’s | stair tower, fourth floor (-411 13 42) | 6:19 | 2 of 6 | marker: as above | 12 |
| 7 | 8, 6 | 05 sky | no nearer | the spring (652 -39 -379) | 2:45 | 5 of 6 | not the marker: the same |  |
| 6 | 9, 3 | 14 forge | no nearer | the forge (-650 -5 220) | 1:10 | 5 of 6 | not the marker: the lab’s person on rubble |  |
| 6 | 5, 7 | 16 king | no nearer | the foyer (-25 0 -8) | 4:22 | 3 of 6 | not the marker: a fight |  |
| 6 | 10, 3 | 09 drive | no nearer | the van (108 -34 89) | 9:53 | 6 of 6 | not the marker: the same halt |  |
| 6 | 11, 0 | 06 out | no nearer | behind the stand (598 -36 119) | 1:55 | 3 of 6 | not the marker: one waits for the patrol |  |
| 5 | 7, 3 | 08 wood | no nearer | the stage (144 -34 260) | 3:17 | 4 of 6 | not the marker: a fight |  |
| 5 | 8, 2 | 13 queue | no nearer | the ballroom (-537 14 -13) | 0:36 | 4 of 6 | not the marker: the lab’s person on the stair |  |
| 5 | 7, 2 | 09 down | arrives, and nothing, no nearer | the ward (137 -4 62) | 2:40 | 3 of 6 | not the marker: one follows the guard |  |
| 5 | 0, 9 | 12 dark | somebody else’s, no nearer | fifth floor, south (-385 15 89) | 5:36 | 2 of 6 | marker: as above, the first living player’s, not the furthest’s | 12 |
| 5 | 9, 0 | 10 star | to and fro | the roof (-162 -20 665) | 8:36 | 3 of 6 | marker: turns round on a line, nearest player alternates | 10 |

01 and 07 are clean: nothing there costs more than four seconds.

## The faults, their lines, and the changes

Lines are those of build c18095e, under `content/missions/`.

| patch | line | what is wrong | the change |
|---|---|---|---|
| 13 | `13-bus-loop/index.ts:35` `return left[0] ?? …` | the last group is on the top deck, and the marker hangs over the broken stair | from the foot of the good stair up, landing by landing; the points are already there as `groups.deck.way` |
| 12 | `12-quiet-floor/door.ts:15` `follow()` | one counter for the first living player; one who falls sends all four back; whoever is in the cellar counts as outside | a counter for each player, the marker is that of whoever has got furthest; the cellar is not outside |
| 16 | `16-first-day/king.ts:36` and `:41` | the last point is the foot of the ladder, and a marker nearer than 5 m is hidden; “up” ends at 22 m, on the last rung | at the foot it goes up the ladder; up stays up until 19.5 m |
| 16 | `16-first-day/index.ts:162` `beacon: 'seat'` | stays on the seat somebody already sits in | gone once it is used |
| 11 | `11-last-mile/guest.ts:198` `lane()` | with the car before the wall the marker is the end of the street on this side | through the gap, to the point behind the wall |
| 15 | `15-open-gym/index.ts:236` and `works.ts` | the banner itself, 9 m up on the roof; and the door under it is shut, 500 points of damage | door, hall, stair, roof, banner; the door the guards come out of stands open |
| 15 | `15-open-gym/works.ts:58` `job()` | the horn on its ledge, 5 m over the grass | the nearer of the two stairs first |
| 04 | `04-new-year/index.ts:62` `beacon: 'light'` | 40 m behind bars that are shut | the bars, then the mouth of the tunnel, then the light |
| 02 | `02-toll-road/index.ts:123` `stretch()` | aims at the road behind the broken wall, and the truck hangs in the wall beside the gap | through the middle of the gap first |
| 02 | `02-toll-road/index.ts:359` `rampAt(76)` | turns round at the foot of the ramp | `rampAt(58)` |
| 06 | `06-home-court/missing.ts:32` | lost at 14 m and found at 14 m | lost at 14, found at 7 |
| 06 | `06-home-court/roof.ts:126` `wayDown` | one still hangs on the rope, and the marker sends all four back under it | only while at least half are still up |
| 10 | `10-epiphany/houses.ts:138`, `:144`, `moment.ts:252`, `:254` | the nearest player changes from tick to tick; lines with one edge at the stair, the ledge and the ladder | whoever is nearest stays so until another is 4 m nearer; two edges on each line |

## Before and after

The same seeds, the same crews, with the patch of that mission and nothing else. Seconds are the largest finding at each place, added up over the act.

| patch | act | s lost, before | after | marker jumps, before | after | of them back to where it was | after |
|---|---|---|---|---|---|---|---|
| 02 | out | 43 | 6 | 436 | 51 | 198 | 8 |
| 04 | Below | 31 | 12 | 0 | 10 | 0 | 0 |
| 06 | missing | 1 | 4 | 144 | 46 | 113 | 15 |
| 06 | star | 10 | 3 | 6 | 6 | 0 | 0 |
| 10 | houses | 2 | 1 | 160 | 55 | 114 | 12 |
| 10 | list | 3 | 3 | 553 | 59 | 439 | 34 |
| 10 | power | 3 | 3 | 323 | 71 | 296 | 23 |
| 10 | star | 5 | 2 | 268 | 100 | 100 | 20 |
| 11 | gold | 46 | 4 | 103 | 38 | 46 | 2 |
| 12 | quiet | 34 | 26 | 86 | 69 | 19 | 14 |
| 12 | dark | 99 | 73 | 214 | 132 | 101 | 61 |
| 13 | queue | 84 | 8 | 19 | 67 | 1 | 0 |
| 15 | ready | 28 | 6 | 19 | 37 | 8 | 10 |
| 15 | officers | 34 | 11 | 0 | 30 | 0 | 2 |
| 16 | king | 68 | 37 | 173 | 93 | 2 | 18 |
| 16 | class | 14 | 3 | 0 | 0 | 0 | 0 |

The way home, average length of a game in minutes, before and after: 02 6.1 → 4.3, 13 10.1 → 7.8, 12 11.5 → 9.5, 15 12.2 → 9.9, 11 18.3 → 16.2, 16 8.4 → 7.4. 06 and 10 stay as long as they were. 04 gets longer, 12.5 → 14.8, and its author should read why:

- **04: the wrong marker had a use.** Whoever wandered about behind the bars found the second cell and opened it, in all six games. Its prisoners break the evening up in the second round. With the marker right, two of six go near that door, and the evening runs through all its rounds: the time below falls from 68 to 46 s on average, the bowl takes almost four minutes longer. If the prisoners should be found, somebody in there has to call: a voice and a hand through the bars, as they walk past.
- Games that did not end: 3 of 54 before (04 seed 2 alone, 11 seed 2 alone, 11 seed 3 with four), 1 after (11 seed 2 alone).
- 13: before, nobody ever reached the group on the top deck; after four minutes it comes down by itself. Now they are found after 40 to 78 seconds in all six games.
- 15: the banner falls 94 to 181 s after the act begins; before it was 133 to 319. Each of the six games is faster.
- 12 is better and not good: 73 s are left in the dark tower. One marker for four people on five floors cannot do more; see “a marker for each player”.
- 16: alone, the king’s act takes about half as long as before. With four it takes 7 to 35 s longer, because more of them find the ladder and fall back through the hatch; those games still end sooner or at the same time.

## Tested

- `node --test --experimental-strip-types --no-warnings tests/needs/arrow/arrow.test.ts`: 17 pass.
- The 96 games of the table, and the 54 games of the nine patched missions with their patches. 02 and 10 also with the engine’s patch alone, seeds 1 and 2.
- Each patch applies alone to this build (`git apply --check`), and with all of them in, `tsc` finds nothing.
- The missions’ own tests with all mission patches in: toll-road, first-day, top-down, gym, west, epiphany, last-mile, quiet-floor, home-court, gladiator and every-1 to every-8. Four tests fail, and the same four fail without any patch: “life: the light on the roof sends the riders away…” (toll-road), “way out: front” (top-down), “one shot in the stable…” (gym), “every signal and every prop…” (epiphany).
- `tests/sim` with the engine’s patch: 683 pass, 6 fail; without it 682 and the same 6. They failed before I began: “never through the ground, a wall…”, “he is warned for 0.8 s…”, “sprint slide, dive, roll and jump…”, “net pins sprint and jump…”, “a shot brings the nearest…”, “walking through an open side of a damaged deck…”.

## Pictures, please

None needed for this.

## Needs from others

- **`src/sim/acts.ts`, `src/sim/state.ts`** (`tests/needs/arrow/engine.patch`, with its test in `tests/sim/acts.test.ts`): a marker does not go straight back to where it was less than two seconds ago. This alone, without any change to a mission, seeds 1 and 2, alone and with four: mission 2’s way out jumps 39 times and not 419, mission 10’s houses 32 and not 146, its list 36 and not 316. It holds for every mission still to be written. It does not mend a marker at the wrong place; that is what the patches are for.
- **A marker for each player** (not built): `snapshot.objective` is one for the whole crew, so with four people it leads one and misleads three. Mission 12 lost up to 103 s that way. It would mean calling `beacon` once for each player, with that player first in `c.players`. That touches the network format, so it is yours to decide.
- **`src/client/ui/index.ts:114`** (`away > 5`): a marker nearer than 5 m is hidden, also straight above. With `|| Math.abs(above) > 2.6` it would stay for whoever stands under a hatch or a ledge, and the little “up” beside it would still be read.
- **`tools/lab/run.ts`**: add `'arrow'` to the list `TOOLS`, then `npm run lab -- arrow 05` works as well. The file has the function it looks for.
- **Words, for the authors.** The marker is right and the goal says something else, or a name nobody has heard yet:
  - 08 “Silence the Herald”: the marker is at the rope one swings on. “Swing at the Herald” says both.
  - 12 “The list, seventh floor”: the marker is on the fifth for a long time, on the way up.
  - 06 “Get his keys”: whose?
  - 01 “The overpass”, 07 “The drum” and “The road bridge”, 08 “The theatre”, 11 “The porch light”, 15 “The war banner”: nobody says the name before it stands there. One spoken line before is enough.
  - 15: “The four with saddles”, “Across the field” and “Unhorse their captain” follow each other within five seconds when the ride ends early, in all six games.
- **Mission 15, not a marker:** the lab’s car hangs at −1372 18 177 and at −1356 18 191, for 40 to 110 seconds on the way to Holland. Somebody should drive there once.

## Open

- Mission 5 with four swimmers needs so much computing that two of three games stop at the limit, before “Light him home”. Its last acts were played on their own with four, seeds 1 and 2.
- The lab plays with `god` on and never runs out of arrows. What a wrong marker costs somebody who can die is not in the seconds.
- The lab’s person finds its way by the floor plan, not by eye. It loses less than a human at a marker behind a wall, and more on rubble, on stairs without a rail, and in a car. Whose fault a line in the table is, I judged by reading the game second by second; that is a judgement and not a measurement.
- Words are compared by their stems. What the tool calls a different word I read by hand; the list above is what remained.
- Mission 10 is calmer with its patch, but its games are not shorter. Mission 12’s tower is better, not good: with one marker for four people on five floors it cannot be.
- The study rests on what a search says about the pages, because they could not be opened from here.
- Mission 11, seed 2 alone still does not end: she waits beside a pickup behind the wall, the marker is on it, the lab’s person stands two metres off and does not get in. I could not play that moment again on its own, so I do not know why.
- Mission 9 has no patch. I tried two: no marker at the raised hand, and the same bend for whoever gets out for a moment. Both make people walk beside the van, and the mission’s own test (“the drive”) fails. The author’s marker is right; the short jump is its price.
