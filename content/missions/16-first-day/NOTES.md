# First Day: how it is built

## What holds, 25 December
1. **`wall`:** first men 11 s after the lamps. A friend calls from a ladder as soon as it stands and nobody is there, one place at a time (`ladders.ts`). Up to four men come up to one player, two strike, and one with a crossbow may shoot from behind them (`fray.ts`, `SHOOTS`): without him nobody ever shot at the wall, and it cost nothing. When a tower burns one sentence stands alone (`hush`).
2. **`breach`:** nine steps, see "The breach". On the heap the friends crouch, behind it the town holds the boards and brings sacks, only drawn (`works` in the stage file).
3. **`quad`:** at the gate `beam` says what holds it. The marker goes behind the stockade after 90 s, but not once somebody has begun with the beam.
4. **`king`:** goal "Hold the rope" from the asking on, 26 s of holding, two pairs of hands twice as fast. After 6 s without a hand the surgeon says how, once more for whoever has only tapped it. Without any hand nothing goes on for a minute, then his own men do it. While a player holds it, those who were set free take hold behind him, and one from each place says a word (`lines.rope`).
5. **`class`:** the first one to sit down begins the last scene, the others are put on chairs of their own.
6. **For the voices:** cook, calling from upstairs, out of breath: "They're in the house! Somebody!" (until then `callHouse`, `callWall` use lines of missions 1 and 15); raghav, "There's a beam across it. Cover me." and the same without the second sentence; the six of `lines.rope`, low, out of breath, to nobody in particular.
7. **Traps:** the marker of `wall` stood outside the wall and everybody followed it; captains nobody has beaten follow into the king's house (`truce`); `near` compares the height too, so tests at the stockade need the real ground.
8. **To count:** `ONLY=wall sh tools/lab/zz-wall.sh <crew> <seeds>`.

PLAN.md says what it is. This says where things are.

| File | What |
|---|---|
| `places.ts` | Ground of the acts, marks, ways of the towers, lamps, the host in rank and file, the stockade, the ridge boards |
| `night.ts` | Acts 1 and 2: lamps, fire, waves, towers, rockets, the light carrier, both breaches. All memory is in saved counters |
| `breach.ts` | The big moment: nine steps, the walk, the heap and the burning tower as pieces of a course, the crowd in the gap |
| `ladders.ts` | Four ladders and the bridges of the towers: who comes, climbs, falls, and which place calls for help |
| `fray.ts` | Who may strike at whom at the wall, what the others do meanwhile, and the breath in the middle |
| `friends.ts` | Who was set free, where they stand, and that they hit something |
| `hill.ts` | The host that kneels, or gets up |
| `king.ts` | Old Main, the rope, and the morning |
| `ranks.ts` | Rank and file from lines. Mission 12 uses it too |
| `map.py` | Draws the plans of 11, 12 and 16 |
| `src/client/stage/missions/16-first-day.ts` | Everything that is seen of it. `host-lamps.ts`: lamps and the open sky |
| `src/client/stage/film/scenes/first-day.ts` | Opening, the cut to the morning, a placeholder for the last picture |
| `tests/missions/first-day.test.ts` | One test for each way it can be played wrongly |

**The wall (24 December).** Eight friends shot everybody in the field before anybody arrived. Until the wall is decided they only hit within 17 m of themselves, leave whoever is within 13 m of a player mostly to that player, and lose their aim when nobody has been at the gate for 15 s. Four ladders: two at Derrick's upper windows, whose men run through the rooms and drop out of the south window into the yard, two over the palisade. Whoever stands above one shoves it over. After three men the place calls, and the marker goes there.

**Four players at the wall, one game, seed 1 (25 December): who stands where while nobody is within 10 m.** 45 of 128 dangerous seconds. 34 men were in the field on average, most of them between 25 and 45 m, where the friends shoot them. Up to four may come to one player (`COME`), but four players had the same four before them: 1.45 different men for each, and 0.54 of them within 10 m.
So for three and four players, in `wall` only (`chosen` in `fray.ts`): nobody counts for two players, each has four of his own and one with a crossbow. Two may strike at one player at once, as before. `breach` and `quad` are as they were: there is always somebody near in them.

**The breach (24 December).** Nine steps, each a checkpoint, about 90 to 100 s: `light` (their own people run from the wall, every other lamp goes out, a white light stands there for 2.3 s and then runs at the gate; shoot the man, the next one picks it up), `goes` (the wall, the first hit), `silence`, `meet`, `crush`, `hand`, `hold`, `turns` (the finish), `look`. What has to stay true:
- `turns` first only groans. The tower falls when everybody has it in his picture for half a second, after 3.6 s in any case. `breach/turns` is the signal of the fall, `breach/groans` that of the waiting.
- In `turns` the goal is the tower, in `look` the field. With the heap itself as goal, whoever stood on it went looking for it behind it.
- In `hold` and `turns` the crowd pushes whoever goes too far east back onto the heap, in `turns` also whoever goes under the tower.
- Pieces that start from code do not count as "first hit" in the lab. The light starts from code: the first hit is the wall.
- `breach()` marks lamps, towers and the palisade itself, `ruins()` does it for the acts behind it, so that every act can be the first one somebody plays.
- The lens needs its room: 4 to 5 m behind him in `turns`, to the north-west. The wreck of the second tower is turned into the field at the blast (`blows`), the friends are at the front edge in the north and on the steps in the south (`stands`), the townspeople keep off the line of his view (`ours`), the men in the crush off the lane behind him (`press`).
- What a step turns the view to must never end up behind him. The target of `crush` is the gap, not the middle of the crowd.
- Light: two work lamps on the houses in the west give the backs 11 to 19 lux of cold light; the fire in the south gives 3 to 9 of the orange.
- The score of the mission must not load host-lamps.ts: that one loads the burning tower with its pictures, and then no test can load the score.

**Rules that are easy to break**
- A man on a ladder is moved by `ladders.ts` alone. Whoever is let go must go through `release`, or he stays harmless for ever.
- Derrick has no door on the side of the gate upstairs. Whoever is left there by the engine stands above the player's head and fills the limit.
- The ranks must be `steady` and `calm`, or every shot wakes them (`still` in night.ts).
- `quad` has no region behind our wall. The engine fills an act's ground with enemies, and our camp is there.
- `king` must not contain `slope`, or whoever breaks through the stockade skips the hill.
- Fleeing men run by themselves. `retreat` only takes them out when they are 58 m away.
- The first half of the film between the hill and the corridor still needs the host: it is removed 7.35 s into act 5.
- The blind passage under Alkek's broad steps (from the north, between Math and Derrick) is closed by a wall in `places.ts`. Without it people crawl in and stay there.

## Life

Ten things, `life.ts` (what happens) and `src/client/stage/missions/16-life.ts` (what is seen). The round of each is counted from the tick alone, `turn` in life.ts, so simulation, picture and a late joiner agree without a word being sent. Nobody has to stop for any of them, no goal and no marker speaks of them. Eight are echoes: the number of the mission stands behind the cause.

| | Place | Cause | What goes on, and how long a round is | What one can do | What stays |
|---|---|---|---|---|---|
| `shirts` | camp behind the wall, by the soup | classes begin at eight, and she who had the towels of eleven rooms (2) has shirts now | Heats the iron at the soup, irons, holds one up, hangs it on the line. 36 s | Hold the sleeves: heals. Shoot beside her: a hole the shape of the iron | one shirt more every round, six at most; the hole |
| `laces` | camp, the bench | the jailer who was taught laces by a prisoner (6) has a pupil of his own | A boy in his first trainers walks off, a lace opens, he limps back, the jailer kneels. 32 s | Tie it for him: a bottle, and he runs and cannot stop. Shoot: both laces in one bow, he falls | two iron helmets by the bench |
| `english` | Derrick, lower floor, south door open | he has been in this room since the first night | Practises at an empty desk what one says when one is found. 34 s | Sit down opposite: ammunition, he leaves his helmet and goes. Shoot: he fights | pages, the helmet |
| `relief` | Derrick, upper floor, east door open | the engineer of the dam (7) was right, and nobody had listened | Goes round the model of the town, puts out a candle for each place that is lost. 44 s | Ask about the stockade: he shows its weak place, leaves dynamite and goes. Shoot: he fights | candles, two pegs lifted out |
| `lesson` | the last trench, behind Comal | the clerk who could not read (6) can, and teaches | Writes three signs on a door, one pupil copies them, all nod. 40 s | Two chairs are free. Sit: ammunition, and they go home; two who sit are healed as well. Shoot: four fight, the teacher runs | the chalk on the door, four swords under the chairs |
| `chess` | south trail, between the lines | one move every night with somebody from our side, who has not come since yesterday | He waits at his post, comes over, looks at the board, goes back. 60 s | Move for the missing one, three times: he lays his king down, heals, goes. Shoot: he fights | the board as it was left |
| `receipts` | Old Main, end of the hall, act `king` | the toll clerk (2) writes one for every sword, so that everybody can have his back | A man every 12 s signs and gets his slip | Hand yours in: heals. Shoot: 14 s everybody takes his own out again | the heap grows |
| `birds` | look-out of the south-west tower | five birds followed the Brother along the lake (5) and will not let him go | He sends them off, they circle once and come back. 30 s | Take the bread: they follow you. Shoot: they are gone. Either way he can go down now | for the rest of the act, five birds over whoever has the bread |
| `dog` | Old Main, upper corridor | the coach's dog (6) came back | Lies down beside one wounded after the other. 40 s | Stroke him: he leads to the foot of the attic stair and waits. Shoot: he hides for 14 s | |
| `phones` | the corridor of the last act | the mechanic had them in a tray (2). They were found on the hill | One rings, somebody knows the sound and runs. 20 s | Give one back, eight times; two are kept for whoever does. Run into the table: all on the floor, 9 s | an empty table |

**Rules that are easy to break**
- Nobody here may be left to `lure.ts`: a noise far off sends them back to where they stood, against their own steps. `mine` takes them out of it every tick.
- Whoever is retired counts as dead. "One of them is hurt" must look at the living only, or the others take up arms because the first has gone home.
- A prop here is active only while somebody stands within 7 m of it (`on` in life.ts). The lab's machine tries every active prop when it has lost its way, and spent a minute in the tower with the birds.
- Two doors of Derrick, 126 and 903, are taken out in `lifeSetup`. Without that only a shot opens the house.
- The jailer's actor is called `neighbour`: lines.ts finds the voice by that name.
- Near the palisade, the gap and the way to the stockade there is nothing of this, on purpose.
