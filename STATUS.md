state: ready
step: **measured the answers to habits, missions 07-10, 32 games** (`balance3/`, next section). Before that missions 05-08, 144 games (`balance2/`). The buildings are ready as before: **quad-academic, quad-nueces and quad-brazos are ready**: rooms dressed, no place, door or panel name moved. **south-admissions** and **south-chill-plant** are ready too (set `occupied` in all). Commons, Jones and Education stand unchanged since the second round; Commons only gained `furnish.py`.
## Measured: does the army answer strong habits?
`tools/lab/answers.ts` from commit c77885ae of `build`, in a worktree of its own after `tools/cloud/setup.sh --no-check`. Missions 07 to 10, seeds 1 and 2, habits still,blast / far,officer / roof,indoors / run,wheels, one player, 12 minutes at most. `balance3/answers-07 08 09 10.txt` holds every game, `balance3/sum-07 08 09 10.txt` this table:
```
mission                   games  seen in  groups sent  two at once
07-high-water                 8       0%          0.0          0 s
08-command-performance        8       0%          0.0          0 s
09-top-down                   8      25%          0.3          0 s
10-epiphany                   8       0%          0.0          0 s
all                          32       6%          0.1          0 s
```
**Games that did not run: none.** 32 of 32 have their ANSWERS line, exit code 0, nothing on the error output. The longest took 76 s.

**Hardly ever.** An answer was sent and seen in 2 of 32 games, both 09-top-down with seed 1: `still` at 3:14 and `roof` at 3:18. The script's own aim is one seen in every second mission. Never two at once, as wanted.
In 18 of 32 games the army had chosen a habit to answer (`wanted`, seconds), yet in 16 of those 18 no group carried the answer, at most 459 s long (08, seed 2, roof,indoors). What was sent was also seen, so the gap lies between choosing and sending. I did not look for the cause and repaired nothing.

| | Games | Chosen in | Chosen for | Groups from the director | With an answer | Seen in |
|---|---|---|---|---|---|---|
| 07-high-water | 8 | 2 | 201 s | 37 | 0 | 0 |
| 08-command-performance | 8 | 6 | 939 s | 18 | 0 | 0 |
| 09-top-down | 8 | 5 | 305 s | 16 | 2 | 2 |
| 10-epiphany | 8 | 5 | 786 s | 25 | 0 | 0 |
| still,blast | 8 | 6 | 810 s | 23 | 1 | 1 |
| far,officer | 8 | 4 | 362 s | 23 | 0 | 0 |
| roof,indoors | 8 | 5 | 867 s | 25 | 1 | 1 |
| run,wheels | 8 | 3 | 192 s | 25 | 0 | 0 |

7 games reached the 12 minutes (5 of mission 07, 2 of 08); the other 25 ended earlier because no objective was left, some after 2.4 minutes, which leaves little time for an answer. Two seeds and a bot as player: the numbers show whether answers come at all, not how often people will meet one.
## Measured: missions 05 to 08
`tools/lab/downs.ts` from commit 68df7536 of `build`, in a worktree of its own after `tools/cloud/setup.sh --no-check`. Missions 05 to 08, 1 to 4 players, easy, regular, hard, seeds 1 to 3, five minutes at most. `balance2/all-05-08.txt` holds every game, `balance2/sum-05-08.txt` this table:
```
                          games  downs/10 min/player  encounters/10 min  same group  same goal  hurt/min  unseen
05-still-water               36                  0.1                0.0          0%         0%         5     42%
06-home-court                36                  0.5                5.0         14%         0%        16     38%
07-high-water                36                  4.7                7.8          1%         3%        49     26%
08-command-performance       36                  6.7                8.4          1%         0%        88     13%
all                         144                  3.2                5.5          4%         1%        41     20%
easy, 1 player               12                  1.9                4.1          0%         0%        40     11%
easy, 2 players              12                  2.8                4.3          0%         0%        41     15%
easy, 3 players              12                  1.1                5.6          0%         0%        22     24%
easy, 4 players              12                  3.1                4.2          5%         0%        37     21%
hard, 1 player               12                  3.3                5.1          0%         0%        53     20%
hard, 2 players              12                  3.7                5.3          3%         0%        50     22%
hard, 3 players              12                  3.4                8.6          9%         2%        42     21%
hard, 4 players              12                  4.1                5.8          3%         0%        43     19%
regular, 1 player            12                  3.0                4.5          0%         0%        51     14%
regular, 2 players           12                  2.3                6.3          3%         3%        40     22%
regular, 3 players           12                  2.0                6.9          9%         6%        32     24%
regular, 4 players           12                  5.0                5.0          7%         0%        53     21%
```
**Games that did not run, ended with an error or hung: none.** 144 of 144 have their GAME line, exit code 0, nothing on the error output, no `stopped`. The longest took 65 s, the mean 27 s.

Are the levels three games? Checked first with 05-still-water, seed 1, two players, and a hash of players and army for every second: the level reaches the game, but **there regular and hard were the same game to the last second**; easy differed after 100 s. In 06 and 07 (seed 1, two players) regular and hard part after 5 s and 22 s. Among all 144 games the output is the same for two levels only in mission 05:
- regular = hard: 1 player seed 2, 1 player seed 3, 2 players seed 1
- easy = regular: 1 player seed 3 (so all three levels are alike there)
- easy = hard: 1 player seed 3, 2 players seed 3

By mission and level, downs per 10 minutes and player / damage per minute and player, 12 games each:

| | easy | regular | hard |
|---|---|---|---|
| 05-still-water | 0.2 / 5 | 0.1 / 5 | 0.2 / 6 |
| 06-home-court | 0.2 / 11 | 0.2 / 15 | 1.1 / 21 |
| 07-high-water | 2.7 / 38 | 4.5 / 48 | 6.8 / 61 |
| 08-command-performance | 5.8 / 75 | 8.2 / 101 | 6.2 / 86 |

To notice, nothing repaired:
- Mission 05 had no encounter from the director in any of its 36 games and almost no damage. That is why its levels hardly differ.
- Mission 08 is harder on regular than on hard in these games. With three seeds that may be chance.
- 73 of the 144 games ended before five minutes, because no objective was left: 27 of mission 05, 28 of 06, 13 of 07, 5 of 08. The table counts by minutes played.
- Rows by crew and level add the four missions together. Bots play, so the numbers compare versions; they do not say what people feel.
## Take over
`tools/city/heroes/landmark-commons/`: `model.py` (structure, places), `outside.py`, `dress.py` (inside and the army), `pieces.py` (shared by all three buildings), `hero.json`, `ground.json`, `lights.json`, `PLACES.md`, `NOTES.md`. Build: `python3 tools/city/heroes/landmark-commons/model.py`, then `hero.ts build`.
`hero.json` of Commons was turned by half a turn: +y is now the real front, toward the Quad.
`tools/city/heroes/landmark-jones/` and `tools/city/heroes/landmark-education/`: the same files, on `landmark-commons/pieces.py`.
`cuts` in all three `hero.json` are written by `model.py`. They now hold many small squares: the terrain grid is 2 m wide, and a cut that ends at the wall leaves earth sloping into the room. Take the new cuts together with the new models, not one without the other.
`clear` in all three `hero.json` is written by `model.py` too (`P.clear`): paving, steps, decks and 2.5 m before each door. Planting beds are left out.
`tools/city/heroes/south-admissions/`: the same files, and `mini.json`, the campus at 1:200 boiled down from the game's own map for the model on the table. `landmark-commons/pieces.py` gained `Turned.text` and `down`; nothing in the three older buildings uses them.
`tools/city/heroes/south-chill-plant/`: the same files. Take `pieces.py`, South Admissions and South Chill Plant together: both now use `down` from there.
`tools/city/heroes/quad-academic/`, `quad-nueces/`, `quad-brazos/`: `rooms.py` is new and is called last in `model.py`. **Take `landmark-commons/furnish.py` and `landmark-commons/pieces.py` with them**: the rooms are built with both. `keep.json` is the state before the dressing; do not record it again to silence a test.
## The three quad buildings
My look at them as a critic: bare walls and floors in one tone, the same table everywhere, most of the upper rooms empty, the army only outdoors. Now each room has a use one can read from the door; which use is guessed throughout (`NOTES.md`).
- **Academic**: The Den with counter, slatted ceiling and lamps; a games room left from the student center of 1977; services, copy corner, lost and found; writing center; student radio with a studio; two classrooms, a debate room, tutoring, a show about 1977, a video studio. `occupied`: the king's hounds in The Den, scribes at his memoirs, a lesson in taking hills. 1947 panels, 58,790 triangles outside (as before), 118,743 inside, 122 far.
- **Nueces**: lobby with phone lockers and queue ropes, ID check, proctors' cameras, the lab with numbered screens; upstairs the vault of old tests, question writers, press room, director, cubicles, meeting room, the police's old rooms with the evidence cage. `occupied`: an exam with one question. 783 panels, 24,870 outside, 113,782 inside, 58 far.
- **Brazos**: hall with Christmas tree and map, library, music room with a stage, offices, archive and boiler. `occupied`: war drums, horns, loot. 499 panels, 18,722 outside, 45,802 inside, 58 far.

Proof that nothing moved: `quad-*/places.test.ts`, 7 tests each, 21 of 21 pass. They compare places, panel names with position, size and opening, both sides of every opening, light circuits and walking routes with `keep.json`, with the army there and without it. While I worked they caught furniture standing in doorways and on a route several times; the furniture moved, not the record.
Walked (`--ways`): Nueces "all good". Two places have a single door, and had it before the dressing (I walked the old models too): Brazos's south-east balcony and Academic's outer bridge. Without `occupied` every place is reached in all three. One real repair: a slot 40 cm wide at the double door of Brazos's archive now has a threshold; before it, archive and stair foot had one way in.
Collapse: Academic, all south ground walls (68) bring down 391, the plaza's glass wall 129; Nueces, the lab's wall (15) 70; Brazos, all archive walls (36) 274, the corridor's wall 4.
A guard in `furnish.py` stops the build if anything of the army is drawn on a panel of the house, where it would stay when the set is off. That had happened in all three (slogans, an empty board, dog bowls); it is fixed.
**Missions 12 and 16**: no coordinate of either lies inside these three buildings. Mission 12 plays in Alkek, 16 on the Quad, the hill and Old Main; its area `hill` contains Academic, `south` the north terrace of Nueces. If you know of a use I missed, the names and places are unchanged anyway.
## South Admissions
There is no photo, so nearly everything but outline, heights, roof shapes and ground is guessed; `NOTES.md` lists which is which. House: stripped lobby, model of the campus under its plastic, brochures on pallets, in the bath and down the chute into the skip in front. Annex: call room, copy room, mail room knee-deep in leaflets. With `occupied` the king recruits in the lobby and the generals use the model as a war table.
675 panels, 38,351 triangles outside, 58,595 inside, 242 far. Walked with and without `occupied`: every place reached, every room by two routes; only the balcony has a single door. 33 doorways without a slot. Earth above the floor: none inside, 1.2 % of one cut at the annex's entrance paving, at most 0.34 m. Collapse: 63 ground-storey walls gone bring down 127 more panels; five annex columns 13; the whole south wall 7. `stage.ts` says 279 panels still stand with the ground storey gone: it leaves floors standing, and the walls rest on them.
## South Chill Plant
No photo of the front, so the street sides and the whole inside are guessed; outline, heights and roofs follow survey and aerial picture (`NOTES.md`). Machine hall two floors high with four chillers, mains with blue and red bands, gallery and control room; a wing with workshop, water treatment, lockers, switch room and batteries; three cooling towers one can walk into, two of them raining, the middle one stripped; a fenced yard with two transformers. With `occupied` the hall is frozen over and serves as the king's larder.
843 panels, 41,951 triangles outside, 84,418 inside, 208 far. Walked with and without `occupied`: every place reached by two routes. 78 doorways, no slot a person fits into. Earth above the floor: 0.2 % of the cut, at most 0.22 m, outdoors. Collapse: one hall column brings down nothing, all three 33 more; the south wall of the hall 43; the west wall of the towers 41; all ground-storey walls 327.
The pools are only a picture of water, ankle-deep; the ice does not make anybody slip.
## Changed after the first pictures
- Commons: the travertine texture is gone. Plain soft stone with thin, uneven joints, faint streaks and more dirt below the balcony and the sills, the render lighter. Jones's lower storey has the same stone.
- One of the two banner lamps before the arch lost its banner: it hung in front of the arch.
- `glass` is now only on windows and doors. The shader draws a furnished room with curtains behind every `glass` face, so it also stood in food-counter guards, skylights, bottles, a showcase and the one-way mirrors.
- Education: my six young trees on the south slope are gone, the survey has its own there. Survey trees in the way by `trees.json`: one in Education's paving, one in Jones's terrace; both are covered by `clear`. Jones's old oak in the gap between two decks stays.
- Names: Commons, Jones and Education carry their real names, only the university's is altered.
## Tested
All with furniture, staged with `stage.ts`:

| | Panels | Outside | Inside | Far |
|---|---|---|---|---|
| Commons | 1278 | 59,042 | 119,652 | 539 |
| Jones | 1409 | 59,983 | 105,177 | 425 |
| Education | 1797 | 32,700 | 119,564 | 342 |

- Walked with the game's movement (`science-kit/walk.sh --ways`), once with and once without the set `occupied`: "all good" for all three, every named place reached by at least two routes. Starts: Commons 0,-32,4; Jones -20,3,0.3; Education -4,30,-3.5.
- Collapse, with `Structure` from `city-load.ts`. Education with furniture: any single wall or column brings down at most 39 others (the tall pier; everything else at most 11), a row of five columns on the lowest level 265. Commons: at most 8 for one, 68 to 102 for a row of columns in the wing, 23 for a row of posts in the hall. Jones: at most 8 for one, 39 to 57 for a row.
- The collapse figures were measured before the last round. Since then no wall, column or floor changed; six standing trees at Education went.
- Slots in the floor at doorways: found and closed with thresholds. Left over: four in Commons and one in Jones, not at a walking door (windows of the gallery, the loft's own stairs).
- Earth above floors, measured with the client's own `cutGround`: it had stood up to 4.5 m high in rooms of Education, 4 m in the cellar of Commons, 2 m in the yard floor of Jones. Now every room is free but for slivers at a wall; outdoors some paving edges have up to 0.3 m of earth on them, one corner of Education's west porch 1.35 m.
- `npx tsc --noEmit` clean, `tests/sim` 306 of 309; the three are in `slabs.test.ts` and fail in `build` without my work too (see Needs). `tools/city/buildings/hero.test.ts` cannot run here, with or without this work: it reads `example/model.glb`, which is not in this checkout.
- Not tested: frame rate, the look in the game, the lamps at night, mission scripts in these buildings. My own previews are plain renderings without the game's materials.
## Pictures, please
Noon and dusk, clear. World metres, camera -> target. Commons (c23587):
- north front: -139.5, -14.4, 96.0 -> -131.9, -15.2, 118.8
- north-east: -110.5, -16.6, 106.4 -> -115.7, -14.9, 119.4
- north-west: -157.7, -14.2, 114.7 -> -149.4, -14.9, 123.4
- the arch close: -138.7, -14.7, 103.4 -> -132.5, -15.8, 114.8
- yard, from the south: -124.2, -22.0, 184.3 -> -128.0, -18.4, 158.6
- south-east, fire stair and arcade: -97.8, -22.4, 151.1 -> -118.2, -19.4, 143.0
Inside, at night with the set `occupied`:
- the laid table: -146.2, -14.4, 134.5 -> -129.1, -13.9, 123.9
- forge and tray horse: -123.3, -14.4, 121.3 -> -118.9, -15.2, 124.9
- servery: -128.1, -14.4, 134.0 -> -133.9, -14.8, 139.3
- kitchen: -126.9, -14.2, 141.9 -> -129.6, -15.2, 154.8
- receiving hall from the bridge: -130.0, -17.7, 149.1 -> -128.2, -21.4, 160.7
- map room: -133.7, -10.2, 116.4 -> -130.9, -11.2, 118.6
- long room: -137.7, -14.4, 135.8 -> -141.1, -15.0, 152.5
Jones (c39687), noon and dusk:
- along: -390.7, -3.2, 166.5 -> -408.8, -2.9, 138.2
- name: -426.6, -1.0, 104.6 -> -431.4, -2.7, 123.8
- end: -453.0, -1.9, 122.7 -> -432.8, -2.5, 129.3
- lawn: -380.2, -3.9, 149.5 -> -385.1, -2.9, 170.5
- yard: -351.0, -8.4, 207.7 -> -379.4, -5.5, 193.9
- road: -435.2, -1.2, 212.6 -> -414.6, -3.5, 189.2
- east: -445.2, -1.0, 167.0 -> -427.7, -2.2, 161.2
- roof: -413.7, 4.0, 195.2 -> -386.1, -0.5, 176.7
- terr: -414.3, -2.7, 125.2 -> -400.3, -3.2, 156.4
- wood: -397.3, -0.9, 136.0 -> -408.8, -2.9, 149.9
- low: -387.7, -3.8, 159.0 -> -397.5, -3.9, 157.0
Jones at night with `occupied`:
- spit: -407.9, -2.6, 145.1 -> -408.5, -3.1, 136.8
- wheel: -409.3, -2.7, 140.8 -> -405.6, -2.9, 141.6
- well: -433.0, -2.6, 144.5 -> -427.3, -2.7, 154.0
- taste: -365.4, -2.6, 189.7 -> -369.6, -3.2, 185.3
- tinker: -372.6, -6.9, 185.8 -> -378.8, -7.6, 191.3
- west3: -407.7, -2.6, 181.1 -> -397.1, -2.8, 184.5
- south3: -407.3, -2.6, 184.0 -> -408.0, -2.8, 192.3
- kit: -387.1, -2.6, 170.8 -> -379.7, -3.1, 185.9
- hall: -400.1, -2.6, 164.5 -> -422.5, -3.2, 146.4
- loft: -422.2, 0.5, 157.2 -> -420.8, -0.7, 168.7
The new planting beds, day:
- Commons west: -156.9, -17.4, 154.8 -> -145.3, -18.4, 151.1
- Commons wests: -148.9, -17.4, 167.8 -> -145.9, -18.4, 147.1
- Jones bank: -407.2, 0.0, 119.3 -> -417.3, -4.0, 118.8
- Jones lawnw: -340.8, -5.5, 181.9 -> -352.8, -5.0, 169.6
Education (c23402), noon and dusk, all four sides and the roofs:
- south: -13.6, -28.6, 169.6 -> -22.4, -22.1, 147.1
- sw: 1.2, -29.4, 166.6 -> -14.7, -24.1, 144.0
- recess: -4.5, -28.9, 151.6 -> -15.0, -26.6, 142.0
- d: 33.6, -31.1, 141.5 -> -2.0, -26.1, 134.0
- west: 33.9, -28.1, 116.7 -> 15.1, -25.1, 119.4
- north: -10.7, -17.4, 96.1 -> -13.9, -20.1, 107.5
- bikes: -18.2, -19.2, 105.9 -> 3.4, -20.5, 101.9
- ne: -49.9, -18.8, 110.6 -> -35.7, -20.1, 124.8
- east: -66.8, -23.7, 147.4 -> -49.8, -22.1, 138.9
- roof: 5.9, -8.1, 118.8 -> -29.7, -14.1, 138.0
- roofd: 14.9, -19.1, 132.1 -> -6.7, -19.1, 129.7
- bed: 39.9, -31.1, 172.4 -> 47.0, -32.9, 165.4
Education inside, by day without the set:
- class: -24.5, -28.1, 146.4 -> -33.8, -28.7, 137.6
- mirror: -28.0, -28.1, 135.8 -> -38.1, -28.5, 143.3
- play: -44.4, -28.1, 137.1 -> -49.0, -28.8, 147.9
- corr: -6.7, -28.1, 129.5 -> -36.4, -28.3, 133.8
- arch: -27.6, -23.7, 117.5 -> -28.6, -24.3, 110.6
- clinic: -2.7, -23.7, 126.9 -> 4.0, -24.3, 120.0
- lounge: -3.4, -19.2, 121.5 -> 11.5, -19.9, 122.5
- common: -9.4, -19.2, 146.0 -> -17.4, -20.0, 139.3
- lib: -21.3, -14.9, 133.4 -> -39.2, -15.5, 142.4
- kids: -46.3, -14.9, 138.4 -> -49.5, -15.7, 148.0
- stack: -23.9, -14.9, 147.9 -> -25.7, -15.2, 135.4
Education at night with `occupied`:
- dark: -42.0, -28.1, 140.4 -> -35.1, -28.7, 142.9
- inter: -13.3, -23.7, 128.4 -> -21.6, -24.3, 123.3
- watch: -23.9, -23.7, 129.3 -> -19.7, -24.3, 123.9
- print: -51.5, -23.7, 138.2 -> -40.5, -24.5, 147.7
- lect: 14.3, -23.7, 116.9 -> -3.2, -22.1, 112.0
- court: -4.2, -19.2, 117.2 -> 12.8, -23.9, 110.7
- hall: -14.6, -19.2, 108.2 -> -7.3, -19.9, 118.6
- cage: -22.7, -19.2, 119.8 -> -28.1, -20.1, 114.6
South Admissions (c39932), noon and dusk:
- front: -348.8, -13.5, 304.6 -> -350.6, -11.3, 322.5
- chute and skip: -343.6, -13.9, 308.9 -> -345.8, -12.3, 320.7
- south-east: -325.5, -16.6, 353.1 -> -343.6, -11.3, 334.5
- south-west: -365.2, -12.4, 352.3 -> -358.2, -11.8, 337.9
- annex entrance (c27014): -406.1, -8.7, 326.0 -> -407.9, -9.3, 343.9
- annex dock: -412.8, -11.4, 387.4 -> -406.6, -10.3, 377.1
South Admissions inside, by day without the set:
- lobby: -356.5, -12.7, 323.5 -> -350.2, -13.7, 329.8
- model: -364.7, -12.8, 331.4 -> -360.0, -14.0, 327.0
- store: -356.5, -12.7, 331.4 -> -361.8, -14.3, 337.9
- bath: -351.3, -9.4, 334.6 -> -347.2, -10.8, 335.9
- attic: -350.0, -6.4, 322.4 -> -348.8, -7.4, 332.3
- call: -401.1, -8.4, 359.8 -> -408.3, -10.1, 366.7
- heap: -406.2, -8.6, 376.3 -> -399.3, -10.4, 372.4
South Admissions at night with `occupied`:
- lobby2: -355.4, -12.9, 329.9 -> -350.0, -13.9, 322.9
- war table: -357.6, -12.6, 330.5 -> -363.1, -14.1, 326.5
- press: -395.0, -8.5, 367.4 -> -401.9, -10.4, 374.8
South Chill Plant (c29478, c40160), noon and dusk:
- west front: -168.8, -24.6, 380.3 -> -142.9, -22.3, 377.4
- yard and pipes: -140.8, -25.3, 386.1 -> -127.0, -23.3, 384.1
- transformers: -126.2, -24.9, 380.3 -> -119.8, -25.3, 385.0
- towers from the west: -131.9, -25.5, 393.6 -> -123.0, -21.3, 394.6
- corner on University Drive: -112.8, -26.3, 420.8 -> -113.6, -20.3, 405.9
- north alley: -132.5, -26.4, 353.9 -> -130.3, -23.3, 368.7
- fan deck: -115.6, -17.0, 405.2 -> -121.1, -18.3, 389.3
South Chill Plant inside, by day without the set:
- control room: -124.0, -21.0, 368.5 -> -119.5, -22.0, 374.4
- water treatment: -117.0, -24.8, 386.2 -> -110.6, -25.9, 392.3
- switch room: -118.4, -17.0, 376.3 -> -113.0, -17.8, 383.0
- loft: -123.8, -16.8, 378.2 -> -136.8, -18.3, 372.4
- rain in tower 1: -117.7, -25.1, 400.3 -> -120.5, -26.1, 405.8
- stripped tower 2: -118.7, -25.1, 393.8 -> -121.5, -24.9, 399.3
- tower alley: -118.3, -25.0, 387.3 -> -116.2, -25.5, 402.7
South Chill Plant at night with `occupied`:
- frozen hall: -141.9, -24.9, 378.6 -> -129.6, -25.1, 372.9
- hall from the east: -124.4, -24.9, 375.2 -> -137.5, -24.7, 374.5
- meat lane: -125.5, -25.2, 369.3 -> -138.0, -24.7, 371.4
The three quad buildings, inside, by day. Academic:
- The Den: -1.1, -14.5, 76.8 -> -20.2, -15.1, 88.2
- counter: -18.9, -14.5, 83.2 -> -21.8, -15.1, 90.9
- games room: -33.6, -14.5, 92.5 -> -43.0, -15.4, 83.9
- writing center: -5.7, -14.5, 62.1 -> -28.5, -15.1, 58.0
- student radio: 3.4, -10.2, 89.3 -> 15.7, -10.8, 84.9
- debate room: -42.9, -10.2, 90.1 -> -53.9, -11.0, 99.6
- tutoring: -14.1, -10.2, 59.9 -> -31.2, -10.9, 53.9
Nueces:
- lobby: -239.2, -8.6, 110.1 -> -228.9, -9.4, 117.2
- lab: -220.3, -8.6, 120.1 -> -232.4, -9.8, 135.8
- vault of old tests: -211.8, -4.2, 117.7 -> -223.0, -5.2, 108.5
- meeting room: -230.3, -4.2, 125.9 -> -237.4, -5.2, 139.5
- evidence cage: -240.8, -4.2, 133.5 -> -245.9, -5.0, 140.7
Brazos:
- hall: -91.5, -22.6, 172.6 -> -87.3, -23.3, 166.6
- library: -86.9, -22.6, 164.9 -> -82.9, -23.5, 153.5
- stage: -90.0, -22.6, 183.3 -> -81.0, -23.3, 174.4
- office: -94.3, -22.6, 177.3 -> -100.7, -23.5, 173.1
- archive: -79.8, -26.1, 182.7 -> -86.2, -27.1, 173.1
With `occupied`:
- hounds in The Den: -33.2, -14.5, 84.9 -> -14.4, -15.3, 86.3
- the memoirs: -31.2, -14.5, 66.0 -> -14.8, -15.0, 55.5
- how to take a hill: -25.4, -10.2, 96.9 -> -12.5, -10.6, 89.1
- question 1 of 1: -229.6, -8.6, 126.8 -> -229.4, -7.8, 120.8
- war drums: -78.2, -22.6, 182.3 -> -89.9, -23.5, 175.6
## Needs from others
- **`tests/sim/slabs.test.ts` fails in `build` itself** (`ed2a0a7`, clean checkout without my folders): all three tests, "somebody who stands still is hit", "0 ticks held on", "one who holds on grabs a player". Whoever owns mission 9's falling slabs. Everything else in `tests/sim` passes.
- **Curtains, `src/client/world/buildings/material.ts`, `makeGlass`.** There is no kind for offices, and a building's author cannot choose one: the kind comes from the number of the panel. My panes now carry the mark `!1` (`glass#93a4ad!1`), which today changes nothing. **Until these two edits are in, the red and blue curtains stay.**
  1. `const kind = third.toConst(),` becomes `const office = sized.oneMinus().mul(step(0.5, vInfo.z)).toConst(), kind = third.toConst(),`
  2. in the same statement `cloth = step(0.42, kind).mul(shop.oneMinus())` becomes `cloth = step(0.42, kind).mul(shop.oneMinus()).mul(office.oneMinus())`

  Marked panes then have off-white blinds (about 6 in 10) or nothing. No other building uses the mark, so none changes; any other hero can use it. `tsc` is clean with it; the shader itself was not run, there is no graphics chip here.
- `docs/CAMPUS.md`: rows Commons, Jones Dining, Education, Admissions and South Chill Plant can say "done, inside and outside, set occupied" (I do not touch that file).
- Whoever owns `cutGround` in `src/shared/city-load.ts` or Ingram: the 2 m grid leaves earth inside other cut rooms too. Measured in Ingram: 1.4 to 5.7 % of the cut area lies above the floor, at worst 5.57 m. `P.dig` and `P.beds` in `landmark-commons/pieces.py` solve it from the building's side.
## Open
Nothing of the brief is left. `build` at ed2a0a7 holds nothing that this branch lacks. Worth a look in the game: the pictures above, frame rate in Education's lecture hall and library, the corner of the west porch.
