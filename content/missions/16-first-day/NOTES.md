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

**The breach (24 December).** Nine steps, each a checkpoint, about 90 to 100 s: `light` (their own people run from the wall, every other lamp goes out, a white light stands there for 2.3 s and then runs at the gate; shoot the man, the next one picks it up), `goes` (the wall, the first hit), `silence`, `meet`, `crush`, `hand`, `hold`, `turns` (the finish), `look`. What has to stay true:
- `turns` first only groans. The tower falls when everybody has it in his picture for half a second, after 3.6 s in any case. `breach/turns` is the signal of the fall, `breach/groans` that of the waiting.
- In `turns` the goal is the tower, in `look` the field. With the heap itself as goal, whoever stood on it went looking for it behind it.
- `hold` lasts about 20 s (25 December, before that 48): a first rush of 14 runs out of the dark into the light of the fires and is met on the heap, those who are left run back (`breach/breath`: the drum, a fire that shows the whole host), a second one of 22 comes and is stopped by nothing but the tower: they look up, stand, and run (`looksUp`). With more players 5 and 8 more for each. They are led by the script to the foot of the heap and there become ordinary soldiers. The heap has steps of 0.2 m for them: over 0.4 m no soldier climbs.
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

## What carries the body (26 December)

Law: `reports/handoff/STUNTS.md`. Nobody in this mission is moved along a line any more: the course has no `sweep`.

- **The blast** (`hurls`, `wave`, breach.ts): the engine's `throw` for whoever is within 11 m, ordered 0.4 s ahead with `breach/off`; the others catch themselves (`jostle`) when it goes off. On the walk the charge is the keg under it, south of him, so he flies into the yard. The wave has him first and the boards start 0.32 s later: started together they rose against him, threw him straight up 1.5 m and dropped him into the ditch (11 of 18 places). Measured from 18 places: 0.8 s in the air, 4 to 5 m, 0 in the ditch, never higher than where he stood plus 0.1 m, on his feet 2.5 s after the blast. Before it each keg makes him catch himself.
- **The heap** comes up in one second with a soft start and end (3.4 m/s at most). In half a second (9.4 m/s) it shot whoever stood outside the wall 4.3 m straight up, and he came down on the same spot. Outside he now flies 2 to 5 m away from the gate and is lifted by 2 m at most (`outside.mts`, eight places). What `jerks.ts` still names: `walkNorth` 1.00 s and `burning` 5.23 s are the moments in which each of them strikes the ground.
- **The tower** (`strikes`): falls as a body that tips (1.5 g / length), not by hand-set times. It is in the list of `blow.ts` once, two seconds ahead. The blow, his fall and the friends' ducking count from `STRIKES` = the end of its fall plus the engine's `LEAD`; without it he flew 0.4 s before it was down. Within 3.6 m the engine's `throw`, more upwards on the eastern steps, where the jolt comes from below: from eight places it moves him 2.0 to 3.4 m (0.3 to 3.1 before: the room to the edge behind him cut the push off, now the rest goes north along the heap, away from the end that lands, as far as `FREE_TO`), he comes to lie 2.0 to 3.1 m from it, down for 1.3 s, nobody over the edge. Four players end half a metre apart. To 11 m he staggers. Nobody of ours stands where it lies (`REFUGE`, friends.ts): they get up at the groan, look, run, throw themselves down.
- **The tower, engine 2 (Sat noon):** the push goes west and SOUTH, the way its mass goes, as far as `FREE_TO` (z 43.4; further on the lens is in the wall of Evans). It went north, towards the foot of the tower and so the way he looks: he fell on his hands, towards it. Now 107 to 150 degrees off his look, onto his back. The players stand 0.8 m further north for it (`STANDS.away`, `OFF_THE_WALL` 41.6). `forward` runs to (-312.3, 45.6): in his old refuge the player would come down on him.
- **The rim** (`rim`, x -311.35, 2.2 m above the middle of the heap) stands from the blow to the end of `look`: `keeps` had pushed him west with 2 to 2.9 m/s while he pushed east, and he stood on unseen steps behind a drawn panel, jumping. No push from the east any more. After `look` it goes. Still open: he then walks through the drawn tower (nothing solid in it, x -311 to -304).
- **The yard rail:** the southern handrail of the stair goes down with the gate (`theirWood`, night.ts). He was thrown onto it, hung over it on his back, was tipped upright and came down standing. The stair has two ways left (`STAIR_WAYS`), and the southern one (`WIDE`) is broad enough to pass him at his elbow. The fire basket is thrown aside by the blow (stage); it stood in the middle of his way.
- **Our people on the wall** (`below`, stage): turned onto their backs within 0.55 s in the air (`lie` with `fall`), and left lying. It is the middle of the body that falls with 9.81, so the feet, which the stage places, get 0.85 m back on the way. Tipped by hand by more than 0.35 the stage draws anybody standing: they crossed the yard upright, landed on their soles and lay down late. The CONTACT test excused the old flying pose `trip`; it now excuses who is off the ground and fails if that lasts longer than 1.2 s, because a flight ends.
- **The catch** (`hand`, `lifted`; `catch.mts <copy> <seed> <1|4>`): hook to feet 2.0 s: 0.33 s alone, 0.87 s held, 0.8 s lifted. The helpers wait 1 m from the edge; at 1.9 m nobody below saw them. Holding and lifting are the engine's: it lets him down by 0.3 m while he is held, and here the ground is only 2 m under the lip, so his feet go 0.29 m into it; reported to Physical bodies.
- **Ways past trees and lamps.** Trees and posts are solid. The first tower keeps south behind the stakes (3.3 m from its middle to the bark at (-280.6, 21.4)), and three friends pass the lamp at (-285.1, 31.2) on either side of it (`WAYS`); `posts.mjs` finds nobody within a body of a stem. On 26 December its bend went from z 24.15 to 24.5 (`tower-room.mts`): seven games, least room to the bark 0.09 m (before: 0.15 m inside). It still clips the wooden barriers on both sides of the gap (4.5 m wide, the tower 4.4) by 0.4 to 1.0 m, as before (0.3 to 0.8).
- **Why the tower is not thrown by the engine itself:** `{ throw: 'burning', lasts: 1 }` strikes whom the piece touches, and it lands beside everybody. Tried from eight places: nobody goes down, 0.2 to 1.0 m.
- **Up again by the collar** (`collar`): into a crouch, as after every helping hand, not onto his feet in one tick.
- **The crush** (`press`, `closes`, `sinks`): nobody carries him to the heap any more; a tow against the push of the very men who shove him was false twice. Who pushes on needs 7.5 to 9 s and gets four to six shoves (`jostle`, 1.8 m/s, every third 2.8, and 1.3 from the front when men stand behind him; 2.2 and 3.4 moved him 1.25 to 1.88 m back, now 0.89 to 1.17, one player, seeds 1 to 4). Before him the men make way by one man's width (`GAPS`): a way within 40 degrees is open 65 to 85 % of the time, never shut for more than 0.7 s alone; with four 1.5 s at most in 20 runs, once, and otherwise 1.2 or less (`shut-many.sh`, 26 December, 13:52; bar 1.5; before the burning man was moved 1.1 at most in 14).
  Who backs away has six men round him (`PLACES`): alone after 1.6 s, one of four after 3.27 s at most in 12 seeds (`closed.mts`, bar 3.5); he gives 2.7 to 2.9 m and no more. They come round him from both sides, on the stair by the ways beside his (`round`), above it as far as the low wall in the south; whoever falls is followed by the nearest, and whoever is late is let off only for somebody nearer. The one furthest back gets his men first, and the rows follow those who push on, not the mean of all four. Two at his back leave the lens a slit, too narrow for him. The engine's `crush` slows him to 0.5 m/s towards every man who really stands there, and once a second a shield shoves him off (2.4 m/s). They close up by 0.24 m over 8 s. After 11 s (`MOVES_ON`) all of them run on past him into the town, and at 14 s the way is free. With four, whoever has had them on him for 2.5 s with no friend within 4 m, or has been alone for 5 s, is let go sooner. Nobody in mail runs faster than 4 m/s (`ARMOURED`, order of the lead).
  Two rules of the engine work against that. Near a player it wakes everybody who is `passive` and steps with him itself, up to 0.3 m a tick: `goes` cuts both steps together to 4 m/s. And `space.ts` keeps men two metres from a gun and nearly four from a back: `dares` puts those who close in on somebody who leans back to where their own step took them; behind whoever pushes on they keep their distance, or a man stands in the lane of the lens a third of the time. Before that he gave 4.6 to 6 m alone, and one of four was never reached. Who does nothing at all has the knives in him after 5 s and goes down where he is; alone the crush begins again. `rings.sh <copy>` measures it seven ways in ten seconds, `crush-all.sh <copy>` with the test.
  **Since engine 2:** four players meet 45 men, not 72 (36 and 3 more for each friend). Three rows were pushed back against the heap, which nobody climbs from the west, and stood there as a wall: now the nearest goes past him as soon as more than `HOLDS` stand on a metre before him (`NARROWS`, `PAST`). `paced` cuts his own step, the engine's and his neighbours' elbows together to 4 m/s; a blow alone may move him faster.
  The men begin to go round him 1.4 s into `meet` (`ROUND`), and the two at his shoulders always `dare`: kept off by his gun he had nobody within reach for the first three seconds. Three or more men within 1.2 m of his middle now for 5 s of 9 with one player (2.7 before). Only who stands 0.6 m or more behind him counts as "closed" and softens a shove.
  Never `crush` 3 in all directions he walks to: the engine takes somebody who cannot move for stuck in a wall and helps him out with 3.4 m/s (`movement.ts`, `pressedIntoWall`), right through them.
- **The hand** (`lifted`): takes whoever has come to the foot of the heap himself, along its whole west face. Where no friend is left to reach down he pulls himself up over the lip.
- **The crowd has weight** (`goes(..., heavy)`): 7 m/s² to get going, 9 to stop, walls take the speed, and the pose follows the speed a man really has. Per 100 man-ticks, before and after: sliding in a standing pose 18.3 and 0.3 (rush), 32.1 and 1.2 (crush); changes of more than 1 m/s in a tick 15.6 and 2.0 (rush), 10.2 and 9 (crush: the pushes of `room`). `hand`: sliding still 11 to 22.
- **Ladders** (`clings`, `tips`, ladders.ts): the men hold on for 7 to 15 ticks, ride with the rung, and leave it with the speed the rung has there.
- **Men on men** (`lands`, ladders.ts): whoever comes down at more than 3 m/s on a living man takes him off his feet, the way he was going himself (the engine's `topple`). Two games in which every climber is shot (`onto.mts`): 14 fall, 9 come down on somebody, 9 go over; 9.81 m/s², nobody rises, nobody dead is without ground. The dead lie on each other in the picture (`pile`, army/falls.ts).
- **Lying** counts from when he lies still: 24 to 46 ticks, and with his way through the air he stands within 2.4 s of the tower's blow.

- **The captain of the guild** (`comal`, places.ts) stands at [-158.6, -9.5, -35], 1.5 m from the bark of trunk 34660, since trees are solid.

Changed demands in `tests/missions/breach.test.ts`, each because the old one demanded towing or a statue:

| Test | It asked | It asks now | Why |
|---|---|---|---|
| goes through all its steps | a `swept` stunt | a fall by the blast, and no `swept` at all | the line itself was the fault |
| the wall is the real one | `swept` starts with the blast | the fall starts with the blast | the same moment, the real cause |
| at the foot of the ruin nobody is caught | (new) | from the place where he was caught he walks out | the pocket at the ruin |
| whoever runs off the wall | everybody ends in the yard, also from outside | everybody feels it, nobody is brought or drawn, 1 to 8 m from where he stood (0.1 at x -322: there he stands in the corner of the low wall and is thrown against it), a real fall within 6 ticks of the blow; out of the ditch on his own feet | it carried people 20 m through the gate |
| who runs for the light | he ends west of -318 | he feels the blast and lies inside | who hangs on the logs falls down with them, at the foot of the wall |
| nothing lies where the lens has to be | carried for more than 200 ticks | more than 130 | he lies where he fell, ten metres nearer. The crush lasts 6 to 8 s of his own pushing |
| while they hold the heap | friends stand only during the rushes and the breath | also when the tower groans | who knelt on under it was a statue |
| goes through all its steps (again) | somebody who does nothing at all | somebody who pushes on in the crush, and does nothing else | who does nothing was carried to the heap |
| the crowd carries him to the gap (now: through the crush) | that he gets there standing still | who pushes gets there in 6 to 16 s against at least three shoves, never `swept`; who stands gets less than a metre nearer and goes down | it demanded the tow |
| the tower strikes (new) | | told once and 1.8 s ahead, nobody of ours under it, down 0.8 to 1.5 s, nothing lifts him, everybody on the heap moves | |
| the tower strikes (again) | `floored` for 0.8 to 1.5 s | lying still for 24 to 46 ticks, up within 2.4 s | the engine counts from when he lies still, and the law does too |
| all falls by the blast | cause `blast` | cause `floor` | the engine's `throw` reports it that way |
| whoever backs away in the crush (new) | | shields at his back for three quarters of the time from 3.5 s on, less than 3 m given up, over after 14 s; with four nobody cut off for 5 s | the lead's decision of 26 December, 08:35 |
| whoever falls from a ladder (new) | | the living man he comes down on goes over, nobody dead hangs in the air | |
| the hold | nobody does anything, and is on the heap | everybody pushes on through the crush, and does nothing up there | who did nothing was carried to the heap |
| whoever runs off the wall (last point) | he walks to [-321.4, 43.4] | to [-318.3, 44] | on the old point the crush stands now, and eight men shove him. The demand is the same |
| who runs for the light is held on the wall (again) | | unchanged | red on the engine of 26 December: with the vault that keeps his run he flew over the logs between the step `light` and the blow. `heldBack` holds him until he is thrown |
| where the tower throws him (new) | | no dead man within 1.5 m of him when he lies there, and nobody near moves more than 0.3 m in a tick before it | he fell into a dead man |
| the hand (new) | | who pulls him up is turned to him (0.2) and has his arms out from the grip until he stands; nobody else up there does one thing for longer than 4 s | the helper turned his back, two women held their heads for nine seconds |

### The bed, the hand (26 December, after the films of 19:14 and 19:19)

- `BED` in breach.ts is where the tower throws him onto his back. Three kinds of dead lay in it, always the same ones. Two men of the light's escort stood there when the wall went (`kept`: they stand round it now). Attackers behind him were killed on the spot at the breath and at the groan (`shovedOver`: they are shoved over the edge first and die at its foot). One burned to death on the way over the heap (his last steps go over the edge). To put his fire out instead was wrong: one living man more, and in four of ten runs nobody was at the back of whoever backs away within 3.5 s. That bar (`backs.mts`, 20 seeds alone and 20 with four): missed 7 times in 40 before, 3 times now; the test looks at one seed. Nobody is taken away and nobody dead is moved. Not covered: somebody whom the player himself shoots in the bed.
- `reaches` in the stage: whoever is moved by the engine was drawn running, with his face the way he was moved. So the helper turned round with the first step back. Now the one who has him, or the nearest one, looks at him with both arms out and bends down for him. The hand does not close round his yet.
- The brick parapet of the yard's stair is solid over its whole length, up to -5.97. Its drawn cap looks 0.1 to 0.3 m higher in the film; that is not measured. Where it stands cut open in the picture the lens is 0.65 to 0.82 m from its end, outside it.

The critic's list (`reports/critique/motion-1/16.md`), as far as it is done: launch and contact are one push now (11.08 to 11.67: to be seen in the film); he staggers or falls when the tower strikes (16.83 to 18.5: done), but does NOT look up or cover his head before it (13 to 16.83: open, engine: `heed.ts` acts for soldiers only). 5 to 6.67 and 9 to 10.83 (lockstep, no braking): men have inertia now, to be seen in the film. 6.67 to 14.9 show the old staging with slabs and a black cut (7fb456bd), which is gone. Open: 18.5 to 20.5 (steps over the pile as if it were paving).
