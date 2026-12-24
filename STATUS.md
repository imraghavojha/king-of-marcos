state: working
step: length and shape, 1: the new parts (three pins, the drum, the lake)

Mission 7, High Water. Branch `cloud/high-water`, with `build` 8e9ab0e in it.

**Not here yet:** section 7 of docs/GAMEPLAY.md. `origin/build` is still 8e9ab0e, which this branch already has. I work from the measure as you wrote it in the message. Please push `build`.

## Take over
- `content/missions/07-high-water/`
- `src/client/stage/missions/07.ts`, `src/client/stage/river.ts`, `src/client/stage/film/scenes/high-water.ts`
- `tests/missions/water.test.ts`, `tests/missions/water-life.test.ts`
- Section 07 of `content/missions/SIGNALS.md`

**New since the last report: life.** Ten small situations, `life.ts`, one line each in NOTES.md under Life. All of them go on without a player.
1. The ford (your seed): shield, shield, pack, pot, one after the other, each time deeper in the water.
2. Three who take turns with one life jacket. The light one.
3. One stuck in the mud, two on the rope.
4. A toy dam that explains the pin to anybody who watches.
5. Two who leave before tomorrow.
6. A priest and nine candle boats. The rain puts them out, and in the end it lifts them.
7. Somebody who saves the wild rice from the dry bed.
8. An angler for whom this is the best evening in forty years.
9. A saw half way through the west wedge, and nobody there.
10. Four graves of last night.

What a player has done stays: a sheltered light floats in the pool at the end, so does the man in the jacket, alive.

**Repaired on the way, all of it in this mission:**
- Whoever hung from the end of the ramp when it went was pulled four metres into the river bed and never let go. The ranger who came to help stood in the river afterwards.
- A patrol that had got out of the wave's way went on with its round beside it.
- The pool rises with the rain now, up to the height it has in the big moment, no further.

What was there before:
1. **Acts.** Five, all open for walking about. Whoever runs far out to the east gets an arrow along University Drive.
2. **The army.** A death runs through the files, they press away, slip, and lose heart with their cloth. Three groups with an idea (`bands.ts`): crossbows behind a tall shield that keep to their bank, a repair crew that hammers the wedge back in, a company that comes up the stairs behind its cloth.
3. **The great moment.** Two wedges, and then a pin in the mud. Pull it, run through three hundred men who run as well, taken, thrown on a bridge that breaks, a hand, and a look back.
4. **Opening, ending, lines.** The ending is at the pool now, where one gets out. Goals: The drum, The road bridge, Let it go, The last pin.
5. **One to four players.** Second crew and second pair of crossbows with two, riders between the banks with three, a second cloth with four. Never more health, nothing that needs two at once.
6. **NOTES.md, PLAN.md, plan.png** rewritten.

## Tested
24 December, on this machine.
- `npm run lab -- 07 --seeds 3 --budget 300`. Before is `build` 8e9ab0e merged, without life.

| | Before, a43c95eb | Now, 8500554d |
|---|---|---|
| Games finished | 41 of 41 | 41 of 41 |
| snapshot, `water` | 4 games, up to 42 KB/s | 3 games, up to 42 KB/s, 40 are allowed |
| soldiers stacked, `water` | 3 games | 1 game |
| soldiers stacked, `dam` | none | 1 game. Two men who chase the player climb the same rock. None of the ten, see "Needs from others" |

- `npm run lab -- moments 07 --draw --seed 1` to `4`: 28 of 28, all seven players see it.
- `tests/missions/water.test.ts`: 30 of 30. New: nobody goes under with the ramp, no patrol goes on with its round beside the wave.
- `tests/missions/water-life.test.ts`: 22 of 22. All of it for 230 s without anybody; the six with soldiers do not look up when somebody passes at 17 m; for each of the ten what one can use, and where there is something to spoil, that too, until it has ended; saved and restored; what is left after the wave. Not every way of every scene has a test: watching to the end only the ford and the table.
- Every `life/…` signal in the source has a line in SIGNALS.md, and the other way round: 78.
- `tests/sim/bands`, `big`, `course`: 38 of 38.
- `tests/stage`: 57 tests, 45 pass, 5 fail, 7 are skipped here. `b-game`, `c-game`, `c-signals`, `command`, `epiphany`: 73 tests, 65 pass, 8 fail. The same thirteen fail on plain `build` 8e9ab0e.

Not tested: three and four players in the lab. It plays with one and two, the crew of four is only in my own tests.

## Pictures, please
First the new one, then the three from before. No stills needed.

0. **60 s in which nobody shoots, act `bed`, on foot, HUD off.** Start on the west bank at (404, 224), stay on the bank and watch the ford for 30 s, then walk to the timber bridge and look down at the boats. What I want to know: does one see that the water is higher on him the second time? Do the men look busy, or like men on a timer? Are the candles lights in the dark, or dots? If there is time for a second one: the three with the life jacket on the grass at (486, 194), 60 s from 20 m away. Is it funny?
1. **From act `bed`, 90 s, along the east bank to the bridge.** Do the three hundred look like frightened men in mud, or like a pattern? Shoot one of them, then the one with the cloth. Can one tell that the crossbows on the far bank belong together, and does one see the shield as the thing to get rid of?
2. **From act `water`, until it is quiet (about 70 s), sprinting where the arrow points.** The most important one. Is the pin found without help? Is the second and a half after it too long or too short? Is the front seen behind one, or only heard? Does the standard fall where one looks? Does one understand the length of bridge that swings round, and the hand?
3. **The opening, and the ending after act `after`.** The ending has new places that nobody has seen: the pool from the east bank, the man with the boot at (`across(-10.5, -41.6, -2.2)` in places.ts), the wide one from above.

## Needs from others
- **Sound, `src/client/audio/cues.ts`.** These signals of mine have none: `pin/bare`, `pin/out`, `wedge/out`, `bed/breaks`, `bed/turns`, `crew/runs`, `wave/hits`, `wave/takes`, `mast/falls`, `bridge/struck`, `bridge/breaks`, `hand/ramp`, and `band/<bank, wedge, cloth>/<phase>`. SIGNALS.md says what each looks like. Most wanted: `pin/out` (wood coming out of mud, then nothing), `band/wedge/drive` (a hammer, once a second), `band/bank/step-out` (a crossbow drawn).
- **Voices** for two new lines in lines.ts: aadin "Is he swimming?", mohit "He left his boot."
- **Sound for life**, if there is time: `life/table/middle` (a small splash and somebody who laughs), `life/stuck/free` (mud that lets go), `life/keep/…` (nothing, but the rain further away). SIGNALS.md has all 78 `life/…` signals. None has a sound yet.
- **An animation for lying and swimming with the arms.** The one in the life jacket borrows the last frame of `knockdown`. The two from town borrow the looks of `nurse` and `elder`.
- **A life jacket on a player.** Whoever takes it has its effect, and one cannot see it on them.
- **Legs, `shared/movement.ts`.** East of Strahan Arena something hangs 1.6 m above the slope, around (603, 108) and (598, 88). `tools/lab/route.ts` expects that one ducks there by oneself; one does not, crouching by hand works. In three games with one player and one with a pair, the bots were stuck there for minutes. I lead people round it, the place is still there for others.
- **Lab, `src/lab/adapter.ts`, `trespass`.** It counts acts with `enter: 'done'` as acts one can walk into. I got round it with shared ground.
- **Two men on one rock, `src/sim`.** Whoever climbs is put on the edge, whether somebody stands there or not, and if both then wait, they stay in each other. Here at (471.7, -42.6, 102.4), lab, speedrunner, seed 3, after 25 s.
- **Soldiers at the parapet, around (473, 38).** They walk on the spot when the player is behind the dam. I let them stand and look. A way over the wall would be better.
- Missions 12 and others: `tests/missions/c-pilot.ts` and `c-places.ts` do not pass the type check. The first imports `soundSources`, which `places.ts` no longer exports. The type check of the whole project is red because of it. Also in `tests/stage`: "12-quiet-floor starts from any act without stale props".
- `tests/stage`: "blackout, toppling, active shot points, repeated signals and moving props", and since the last merge "wardrobe is metre scale …", "patients drape …", "the civilian wrist …". Mission 11 in `c-game`: five, from "the load survives loss of the blue sedan" on.
- SIGNALS.md: 01, 04 and 11 send cues without a description.

## Open
- **Life, what I could not judge.** Whether one notices any of it in play, whether the toy dam can be read from ten metres, whether the swimmer is funny or only odd. I measured that every object stands on the ground it belongs to; nobody has seen one of them. The new models are in no picture yet.
- **What I could not judge.** Nothing of this has been looked at: no picture, no film, no sound. That goes for the light, the mud, the colours, all three takes of the ending, and whether three hundred men look alive. The bots show that it works, that it is fair and that nobody misses it. They do not show that it is fun, or that the run is frightening.
- Guessed: 4.1 s from the pin to the break, 13 m between the player and the front, nine seconds of hammering for the repair crew.
- I have not watched the three model scenes. The numbers for two of them are from `docs/references/war-films.md`; of the flood in Uncharted 3 I know only the summary of a talk. NOTES.md says so.
