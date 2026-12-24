state: ready
step: findings answered, real things and hands in, the generator is something two pull together. Measured, tested, pushed. Waits for pictures and films
## Take over
- `content/missions/10-epiphany/` (new: `market.ts`, `list.ts`, `stalls.ts`)
- `content/missions/SIGNALS.md`, section 10 only
- `src/client/stage/missions/10.ts`
- `tests/missions/epiphany.test.ts`

**Your two findings**

1. **The jump of 4 to 15 m.** `haul` in `moment.ts` sends `brought` now, and turns them to what matters there. The same for the two other places that did it: `stray` in `houses.ts` and `aside` in `ring.ts`. One exception on purpose: who is only pushed two to four steps back to the middle of the roof. `brought` puts the view level, and the star hangs overhead: in 2 of 21 games they then missed its fall. The engine's own `moved` closes their eyes there. A new test plays the roof and somebody lost out of town with four players and demands one of the two events for every jump of more than 2.5 m.
2. **"coats reaches no roof": the cause is known.** The test walks through *all* ladders of mission 10. The third one, the rope of coats, ends at a window on the first floor by design, 6.5 m up, and the test wants 7. One line in `tests/missions/b-game.test.ts:105`: `for (const l of m.ladders!.filter((q) => q.id !== 'coats')) {`. Tried on a copy: both mission 10 tests pass with it. Not my file, so I have left it.

**Built in**
- Real things (`10.patch`) and hands (`10-epiphany.patch`), and the snowman is trodden down. **The fourth door:** three of the five signs hung over a doorway or in the air. All five hang on a real wall now, with room for the hand that writes. A test looks for anybody who floats or stands inside something; it found several people and a rug, all moved.
- Besides sleeping and chalking they now also pray, hold a relic up to the light, lace their boots, and the king drinks.
- **A reason to help each other: the generator.** Her cable ends at the front door of the taproom, and the generator stands on the stage at the other end of it. It has to go out: 24 m with a bend between the tables. One needs 15.1 s, two 8.4 s, three 7.0 s, while somebody looks after the door. One of the people they freed comes down and pushes, slowly, so it also gets there if nobody ever takes hold of it. The three pulls at the cord happen out in the street now, right under the star. Before, whoever pulled stood indoors and could not see what it did. No more soldiers than before: the first group comes for the noise instead of for the first pull.

**About the shape you measured on f295c93c:** that was the mission before my rebuild. Its points and where they stand now: stuck in `houses` and `star`: no help needed in any of four games. Trial over in the second it begins: 97 to 155 s of market and listening come before it, and the act itself takes 14 to 38 s. Court 10 to 13 s: now 27 to 57. Two minutes of plain fight in `houses`: 34 to 112 s, and they run, they do not fight. No `Act.big`: it has one.

**The curve** (`npm run lab -- curve 10 --seeds 4`, one player, straight for the goal, the old state measured again with the same four seeds)

| | Before | Now |
|---|---|---|
| Minutes straight through | 5:21 · 4:24 · 4:03 · 7:09 (yours: 5:04, 4:32, 3:57) | **9:13 · 10:23 · 10:24 · 11:57** |
| Helped on by the lab | 2 of 4 games | none |
| Acts | 6 | 14, three of them are one list |
| Longest nothing | 0 s | 0 s |
| Longest stretch of one kind | 320 s, the way to the star in the fourth game | 155 s, the market. The machine finds no stretch too long |

**Two things that are not as you asked, or nearly not.** One of the four games takes 9:13, and the two crews 9:39 and 9:22: under your ten minutes. The lab's person runs straight for every arrow, and I did not want to make a walk longer for it. And the machine calls the first of the four games flat: 0.18 between its calm and its wild parts, where 0.2 is the limit. It counts men awake close by, and most of this mission is dangerous in other ways. If you want more on that curve, the place for it is the procession on her stairs (`STAIRS` in `list.ts`).

A person who listens, looks into all five houses and stops at the small things will need more, 15 to 18 minutes by your rule of half as long again. That is an estimate, no person has played it.

**Kinds of play**, in order, with seconds from the four games:

| | Kind | Acts | Seconds |
|---|---|---|---|
| 1 | pretending, listening | `market`, `reader`, `place` | 97 to 155 |
| 2 | one shot, or none | `shot` | 14 to 38 |
| 3 | escaping, over a street full of people | `houses` | 34 to 112 |
| 4 | sneaking, sabotage, rescue, one idea a house | `list`, `two`, `one` | 44 to 69 |
| 5 | holding a place, in the dark | `wire` | 74 to 101 |
| 6 | carrying something heavy together | `drag` | 62 to 63 |
| 7 | sabotage, out in the open | `power` | 33 to 40 |
| 8 | climbing, and the big moment | `star` | 77 to 83 |
| 9 | a duel | `court` | 27 to 57 |
| 10 | quiet | `names` | 28 to 65 |

The kinds are my reading of the acts. The machine only knows fights. Its person never keeps `use` held on something heavy, so the 62 s of `drag` are the slow way, with one of the freed pushing. Somebody who takes hold of it needs about 35 s, by my reckoning.

**The new parts**
- **Market.** Hood up, weapon under the coat. Stand where people stand, kneel when they kneel. Two pairs tell you how it is guarded, a third who reads. A sergeant looks for the ones who are still standing. Then three places for the first shot, each with its own way in. If nobody shoots, she ends it herself: she bites him.
- **The clerk.** Whoever sits down behind the judge is taken for his clerk. He dictates, and wants it read back to him.
- **House to house.** Five houses, three needed, any order. Move while the music plays · start the generator · talk to three boys with empty hands · an oven that speaks · follow the telephones. In each one can also just shoot. Every freed person lights one point of the star over the saloon.
- **Her stairs in the dark.** She needs her fuse. Whoever comes up carries a candle. Two, two more, and then, when she is nearly done, all the others in one procession. As many men as before.
- **The generator once more.** Out to her cable first, then three pulls at the cord. Every pull lights the whole star for a second. So it is a player's hand that lights the star.
- **The duel.** The key to the waiting room is on his belt: take it while he is on his knees. The first hand on it is too early: his fist closes over it and he gets up. Or bring him down three times. Whoever let the forty out at the very beginning still has to get them past him.
- **Four small situations at the market**, one line each in NOTES.md: relics from a rug · dry boots · knots in a string · the chair that is kept free.

**Different from your brief, and why**
- The crimes on the list are what she needs: music, a generator, a drill, an oven, a telephone. That way the houses are not errands, they light the star.
- Her light sends the sixty men in the street to the wrong side of the courthouse. Before that the way over was four minutes of the same fight.
- `Act.big` has a new first step, `light`: eleven seconds in which the star comes on and nothing is wrong. Before it about 35 s of climbing without a fight, after it the duel and the names.

**Found on the way, and mended**
- The ladder behind the saloon stood in front of the wall. Whoever was pressed against the wall and pushed on did not climb. It stands on the wall now.
- Her plank began as a step in the middle of the balcony and was so narrow that people walked off it. It is a gangway for two now, with a rail to the street.
- The roof waited for a look at the star, up to twelve seconds, and started again with every step off its edge. Of 16 crews of one to three who tried only to reach the goal, 4 were through within four minutes. Now it begins two seconds after all of them are up there, and the arrow points straight up: 26 of 26.
- Times he went down out in the street counted in the hall, so the last fight could be over in nine seconds.
- The arrow pointed to and fro on the second step of her stairs and on the roof next door. That had cost up to half a minute each time.
- Whoever blew away her stairs could never be "with her" and was stuck for ever. Twelve seconds right below her count now. And in the act of the star the arrow went on pointing up steps that were gone, or at a hole where the floor had been. It goes to the ladder then.
- Whoever fell off the north end of the map stayed there, and a friend who walked out of town held up the whole crew for ten minutes. After 20 s they are set back, unless they drive. There are also walled back yards one can jump into and not climb out of, at (-148, 599) and (-236, 590). Whoever goes round in one for 45 s is set back too.
- Whoever walked to the open end of the planks under the dome was thrown back into the middle twice a second. Now they stand on the last board.
- The music in the saloon forgot every second stop.
- With somebody up in her room or on her roof the arrow pointed through two floors to a door on the ground. It leads back down the stairs first and out by the front door. The lab found that my first version of this changed its mind halfway down: one player in 41 never got out. In front of the generator it pointed through a party wall, and goes by the door now.
- A wall 0.44 m high runs all along the lawn between the Square and the row, too high for a step. There are boards over it at one place.
## Tested
`npm run lab -- 10 --seeds 3 --minutes 14 --budget 1500`, on the last commit of the code. The budget is larger than the usual 300, because the mission is more than twice as long now.

```
10-epiphany
player                    finished  by accident  quiet s   KB/s  step ms   broken rules
moment, plays along       1 of 1                       0      0      0.0   
moment, looks away        1 of 1                       0      0      0.0   
moment, stops             1 of 1                       0      0      0.0   
moment, runs back         1 of 1                       0      0      0.0   
control                   1 of 1                       0     26      4.4   
moment, shoots elsewhere  1 of 1                       0      0      0.0   
moment, goes down         1 of 1                       0      0      0.0   
moment, stays behind      1 of 1                       0      0      0.0   
jumper                    3 of 3                       0     26      2.7   
wanderer                  3 of 3                       0     28      2.9   
runner                    3 of 3                       0     31      2.8   
sitter                    3 of 3                       0     25      2.5   
vandal                    3 of 3                       0     31      2.6   
driver                    3 of 3                       0     31      2.8   
backtracker               3 of 3                       0     26      3.0   
speedrunner               3 of 3                       0     33      3.2   
pacifist                  3 of 3                       0     27      2.8   
pair                      3 of 3                       0     33      3.4   
trespasser                3 of 3                       0     20      2.8   

41 games, 792 minutes of play in 849 s (2612 s of computing). Lists: content/missions/<mission>/LAB.md
```
41 of 41, no rule broken, nobody by accident, no quiet stretch.

**The big moment, all seven habits, three seeds each: 21 of 21 saw it**, all on this same code. Seed 1 in the lab above, 2 and 3 one habit at a time through the lab's own `run` of `tools/lab/play.ts`.

**Tests**
- `tests/missions/epiphany.test.ts`: 72 of 72, after the merge.
- `tsc`: clean, also for `tests/stage`.
- `build` is merged up to c18095e3, with the new inputs.
- `b-game`, `c-game` and `life-14`, only the four tests with 10, epiphany or square in the name: 3 pass, `coats` fails until the line above is in.
- `tests/stage/stage.test.ts`: 42 pass, 11 are skipped, 4 fail, none of them in mission 10. Two need `assets/built/characters/people/people.json`, which is not in this machine's inputs. `01-quiet-hours starts from any act` finds 25 instead of 27, and `blackout, toppling …` stops at line 192. I have not looked into those two.
- **Not run:** the other missions' tests. Nothing outside my folders is changed.

**Not tested:** dragging has been tried by scripted hands, one, two and three, and by the lab's person, who only walks beside it. Nobody has seen or heard any of it. Crews: one game with two players (9:39) and one with four (9:22), by the lab's people, both to the end, 1.0 and 1.9 downs for each player in ten minutes. How large the hood looks, whether one understands the kneeling, and whether a candle on a dark staircase is enough to aim at are reasoned, not seen.
## Pictures, please
Hour 17.7, light snow. **First a film of the whole mission by somebody who has never seen it**, if there is anybody. If not, these:

| | Film, own eyes | What I want to know |
|---|---|---|
| A | acts `market` and `reader`, 90 s | Does one understand without a word that one has to kneel? Is standing among them tense or dull? |
| B | act `list`, one house of your choice | Is the idea of the house clear before the first shot? |
| C | act `wire`, all of it | Can one see enough? Are the candles beautiful or silly? |
| D | acts `drag` and `power`, all of it, best with two players | Does one understand that it has to go out, and that two are faster? Does it look heavy? Is the cable understood? Then the cord: does one want to pull again? |
| E | act `shot`, sitting down behind the judge | Is "Read that back to me" funny? Is the silence after it long enough? |
| F | acts `star` and `court`, all of it | Is the way over the plank found? Are eleven quiet seconds long enough, or too long? Is the key on his belt understood? |

Then pictures:

| When | Camera → target | What I want to know |
|---|---|---|
| second 10 | (-206.2,-22.8,684.8) → (-206.2,-24.2,678.8) | A rug with three things for sale, and one man kneeling with his? |
| second 30 | (-220.8,-23.4,702) → (-225,-24.8,706.4) | Two pairs of boots at a fire. Does one see whose is the dry one? |
| second 20 | (-217.8,-24.6,723) → (-221.6,-25.6,727.4) | Her hands, and a string? |
| second 20 | (-206.8,-23.3,692.2) → (-210.6,-24.5,696.4) | An empty chair in a full crowd. Does it hurt? |
| act `list` | (-179.4,-22.8,651.5) → (-184.6,-23.8,648.5) | They look at the machine, not at you? |
| act `list` | (-171.2,-23.6,653.5) → (-169.2,-24.1,644.6) | Men afraid of a generator on a stage? |
| act `list` | (-157,-24.1,651.2) → (-157,-25,645.2) | Three boys behind a table, and a drill? |
| act `list`, after the panel | (-148.4,-24.4,641.5) → (-151.4,-25.4,634.4) | An oven that has said something? |
| act `list` | (-143,-24.4,646) → (-143.4,-25.3,633.4) | A telephone that rings, and one further back? |
| act `drag`, at the start | (-166.5,-23.4,652) → (-169,-24.4,644.6) | A generator somebody could pull off that stage? |
| act `drag` or `power` | (-173,-23.6,675) → (-169.5,-23.6,666.5) | Her cable along the fronts, and its end in front of the door? |
| second 20, 40, 65, 85, 110 | 3 m in front of the wall → each of `DOORS` in `life.ts` | Do hand and chalk meet, and does the sign hang on the wall? |
| second 20 | (-206.8,-23.6,682) → (-206.2,-24.4,677.6) | Does he hold it up to the light? |
| second 45 | the taproom, table with the cake | The king, drinking. Is the crown funny? |
| act `power`, 0.4 s after a pull | (-172,-23,682) → (-181,4,656) | One second of a star as large as a house? |
| act `star` | (-164,-18.9,657) → (-159,-20.8,665.4) | A plank with a rail. Does one want to go over it? |
| act `court` | (-181.6,-23.6,732.5) → (-181.6,-24.4,726.5) | Him on his knees, the key on his belt? |

Still open from last time, the big moment:

| Step | Camera → target | When | What I want to know |
|---|---|---|---|
| 1 | film, own eyes, from act `star` until `court` | the whole moment | Does somebody who knows nothing go to the roof? Does one understand that the mast is the way? Is there one second in which one does not know where to look? |
| 2 | (-151.5,-20,667.3) → (-160,-20.2,665.2) | act star, at the start | Is the plank off the balcony seen? |
| 3 | (-184.6,-15,653) → (-183.5,-8,672) | `star/on`, 6 s later | Is the star large and warm, on a mast that is real steel? |
| 4 | (-146,-12,684) → (-180.3,-10,694) | film, `mast/struck` to `mast/lies` | Does it fall with weight? Does its tip go into the dome, not through a wall beside it? |
| 5 | (-203,-13.6,666) → (-184,-10,700) | 3 s after `mast/lies` | Does it lie on something at both ends? Any gap? |
| 6 | (-181.6,-10.4,729.6) → (-177.5,-11,726.5) | `bridge/creaks` | Star, planks and ring: one thing that can fall, or parts that float? |
| 7 | (-179.6,-23.6,721.6) → (-178.5,-22.6,727.8) | `ring/lands`, from act `court`, straight through the door | Is the fall worth it from down here? |
| 8 | (-199.5,-13.7,668.8) → (-187,-24.2,700) | act 2, 5 s after a name | Are 380 people one silent crowd? Is the pin over the stage noticed? |
| 9 | film, (-190,-11,669.5) → (-184,-25,694), 10 s | from the shot at the pin | A breath of silence, then a wave outwards? |
| 10 | (-196,-22.5,690) → (-185.4,-23.8,698) | act names, she reads | A row of people who listen, or a queue? |
## Needs from others
**The lead:** the one line in `tests/missions/b-game.test.ts:105`, see above.

**Voices:** the game is spoken now, and these lines in `lines.ts` are new or changed: `cable`, `plugged` (Okafor), `loud` (Mohit), `idleDrag`, `idlePower` (Raghav), `procession` (Dhruv), and `push`, which can be said by any of the five who were freed.

**Sound:** the new signal `engine/drags`, every 1.3 s for as long as the generator moves. Iron on floorboards, and it should be too loud. The place is the prop `engine`, which goes along.

**World:** between the floorboards of the row there are gaps of 2 to 4 mm in which `groundHeight` finds the earth, 0.4 m lower. Somebody whose foot lands exactly there is in it up to the knee and stays. Found at (-168.6, 653.975), (-168.3, 653.931), (-168.2, 657.897), (-169.7, 657.43), (-170.818, 654.3). While somebody pulls the generator I lift them out, anywhere else it can still happen. If the lower ground a centimetre further on is not lower at all, it is a gap.

**Lab, `players.ts`:** one line so that its person takes hold of heavy things: keep `use` held for `p.use === 'drag'` and walk on, as for `work`.

**Residents** (`people.ts`)
- a boy of about twelve of the baggage train, coat too large (now a looter of full size)
- an elderly grocer with an apron and a snow pusher (now `owner`)
- an old woman with a shawl at the window, a hand round a candle (now `elder`)

**Engine**
- `director.ts`, `hunt`: riders who lose their man to a building stay at its wall. Mission 10 has its own answer (`riders` in `court.ts`); every other mission with a hall will meet it.
- Two men of a director's wave stop in one place for 3 s, awake (seen before the last merge: #412 and #413, group `director`).
- `heave.ts`: the cue `break` takes the piece out of the world under whoever stands on it. Worth a line in SETPIECES.md.
- `army.ts`, `runFrom`: a man who flees runs in a straight line and stands at the first wall he cannot get round.
- `g.land` does not know pieces of a course. A soldier walked against the foot of the mast for 10 s; I show them round it.
- `nerve.ts`: a posed man with a wound is woken again in every tick. I set his `max` to what he has left.

**Lab, `players.ts`, `steer`:** the memory "am I stuck" (`drive`) is one for all players. Two of them on two horses more than 3 m apart reset it for each other in every tick and sit there until the end. Shown with the recording of `pair 1`: the same second, with one memory each both are off after 43 s, with the shared one never. I have only moved one of my two horses away from the ladder.

**Engine, `big.ts`:** a way to say how long it waits for a look. `together` in `moment.ts` sets `acts.big.since` back for it, which is a trick.

**Client, new:** a hood over the head of a player in the acts `market`, `reader` and `place`, for as long as nobody has drawn a weapon. The rule and the sound are there, the cloth is not.

**Client:** `lines.ts`: `cast['10-epiphany']` is `'witness'`, a person who no longer exists. Take it out.

**Staging author:** a hand that turns a bulb, a hand on a wrist, and a captain who can let go of his sword.
## Open
- The hood is a rule and a sound, not a thing on their heads. If the client can draw one, `weaponsLowered` in the first three acts is when.
- She ends the trial herself after 47 s. If people feel they were too slow, that number is in `lines.ts`, "Take her in".
- The bot's duel takes 27 to 57 s. If it is for people too, it is `ENOUGH` in `captain.ts`.
- The engine that shoots the stone is not there. One sees the stone, not the crew.
- Brightness of the evening, the reader's voice, and the silence after the shot are guesses until somebody sees and hears them.
