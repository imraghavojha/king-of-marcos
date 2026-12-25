next, 4 of 4 missions, WHAT LOOKS BAD: mission 7 on 8b7418c6 can be finished, but in `horse` whoever steps off the glass boat at 472,-39,165 does not get back on it (7 of 23 games, 60 to 170 s, trial 32 s at most), and at the drum (475,-44,100) most are held 10 to 27 s. Missions 5, 8, 10: nothing new that stops anybody. Lab, finished: 05: 14/16 on 53d2176c (stopped for the time, not all games played), 05: 23/25 on ea800de7, 07: 23/25 on 8b7418c6, 07: 22/25 on ea800de7, 08: 23/25 on 53d2176c, 08: 23/25 on ea800de7, 10: 23/25 on 53d2176c, 10: 23/25 on ea800de7 `next-lab-b.md`
next, part 5 of 5, new red 0. `next-rest.txt`
state: ready
DRUM, MISSION 7, OLD AGAINST NEW GROUND: THE GROUND STAYS, by the lead's rule. All 20 games ended, and the median is 103.0 s on both sides (limit: a quarter slower).
Only the act `drum`, begun in the act itself at 458,-41,45, ordinary player (the control's `seeker`), at most 600 s. New: 352bcf3e. Old: 8f79dc73 with the pack of its own inputs.json. Between the two only the pack differs.

| seed | s in `drum`, old | new | ended |
|---|---|---|---|
| 1 | 165.2 | 168.1 | both |
| 2 | 110.0 | 110.0 | both |
| 3 | 107.3 | 107.3 | both |
| 4 | 86.8 | 86.8 | both |
| 5 | 98.7 | 98.7 | both |
| 6 | 87.4 | 87.4 | both |
| 7 | 89.0 | 88.2 | both |
| 8 | 256.4 | 166.5 | both |
| 9 | 206.5 | 206.6 | both |
| 10 | 66.5 | 66.5 | both |

Median 103.0 old, 103.0 new; mean 127 old, 119 new. The new ground is slower in 2 of 10 pairs (by 2.9 s and 0.1 s), quicker in 2, the same in 6. So step 2 falls away and there is no drum-places.txt.
The 284 s of the control in `drum` in the whole mission were one game with one seed; the old ground has such a slow one too (seed 8, 256 s).

step: THE GROUND, 352bcf3e (branch cloud/trial-ground), done.
MISSION 1: finished. All 43 games; control, 2 strangers and 33 of 33 others got through. No standstill in the lab's list. Beside de81cabf: the ground under it is the same to the centimetre (575,148 places, 0 differ), the control needs the same 630 s. New are 5 of 7 `moment` games that miss parts of the car chase in `run` (`quiet`, `wing`, `front`, `corner`, about 3580,-32,-340; de81cabf 0 of 7). They miss the same parts on the OLD ground with this code: not the ground, but the newer player who makes them, or the code. Falls of 6 to 9 m, all survived, from the upper floor of the house: 3507,-32,-277; 3509,-32,-292; 3513 to 3519,-32,-297 to -302. Two men stacked 3583,-32,-301; standing in `drive` for 2 s without the act beginning 3262,-31,-270. Output: `ground-01.txt`.
MISSION 7: finished. 39 of 43 games (3 stopped by the lab's computing limit, 1 had no time); control through, 29 of 29 others through, 2 strangers not (nor on de81cabf). The control through the whole mission, seeds 1, 2, 3: old ground 676, 787, 1002 s, new 1027, 776, 697 s: no pattern. 28 of 132,951 places differ, by up to 0.65 m, none newly blocked. Stands for 10 s: 475,-44,100 and 476,-43,98 (`drum`, old ground too), 445,-41,207 (`tide`), 472,-40,153 (`horse`), 443,-42,187 (two men stacked). Hangs in the air for 1.5 s: 464,-40,54 to 62 (`drift`), old ground too. A stranger stands 9 min at 433,-43,208 (`dam`); the ground there is unchanged. One `moment` game misses `run` (46% in sight, half is needed) at 467,-44,55; the newer player made it. Output: `ground-07.txt`.
NOT PLAYED YET, AND THERE THE GROUND REALLY CHANGED: along the ways of the de81cabf games MISSION 12 (71 places, 25 newly blocked, about -480,60), 13 (162, 62 newly blocked, about -480,40 and -500,40), 16 (47, 7 newly blocked, about -140,0 and -380,40).
TESTS on 352bcf3e: people 22 of 22, people-in-mission green, tests/characters 10 of 12. Red: players-hands (only `the hand closes in 800 ms`, the TEST) and physical (`the aim is not left alone`, 21.5 mm, 12 allowed; red on de81cabf too). Reasons in `tests-68b1e00a.txt`.

the tests on 68b1e00a (branch trial): the bare list is in `tests-68b1e00a.txt`, 16 red, 8 old, 8 new, with reasons. The buildings below are unchanged since 6c2f55b
## Take over
`tools/city/heroes/quad-comal/`: rooms on all three floors, the mirrors, the cave, new ground cuts under the house, blinds, `clear`. White brick as before.

`tools/city/heroes/quad-math/`: rooms on all five floors, machine room, the proof, new ground cuts under the house, brick, blinds, `clear`.

`tools/city/heroes/quad-derrick/`: rooms on all four floors, corridors, the site in Pickard Street with new ground cuts (the old three unchanged, in front), brick, blinds, `clear`. It uses `quad-math/{pieces,panes}.py`, so take both folders together.

`tools/city/heroes/landmark-roy/` as it is: it replaces the shell. Outside, five levels of rooms, the glass joint to the twin, 179 lamps in 16 circuits, places, and the set `occupied` with the great gun aimed at Old Main. `NOTES.md` says what is sure and what is guessed.
## Tested
**quad-comal**
- `places.test.ts` 3 of 3: all 512 panels of before keep name, number, place, size, opening and strength; places are the same.
- `model.py`: 1,058 panels, near 15,488, glass 408, inside 67,346, far 68. No thing stands in a wall, a doorway or another thing.
- `walk.ts`: 4 routes of 4 on the ground floor; in and out by the Quad porch with the door open. The flood fill reaches every named place. The two upper floors have no stairs, see "Needs from others".
- With the switch `STAIRS` on: up, down and along both corridors, 4 routes of 4, and the flood fill reaches both floors.
- `collapse.ts`: without all furniture nothing falls; the worst single wall costs 1; without the lowest walls and partitions all of the house falls.
- Looked at in my crude renderer only. The mirrors close the view from one side there and are open from the other; how the game's glass looks in front of them has to be seen.

**quad-math**
- `places.test.ts` 3 of 3: all 777 panels of before keep name, number, place, size, opening and strength; places are the same.
- `model.py`: 1,327 panels, near 15,798, glass 636, inside 59,794, far 64. No thing stands in a wall, a doorway or another thing.
- `walk.ts`: 5 routes of 5 on the ground floor. The flood fill reaches every named place inside. The four upper floors have no stairs, see "Needs from others".
- Found on the way, in the old model too: nobody could walk in through the south door, its sill stood 7 cm too high. A thin slab before the door (`in.sill`, new panel) cures it; in and out tested with the door open. The flood fill still stops there, because it does not climb 7 cm in a doorway.
- With the switch `STAIRS` on: up, down and along all four corridors on foot, 6 routes of 6, and the flood fill reaches all floors. It had first stopped at a slit of 13 cm at the head of each flight, which is closed now.
- `collapse.ts`: without all furniture nothing falls; the worst single wall costs 4; without the lowest walls 450 floors, roofs and walls fall.
- Windows: no curtains, 52 % off-white blinds. Looked at in my crude renderer only.

**quad-derrick**
- `places.test.ts` 3 of 3: all 2,309 panels of before keep name, number, place, size, opening and strength; places, circuits and sets are there; whoever stood somewhere in missions 12 and 16 still stands there. It caught my first hole, which lay in the lane of mission 16; the hole is now 4 m further east.
- `model.py`: 2,851 panels, near 58,182, glass 1,036, inside 119,944, far 1,138. My own check for things that stand in walls, doorways or each other: none.
- `walk.ts`: 8 routes of 8, among them mission 16's way through the house, the way between fence and house, past the hole, down into it and out again, both stairs. The flood fill reaches all named places; with all doors closed all of the house; `--ways` in three parts: no place hangs on a single door.
- `collapse.ts` (new, in `quad-math`): without all furniture nothing of the house falls, without the set `site` nothing falls, without the lowest walls 690 floors, roofs and walls do. The worst single wall costs 27; it is an old one.
- Windows: 474 panes, by the shader's own formula no curtains, half with off-white blinds. `tsc` clean.
- Looked at in my crude renderer only; light and night are not judged, nobody has played in it.

**landmark-roy**
All on the model as pushed.
- `model.py`: 3,202 panels, near 58,670, glass 372, inside 116,878, far 90. Compiles; one `check:` line (panels still standing without the ground storey), the same one Ingram has.
- Both Mitte buildings staged together, twin at 11bdc23: my 17 routes pass, and one walk from my forecourt reaches all 268 named places of the two buildings, through the joint. With all closed doors left closed, nine stay out: my clean room group and six of the twin (roofs and annex), which have doors.
- Rooms, floor by floor, in my own renderer at eye level. Found and changed: seven offices on the fourth floor had one row of desks and bare carpet (now screens, filing blocks, long tables, boards on wheels, bookcases); the lift lobbies and the upper link were empty (planters with benches, standing boards, machines); the corridors were bare (lockers, framed drawings); three rooms toward the link and the preparation room were thin; the directory in the hall had a column through its text. Nearly all of it is waist or chest high, so it is cover too. A clash test finds no new piece in a wall, a column or a doorway.
- Windows: a test reads the compiled panes and runs the shader's own formula over every seed and five angles. Curtains: 0.001 % of the cases. Off-white blinds 52 %, nothing 48 %.
- `quad-kit/walk.ts landmark-roy` on this branch alone: 15 of 17 routes, the two into the twin need the new twin.
- `science-kit/walk.sh landmark-roy 34,-20,2.5 --shut`: with all closed doors left closed everything is reached but the clean room, its gowning room and the powder in it, which are meant to be shut. `--ways`, all four parts: no named place hangs on a single door.
- `collapse.ts`: the worst single wall or column costs 20 floors, roofs and walls; a row of 12 columns along a corridor takes its strip down through all four storeys. Without the set `occupied` nothing else falls.
- `tsc --noEmit` clean. `tests/sim` 302 of 302, `tests/core` 13 of 13, `tests/lab` 32 of 32. `tests/characters` fails here (1 of 1) because `assets/built/characters/players/raghav_home.json` is not in the repository; it says nothing about this building. Not run: `tests/missions`, `net`, `render`.
- I looked at it only in a crude renderer of my own (shapes and colours, no light). Looks, lamps and the night are not judged, and nobody has played in it.
## Pictures, please
**quad-comal**, inside with lamps on, fov 80:

| view | camera | target |
|---|---|---|
| The hall from the corridor | -165.9, -7.8, -13.9 | -165.0, -8.2, -6.7 |
| Room with the mirror | -194.6, -7.8, -17.2 | -188.8, -8.3, -15.7 |
| Behind the mirror | -188.8, -7.8, -19.1 | -189.0, -8.6, -12.7 |
| Behind the observers | -187.1, -7.8, -19.2 | -186.7, -8.5, -14.0 |
| Upside-down room | -172.7, -7.8, -11.2 | -168.8, -7.4, -6.2 |
| The cave, by night too | -178.1, -7.8, -23.6 | -174.5, -8.5, -14.5 |
| Points and lever | -184.5, -7.8, -9.4 | -186.9, -9.0, -3.9 |
| Library with stove | -197.8, -7.8, -8.1 | -195.2, -8.6, -2.8 |
| Second floor, dreams | -174.1, -3.6, -11.0 | -180.2, -4.0, -3.7 |
| Second floor, the duck | -154.7, -3.6, -23.4 | -161.0, -4.2, -19.3 |
| Third floor, the ship | -179.2, 0.7, -31.9 | -173.8, -0.4, -19.7 |
| Front from the Quad | -157.1, -8.4, 18.5 | -172.1, -4.2, -3.3 |

**quad-math**, inside with lamps on, fov 80:

| view | camera | target |
|---|---|---|
| Entrance hall toward the machines | -358.2, -1.5, -14.2 | -360.0, -1.9, -27.1 |
| Machine room from the west door | -364.6, -1.5, -24.9 | -363.1, -1.9, -32.7 |
| The printer and its paper | -351.6, -1.5, -27.2 | -365.0, -2.2, -32.4 |
| The proof | -345.9, -1.5, -22.4 | -351.1, -2.1, -19.2 |
| Where it stops | -349.4, -1.5, -17.4 | -347.4, -2.0, -23.4 |
| Second floor, chairs | -358.9, 2.1, -26.4 | -352.2, 1.5, -34.2 |
| Third floor, bodies | -366.6, 5.7, -20.3 | -370.1, 5.2, -10.5 |
| Fourth floor, arcade | -372.3, 9.3, -19.3 | -363.3, 8.5, -12.5 |
| Fifth floor, house of cards | -366.4, 12.8, -20.3 | -370.2, 12.1, -11.5 |
| South front | -351.2, -1.3, 9.1 | -357.9, 4.2, -10.2 |

**quad-derrick**, the site also by night:

| view | camera | target |
|---|---|---|
| Site from the west, over the barriers | -346.0, 1.7, -45.6 | -316.2, -2.3, -49.7 |
| Site from the east | -287.5, 1.7, -60.8 | -308.3, -4.3, -50.8 |
| In the hole, by night too | -317.2, -3.1, -49.6 | -309.3, -3.8, -50.7 |
| Lecture hall 201, The sky | -321.6, -1.9, -22.7 | -337.7, -2.9, -15.4 |
| Lecture hall 202, The earth | -316.0, -1.9, -26.1 | -299.7, -2.7, -32.9 |
| The town in relief | -314.3, -1.6, -16.7 | -308.3, -2.8, -21.9 |
| Third floor corridor, good day | -296.1, 1.7, -6.5 | -329.8, 1.0, -1.9 |
| Cave club, fourth floor | -299.9, 5.4, -33.8 | -302.3, 5.1, -26.7 |
| Seedlings, fourth floor | -318.0, 5.4, -5.5 | -332.8, 4.3, -9.1 |
| South front from the Quad | -299.1, -2.3, 43.8 | -315.3, 0.7, 0.6 |

**landmark-roy**

Day 28 December, clear, 10:30, fov 60. World metres. Inside with lamps on, fov 80; the third floor, the forge and the gun bay also by night with the circuits `works` and `machine` off.

| view | camera | target |
|---|---|---|
| SE, forecourt corner | -774.2, 19.0, 117.4 | -772.1, 23.3, 79.3 |
| NE, Comanche Street | -731.4, 15.0, 23.5 | -755.7, 20.3, 38.6 |
| NW, yard | -782.0, 13.8, 11.2 | -781.2, 22.3, 40.9 |
| SW, long stair from the street | -863.3, 13.9, 42.1 | -829.5, 19.3, 51.3 |
| S, link and court | -825.5, 19.0, 61.3 | -808.8, 23.3, 41.1 |
| Roofs | -705.0, 57.3, 48.1 | -775.7, 29.3, 49.5 |
| Hall and pendulum | -774.7, 19.4, 83.2 | -787.0, 20.3, 84.0 |
| Hall from the gallery | -776.9, 24.3, 81.2 | -790.5, 22.3, 80.4 |
| Lecture hall | -792.9, 23.7, 75.0 | -804.1, 20.7, 61.6 |
| Mechanics laboratory | -783.5, 19.2, 47.2 | -783.2, 18.8, 34.5 |
| Printers | -808.1, 24.3, 51.8 | -811.4, 23.1, 63.0 |
| Clean room | -785.3, 24.2, 69.6 | -785.8, 23.3, 56.4 |
| Laser laboratory | -796.1, 29.1, 58.5 | -783.7, 27.9, 57.1 |
| Plasma ball | -780.1, 29.1, 57.9 | -781.4, 28.3, 66.7 |
| Room for sound | -768.1, 29.1, 50.5 | -768.9, 28.3, 61.0 |
| Plan table, fourth floor | -785.6, 34.0, 75.6 | -785.0, 32.7, 87.5 |
| Link, second floor | -806.3, 24.3, 46.3 | -813.5, 22.8, 30.4 |
| Great gun | -756.1, 13.6, 21.5 | -756.3, 14.3, 32.2 |
| Gun from behind, north window | -760.7, 13.6, 33.1 | -749.2, 17.1, 31.0 |
| Forge | -769.0, 13.7, 33.4 | -766.4, 13.1, 44.8 |
| Lathes with siege bolts | -749.7, 19.5, 50.7 | -741.8, 18.7, 48.8 |
| Hall with the set | -788.2, 19.5, 86.5 | -777.0, 22.3, 79.9 |
| Plan of attack | -799.3, 19.9, 68.0 | -804.7, 19.5, 62.1 |
| Tower banner, forecourt | -772.6, 19.3, 107.6 | -775.0, 29.3, 82.1 |
| Offices, fourth floor | -790.1, 33.9, 40.3 | -778.4, 32.7, 39.6 |
| Lift lobby, second floor | -778.4, 24.2, 77.1 | -767.6, 23.3, 66.7 |
| Link, fourth floor | -800.3, 34.1, 39.8 | -817.8, 32.9, 31.7 |
| Lockers, entrance corridor | -800.1, 19.4, 57.3 | -787.2, 18.7, 71.6 |
| Joint, entrance floor, steps and ramp | -810.6, 19.5, 40.0 | -816.7, 17.5, 29.3 |
| Joint, second floor, ramp over the well | -812.2, 22.9, 25.7 | -811.1, 22.3, 33.6 |
| Joint, from the twin's side | -817.8, 18.2, 29.7 | -810.1, 18.1, 34.0 |

To know: the four fields, the link and the tower slot have frames without a drawn pane (`clear`, as in Ingram), so that one sees the hall and the stairs. The other windows use the game's glass.
## Needs from others
- **To decide: stairs in Mathematics and Comal.** Neither shell ever had stairs, and the floors were to stay as they are, so the four upper storeys of Mathematics and the two of Comal are furnished but cannot be reached on foot. `STAIRS = True` in `quad-math/model.py` and `quad-comal/model.py` puts a stairwell in (tested, see above). It cuts eight and four old floor tiles down to strips, so the records of `places.test.ts` would have to be made anew. Both are off until you say so.
- The place notes "exterior only" (Mathematics, south door; Comal, Quad porch) are no longer true. I left them because the record of the places holds them.
- `docs/CAMPUS.md`: Mathematics and Comal have rooms now. It lies outside my folders.
- `build` holds `landmark-roy` as of 45a8c64. The corrections after it (name MITTE, brick, blinds, `clear`, rooms; a5f0689) are on this branch only.
- The settled trees: `clear` in `quad-derrick/hero.json` frees the site and the north door; it takes effect with `settle.mjs`.
- `mitte-joann`: nothing to change at the joint. Our openings stand on yours: middle -818.15, 29.18, 3.0 by 3.0 m, floors 16.50 and 21.30, no doors. Our window on the third floor sits opposite yours at y 27.25 to 28.80. Your bridge ends beside the head of the long outside stair, so I left out three pieces of my white rail there; please keep the 1 m between your rail and the stair free.
- The name is MITTE again here (wall, sign, notes). `content/names.ts` needs nothing. `mitte-joann` wrote MITTA into `TITLE` because of my earlier note and has to take it back; I have told that session, but at 11bdc23 it still reads MITTA.
- Brick of the pair: here `brickTan#d0b9a2@0.22`; reveals and low walls `brickTan#c8b19a@0.3`. I have sent the twin exactly these strings; at 11bdc23 it still has `brickTan#c9b594@0.25`, so the two do not match yet.
- `src/client/world/buildings/material.ts`: there is no kind for offices on `build`. `kind` comes from a hash of panel number and building, so a hero cannot choose it, and four panes in ten get curtains. I got round it in my folder (`panes.py`: each pane states its size and says it sits near the middle of its window, so curtains start outside it). For all buildings a proper kind would be better. Proposal: panes of heroes with a dirt value from 0.6 to 0.84 (`glass#93a4ad@0.7`, which means nothing today) are offices: `const office = step(0.6, vInfo.y).mul(sized.oneMinus())`, then multiply `cloth` by `office.oneMinus()` and take `select(kind.lessThan(0.3), 1, select(kind.lessThan(0.6), mix(0.2, 0.7, other), 0))` for `drawn` when it is set. Then `panes.py` can go.
- For everybody with open (`clear`) panes: rooms marked `inside` are drawn only within 7 m (`INSIDE` in `index.ts`). From further off one looks through an empty shell at the sky. My glass corner and the link had that. `seen.py` in my folder finds what shows from outside and moves it to the outside mesh. The twin's glass front has the same `clear` panes.
- `tools/city/ground/structures.py`: it gives the stairs `w470323297`, `w474907077` and `w474907078` dark rails of its own. My white pipe rails from the pictures stand 0.25 m outside them. Leaving its rails out for these three ids would be better.
- The engine: the pendulum hangs from its wire (`pendulum.wire`, bob `pendulum.bob`) and falls when the wire is shot, but a panel cannot swing. Turning both together about the wire's top (local 21.8, -21.8, 16.3) by about 6 degrees with a period of 7.2 s would do it; the ring leaves room for a swing of 1.8 m.
- The engine: sparks at the anvil (building 0.3, 18.2), the furnace mouth and the three lathes; `PLACES.md` has the world coordinates under "Occupation".
- `docs/CAMPUS.md`: the row of c64495 is no longer a shell. It lies outside my folder, so I left it alone.
## Open
- The long stair keeps the even slope of the terrain; the pictures show landings. That is in the ground builder, not here.
- Outside is at 58,700 of 60,000 triangles, because the hall now counts there; inside at 116,900 of 120,000. Both are nearly full.
- Trees: `clear` in `hero.json` now also frees the ramp east of the forecourt, the head of the long stair and the outside stair to the machine hall. It takes effect with `settle.mjs`. Trees beside the paths stay.
- The big north window still has its glass while the gun looks through it. Hiding a set cannot put a pane back, so the first shot has to break it.
- `site.json` and `counts.json` in the folder come from the old shell. Nothing of mine reads them; I did not make them, so they are still there.
