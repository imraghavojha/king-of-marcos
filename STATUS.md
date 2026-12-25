state: working
step: gameplay pass, mission 7. `dam` and `tide` are finished, `drift` is being measured

Mission 7, High Water, on the new walk. Branch `cloud/play-07`, from 12bb555c of `cloud/new-walk`.

## Take over
In this order. Each is one commit that goes in by itself.

**1. `fe97018f` My finished state of mission 7** (`cloud/high-water` 751436f7), merged. The numbers of the new walk are kept, the content is mine.

**2. `77991eac` Act `dam`: they want their pins back**
Files: `content/missions/07-high-water/` `mend.ts` (new), `bands.ts`, `dam.ts`, `index.ts`, `NOTES.md`, `PLAN.md`; `tests/missions/water.test.ts`.

- **Why nobody defended it. It was a fault, three of them.** The crew was sent only 12 s after the second pin. Then it waited for room behind the mission's own crossbows, up to 20 s. And it always tried the one gate nearest to the pins, so it never came while somebody looked that way.
- **Now:** the crew sets out 2 s after the first jet, from a side nobody sees, there are ten to choose from. It closes a pin that is half out in 4 s and hammers a missing one back in in 9 s. Ways out: chase them, stand in their way, or let them work and take the other two. With three and four players two spears come along and go for people.

| `dam` | Alone before | Alone now | Four before | Four now | Wanted |
|---|---|---|---|---|---|
| Length | 101 s | 118 s | 54 s | 66 s | |
| Enemy near | 63 % | 62 % | 41 % | **62 %** | 60 % or more |
| Somebody attacks | 8.5 % | 8.1 % | 6.2 % | **9.3 %** | 8 to 20 % |
| Health lost per minute | 35 | 23 | 14 | 15 | 20 to 60 alone |
| Longest nothing, each game | 2 to 22 s | 3 to 12 s, **one game 26 s** | 0 to 10 s | 1 to 3 s | 15 s |

Eight games alone, four with four, before and after, `tools/lab/zz-acts.ts`. The row "now" was measured together with commit 3. All twelve finished.

**3. `77bf9cab` From the drum to the pin the arrow stays in the bed**
Files: `content/missions/07-high-water/moment.ts`, `tests/missions/water.test.ts`. The arrow pointed at a place over the bank for whoever was down in the bed, beside the bus even through it. Before the big moment only; nothing in the moment itself has changed. Act `water` alone went from 157 s to 111 s.

**4. `aaf7d31a` Act `tide`: the others cannot swim either**, and **5. `a2ecf12e` what one sees of it.** They belong together: 4 can go in without 5, but then the door does not lean and tree and car are not drawn.
Files of 4: `content/missions/07-high-water/` `tide.ts`, `hands.ts` (new), `course.ts`, `dam.ts`, `index.ts`, `lake.ts`, `lakeside.ts`, `NOTES.md`; `content/missions/SIGNALS.md`; `tests/missions/water-tide.test.ts` (new), `water-lake.test.ts`. Files of 5: `src/client/stage/missions/07.ts`, `tests/missions/water-tide-picture.test.ts` (new).

- **Why no wound came. Two faults.** The truce with the whole army begins with the lake, and nobody had been put in its place. And hardly anybody was on the door: the arrow pointed at one's own feet, and at the boat 60 m away for whoever fell off, so the lab's players swam behind it.
- **Now:** men in iron take hold and the door leans to them, two on one side tip off whoever only stands there. Pull them up, kick them off or push them a plank. One crossbowman on the roof, warned 2.5 s ahead. One branch to duck under, one car that knocks. The arrow points to the door, and it waits for whoever fell in.
- **The tent with ropes is left out.** Act `horse` has one round the propeller a minute later.
- No new spoken line.

| `tide` | Alone before | Alone now | Four before | Four now | Wanted |
|---|---|---|---|---|---|
| Length | 79 s | 92 s | 72 s | 94 s | |
| Somebody attacks | 0 % | **8.6 %** | 0 % | 1.2 % | 8 to 20 % |
| Health lost per minute | 0 | 15 | 2 | 11 | 20 to 60 alone |
| Longest nothing, each game | 25 to 35 s | 7 to 20 s, **two of eight over 15** | 13 to 33 s | 10 to 20 s, **one of four over 15** | 15 s |
| Enemy near | 6 % | **12 %** | 14 % | **12 %** | 60 % or more |

Whole games, eight alone and four with four, all finished. **"Enemy near" cannot be reached here with this counter:** it does not count men the mission leads by the hand, which is everybody who hangs from the door, and it ends at 25 m; the one on the roof is 35 m away. With four he is usually shot after one or two bolts, hence the 1.2 %. The whole mission takes 11.2 to 16.3 minutes alone (before 10.2 to 14.7) and 9.6 to 11.9 with four (before 9.6 to 11.4), downs per ten minutes 0.74 and 0.22 (before 0.79 and 0.25).

## Tested
24 and 25 December, on this machine. With `tide` in: 107 of the mission's 108 tests pass.

- **Disobedient at the dam**, three seeds each, alone, 60 s: who runs past and who stands still loses nothing as long as nobody has heard them. Who goes back into the army on the bank loses 100 to 184 health and is down once, after 14 s. Who shoots at once loses 55 to 285, down up to twice. Who stands still **with a pin already out** I have only measured roughly.
- **One test fails, and it fails on the untouched 12bb555c as well:** "the ramp goes, and nobody who hangs from it goes under the river with it". See Needs from others, first point.
- Type check clean.

## Pictures, please
Nothing yet for this pass.

## Needs from others
- **The big moment, `letRampGo` in `content/missions/07-high-water/moment.ts`.** Not touched, as ordered. On the new walk, whoever the ranger has pulled up and who then stands still on the ramp slides into the pool with it. Nobody is lost: act `tide` begins and they swim on with full health. Repair: the sweep that takes people ashore has to include whoever stands on the ramp. One line, if I may.
- **`arrivals()` in `src/sim/acts.ts`.** It keeps trying the nearest square while a player looks at it, and it waits for room behind men the mission has placed itself. That is why no crew came to the dam. I go round it with `mend.ts`; other missions have the same.
- **Sound, for `raft/*`** in SIGNALS.md, section 07: hands on wood, the crossbow wound on the roof (`raft/believes`, the most important one, it is the warning), the tree, the car. None of them has one yet.
- **The engine's plan for a nest.** The first bolt comes 1 to 1.5 s after the nest has turned round, under the two seconds of the rules.
- **`src/client/stage/panic.ts` is not needed in this mission.** No crowd flees in its three acts.
- **Legs, `shared/movement.ts`.** East of Strahan Arena something hangs 1.6 m above the slope, around (603, 108) and (598, 88). `tools/lab/route.ts` expects that one ducks there by oneself; one does not, crouching by hand works. In three games with one player and one with a pair, the bots were stuck there for minutes. I lead people round it, the place is still there for others.
- **Voices.** ae4e10e says every line of the game is spoken. I cannot see from here whether that includes the newest in lines.ts: those from `tide` to `after`, those for the three pins, "Is he swimming?" (aadin) and "He left his boot." (mohit).
- **Ground, `flood` in `src/shared/height.ts`.** A flood lifts water only where there is water already. For a lake over a lawn I give every low square of the park its own water, under the grass, at the start (`spread()` in basin.ts, on the host and on every screen). It works. A mission should be able to say `flood: { over: [polygon] }` instead.
- **Lab, `tools/lab/curve.ts`.** (1) Danger counts men who are awake within 40 m, and health. A wave that is behind you is none, so whether High Water is called flat depends on how many men happen to be near: 0.12 and 0.16 in two of today's measurements, no complaint in the last. (2) `least` is the nearest the bot has come to its goal. It is kept when the goal moves, so whoever carries people back and forth is helped forward although nothing is wrong. I split the lake into three acts for it, which did it good. (3) Bots board a boat only when the goal is further than 40 m.
- **Lab, `src/lab/adapter.ts`, `trespass`.** It counts acts with `enter: 'done'` as acts one can walk into. I got round it with shared ground.
- **Two men on one rock, `src/sim`.** Whoever climbs is put on the edge, whether somebody stands there or not, and if both then wait, they stay in each other. Here at (471.7, -42.6, 102.4), lab, speedrunner, seed 3, after 25 s.
- **Soldiers at the parapet, around (473, 38).** They walk on the spot when the player is behind the dam. I let them stand and look. A way over the wall would be better.
- **Sound, `src/client/audio`.** Most of what I had asked for is there, thank you. Still without one: `tow/taut`, `tow/out`, `drum/stops`, `dam/groan`, `dam/burst`, `band/wedge/drive` (a hammer, once a second), `band/bank/step-out` (a crossbow drawn), and the small ones of `life/`. Only looked up in the source, not listened to.
- **Lab, computing limit.** `pair` in this mission needs more than the 180 s that `WHOLE` in `tools/lab/play.ts` allows (161 to 491 s here), so two or three of its games never run. I played them with a copy that has 900.
- **Two soldiers on the same way home, `src/sim/population.ts`.** Whoever has lost the player becomes a squad of his own. Two of them start in the same tick on the same way, and "the later one lets the first go ahead" holds only within 60 m of a player. I give the second one a pause from the mission.
- **`tools/cloud/setup.sh` ends with NOT READY** on 77ac5f7 because of 11 tests in `tests/sim`, none of them about this mission. On 5e06bbe three are left, in the shared mission and stage tests 16. The unmodified `build` shows exactly the same ones here.

## Open
- **What I could not judge: whether the second half is as good as the first.** It is slower on purpose. The measures say that nothing is too long and nothing is empty. They do not say whether one is glad to fetch the fourth man.
- **`moments`, seed 3:** one of seven, the one who runs back, looks away while the pin comes out and then sees only 38% of the first 2.5 s of the run. More than half is wanted. In the lab's own seed 1 all seven see everything. I left it: he turns his back on it on purpose, and it is one of 49 games over seven seeds.
- **Two players can have a hard time in `bed`.** One of two games has eight downs.
- **Life, what I could not judge.** Whether one notices any of it in play, whether the toy dam can be read from ten metres, whether the swimmer is funny or only odd. I measured that every object stands on the ground it belongs to; nobody has seen one of them. The new models are in no picture yet.
- **What I could not judge.** Nothing of this has been looked at: no picture, no film, no sound. That goes for the light, the mud, the colours, all three takes of the ending, and whether three hundred men look alive. The bots show that it works, that it is fair and that nobody misses it. They do not show that it is fun, or that the run is frightening.
- Guessed: 4.1 s from the pin to the break, 13 m between the player and the front, nine seconds of hammering for the repair crew.
- I have not watched the three model scenes. The numbers for two of them are from `docs/references/war-films.md`; of the flood in Uncharted 3 I know only the summary of a talk. NOTES.md says so.
