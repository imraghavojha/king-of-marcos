state: ready
step: length and shape, all three steps: the new parts, the great moment, the lake's own situations

Mission 7, High Water. Branch `cloud/high-water`, with `build` b8bc33e in it.

## Length and shape

`npm run lab -- curve 07`, one bot, straight through. The other rows are single games of my own with the same tool, on `build` 5e06bbe.

| | Before (68df753 merged) | Now |
|---|---|---|
| Straight through, seeds 1 and 2 | 8:06 (helped twice), 5:01. On the Mac 4:26 | **12:55 and 13:41**, no help. Three commits of `build` earlier 11:43 and 15:36 (helped once, down three times) |
| More seeds, alone | 6:25 (helped twice), 4:35 | 10:48, 9:47 |
| Two and four players | not measured | two players 12:54 and 17:28 (helped three times, down eight times), four players 13:03 (helped once) |
| Acts | 5 | 10: rain, bed, dam, drum, water, tide, lake, horse, drift, after |
| Kinds of play | sneaking or fighting, sabotage, escaping | sneaking, sabotage, driving, holding on, escaping, riding and talking, rescue, a chase |
| Longest stretch of one kind | 3:26, the same fight in `bed` | 2:08, on foot in the open, seed 2. The others 0:38 to 1:44 |
| Longest nothing | not written down | 0 to 3 s alone, 13 s with two players, 9 s with four |
| The great moment | the Mac did not see it as `Act.big` | seen as `Act.big` in all seven games, 43 to 57 s long |

**The spread is wide.** Of the four games alone on 5e06bbe one is 13 s too short and one 1:36 too long. The long ones are those in which somebody falls in `bed` or `dam`; from the wave on all games are alike. These bots mostly fight and hardly sneak, so how long the first half is for a careful person I do not know.

**What came in between.** The drum had become the longest act for somebody alone, up to four minutes, because single men came out of the files again and again and because one had to stay at the drum until the last of them was out of the way. Now nobody comes out who has not been hit, fourteen seconds are enough, and then they go on by themselves. There are also fewer men in the camps for somebody alone, and for every crew the engine sends hunters a little less often and four at most (it was five).

## Take over
- `content/missions/07-high-water/`
- `src/client/stage/missions/07.ts`, `src/client/stage/river.ts`, `src/client/stage/film/scenes/high-water.ts`
- `tests/missions/water.test.ts`, `water-life.test.ts`, `water-lake.test.ts`, `water-shallows.test.ts`
- Section 07 of `content/missions/SIGNALS.md`

**1. The new parts.**
- **Three pins, any order.** West: a wedge half sawn through, and a man with a lamp above it. Middle: the king post and three men who wait for timber, so whoever carries one is one of them. East: a brace on a chain, and the bus that brought it. Each can also be done loudly, with more time or dynamite.
- **The drum.** All three are out and the dam stands, because three hundred men lean against it. They came by the drum, so they go by it. Whoever lets go too soon loses them again.
- **The park as a lake.** The jam at the next bridge sends the water back over the lawns. First up the lawn on the doors of the river centre, with the angler. Then the boat with the glass floor, two rounds, eleven people and a horse, a tent round the propeller, twelve men on the timber bridge who want the boat. Then a bus drifts by with four on its roof. The bus breaks the jam, and one last man goes past on his door against the falling water.
- **Changed from your words, and why.** The boat is the way round, not the tube: people have to get in somewhere, and four places make a choice out of it. The tubes went to the five men who stand in line for them. Nobody has to help anybody, it ends either way, with fewer people on the grass.

**2. The great moment as `Act.big`.** It is declared as such, `big` in act `water` of `index.ts`, steps in `moment.ts`, and `done: over`. Here `npm run lab -- curve` sees it in every game. My best explanation for the Mac is that its bots got stuck in `dam`, the act before it, and never came that far. I have not proved it. Before it: the drum, where nobody shoots much. After it: more than a minute on a door.

**3. Situations of the lake's own.** One man who saves three from water they could stand in. Five who stand in line for a tube. Two back to back in one kayak. `shallows.ts`, `edge.ts`, NOTES.md under Life.

**Found and repaired on the way.**
- **The arrow at the dam**, very likely why the bots got stuck in `dam` on the Mac. It changed between two pins every few seconds, and beside the bus it pointed at the middle of the bus, where nobody can stand. It stays with one now. In a game I traced, a bot's thinking there fell from more than 40 s to between 4 and 12 s.
- **The fight in `bed` fed itself.** Each man who had come out of the files and fell brought two more. Only whoever is hit in his file counts now, and nobody comes while there are enough up there.
- Whoever drops down behind the arena gets an arrow to the way out.
- Men in one place at the narrows of the bed and on the shore.
- A film or a game that begins in `lake` or later knew nothing of the lake in the picture.
- The drum could be beaten before anybody needed it, and then its act was over before it began.
- Whoever crosses the lake by himself now swims with his arms, and the life jacket is seen on the player who took it (both new in `build`).
- `phone: false`: first one creeps past three hundred men, and then the phone has been in the river.

## Tested
24 December, on this machine. My own tests, the type check, the curve and `moments` with seed 1 on `build` b8bc33e; the lab, the shared tests and the other seeds three commits earlier, on 5e06bbe.

- **Lab, all players, three seeds, seven moments:** 39 of 41 games in the lab itself, all to the end, no broken rule. The two it stopped for computing time (`pair` 1 and 2) I played with a longer limit: both to the end, no broken rule. In a run earlier in this assignment 13 games did not run and eight broke a rule.
- **Moments:** seeds 1 and 2 seen by all seven, seed 3 by six, see Open. Seeds 4 to 7, on an earlier state of today, by all seven.
- **My tests:** 59 in `water` and `water-life`, 14 in `water-lake`, 7 in `water-shallows`. All pass. Type check clean.
- **Shared tests:** all of `tests/sim` (664, 3 fail) and `tests/stage` with seven files of `tests/missions` (252, 16 fail, 11 skipped). The same ones fail on the unmodified `build`, and none is about this mission.

## Pictures, please
Nothing drawn since the last report has been seen by anybody. In this order, one film is worth more than ten stills:

1. **Act `tide`, 75 s, on foot, then on the door, HUD off.** Start at the pool, (441, 214), wait for the door, step on it, look round. Is it water that has come up over a lawn, or a brown sheet through which grass shows (mesh `Lake`)? Does the door lie on it? Does one see the lamp posts, the table and the shed as the same park?
2. **Act `lake`, from the boat, until the first three are aboard, about 90 s.** Do people on lamp posts look like people on lamp posts? Is the hand over the side understood? Is the boat at the right height in the water?
3. **Act `drift`, 90 s, alongside the bus and until the water is gone.** The most important of the three. Are the four on the roof seen? When the men jump from the timber bridge, is it seen? What does it look like when 2.8 m of water leaves a lawn in 46 s?
4. **Act `water`**, as asked before: 70 s, sprinting where the arrow points.
5. **60 s at the ford in act `bed`**, as asked before, from (404, 224).
6. One still of the shore for the three small ones: from the slip (461, 210) towards the window of the hire shed (479, 214), in act `lake`, after about 40 s. Does a line of five men look like a line?

## Needs from others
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
