# What the drawn clips are made of

Measured with `tools/clip` on commit 7d340c200 (47 recordings, 1047 s of picture, 1228 clips in sight, 857 seconds of them). Nothing was filmed again for this: 24 of the 47 recordings, with 764 of the 857 seconds, were played again in
Node on the same commit, tick for tick identical, to ask what each figure was doing and where its body in the simulation stood.

## In short

1. **The engine is hardly in it.** Of the 857 seconds 3 % (28 s) are bodies of the simulation that really stand in something solid or in each other. 11 % (91 s) are bodies where the rules have **nothing solid** although something is
   drawn there. 79 % (674 s) are only the drawn figure: the body of the rules is right, or there is none. 7 % (64 s) were not asked.
2. **The largest piece are the dead (177 s) and the seated (142 s).** The dead have no body in the rules, and the seated sit where a script has put them. I take this to be the main reason why the counts of the simulation fell and the picture did not; I have not seen those counts.
3. **1228 is not the number of clips a player sees.** Of 40 drawn by lot I would call 10 a clip, 13 not, 8 cannot be told, 9 are faults of motion that no still picture shows. See below. Use the seconds by cause, and look at the pictures.

What 1228 is not: `01-wake` is also inside `01-play-home`, and `01-title` inside `01-play-overpass`; 14 clips with 24 s are counted twice. `04-tunnel` was cut short by a fault of the tool (repaired since) and in `07-brown` the page's game had gone
another way than the plan. The comparison "1300, then 1228" mixed recordings of different length: over the 39 of the same length it is 1132 clips and 981 s before the engine, 1086 clips and 769 s with it.

## By body part, thing and state

Sorted by seconds in sight. One line of the meter can last many seconds; seconds of different limbs of one man are added. "State" is at the worst moment.

| # | who | part | in what | state | clips | seconds | % | sum % |
|---|---|---|---|---|---|---|---|---|
| 1 | soldier | thigh | floor | dead or fallen | 28 | 70.5 | 8.2 | 8.2 |
| 2 | soldier | weapon | ground outside | in a scene, kneeling | 22 | 33.2 | 3.9 | 12.1 |
| 3 | person of the stage | thigh | hall fittings (seats, benches, beams) | led by the script | 21 | 31.6 | 3.7 | 15.8 |
| 4 | soldier | weapon | another person | in a scene, fighting | 33 | 27.3 | 3.2 | 19.0 |
| 5 | soldier | trunk, head or upper arm | floor | dead or fallen | 16 | 22.0 | 2.6 | 21.5 |
| 6 | soldier | thigh | ground outside | in a scene, kneeling | 4 | 19.8 | 2.3 | 23.8 |
| 7 | soldier | weapon | another person | fighting | 28 | 19.5 | 2.3 | 26.1 |
| 8 | soldier | thigh | wall or furniture | spectator | 9 | 18.5 | 2.2 | 28.3 |
| 9 | horse | horse | horse | in a scene, horse | 39 | 18.3 | 2.1 | 30.4 |
| 10 | soldier | thigh | hall fittings (seats, benches, beams) | dead or fallen | 15 | 16.8 | 2.0 | 32.4 |
| 11 | soldier | thigh | hall fittings (seats, benches, beams) | sitting | 16 | 15.9 | 1.9 | 34.2 |
| 12 | soldier | foot or shin | ground outside | in a scene, sitting | 7 | 14.1 | 1.6 | 35.9 |
| 13 | soldier | hand or forearm | wall or furniture | spectator | 6 | 13.1 | 1.5 | 37.4 |
| 14 | soldier | weapon | another person | in a scene, kneeling | 30 | 12.7 | 1.5 | 38.9 |
| 15 | soldier | cloth or gear | floor | dead or fallen | 9 | 12.5 | 1.5 | 40.4 |
| 16 | person of the stage | trunk, head or upper arm | scene piece | in a scene | 4 | 12.0 | 1.4 | 41.8 |
| 17 | soldier | cloth or gear | wall or furniture | spectator | 9 | 12.0 | 1.4 | 43.2 |
| 18 | horse | horse | floor or furniture top | in a scene, horse | 13 | 11.7 | 1.4 | 44.5 |
| 19 | soldier | thigh | hall fittings (seats, benches, beams) | in a scene, sitting | 8 | 10.6 | 1.2 | 45.8 |
| 20 | person of the stage | foot or shin | floor or furniture top | in a scene | 4 | 10.6 | 1.2 | 47.0 |
| 21 | person of the stage | foot or shin | hall fittings (seats, benches, beams) | led by the script | 18 | 10.3 | 1.2 | 48.2 |
| 22 | person of the stage | foot or shin | wall or furniture | in a scene | 2 | 10.0 | 1.2 | 49.4 |
| 23 | soldier | trunk, head or upper arm | floor or furniture top | spectator | 3 | 10.0 | 1.2 | 50.5 |
| 24 | thing | scene piece | rubble | thing | 41 | 9.9 | 1.2 | 51.7 |
| 25 | soldier | hand or forearm | floor | dead or fallen | 6 | 9.5 | 1.1 | 52.8 |
| 26 | person of the stage | foot slides | - | led by the script | 27 | 9.2 | 1.1 | 53.9 |
| 27 | person of the stage | foot or shin | scene piece | led by the script | 14 | 9.0 | 1.1 | 54.9 |
| 28 | horse | horse | wall or furniture | in a scene, horse | 13 | 8.9 | 1.0 | 56.0 |
| 29 | soldier | weapon | another person | in a scene, state not known | 22 | 8.8 | 1.0 | 57.0 |
| 30 | soldier | weapon | ground outside | in a scene, running | 22 | 8.0 | 0.9 | 57.9 |
| 31 | soldier | shield | another person | dead or fallen | 3 | 7.8 | 0.9 | 58.8 |
| 32 | player | trunk, head or upper arm | held object | standing | 2 | 7.4 | 0.9 | 59.7 |
| 33 | player | trunk, head or upper arm | held object | in a scene | 2 | 7.3 | 0.9 | 60.6 |
| 34 | person of the stage | hand or forearm | scene piece | in a scene | 4 | 7.2 | 0.8 | 61.4 |
| 35 | soldier | thigh | hall fittings (seats, benches, beams) | fighting | 11 | 7.2 | 0.8 | 62.2 |
| 36 | soldier | weapon | wall or furniture | spectator | 2 | 6.8 | 0.8 | 63.0 |
| 37 | soldier | weapon | hall fittings (seats, benches, beams) | dead or fallen | 6 | 6.4 | 0.7 | 63.8 |
| 38 | thing | scene piece | ground outside | in a scene, thing | 2 | 6.2 | 0.7 | 64.5 |
| 39 | soldier | trunk, head or upper arm | hall fittings (seats, benches, beams) | dead or fallen | 6 | 6.0 | 0.7 | 65.2 |
| 40 | person of the stage | trunk, head or upper arm | scene piece | led by the script | 6 | 6.0 | 0.7 | 65.9 |
| | the other 302 rows | | | | 695 | 292.0 | 34.1 | 100 |

## The ten largest causes

The parts of one body in one kind of thing, put together. The last three columns: share of the seconds in which **engine** = the body of the simulation is itself in something solid or in another body; **no solid** = that body stands where something is drawn and
the rules have nothing; **drawn only** = the body of the rules is right or there is none. Where they do not make 100, it could not be asked. The code is where it is placed or drawn; which line is at fault I have not tried out.

| # | cause | clips | s | % | sum % | engine | no solid | drawn only | code | picture | looked at |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | seated soldiers in their seats, benches and the floor (audience of `08-playbill`, benches of the hall, men at the fire in `03-soup`) | 94 | 129 | 15.1 | 15.1 | 0 | 22 | 78 | places: `seats` in content/missions/08-command-performance/places.ts, `pose(..., 'sit')` in content/missions/03-dine-in/fires.ts; drawn by `pose()` with `seatOf()` in src/client/characters/army/march.ts: one sitting pose for every height of seat | [1](drawn-clips/01-seated.jpg) | feet gone in the road: clear. Audience: too dark to tell |
| 2 | fallen soldiers sunk in the floor, half of a thigh or chest (middle 17 cm) | 71 | 128 | 14.9 | 30.0 | 0 | 0 | 100 | `Rests.step` in src/client/characters/physical/rests.ts for the near ones, `Fall.advance` and `Falls.rest` in src/client/characters/army/falls.ts for the others. falls.ts was changed after this run (22d7bf5b2) | [2](drawn-clips/02-fallen-floor.jpg) | 4 of 11 near ones clear, the others look like lying |
| 3 | weapon or shield of a living soldier in a neighbour | 162 | 81 | 9.4 | 39.4 | 1 | 0 | 88 | `giveWay` in src/client/characters/army/compute.ts, fed by src/client/characters/army/clear.ts: only near the lens and only for two men (four with a pole); the ranks stand closer than their spears need (src/sim/army.ts) | [3](drawn-clips/03-weapon-neighbour.jpg) | near ones clear, in the ranks nobody sees it |
| 4 | people of the stage during play in seats, benches, ramps, pieces | 94 | 76 | 8.9 | 48.3 | 18 | 38 | 44 | the seats and benches of the hall are drawn (`Rooms` of house c38384) and have no solid; ways in content/missions/06-home-court/people.ts and walkers.ts; drawn by `Actor.settle` in src/client/stage/people.ts | [4](drawn-clips/04-stage-person-ramp.jpg) | clear, among the worst of all |
| 5 | people of the stage in films, placed by hand | 23 | 59 | 6.8 | 55.1 | 0 | 3 | 93 | each in its scene: `bootman` in src/client/stage/film/scenes/high-water.ts, `safe*` in src/client/stage/missions/13.ts, `ladle` and `cart` in 03, `cast1` at the bus in 08 | [5](drawn-clips/05-film-feet.jpg) | `bootman`, `safe*` clear. 18 s I had called no clips: his own gun at the chest (`arm/...`) and the list in Okafor's hand. For the gun that was wrong, see "The other way round" |
| 6 | living soldiers with body or legs in benches, tables, booths | 107 | 57 | 6.6 | 61.7 | 4 | 37 | 50 | as 4: furniture without a solid; `soldier 88` is put into a booth by content/missions/13-bus-loop | [6](drawn-clips/06-soldier-booth.jpg) | clear |
| 7 | fallen soldiers in benches, rubble, shields and each other | 58 | 46 | 5.4 | 67.1 | 0 | 0 | 100 | as 2; `Falls.heap` knows the dead only as a height for each third of a metre | [7](drawn-clips/07-fallen-others.jpg) | hard to tell in a heap |
| 8 | weapon of a living soldier in the ground | 58 | 44 | 5.1 | 72.2 | 0 | 0 | 96 | kneeling (33 s, `10-names`) and running (8 s) poses; `giveWay` knows walls and men and no ground | [8](drawn-clips/08-spear-ground.jpg) | 4 to 10 cm of a spear in snow: nobody minds |
| 9 | horses in horses, stalls and ground (`15-broom`, `15-stampede`) | 72 | 42 | 4.8 | 77.1 | 0 | 0 | 65 | the herd is placed by numbers, content/missions/15-open-gym/herd.ts; in `15-broom` no body in the engine was found at their places, `15-stampede` was not asked | [9](drawn-clips/09-horse.jpg) | a dark lump; no single one is seen |
| 10 | feet, legs and coats of living soldiers in the ground | 57 | 35 | 4.1 | 81.2 | 0 | 0 | 65 | kneeling pose: feet at the right height, the thigh 14 cm under it (`10-names`); feet of `07-turtle` 5 to 11 cm, not asked | [10](drawn-clips/10-kneeling.jpg) | hidden in the crowd |

After these: weapons in walls and pieces 34 s, moving pieces in each other 27 s, the phone in the opening film 25 s (5 to 6 cm in cheek and hand, looks right), the player in walls and furniture 24 s, sliding feet 20 s, living soldiers in each other 17 s
(37 % of that is the engine, the largest share anywhere), empty hands and hovering 5 s, people in people 4 s, jumps 2.5 s, camera 1.3 s.

**For the lead.** Of the engine there are 28 s: people of the stage in Mission 6 (13 s: the janitor in `standRails` 6 s, NE0 in the hall 6 s), living soldiers in each other (6 s), sliding feet at a wall (4 s), the rest is small.
Of the 91 s without a solid 46 s are seats, benches and beams of the hall of Mission 6, 34 s furniture and seats elsewhere, most of it in the theatre of Mission 8, 11 s pieces of the stage.

## Forty by lot

Drawn by a random number from the clips that have a picture. The run kept pictures of the twelve heaviest of each recording only, so 363 of the 1228 could be drawn; they hold 516 of the 857 s. The light ones are **not** in the draw: for them I drew 24 from
a later recording (`15-stampede`) for which every clip had a picture, and of those a player would call **none** a clip. I judged from still pictures, enlarged where needed, and I had seen the meter's mark in each.

| | clear clip | no | cannot tell | motion |
|---|---|---|---|---|
| 40 by lot | 10 | 13 | 8 | 9 |
| of the 31 that are something in something | 10 (32 %) | 13 (42 %) | 8 (26 %) | |
| under 5 cm (2 pictures exist, both looked at; the run has only 14 such clips) | 0 | 2 | 0 | |
| 5 to 10 cm (16 of 21 drawn, apart from the forty) | 2 | 11 | 3 | |
| over 10 cm (the 31 above, all deeper than 10 cm) | 10 | 13 | 8 | |

With so few the share of clear clips lies between about 13 and 42 % of the pictured ones. Under 10 cm hardly anything is seen; over 10 cm it depends on distance, light and whether he stands alone. "No" does not mean the meter measured wrongly: 11 of the 13 are there and
nobody would notice; two I could not find at the marked spot at all (36, 7).

| # | picture (reports/clip/mid-7d340c200/) | who | in what | how deep | seen | a clip for a player? | why |
|---|---|---|---|---|---|---|---|
| 1 | 06-play-board/02.jpg | person:NW0: right thigh | floor or top of room of house c38384 | 65 cm | 2.73 s | yes | runs through the seat rows |
| 2 | 06-play-board/03.jpg | person:NE0: right thigh | room of house c38384 | 54 cm | 2.33 s | yes | runs through the seat rows |
| 3 | 15-broom/05.jpg | groom: left foot slides over | room of house ? | 0.56 m | 1.57 s | motion | needs the moving picture |
| 4 | 01-play-armed/06.jpg | soldier 233: left thigh | wall of house c25611 | 47 cm | 0.43 s | yes | leg in the door frame |
| 5 | 06-play-zero/10.jpg | soldier 404: pose jumps (limb) | 0.69 m in one picture | 0.69 m | 0.03 s | motion | needs the moving picture |
| 6 | 06-lights/03.jpg | person:nurse: vanishes | in view | 3.30 m | 0.03 s | motion | needs the moving picture |
| 7 | 01-play-home/07.jpg | player raghav: left thigh | arba arba/walls 2wn/0/ | 10 cm | 0.4 s | no | nothing to be seen, he only stands close to the wall |
| 8 | 10-string/08.jpg | soldier 355: held spear | soldier 356 | 34 cm | 0.4 s | no | spear among hundreds |
| 9 | 06-play-keys/09.jpg | player raghav: pose jumps (left hand) | 1.33 m in one picture | 1.33 m | 0.1 s | motion | needs the moving picture |
| 10 | 03-caught/07.jpg | staged soldier 1: right foot slides over | the ground | 0.80 m | 0.07 s | motion | needs the moving picture |
| 11 | 01-play-truck/11.jpg | player raghav: chest | vehicle 7 bus | 52 cm | 0.1 s | yes | shoulder and chest in the side of the bus |
| 12 | 01-play-truck/07.jpg | soldier 22: left foot slides over | the ground | 0.98 m | 0.17 s | motion | needs the moving picture |
| 13 | 01-play-armed/08.jpg | soldier 232: held cleaver | soldier 233 | 54 cm | 0.27 s | yes | blade stands out of his neighbour's shoulder |
| 14 | 06-play-pens/02.jpg | soldier 208: clothes | room of house c38384 | 48 cm | 2.87 s | cannot tell | leg beside a bench, cannot be told |
| 15 | 09-down/01.jpg | soldier 101: held spear | soldier 94 | 32 cm | 2.67 s | no | spear among many |
| 16 | 08-playbill/06.jpg | soldier 2: left thigh | room of house c25905 | 44 cm | 2.23 s | cannot tell | too dark |
| 17 | 10-string/10.jpg | soldier 269: held spear | soldier 237 | 25 cm | 0.5 s | no | spear among hundreds |
| 18 | 06-court/06.jpg | soldier 206: left thigh | room of house c38384 | 20 cm | 1.37 s | cannot tell | beam before or in his legs, cannot be told |
| 19 | 06-play-missing/03.jpg | player raghav: left thigh | person:student | 68 cm | 0.67 s | yes | player and student are one lump |
| 20 | 09-down/03.jpg | soldier 73: pose jumps (head) | 0.75 m in one picture | 0.75 m | 0.03 s | motion | needs the moving picture |
| 21 | 01-play-truck/05.jpg | person:mechanic: right foot slides over | the ground | 1.34 m | 0.23 s | motion | needs the moving picture |
| 22 | 09-down/06.jpg | soldier 97: held pitchfork | soldier 90 | 18 cm | 2.13 s | no | far, among many |
| 23 | 01-title/05.jpg | soldier 1651: held spear | soldier 1632 | 26 cm | 1.9 s | no | black |
| 24 | 01-play-home/06.jpg | player raghav: right forearm | arba arba/home bed 1/0/ | 28 cm | 0.1 s | no | hand on the bed |
| 25 | 08-page/01.jpg | person:cast1: right upper arm | vehicle 0 bus | 12 cm | 2.77 s | cannot tell | sleeve hidden by the page |
| 26 | 01-title/09.jpg | soldier 157: held axe | soldier 158 | 30 cm | 0.4 s | no | axe hidden between men |
| 27 | 09-down/10.jpg | soldier 40: left upper arm | soldier 97 | 70 cm | 0.2 s | no | far, among many |
| 28 | 01-play-armed/05.jpg | soldier 234: chest | wall of house c24170 | 79 cm | 0.43 s | yes | dead man half in the house wall |
| 29 | 06-play-yard/04.jpg | soldier 211: right thigh | floor or top of room of house c38384 | 13 cm | 3.17 s | cannot tell | beam before or in his legs, cannot be told |
| 30 | 03-caught/05.jpg | horse slot 11: gear | soldier 331 | 40 cm | 0.77 s | cannot tell | behind the net, dark |
| 31 | 03-soup/09.jpg | soldier 6: left shin | the ground | 10 cm | 3 s | yes | the feet of the seated man are gone in the road |
| 32 | 06-play-pens/08.jpg | soldier 208: clothes | floor or top of nameless plane 18.94 x 33.98 x 0 | 26 cm | 2.53 s | no | looks like lying |
| 33 | 06-play-missing/02.jpg | player raghav: right upper arm | room of house c38384 | 47 cm | 1.23 s | yes | forearm gone in the wall |
| 34 | 01-play-armed/11.jpg | soldier 232: right forearm | wall of house c25611 | 37 cm | 0.37 s | cannot tell | at the edge of the picture |
| 35 | 10-names/11.jpg | soldier 209: held spear | soldier 174 | 40 cm | 0.3 s | no | spear among hundreds |
| 36 | 06-play-keys/02.jpg | soldier 216: held spear | room of house c38384 | 32 cm | 2.17 s | no | no spear to be seen at the spot |
| 37 | 03-soup/01.jpg | soldier 317: left shin | floor or top of wall of house c28074 | 38 cm | 2.3 s | no | white from the light |
| 38 | 01-play-home/02.jpg | player raghav: right foot slides over | arba arba/home bed 1/0/ | 0.50 m | 0.13 s | motion | needs the moving picture |
| 39 | 13-counted/05.jpg | safe5: left shin | wall of house c24985 | 19 cm | 3.8 s | cannot tell | dark spot under the bench |
| 40 | 06-play-pens/04.jpg | soldier 216: chest | floor or top of nameless plane 18.94 x 33.98 x 0 | 48 cm | 2 s | yes | chest cut off by the court |

## The other way round: ten stretches without the meter first

Build 223dcda05. Ten stretches of six seconds of real play, one from each of ten missions. I looked at five pictures of every second, and enlarged what was doubtful, wrote down what I saw, and only then started the meter. It is not the same as watching the film run; what lasts under
a fifth of a second I can have missed. Where the meter and I did not agree, a separate check decided: does an edge of the one drawn mesh go through a face of the other (it shares no code with the meter), or a drawing of the body from four sides out of the recording.

39 lines were written. 8 of them say "nothing wrong seen". The other 31:

| what I saw | number | which (mission) |
|---|---|---|
| there, and the meter had it from the beginning | 10 | backs of seats and turned up seats through the legs (6, two), the player in the man in orange (6), a pistol beside the hand (6), arm in the lectern (8), shin in the green box (8), rifle in the barrels (11), the groundsman's rifle in his chest and back (16), the cook's leg at the table (16), hip and shin in the writing desk (12) |
| there, and the meter **missed** it; repaired, found now | 4 | car door in neck and shoulder of its bearer (3), STOP sign in the bearer's own arm (10), stock in upper arm and shoulder (11, 16). All of one kind: a body was never asked about itself |
| there, and the meter misses it still | 3 | the picture jumps while the player boards the car (3; it takes that for a cut), he walks on in the air while he falls (6; a wrong pose, nothing touches), he runs through a bare bush (13; bushes are not recorded) |
| there, but only 2 to 4 cm for five pictures: it counts that as touching | 1 | shoulder of the woman in green (6); the deep one, 41 cm, is a third of a second earlier and was found |
| I was wrong | 11 | no edge goes through a face: chair in the kneeling man, foot in a knee, shoulder in the pack, pole in the table (10), the woman through his leg (6), the kneeling pair (8), somebody behind the player (12). The muzzle is 27 cm and more from the bearded man (12); the two at the bar are through each other before the time I wrote down, not then (10; that was found); one foot off the crate: he steps down (12); legs through the habit: it has a slit (5) |
| cannot be decided | 2 | hem in a small plant, plants are not recorded (5); an axe in an arm in the very last picture (10) |

So of 17 real things the meter missed 7 as it was, and misses 3 after the repair. Those three are of kinds it does not measure. With seventeen that is a rough number. And of 28 things I took for faults 11 were none, although I had looked twice: one eye on single pictures is no judge either.

What the meter found there and I had not written down:

| | |
|---|---|
| hidden from the lens or in the dark, but there | stock through the player's own shoulder in six of ten stretches (10, 11, 12, 13, 15, 16), 9 to 25 cm; I saw it in two of them, he is mostly seen from behind. The same with two guards on the palisade (16). 54 of the 77 in the theatre (8) are the audience in its seats |
| seen when one knows where to look | feet slide 0.7 to 2.7 m over the floor under people who walk (3, 6, 8, 10, 12, 15): at five pictures a second I could not see it |
| a false one | the lamp that is clamped under the barrel, as "weapon in stage/lamp0, 20 cm" (12). Left out now |

**Corrected by this:** in "Forty by lot" and cause 5 I called findings of a stage person's own gun false. They were not: the gun of the groundsman in Mission 16 really lies in his back. It is told as `own body` now.

## Faults built in on purpose

`tools/clip/faults.sh`, build 732f30ed8, four recordings (Missions 8, 10, 12, 8). A throwaway copy of the source, time stands still, one thing is done, taken back, the next is done. A fault counts as found only when the meter says something new, or 2 cm more, than it says about the same figure untouched.
"cm placed" is what I built in, "cm said" what the meter answers in each recording. **In the first run on this build it found 29 of 34.** I looked for the reason of each miss and repaired three (below); judged again, the same recordings give 33 of 34. The second number is therefore no blind test.

| built in | cm placed | found | cm said | |
|---|---|---|---|---|
| a hand in the own hip, person | 8 | 3 of 3 | 16, 8, 15 | 2 of 3 before the repair |
| half in a wall, person | 15 | 3 of 3 | 15, 15, 15 | |
| half in a wall, soldier | 17 | 3 of 3 | 38, 16, 35 | the box goes 17 cm past his middle line; knees, cloak and weapon stand further back |
| feet 10 cm in the floor, person | 10 | 3 of 3 | 18, 10, 10 | the first had a foot 8 cm in the turntable already |
| feet 10 cm in the floor, soldier | 10 | 3 of 3 | 10, 10, 12 | |
| a foot half a metre beside its shin | 49 | 3 of 3 | 50, 35, 49 | 1 of 3 before the repair |
| two people in one place | | 3 of 3 | 34, 50, 51 | |
| two soldiers in one place | | 3 of 3 | 29, 50, 40 | |
| a horse in a horse, 30 cm beside it | | 3 of 3 | 81, 81, 81 | too much: it is the way out for a whole leg. 43 before horses had legs for the meter |
| crossbow through the player's chest | | 1 of 1 | 37 | |
| **pistol in the middle of the player's chest** | | **1 of 2** | 17 | 0 of 2 before the repair. For the other it only says "weapon 31 cm beside the hand" |
| spear or crossbow through a soldier's chest | | 22 of 22 men | 29 to 89 | |
| coat through the legs, men who stand | | 9 of 9 men | 7 to 13 | |
| **coat through the legs, men who sit or kneel** | | **3 of 54 men** | 10 to 11 | **blind:** the legs of the unspoiled ones are outside of the coat just as far (5 to 11 cm), so up to 10 cm is let pass there. The script counts this line as found, I do not |
| head through the helmet | 1 to 4 | 13 of 15 men | 1 to 4 | the other two wear a closed helmet the spoiled head hardly leaves (0.9 cm, the limit is 1) |

**Clean scenes: 16 of 19 silent.** The three it reports:
- A hand beside the thigh, 8 cm in the own body. She wears a wide skirt, and the place 17 cm beside the hip where I put the hand is inside of it. My scene was not clean.
- Two soldiers side by side. I had put the second into the stair of Mission 12. Not clean either.
- Three of 58 unspoiled weapons: a flail shaft through a raised arm, an axe shaft in at the hip and out of the cloak, a pitchfork through the hood at the shoulder. Those are clips of the game. The last is a shallow one and is called 53 cm: for long shafts the depth says how far it sticks through, not how far it would have to move aside.

**What these faults have repaired in the meter**
- A body is asked about itself; long bars are asked between their ends too; the lamp on the gun is part of the gun.
- A triangle without an area was a way out of everything near it, and a wall 10 cm deep could read 0. A hand that comes out from under a hem was 13 cm deep instead of 3.
- A shoe, sleeve or glove that is a piece of its own could stand beside its limb without any skin being drawn long. What lies within 3 cm at rest now hangs together.
- A forearm in the trunk with elbow and all, or a pistol in the chest, crosses no surface. Now it is asked whether the wrist, or the middle of the weapon, sees only the inner side of the skin all round.
- Horses had no line through their legs, only a few points of skin. A table top through all four legs was told as 14 cm in the thigh.

After the last three I judged eight ordinary recordings again: nothing new about people, only legs and tails of horses in Mission 15 (190 clips became 194 in one recording, 395 became 400 in the other).

## Mission 15, `field`: the first horse and the ride

Build 732f30ed8, one recording of 40 s from the start of the act, with the real page. Its game went another way than the planned one from tick 300 on. 194 clips, 77 of them in sight for 42 s together.

**The legs torn apart while he mounts: found.** In picture 84 he becomes a rider, and from there the shoes stand beside the ankles:

| picture (30 a second) | 83 | 84 | 86 | 88 | 90 | 92 | 94 | 96 | 103 |
|---|---|---|---|---|---|---|---|---|---|
| right leg, cm | 5 | 98 | 60 | 73 | 66 | 43 | 25 | 18 | 8 |
| left leg, cm | 4 | 86 | 65 | 38 | 18 | 11 | 15 | 14 | 8 |
| right arm, cm | 6 | 39 | 9 | 17 | 17 | 15 | 14 | 12 | 5 |
| left arm, cm | 5 | 45 | 31 | 16 | 7 | 6 | 8 | 7 | 3 |

It says 0.5 s, of which 0.1 s in sight: in this film his legs are mostly below the edge of the picture. **For the repair:** it begins in one picture, with all four limbs at once, and dies away over a third of a second. That looks like a blend from the standing pose to the riding one that carries each bone by itself; I have not traced it in the code.

**The ridden horse in standing horses: found.** Leg 74 cm and gear 48 cm in the standing horse of slot 48, pictures 220 to 229. An edge test that shares no code with the meter sees the same pictures. Also a leg 61 cm in the wall of the room (1.7 s in sight), the forearm of soldier 4 through it (85 cm, 2.4 s in sight), the flail of soldier 7 (73 cm).

**The horse in the ping-pong table: found, on a horse I led there.** The ride of this recording does not pass the tables, so I let a horse of my own stand in the middle one and walk through it on the real page: leg 76 cm, the marked picture shows the table top through its legs. The tables are in the recording as part of the room (`Rooms`), so the table says "room of house", not "table".
The same horse 3.5 m from the tables is told only with hooves 6 cm in the floor, as most horses there are.
