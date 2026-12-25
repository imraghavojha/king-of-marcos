# What a missed wall does to each caller

The miss happens only where a line meets the thin end or edge of a panel that has a door, a window or an outline. Of the lines that hit such an end, 26 % went through (test: 4,000 each). Of all lines that hit anything, about 1 in 500 to 700 (Locomotion's count). A line between two people who stand still keeps the same decimals, so a wrong answer stays wrong until one of them moves.

`covered` asks `ray`, so everything below is cured by the same repair. The answer "nothing there" is always the wrong one; a wall that isn't there was never reported.

## Players

| Caller | What a miss does |
|---|---|
| combat.ts:236, bullets | A player's bullet goes through the end of the wall and hits whoever stands behind it. **Yes, a player can shoot through.** |
| combat.ts:643, everything that flies | Grenades, rockets, bolts and arrows fly on through the end of the wall |
| combat.ts:454, 472, blows; 751, 756, fire on the ground | A player's blow or a fire reaches somebody behind it |
| combat.ts:541 to 571, explosions | Soldiers, players, cars and panels behind the end take the blast |
| players.ts:76, 105, 148, 180; runtime.ts:147, 284; acts.ts:212; vehicles.ts:72; hook.ts:121; drag.ts:19 | Using, picking up, helping up, getting in and pulling work through the end of a wall |
| core/level.ts:89, core/aim.ts:38 (client) | The camera and the aim point jump behind the wall for one picture. This is the flicker |

## Soldiers

| Caller | What a miss does |
|---|---|
| wits.ts:75; lost.ts:127; lookout.ts:24; population.ts:933; pressure.ts:293; front.ts:195 | He notices a player behind the end of a wall. **Yes, a soldier can see through.** |
| army.ts:964, 965 | He believes he sees his target, high or low, and keeps after it |
| army.ts:800, 805 | A bowman doesn't look for a free line, because he thinks he has one |
| army.ts:425 | He lets go of the shot. With combat.ts:643 the bolt can then really come through. **Yes, a soldier can shoot through**, but both lines have to miss, and they are not the same line |
| army.ts:749; plays.ts:134 | He begins a blow at somebody behind the end |
| army.ts:403, 902, 1355; ram.ts:11 | He walks straight at the end of a wall instead of round it, or a breaker finds no wall to break |
| kick.ts:96, 124 | A kicked man isn't stopped by the end; somebody hears it through the wall |
| charges.ts:59; specialists.ts:69 to 453; groups/ground.ts:86; groups/fits.ts:49; bosses/basis.ts:201, 262; bosses/archivist.ts:93 | Special soldiers and bosses act as if they had a free line |
| nerve.ts:71 to 337; car-cover.ts:40; mercy.ts:55 to 122; walls.ts:70, 78; slabs.ts:75; recovery.ts:235, 366 | He takes an open place for cover or cover for an open place; men behind a wall share his fright |
| navigation.ts:74 to 300; ways.ts:94; approach.ts:70 to 100; floors.ts:181; reserves.ts:92; roles.ts:131; lure.ts:178; pastime.ts:75; population.ts:117 | A straight way that isn't one: he walks against the end and has to be freed by the walking code |

## The rest

| Caller | What a miss does |
|---|---|
| director.ts:54; blocks.ts:15; squad.ts:116; answers.ts:427 to 628; runtime.ts:239, 264 | Somebody counts as seen or near although a wall is in between |
| land.ts:369; front.ts:113; choice.ts:73; audio/space.ts:115 | A roof is missed only at its very edge: outdoors instead of indoors |
| parked-combat.ts:34, 79 | A parked car behind the end is hit |
| audio/space.ts:120 to 189; audio/steel.ts:77; audio/engine.ts:100 | A sound isn't muffled for a moment |

## Where else the comparison sat

| Place | Fault | Repair |
|---|---|---|
| world.ts `ray` | see above | point brought back onto the panel (`faceCovers`) |
| world.ts `blocked`, walls with an outline | a body gets into the end of the wall: 7 of 69 ends in mission 12 | the same |
| client army/land.ts, fallen bodies | a limb isn't pushed out of the end of a wall | `faceCovers` |

Looked at and left alone: `rayPanel` in city-load.ts (only the broad faces, only used by tests), wounds.ts (0.2 m of play already, only pictures), moving pieces in course.ts and parked cars in parking.ts (they never ask a second time after the hit).

Not in this patch: exactly on the seam of two floors `groundHeight` finds neither (17 % of such points in mission 1, 12 % in mission 12), and `blocked`, `missingRoof`, `sheltered` and the columns in floors.ts ask the same way. The same repair cured the holes, but then one soldier in 144 got stuck for good on the winding staircase of stairs.test.ts. It needs its own work and its own commit.
