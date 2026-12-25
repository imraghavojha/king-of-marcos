# First Day: how it is built

## Handed over, 24 December, 16:39
1. **Finished:** the order of the acts and the ways through them. Type check clean, `first-day` 23 of 23, `life-16` 41 of 41, stage and signal rows pass. All lab games since the rebuild reached the end; alone the lab had to help its player on 3 times in 8 games (seeds 5 and 7), nobody has looked why.
2. **The big moment stands** (`breach.ts`, act `breach` between `wall` and `quad`). PLAN.md, "The big moment", describes an older idea. See "The breach" below. The ladders, the bridges, the king's round and his three things have still not been seen in a picture.
3. **`wall`, measured** (lab's player, 8 games alone / 4 with four, before his repair of 16:20): enemy near 53 to 75 % / 54 to 64 %, attacks 2 to 11 % / 1 to 5 %, health a minute 40 to 73 / 20 to 41, longest quiet 13 s / 12 s, downs in ten minutes 4.3 / 3.0 in this act, 2.4 / 2.1 in the whole mission. It lasts 207 to 322 s alone.
4. **`wall`, half done:** attacks are still too rare (8 to 20 % wanted), four players too easy. The quiet 13 s are probably the beginning, not checked. `fray.ts`: four may come up to one player, two strike. That men fight the friends and drag wounded back is only in the code: no test, no picture, and the friends themselves do not fight back in the picture.
5. **`wall`, the breath** after the first tower burns: measured in 3 games, nobody begins a blow, 84 to 92 of 107 waiting men in the player's line of sight in one, 50 to 82 in another. Who waits is not `steady` people yet: ranks that react to a death come from "Soldiers who fight back".
6. **`king`, measured:** 86 to 99 s (was 213), no health lost in the last 3 games. He walks through the hall, lays down gloves, helmet and sword, asks at the ladder. Answers: hold the rope, or sit down beside him. Half done: putting the gun down is no answer of its own, and sitting down has no pose.
7. **`quad`, measured:** enemy near 90 % / 87 %, attacks 9 % / 7 % (was 3 %), downs in ten minutes 1.7 / 1.6. `keepers` in night.ts sends shield walls and archers to the fire. No test for it. One of the lab's games went by in under a minute.
8. **Traps found today:** the marker of `wall` stood outside the wall and everybody followed it; the friends shot everybody before he arrived; captains nobody has beaten follow into the king's house (`truce`); a tower burned before its bridge was down.
9. **For the voices:** cook, from upstairs, out of breath: "They're in the house! Somebody!" Until then `callHouse` and `callWall` use lines of missions 1 and 15. The lines "Upstairs. He has been awake for three days.", "Up. The attic, then the ladder." and "Whatever that is, it's over the roof. So is he." are out, they send people the wrong way now.
10. **Next:** a film of the breach, then `wall` (attacks, four players), the king, the last picture. To measure: `tools/cloud/send.sh sh tools/lab/zz-wall.sh <crew> <seeds>` and `tools/lab/zz-king.ts`, both scratch.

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

**The breach (24 December).** Nine steps, each a checkpoint, about 90 to 100 s: `light` (their own people run from the wall, every other lamp goes out, a white light stands there for 2.3 s and then runs at the gate; shoot the man, the next one picks it up), `goes` (the wall, the first hit), `silence`, `meet`, `crush`, `hand`, `hold`, `turns` (the finish), `look`. What has to stay true:
- `turns` first only groans. The tower falls when everybody has it in his picture for half a second, after 3.6 s in any case. `breach/turns` is the signal of the fall, `breach/groans` that of the waiting.
- In `turns` the goal is the tower, in `look` the field. With the heap itself as goal, whoever stood on it went looking for it behind it.
- In `hold` and `turns` the crowd pushes whoever goes too far east back onto the heap, in `turns` also whoever goes under the tower.
- Pieces that start from code do not count as "first hit" in the lab. The light starts from code: the first hit is the wall.
- `breach()` marks lamps, towers and the palisade itself, `ruins()` does it for the acts behind it, so that every act can be the first one somebody plays.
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
