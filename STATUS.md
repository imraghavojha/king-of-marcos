state: ready
step: length and shape: built, measured, tested, everything pushed. Waits for pictures and films
## Take over
- `content/missions/10-epiphany/` (new: `market.ts`, `list.ts`, `stalls.ts`)
- `content/missions/SIGNALS.md`, section 10 only
- `src/client/stage/missions/10.ts`
- `tests/missions/epiphany.test.ts`

**The curve** (`npm run lab -- curve 10 --seeds 4`, one player, straight for the goal, the old state measured again with the same four seeds)

| | Before | Now |
|---|---|---|
| Minutes straight through | 5:21 · 4:24 · 4:03 · 7:09 (yours: 5:04) | **12:03 · 10:16 · 12:52 · 12:08** |
| Helped on by the lab | 2 of 4 games | none |
| Acts | 6 | 13, three of them are one list |
| Longest nothing | 0 s | 0 s |
| Longest stretch of one kind | 320 s, the way to the star in the fourth game | 171 s, the market. The machine: "nothing to complain about" |

A person who listens, looks into all five houses and stops at the small things will need more, 15 to 18 minutes by your rule of half as long again. That is an estimate, no person has played it.

**Kinds of play**, in order, with seconds from the four games:

| | Kind | Acts | Seconds |
|---|---|---|---|
| 1 | pretending, listening | `market`, `reader`, `place` | 96 to 171 |
| 2 | one shot, or none | `shot` | 17 to 72 |
| 3 | escaping, over a street full of people | `houses` | 60 to 123 |
| 4 | sneaking, sabotage, rescue, one idea a house | `list`, `two`, `one` | 76 to 115 |
| 5 | holding a place, in the dark | `wire` | 65 to 90 |
| 6 | sabotage, with a door to watch | `power` | 94 to 150 |
| 7 | climbing, and the big moment | `star` | 84 to 104 |
| 8 | a duel | `court` | 27 to 64 |
| 9 | quiet | `names` | 28 to 45 |

The kinds are my reading of the acts. The machine only knows fights.

**The new parts**
- **Market.** Hood up, weapon under the coat. Stand where people stand, kneel when they kneel. Two pairs tell you how it is guarded, a third who reads. A sergeant looks for the ones who are still standing. Then three places for the first shot, each with its own way in. If nobody shoots, she ends it herself: she bites him.
- **The clerk.** Whoever sits down behind the judge is taken for his clerk. He dictates, and wants it read back to him.
- **House to house.** Five houses, three needed, any order. Move while the music plays · start the generator · talk to three boys with empty hands · an oven that speaks · follow the telephones. In each one can also just shoot. Every freed person lights one point of the star over the saloon.
- **Her stairs in the dark.** She needs her fuse. Whoever comes up carries a candle.
- **The generator once more.** Its cord has to be pulled three times. Every pull lights the whole star for a second, and somebody comes to see what that was. So it is a player's hand that lights the star.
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
## Tested
`npm run lab -- 10 --seeds 3 --minutes 14 --budget 1500`, on the last commit of the code. The budget is larger than the usual 300, because the mission is more than twice as long now and 300 s do not get through all 41 games.

```
10-epiphany
player                    finished  by accident  quiet s   KB/s  step ms   broken rules
moment, plays along       1 of 1                       0      0      0.0
moment, looks away        1 of 1                       0      0      0.0
control                   1 of 1                       0     36      2.7
moment, stops             1 of 1                       0      0      0.0
moment, runs back         1 of 1                       0      0      0.0
moment, goes down         1 of 1                       0      0      0.0
moment, shoots elsewhere  1 of 1                       0      0      0.0
moment, stays behind      1 of 1                       0      0      0.0
wanderer                  3 of 3                       0     30      1.8
jumper                    3 of 3                       0     26      1.8   1
runner                    3 of 3                       0     34      1.9
sitter                    3 of 3                       0     29      1.6
vandal                    3 of 3                       0     34      1.8
driver                    3 of 3                       0     34      2.0
backtracker               3 of 3                       0     29      1.7
speedrunner               3 of 3                       0     23      2.1
pair                      3 of 3                       0     34      2.7
pacifist                  3 of 3                       0     25      1.7
trespasser                3 of 3                       0     30      1.7
  1  goal out of reach   market                      1 games   no way on foot to "market", 100 m away   (-236, -24, 591) 2:00 jumper 1
41 games, 719 minutes of play in 472 s (1473 s of computing). Lists: content/missions/<mission>/LAB.md
```
**41 of 41 finish, nobody by accident, nothing quiet.** The aimless ones (wanderer, jumper and so on) do as they like for 14 minutes, and then a bot that wants to finish takes over in the same game. So "finished" means for them: whatever they did, the mission can still be finished from there.

**The one finding left:** jumper 1 jumped into a walled back yard at (-236, 590), 106 m from the Square. The lab says it at the moment it happens. He is set back after 45 s and finishes. The yard belongs to the city, not to me.

**The big moment, all seven habits, three seeds each: 21 of 21 saw it**, on the final state. Run one habit at a time through the lab's own `run` of `tools/lab/play.ts`. The seven with seed 1 are also part of the lab above.

**Tests**
- `tests/missions/epiphany.test.ts`: 68 of 68.
- `tsc`: clean but for errors in `c-pilot` and `c-places`, not mine.
- `b-game` "10 both ladders" still fails because of the rope of coats, see "Needs from others", first point.
- `build` is merged up to 0d072bad. The seven commits after that (up to f295c93c) are not in. Two of them can matter here: "Bosses teach every attack" for the captain, and the new inputs with a changed city. **After your merge please run `npm run lab -- 10` once.**
- **Not run again since that merge:** the other missions' tests. Nothing outside my folders is changed. The failures I listed then in `all`, `stage`, `c-signals` and `c-game` were there on an untouched `build`.

**Not tested:** nobody has seen or heard any of it. No crew larger than two has played it whole, by bot or otherwise. How large the hood looks, whether one understands the kneeling, and whether a candle on a dark staircase is enough to aim at are reasoned, not seen.
## Pictures, please
Hour 17.7, light snow. **First a film of the whole mission by somebody who has never seen it**, if there is anybody. If not, these:

| | Film, own eyes | What I want to know |
|---|---|---|
| A | acts `market` and `reader`, 90 s | Does one understand without a word that one has to kneel? Is standing among them tense or dull? |
| B | act `list`, one house of your choice | Is the idea of the house clear before the first shot? |
| C | act `wire`, all of it | Can one see enough? Are the candles beautiful or silly? |
| D | act `power`, all of it | Does one connect the cord with the flash outside? Does one want to pull again? |
| E | act `shot`, sitting down behind the judge | Is "Read that back to me" funny? Is the silence after it long enough? |
| F | acts `star` and `court`, all of it | Is the way over the plank found? Are eleven quiet seconds long enough, or too long? Is the key on his belt understood? |

Then pictures:

| When | Camera → target | What I want to know |
|---|---|---|
| second 10 | (-212,-22.8,685.4) → (-212,-24,679.4) | A rug with three things for sale, and one man kneeling with his? |
| second 30 | (-220.8,-23.4,702) → (-225,-24.8,706.4) | Two pairs of boots at a fire. Does one see whose is the dry one? |
| second 20 | (-217.8,-23.9,723) → (-221.6,-24.8,727.4) | Her hands, and a string? |
| second 20 | (-206.8,-23.3,692.2) → (-210.6,-24.5,696.4) | An empty chair in a full crowd. Does it hurt? |
| act `list` | (-179.4,-22.8,651.5) → (-184.6,-23.8,648.5) | They look at the machine, not at you? |
| act `list` | (-171.2,-23.6,653.5) → (-169.2,-24.1,644.6) | Men afraid of a generator on a stage? |
| act `list` | (-157,-24.1,651.2) → (-157,-25,645.2) | Three boys behind a table, and a drill? |
| act `list`, after the panel | (-148.4,-24.4,641.5) → (-151.4,-25.4,634.4) | An oven that has said something? |
| act `list` | (-143,-24.4,646) → (-143.4,-25.3,633.4) | A telephone that rings, and one further back? |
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
**The lead, before you merge:** `tests/missions/b-game.test.ts:105`, "10 both ladders carry a player between street and roof". It walks through *all* ladders of mission 10, and the rope of coats is a third one that ends at a window on the first floor, not on a roof. One line: `for (const l of m.ladders!.filter((q) => q.id !== 'coats')) {`. My own test climbs the coats and goes in at the window. Not my file, so I have left it.

**Residents** (`people.ts`)
- a boy of about twelve of the baggage train, coat too large (now a looter of full size)
- an elderly grocer with an apron and a snow pusher (now `owner`)
- an old woman with a shawl at the window, a hand round a candle (now `elder`)

**Client, `blocking.ts`:** a way for a mission to give a real soldier one of the other poses, for example a signal or a list `id → CrowdPose`. I need `sleep` for the watch on the roof, `write` for the priest and the clerk, `pray` for the man with the candles. Now they sit, work and kneel.

**Models:** a snowball or a snowman, a chalk stroke that does not glow, a coat knotted to a coat, a paper crown would beat my pint measure.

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
- The bot's duel takes 27 to 64 s. If it is for people too, it is `ENOUGH` in `captain.ts`.
- The engine that shoots the stone is not there. One sees the stone, not the crew.
- Brightness of the evening, the reader's voice, and the silence after the shot are guesses until somebody sees and hears them.
