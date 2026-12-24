state: working
step: gameplay pass, mission 7. `dam` is finished, `tide` is being measured, then `drift`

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
| Longest nothing, each game | 2 to 22 s | 3 to 12 s, **one game 26 s** | not noted | 1 to 3 s | 15 s |

Eight games alone, four with four, before and after, `tools/lab/zz-acts.ts`. The row "now" was measured together with commit 3. All twelve finished.

**3. `77bf9cab` From the drum to the pin the arrow stays in the bed**
Files: `content/missions/07-high-water/moment.ts`, `tests/missions/water.test.ts`. The arrow pointed at a place over the bank for whoever was down in the bed, beside the bus even through it. Before the big moment only; nothing in the moment itself has changed. Act `water` alone went from 157 s to 111 s.

## Tested
24 December, on this machine.

- **Disobedient at the dam**, three seeds each, alone, 60 s: who runs past and who stands still loses nothing as long as nobody has heard them. Who goes back into the army on the bank loses 100 to 184 health and is down once, after 14 s. Who shoots at once loses 55 to 285, down up to twice. Who stands still **with a pin already out** I have only measured roughly.
- **One test fails, and it fails on the untouched 12bb555c as well:** "the ramp goes, and nobody who hangs from it goes under the river with it". See Needs from others, first point.
- Type check clean.

## Pictures, please
Nothing yet for this pass.

## Needs from others
- **The big moment, `letRampGo` in `content/missions/07-high-water/moment.ts`.** Not touched, as ordered. On the new walk, whoever the ranger has pulled up and who then stands still on the ramp slides into the pool with it. Nobody is lost: act `tide` begins and they swim on with full health. Repair: the sweep that takes people ashore has to include whoever stands on the ramp. One line, if I may.
- **`arrivals()` in `src/sim/acts.ts`.** It keeps trying the nearest square while a player looks at it, and it waits for room behind men the mission has placed itself. That is why no crew came to the dam. I go round it with `mend.ts`; other missions have the same.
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
