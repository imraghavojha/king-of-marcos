state: ready
step: the table is there; the patches are being played in the lab, before and after

Based on build c18095e (all my work on mission 16 is in it).

## Take over

- `tools/lab/arrow.ts`, new. `node --experimental-strip-types --no-warnings tools/lab/arrow.ts 05`, or `all`. What it does stands at its top.
- `tests/needs/arrow/arrow.test.ts`: its judge on games that never took place, so the right answer is known.
- One patch for each mission follows in `tests/needs/arrow/`.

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
| 15 | 22, 7 | 09 drive | no nearer | the van, last bend (111 -36 124) | 10:25 | 5 of 6 | marker: stays on the road while the raised hand stops them | 09 |
| 14 | 13, 16 | 04 The bowl | no nearer, arrives, and nothing | the bowl (1302 -36 -192) | 12:14 | 5 of 6 | not the marker: a fight. One game got lost in a car outside |  |
| 14 | 21, 7 | 16 class | no nearer, stays behind | the last seat (-17 5 -15) | 7:17 | 5 of 6 | marker: stays on the seat when somebody sits in it (3 s); the rest is a walk | 16 |
| 14 | 0, 28 | 12 dark | to and fro, no nearer | stair tower, fifth floor (-399 17 5) | 3:29 | 2 of 6 | marker: as above | 12 |
| 13 | 21, 4 | 10 market | no nearer | the market (-212 -25 708) | 0:34 | 5 of 6 | not the marker: the crowd stands in the way |  |
| 10 | 0, 20 | 06 star | no nearer | the scoreboard (625 -21 79) | 6:59 | 3 of 6 | marker: under the rope while others still hang on it | 06 |
| 10 | 16, 4 | 08 battle | no nearer | the stage (146 -34 258) | 4:23 | 6 of 6 | not the marker: a fight, they are knocked off it |  |
| 10 | 7, 13 | 14 store | no nearer | the store window (-713 12 156) | 2:27 | 6 of 6 | not the marker: the lab’s person on rubble |  |
| 10 | 18, 2 | 05 far | no nearer | the lamp (587 -37 -154) | 5:57 | 3 of 6 | not the marker: they swim |  |
| 9 | 10, 9 | 08 storm | no nearer | the stage (146 -34 258) | 1:31 | 5 of 6 | not the marker: a fight |  |
| 9 | 18, 0 | 02 out | to and fro | foot of the ramp (2619 -19 -428) | 6:26 | 1 of 6 | marker: turns round on the foot of the ramp | 02 |
| 9 | 18, 0 | 05 lamp | no nearer | the lamp (587 -37 -154) | 9:37 | 2 of 6 | not the marker: in a car |  |
| 8 | 17, 0 | 12 quiet | to and fro | front doors (-406 3 35) | 0:23 | 1 of 6 | marker: as above | 12 |
| 8 | 0, 16 | 09 drive | to and fro | the van, a bend before (110 -36 152) | 6:47 | 1 of 6 | marker: a bend already passed comes back when the van rolls | 09 |
| 7 | 6, 9 | 10 wire | no nearer | the wire (-155 -21 662) | 4:15 | 5 of 6 | not the marker: roofs, the lab’s person falls |  |
| 7 | 9, 5 | 06 dark | no nearer | the seats (576 -30 88) | 7:29 | 5 of 6 | not the marker: the goal is to hold out |  |
| 7 | 11, 2 | 12 dark | to and fro, somebody else’s | stair tower, fourth floor (-411 13 42) | 6:19 | 2 of 6 | marker: as above | 12 |
| 6 | 9, 3 | 14 forge | no nearer | the forge (-650 -5 220) | 1:10 | 5 of 6 | not the marker: the lab’s person on rubble |  |
| 6 | 5, 7 | 16 king | no nearer | the foyer (-25 0 -8) | 4:22 | 3 of 6 | not the marker: a fight |  |
| 6 | 10, 3 | 09 drive | no nearer | the van (108 -34 89) | 9:53 | 6 of 6 | marker: during the halt, as above | 09 |
| 6 | 11, 0 | 06 out | no nearer | behind the stand (598 -36 119) | 1:55 | 3 of 6 | not the marker: one waits for the patrol |  |
| 5 | 10, 0 | 05 lake | no nearer, leads nowhere | the spring (794 -39 -477) | 1:57 | 3 of 6 | not the marker: under water, a dive takes its time |  |
| 5 | 7, 3 | 08 wood | no nearer | the stage (144 -34 260) | 3:17 | 4 of 6 | not the marker: a fight |  |
| 5 | 8, 2 | 13 queue | no nearer | the ballroom (-537 14 -13) | 0:36 | 4 of 6 | not the marker: the lab’s person on the stair |  |
| 5 | 8, 2 | 05 sky | no nearer, leads nowhere | the spring (652 -39 -379) | 2:45 | 3 of 6 | not the marker: the same |  |
| 5 | 0, 10 | 05 house | no nearer | the sunken house (635 -40 -368) | 2:58 | 3 of 6 | marker: turns between two ways in, 41 times back in 6 games; costs little |  |
| 5 | 0, 10 | 05 ride | stays behind | the cable car (537 -35 -178) | 5:51 | 2 of 6 | marker: at the cabin that is on its way, for the one left behind |  |
| 5 | 7, 2 | 09 down | arrives, and nothing, no nearer | the ward (137 -4 62) | 2:40 | 3 of 6 | not the marker: one follows the guard |  |
| 5 | 0, 9 | 12 dark | somebody else’s, no nearer | fifth floor, south (-385 15 89) | 5:36 | 2 of 6 | marker: as above, the first living player’s, not the furthest’s | 12 |
| 5 | 9, 0 | 10 star | to and fro | the roof (-162 -20 665) | 8:36 | 3 of 6 | marker: turns round on a line, nearest player alternates | 10 |

01 and 07 are clean: nothing there costs more than four seconds.

## Tested

- `node --test --experimental-strip-types --no-warnings tests/needs/arrow/arrow.test.ts`: 17 pass.
- The 96 games of the table.

## Pictures, please

None needed for this.

## Needs from others

- `tools/lab/run.ts` (not mine to change): add `'arrow'` to the list `TOOLS`, then `npm run lab -- arrow 05` works as well. The file has the function it looks for.

## Open

- Mission 5 with four swimmers: two of three games ran out of computing time, not out of play. They are being played again.
- The lab plays with `god` on. How much a wrong marker costs somebody who can die is not in the seconds.
