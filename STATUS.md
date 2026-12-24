state: done
step: all six steps of the brief; films wanted, see below

Mission 7, High Water. Branch `cloud/high-water`, with `build` 52c317e in it.

## Take over
- `content/missions/07-high-water/`
- `src/client/stage/missions/07.ts`, `src/client/stage/river.ts`, `src/client/stage/film/scenes/high-water.ts`
- `tests/missions/water.test.ts`
- Section 07 of `content/missions/SIGNALS.md`

What is new in it:
1. **Acts.** Five, all open for walking about. Whoever runs far out to the east gets an arrow along University Drive.
2. **The army.** A death runs through the files, they press away, slip, and lose heart with their cloth. Three groups with an idea (`bands.ts`): crossbows behind a tall shield that keep to their bank, a repair crew that hammers the wedge back in, a company that comes up the stairs behind its cloth.
3. **The great moment.** Two wedges, and then a pin in the mud. Pull it, run through three hundred men who run as well, taken, thrown on a bridge that breaks, a hand, and a look back.
4. **Opening, ending, lines.** The ending is at the pool now, where one gets out. Goals: The drum, The road bridge, Let it go, The last pin.
5. **One to four players.** Second crew and second pair of crossbows with two, riders between the banks with three, a second cloth with four. Never more health, nothing that needs two at once.
6. **NOTES.md, PLAN.md, plan.png** rewritten.

## Tested
24 December, on this machine.
- `npm run lab -- 07 --seeds 3 --budget 300`, build 38de8260: **41 of 41 games finished, 0 by accident, at most 1 s quiet.** Two findings are left:

| Rule | Games | What it is |
|---|---|---|
| soldiers stacked, `water` | 3 | Mine. Two of the running or swimming men share a place for 3 s, in a crowd of up to 213 men within 15 m. My own test (seed 5, a player who runs) stays below 3 s |
| snapshot, `water` | 2 | Mine. 44 and 48 KB/s, 40 are allowed, for some four seconds, when the player is in the middle of the whole running army. All other games are at 39 or less |

- `npm run lab -- moments 07 --draw --seed 1` to `4`: 28 of 28, all seven players see it. Seeds 5 to 7, before the last changes to how the men run: 21 of 21.
- `tests/missions/water.test.ts`: 28 tests. 26 of 26 in one run, then two more added and passed by themselves. They cover: from the crown, from the mud, with explosives; a crew of four; one who never moves, one on the bank, one who falls off the bridge, one who joins in the middle; the reversal; save and restore in the middle of every act and of a group's plan; each group with and without the man it depends on.
- `tests/sim/bands`, `big`, `course`: 35 of 35.
- `tests/stage`: 57 tests, 50 pass, 2 fail, 5 are skipped here. `b-game`, `c-game`, `c-signals`, `command`, `epiphany`: 73 tests, 70 pass, 3 fail. All five failures are the same on plain `build` 52c317e. They are listed under "Needs from others".

Not tested: three and four players in the lab. It plays with one and two, the crew of four is only in my own tests.

## Pictures, please
Three films of real play. No stills needed.
1. **From act `bed`, 90 s, along the east bank to the bridge.** Do the three hundred look like frightened men in mud, or like a pattern? Shoot one of them, then the one with the cloth. Can one tell that the crossbows on the far bank belong together, and does one see the shield as the thing to get rid of?
2. **From act `water`, until it is quiet (about 70 s), sprinting where the arrow points.** The most important one. Is the pin found without help? Is the second and a half after it too long or too short? Is the front seen behind one, or only heard? Does the standard fall where one looks? Does one understand the length of bridge that swings round, and the hand?
3. **The opening, and the ending after act `after`.** The ending has new places that nobody has seen: the pool from the east bank, the man with the boot at (`across(-10.5, -41.6, -2.2)` in places.ts), the wide one from above.

## Needs from others
- **Sound, `src/client/audio/cues.ts`.** These signals of mine have none: `pin/bare`, `pin/out`, `wedge/out`, `bed/breaks`, `bed/turns`, `crew/runs`, `wave/hits`, `wave/takes`, `mast/falls`, `bridge/struck`, `bridge/breaks`, `hand/ramp`, and `band/<bank, wedge, cloth>/<phase>`. SIGNALS.md says what each looks like. Most wanted: `pin/out` (wood coming out of mud, then nothing), `band/wedge/drive` (a hammer, once a second), `band/bank/step-out` (a crossbow drawn).
- **Legs, `shared/movement.ts`.** East of Strahan Arena something hangs 1.6 m above the slope, around (603, 108) and (598, 88). `tools/lab/route.ts` expects that one ducks there by oneself; one does not, crouching by hand works. Three runners and a pair were stuck there for minutes. I lead people round it, the place is still there for others.
- **Lab, `src/lab/adapter.ts`, `trespass`.** It counts acts with `enter: 'done'` as acts one can walk into. I got round it with shared ground.
- **Soldiers at the parapet, around (473, 38).** They walk on the spot when the player is behind the dam. I let them stand and look. A way over the wall would be better.
- Mission 12: `tests/missions/c-pilot.ts` imports `soundSources`, which `places.ts` no longer exports. The type check of the whole project is red because of it. Also in `tests/stage`: "12-quiet-floor starts from any act without stale props".
- `tests/stage`: "blackout, toppling, active shot points, repeated signals and moving props".
- SIGNALS.md: 01, 03 and 04 send cues without a description.

## Open
- **What I could not judge.** Nothing of this has been looked at: no picture, no film, no sound. That goes for the light, the mud, the colours, all three takes of the ending, and whether three hundred men look alive. The bots show that it works, that it is fair and that nobody misses it. They do not show that it is fun, or that the run is frightening.
- Guessed: 4.1 s from the pin to the break, 13 m between the player and the front, nine seconds of hammering for the repair crew.
- I have not watched the three model scenes. The numbers for two of them are from `docs/references/war-films.md`; of the flood in Uncharted 3 I know only the summary of a talk. NOTES.md says so.
