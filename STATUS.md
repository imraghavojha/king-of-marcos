state: done
step: the trial “seen and pressed”: all parts are there

## The trial “seen and pressed”: which part is there

Measured on 922d1fe6 (`cloud/trial-seen-and-pressed`), a clean checkout, nothing repaired. Everything lies in `tests/needs/seen-and-pressed/`.

- **Games:** 128 of 128 in `press.jsonl`, the lines as they were printed; the first 32 are the ones asked for first. All with KOM_HOLD=off and KOM_PULL=0; KOM_PRESS stands in each line as `press`, and `press-settings.tsv` has all three variables for each line number.
- **Moments (a),** KOM_HOLD=off KOM_PULL=0 KOM_PRESS=0: `moments-a.txt`, the whole output, exit code 1.
- **Moments (b),** KOM_HOLD=both KOM_PULL=0 KOM_PRESS=0: `moments-b.txt`, the whole output, exit code 1.
- **Moments (c),** KOM_HOLD=both KOM_PULL=60 KOM_PRESS=0: `moments-c.txt`, the whole output, exit code 1.
- **Moments (d),** KOM_HOLD=both KOM_PULL=120 KOM_PRESS=0: `moments-d.txt`, the whole output, exit code 1.

Exit code 1 means that moments were missed; nothing broke off. Missions 11 and 16 are not in the four files, because the tool passes over missions without a big moment. The first 32 games were interrupted once, for the test lab: games that were running then were played again from the beginning.

The work on the arrow, below, is interrupted. Its text and numbers are older than its patches.

Based on build 552917b. Task E's table of all sixteen missions, taken on c18095e, stands further down.

## Before and after, one line for each mission

Seconds one player loses in a whole game because of the marker, on average of all games. The same seeds before and after, alone and with four. Missions 10, 12 and 16 with seeds 1 to 6 (twelve games), the others with 1 to 3 (six games).

- **02 toll road:** 40 s before, 44 after. Jumps straight back: 1093 before, 52 after. Game 9:14 → 8:45.
- **04 new year:** 151 s before, 106 after. Back: 51 → 26. Game 14:57 → 15:59.
- **06 home court:** 26 s before, 25 after. Back: 90 → 42. Game 8:56 → 8:54.
- **10 epiphany:** 49 s before, 41 after. Back: 986 → 292. Game 10:18 → 10:03.
- **11 last mile:** 18 s before, 18 after. Withdrawn.
- **12 quiet floor:** 24 s before, 13 after. Back: 13 → 11. Game 5:18 → 4:42.
- **13 bus loop:** 145 s before, 44 after. Back: 167 → 6. Game 12:22 → 10:41, and six of six games end, not five.
- **15 open gym:** 58 s before, 19 after. Back: 40 → 5. Game 11:46 → 9:15.
- **16 first day:** 105 s before, 92 after. Back: 176 → 38. Game 7:57 → 7:16.

What the lines do not say:

- **02 and 06 save no time.** They stop the marker from jumping to and fro, and that is all they do. `engine.patch` does that too, for every mission at once. If it goes in, these two are not needed.
- **11 is withdrawn.** Over twelve games it was 18 s before and 18 s after. What it was made for does not happen any more on today's build.
- **12:** the author has mended the tower since. The old patch would have made it worse (17 to 21 s), so it is thrown away; the new one is ten lines and only about four players together.
- **13 had a dead end, not only a slow marker.** One of three games with four players never got off the garage; see the changes below. With the patch all six games end.
- **15:** half of the gain is no marker at all but a parked car, see below.
- **04 has a new act, “The road”,** and it is now the dearest place in the game: 108 s before, 78 after. What is left is the way its scene is built: they wait up there until the last of ten people has come, a minute or more. The games get a minute longer (15:00 before, 16:00 after), all of it in the bowl. On the old build that was because fewer players, led rightly, found the second cell and its prisoners; I did not count it again.
- **`engine.patch` alone saves no seconds** (all nine missions together 589 s before, 658 after; the difference is chance as far as I can tell). It stops the flicker: the marker jumps straight back 342 times and not 2268.

## Take over

- `tests/needs/arrow/02.patch`, `04`, `06`, `10`, `12`, `13`, `15`, `16`: one for each mission, for its author. `git apply tests/needs/arrow/13.patch`; each applies alone to build 552917b, and all of them together with `engine.patch`.
- `tests/needs/arrow/engine.patch`: for the owner of the engine.
- `tools/lab/arrow.ts`: one word mended. The build had renamed `w.dive` to `w.under`, and the tool stopped at once in every mission.
- `11.patch` is gone. The build also has two patches that are not mine, `tests/needs/arrow-11.patch` and `arrow-12.patch`: the second does not apply any more, its author has mended that line in another way.

## The changes

Under `content/missions/`. “New” means: made for this build.

| patch | where | what is wrong today | the change |
|---|---|---|---|
| 02, new | `02-toll-road/index.ts` `stretch()`; `cart.ts` | at the gap in the wall the marker turns round on the line x = 2550; at the cart on whether somebody holds it in this very tick | through the gap counts from 2556 and ends at 2540, or beside the gap; the cart counts as pulled for one second more |
| 04 | `04-new-year/index.ts` `beacon: 'light'` | 40 m behind bars that are shut | the bars, then the mouth of the tunnel, then the light |
| 04, new | `04-new-year/road.ts` `roadGoal` | the people call "wait" up to five times, and each time the marker turns round, thirty metres back and thirty forth; on the bank it changes with every slip | back to them once; after that it stays ahead, and they follow as they do today. Foot, edge and top of the bank stay reached |
| 06 | `missing.ts`, `roof.ts` | lost at 14 m and found at 14 m; one on the rope sends all four back under it | lost at 14, found at 7; only while at least half are still up |
| 10, new | `houses.ts`, `list.ts`, `moment.ts` | the nearest player changes from tick to tick; one edge at stair, ledge and ladder | whoever is nearest stays so until another is 4 m nearer; two edges on each line |
| 10, new | `index.ts` act `names` | the page lies right behind the wall of the waiting room, and they press against the wall | round the pillars, out by the door, then the page |
| 10, new | `places.ts` | six men of the crowd stand in the only gap of the barriers | they stand seven metres further on |
| 12, new | `door.ts` `follow()` | one counter, that of the first player in the list, also when he is the last on the stairs | a counter for each, and the marker of whoever is furthest. The author's own mending of the tower is kept as it is |
| 13 | `index.ts` `next` | the last group is on the top deck, and the marker hangs over the broken stair; between two groups equally far off it turns round | up the good stair, landing by landing; the same group until another is 15 m nearer |
| 13, new | `index.ts` act `tower` | **a dead end.** Above y 24 the marker is the edge of the deck, below it the stair. Where the deck has been shot through, the way to the edge goes down a ramp to y 21, and there everybody is called back to the stair. Four players went round for eighteen minutes, until the lab gave up | up is up until nobody is left up there |
| 15, new | `blanco.ts` | the way up and out of the house changes with every step on the stairs and with whoever is nearer | one of them leads until another is clearly further; roof, house and landing have two edges; when the banner is down the marker shows the way out of the house |
| 15, new | `works.ts` `job()` | between saddles, winch and horn it turns round with three steps to the side; the horn is five metres up; a wall stands before the winch | one job until it is done or another is 15 m nearer; the horn's nearer stair; the gap in the wall |
| 15, new | `index.ts` act `ridge` | not a marker: the street parks the car in a pit behind the house, and nobody drives out of it | the car stands on the meadow road |
| 16 | `king.ts`, `index.ts` | the marker at the foot of the ladder and not up it; the seat that is taken | up the ladder; gone once used |
| 16, new | `places.ts` `UP`, `king.ts` | the way up leads through the studio, right below the repair walk, and from there all the way back to the stair; on the roof's slope "up" ends with every slip | straight to the stair; up is up until everybody has been off the roof for four seconds |

## Where the arrow lay on build c18095e, all sixteen missions

96 games: sixteen missions, seeds 1 to 3, alone and with four. Seconds are what one player loses, the average of all six games of a mission; "alone, four" are the two crews. The marker is hidden nearer than five metres and shown for four seconds or while Tab is held, so a player loses more than the lab's person, who always knows where it is. Several findings at one place are one line, with the largest of them. Everything above four and a half seconds:

| s lost | alone, four | mission, act | what | place | first at | games | whose fault | patch |
|---|---|---|---|---|---|---|---|---|
| 75 | 85, 66 | 13 queue | no nearer | the group on the top deck (-622 25 -28) | 5:18 | 6 of 6 | marker: 11 m above a broken stair, the good one is 40 m on | 13 |
| 51 | 0, 103 | 12 dark | to and fro, somebody else’s, no nearer | stair tower, third floor (-397 9 19) | 7:06 | 1 of 6 | marker: turns round on the landing it leads to | 12 |
| 47 | 88, 6 | 16 king | no nearer, arrives, and nothing, to and fro | the attic, foot of the last ladder (-4 17 -11) | 5:23 | 6 of 6 | marker: at the foot and not up the ladder; hidden nearer than 5 m, so there is none | 16 |
| 46 | 20, 72 | 11 gold | arrives, and nothing, to and fro, no nearer | at the wall across the street (-1097 19 18) | 20:03 | 2 of 6 | marker: the end of this side of the street, where they already stand | withdrawn |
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

## Tested

All on build 552917b.

- 54 games before, 54 with the patches (seeds 1 to 3, alone and with four), 72 more for missions 10, 12 and 16 with seeds 1 to 6, 24 for the withdrawn 11, 54 with `engine.patch` alone, 48 with everything together.
- Each patch applies alone to this build (`git apply --check`), and with all of them in, `tsc` finds nothing.
- The missions' own tests with the patches in: toll-road, epiphany, gym, home-court, quiet-floor, gladiator, first-day, last-mile, road-04, life-11, life-12, life-16 and every-1, 2, 3, 5, 7, 8 pass. every-4 fails on mission 4, see Needs from others. Tests that fail with the patches and fail in the same way without them: life-13 (7 and 10), life-15 (“the house…”), life-04 (“life: all of it goes on…”), blanco-15 (“save and restore…”), fire-12 (“…somebody has killed the blind man”), every-6 (mission 14).
- `tests/sim` with `engine.patch`: 752 pass, 1 fails (“from 3 m/s he stumbles…”), and the same one fails without it.
- `tests/needs/arrow/arrow.test.ts`: the tool's own judge.

## Pictures, please

None needed for this.

## Needs from others

- **The authors of 04, 10, 12, 13, 15 and 16:** their patch. **02 and 06:** only if `engine.patch` does not go in.
- **`src/sim/acts.ts`, `src/sim/state.ts`** (`engine.patch`, with its test in `tests/sim/acts.test.ts`): a marker does not go straight back to where it was less than two seconds ago. It holds for every mission still to be written. It does not mend a marker at the wrong place.
- **Mission 4, a checkpoint loaded in “Out”:** two or three soldiers then stand two metres from where they stood the first time. `every-4` finds it on the untouched build with seeds 4 and 5 (`game(await level(), 4)` in `tests/missions/every.ts:156`), with seed 2 it happens to pass. With `04.patch` it fails with seed 2 as well, because people walk another way below. The patch only reads there and writes nothing.
- **A marker for each player** (not built): `snapshot.objective` is one for the whole crew, so with four people it leads one and misleads three. Mission 12 lost up to 103 s that way. It would mean calling `beacon` once for each player, with that player first in `c.players`. That touches the network format, so it is yours to decide.
- **`src/client/ui/index.ts:114`** (`away > 5`): a marker nearer than 5 m is hidden, also straight above. With `|| Math.abs(above) > 2.6` it would stay for whoever stands under a hatch or a ledge, and the little “up” beside it would still be read.
- **`tools/lab/run.ts`**: add `'arrow'` to the list `TOOLS`, then `npm run lab -- arrow 05` works as well. The file has the function it looks for.
- **Words, for the authors.** The marker is right and the goal says something else, or a name nobody has heard yet:
  - 08 “Silence the Herald”: the marker is at the rope one swings on. “Swing at the Herald” says both.
  - 12 “The list, seventh floor”: the marker is on the fifth for a long time, on the way up.
  - 06 “Get his keys”: whose?
  - 01 “The overpass”, 07 “The drum” and “The road bridge”, 08 “The theatre”, 11 “The porch light”, 15 “The war banner”: nobody says the name before it stands there. One spoken line before is enough.
  - 15: “The four with saddles”, “Across the field” and “Unhorse their captain” follow each other within five seconds when the ride ends early, in all six games.

## Open

- Six games are few. Where a line above differs by less than about ten seconds, it may be chance; that is why 10, 12 and 16 were played twelve times.
- Missions 1, 3, 5, 7, 8, 9 and 14 have no patch and were not played again on this build. Their lines in the table are those of c18095e.
- What remains in mission 2 (24 s at Ines) and at the wall in 16 (22 s) is not the marker: the lab's person hangs on the bonnet of a car, and in 16 they wait for the towers.
- Mission 11: whoever loses the car in the chase walks 900 metres on foot, fighting. That takes five to ten minutes, and in seven of twelve games the lab had to help. No marker mends that.
- The lab plays with `god` on and never runs out of arrows. What a wrong marker costs somebody who can die is not in the seconds.
- The lab’s person finds its way by the floor plan, not by eye. It loses less than a human at a marker behind a wall, and more on rubble, on stairs without a rail, and in a car. Whose fault a line in the table is, I judged by reading the game second by second; that is a judgement and not a measurement.
- The study rests on what a search says about the pages, because they could not be opened from here.
- Mission 9 has no patch. I tried two: no marker at the raised hand, and the same bend for whoever gets out for a moment. Both make people walk beside the van, and the mission’s own test (“the drive”) fails. The author’s marker is right; the short jump is its price.
