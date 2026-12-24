state: ready
step: all five changes of the critique are in, and nobody talks into anybody any more. Lab, moments and the before/after follow

**`call` is gone, cart, van and all.** The critic is right: by then the danger is over, and the cart was mission 2 once more. `hide` leads straight to `home`. He with the soap in his eyes sits on the kerb in `hide`: when the riders look, he answers for everybody, once ("It's me! Only me, and some of the lads!"), and when the two lights come he asks whether it is morning. The numbers below are from before that.
**The van.** It runs, "They chase lights. Take the taco car.", 4 s later "Keep it lit. I'll be at the car wash.", and only then she drives off. "After the light!" comes 3 s after somebody is at the wheel. **And the light is seen at 0:20:** a man walks past the fires with a lantern, ten get up and follow, he stops, they stop, and in the end they sit round it. Not a word.
**The count.** From the last word at the table until "Where's three?" nobody has a gun in his hand, so nobody shoots into it. The sign starts 3.2 s after his last word: the order to get up now comes 4 s before anything falls, and 4 s after it comes through nobody says a word. "Two left." **The book** can only be taken once he has come out. Nobody shoots whoever stands at her bolt with both hands.
**The table.** "So this is all of you? Nobody at home, either?" "It is. I counted them going in." "Eat while it's hot" comes 4 s after an answer.
**One mouth** (`voice.ts`): sentences wait for each other, and what is said by the way is only said into silence.
## Take over
- `content/missions/03-dine-in/` (new: `fires.ts`, `chores.ts`)
- `src/client/stage/missions/03.ts`
- `tests/missions/dine-in.test.ts`
- section 03 of `content/missions/SIGNALS.md`
## What is new
**`among`: he asks everybody the same things (idea 3).** Four small fires in gaps of the rows on the way to the door. At each sits somebody who has been in to him already and remembers one question: whether the gun is loaded, whether that is all of you, who gives the orders, the toll road. 5 s with `use`. A true answer to a question somebody has heard is worth one spoon, and he asks who has been talking.
- **Added to the idea, because its own measurement said that all four walk past what lies beside the road:** the fires are in the way, not beside it; with two or more the marker goes past the first one; and a sergeant comes for whoever sits there. He is one man for four fires, and he stops for whoever stands in front of him. So one can keep him talking while three listen. Nobody is told to.
- Alone only the two fires call whose questions will come, and the marker goes straight to the door as before.

**`kitchen`: hands that carry nothing.** Only three bowls are ever out. With three players there is a ladle: the pot rises, wants stirring, and boils over. With four there is a bucket too, for rain that comes through the ceiling in two places, because of the men on the roof. Done well, each is worth a spoon. A pot that burnt twice is a sentence at the table. Nothing waits for either, and with one or two players there is neither.

**`ride`: the back seat.** Whoever does not drive has a bottle in his hand, nine in all. A horse stands for 3 s where it breaks.

**Three faults found on the way, all mine:**
- The marker looked only at the first player. Whoever ran ahead of him waited at the sign.
- In `ride` the marker could point 120 m ahead instead of at the car.
- Beaten down at the very end, a lone player began the ending again, or was left lying there. `caught.test.ts` showed it. Now the king gets them alive.
## Measured
`tools/lab/crew.ts`, four players. **Before and after on the same engine** (`build` 552917bc, which still had the mission without this job). Longest time in which somebody has nothing to do, in seconds, seeds 1, 2, 3, 4:

| | before | after | average |
|---|---|---|---|
| `among` | 83, 84, 77, 54 | 57, 30, 61, 54 | 75 → **51** |
| `kitchen` | 39, 27, 57, 37 | 40, 22, 33, 47 | 40 → **36** |
| `ride` | 14, 16, 14, 19 | 18, 14, 19, 14 | 16 → **16** |
| `call` | 12, 31, 18, 34 | 8, 11, 9, 8 | 24 → **9** |
| `home` | 20, 29, 25, 27 | 27, 27, 26, 43 | 25 → **31** |

The other six acts stay under 20 s before and after.
- **`among` is better and still far from 20 s.** These players all follow the one marker and never share out. What is left is the walk round the house to the kitchen door: rain and shadow, quiet on purpose.
- **`kitchen` is hardly better by this measure.** 4 s in four games is chance. What did change: whoever has least to do is busy 10 to 33 % of the time instead of 2 to 20 %.
- **`ride`: no difference.** The 47 s of the first measurement came from the marker fault, and did not come back in these four games before the fix either. The bottles do not show, because these players never throw.
- **`call` and `home`:** I changed nothing there that is meant to shorten a wait, so I claim neither.
- **Friends who share out** (my own copy of `crew.ts`, everybody takes the nearest job that is free; older engine, same four seeds): `among` 62, 31, 32, 48; `kitchen` 95, 18, 22, 25, against 33, 53, 58, 38 before. The 95 is one player who stood about in one game.

**Alone** (`shape.ts`): 11:43 and 11:25, 11 acts, 6 kinds of play. `curve --seeds 6`, one engine earlier: 11:23, 11:25, 11:10, 10:50, 12:25, 11:29, nothing to complain about.
- `shape.ts` now marks `kitchen` and `supper` together as one kind for 3:07 and 3:18, over the three minutes; 3:13 and 2:19 before. It counts the falling roof as talking, because that is still the act `supper`. From the kitchen door to the first groan it is **2:49, 2:59, 2:46 and 2:28** (seeds 1 to 4). Just inside. Left as it is.

**The coming speeds** (`gait` on, one engine earlier for the lone player): alone 11:23, 11:44 and 12:05. Four players finish too: `among` 30 and 35, `kitchen` 22 and 54, `ride` 16 and 18. Nothing in the mission needs 7.65.
## Tested
With `build` 552917bc merged in. Then merged b6152d50 as well and ran `dine-in.test.ts` again: 85 of 85. Nothing else was repeated on it.
- `npm run lab -- 03 --seeds 3 --budget 300`: 41 games, 41 finished, no findings. The run before, on the older engine, had one: a man who comes past stops inside one who has orders to stand (see below, not new).
- `tests/missions/dine-in.test.ts`: 85 of 85, eleven of them new.
- `caught.test.ts`, `strip.test.ts`: 17 of 17. `c-signals.test.ts`: 03 passes; 01, 02, 04, 12, 14 and 16 lack lines.
- `tests/stage/stage.test.ts`: 43 pass, 1 fails ("line cancellation, disposal and rewinds"). It fails the same way on `build` without my changes.
- `npm run lab -- moments 03 --draw`, seeds 1 to 3: 20 of 21 saw the roof. The one who runs back missed it in seed 2. `build` without my changes, seeds 2 and 3: 13 of 14, another player and another seed.
- Whole games through `03.ts` with one, three and four players, one engine earlier: no position that is not a number, no unknown model, no key twice.
- `npx tsc --noEmit`: nothing in my files; `tools/lab/arrow.ts` has errors that came with `build` (`dive` is missing on `World`).
## Pictures, please
Night, rain. **None of the parts after the supper has ever been rendered.** World metres.
**First, the new ones, with four players if you can:**
a. `among`, 60 s: the four fires in the gaps, and the sergeant on his way to one. **Does one see from the road that somebody there wants to talk to you? Does one see whom he is coming for?**
b. `kitchen`, 40 s with four: steam over the pot when it rises and when it boils over, the drips and the bucket. The drops are small puffs of steam, because there is no drop among the models. **Does it look like rain, or like smoke?**
c. `ride`, 30 s from the back seat: the bottle in the hand, the throw, the horse that stands.

**Still open from before:**

0. **`call`, the new one, 60 s:** the wash dark with one red eye; her van from (2462, -408) west to (2272, -408); the cart from (2355, -351) to the brushes at (2353, -377); then everything lights up. **Is it a light one could see from the road? Does the cart point the way it rolls? Does one see that he has soap in his eyes?**
0b. The gestures from your patch: the one with the letter by the third fire, the net menders, the old man with the bowl.
1. **A film of the whole mission, one player, straight through.** Most of all: does the light read as the reason for everything after the roof?
2. `ride` and `wash`, 90 s from the driver's seat: the violet box on the roof, dark along the shops at about (2465, -409), the brushes and the foam in the bay at about (2349, -371). The brushes are turning cloths, because there is no round brush among the models. **Is it a car wash, or washing in the wind? And does one really see nothing in the foam?**
3. `hide` and `home`: two riders lift the lamp off the car at about (2339, -327) and ride away with it. Then the two lights, side by side, that come apart after 6.5 s.
4. `keys`: the dark hall, from (2664, -30.6, -338) to (2664, -31.6, -329): dust, three men by the wall, lanterns coming in. **Does one see the gap, and that it is meant for you? Is it dark, or only black?**
5. `kitchen`: tray and bowl in the hands of the one who carries, standing and running.
6. Stills of the three new situations: tins behind the stoves (act `kitchen`), the cart before the shops at (2460, -399) (act `ride`), the shirts in front of the car wash (act `wash`).
7. The film for life from last time (act `among`, 60 s, nobody shoots) is still open, if you have not done it.
## Needs from others
- **`src/sim/players.ts:436`: nobody in a car can throw**, because `arming` is deleted there while `vehicle` is set. I throw the bottle from inside the mission instead (`crate` in `ride.ts`). It works, but the client probably shows no arc. Wish: let whoever does not drive throw; then my part can go.
- **`tools/lab/crew.ts`: four players who share out.** They all follow one marker, so a second job in sight is rarely taken, and every mission with one will look worse than it is.
- **`tools/lab/shape.ts`: a big moment inside an act** should end the kind of play before it.
- **Voices:** 19 new lines without one: `comeWarm`, `hintLoaded`, `hintAll`, `hintOrder`, `hintRoad`, `askRow`, `warden`, `shoo`, `shoo2`, `stir`, `burns`, `burns2`, `stirred`, `leak`, `leak2`, `leakDone`, `seatBurnt`, `ready`, `crate`. The 15 of `call` as well, unless they have come since (`behindYou` to `idleCart`).
- **Models:** a car-wash brush (upright, about 2 m, bristles, turns), a delivery sign for a car roof, a drop of water.
- `src/sim/population.ts`: two squads on one way walk inside each other, and a man who comes past may stop inside one who has orders to stand.
- `src/sim/course`: a line of kind `squeeze` takes hold of whoever walks into it. Wish: a line that only takes whom the mission puts on it.
- `tools/lab`: the players never answer at the table and never keep low when somebody searches.
- As before: a dentist and an old couple among the people, `people.json` in the cloud inputs, a prompt on a `squeeze` line.
## Open
- **Not judged, because nothing here can see, hear or play:** whether four friends share out the fires by themselves; whether anybody notices that the sergeant can be kept talking; whether stirring a pot is a pleasure or a chore; whether they connect the question at the table with the one they heard outside.
- Everybody hears what is said at every fire. So the third and fourth friend are useful for having been there, not for a secret of their own. A line only one player hears would be the stronger idea; the game has none.
- With four players (three not measured) the kitchen now takes 85 to 119 s instead of 71 to 95.
- As before: whether one understands that they follow the light, and that a cart can start a car wash; whether the silence after the roof is long or only slow; whether anybody hopes when the two lights come.
- Your two decisions from last time are still open: the curve is flat after the supper, and there are about two minutes without a fight before the net.
