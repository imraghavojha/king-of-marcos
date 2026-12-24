state: ready
step: habits.ts and answers.ts are done, with tests, patches and nine yards. Some of what section 8 asks for is not proven, see Open

## Take over

1. `src/sim/habits.ts` and `src/sim/answers.ts`.
2. The lines that connect them: `git apply src/sim/choice/hooks/*.patch`, eight small patches, made on build 52c317e. Or by hand after `src/sim/choice/INTERFACE.md`. Neither `choice.ts` nor `difficulty.ts` is touched.
3. Tests: `habits`, `answers`, `answers-shapes`, `answers-fair` and `answers-bots` in `tests/sim/`. They run with and without the patches.
4. `content/missions/yard/director.ts`: `?mission=yard-smoke`, `-mantlet`, `-watch`, `-spread`, `-decoy`, `-hounds`, `-stakes`, `-indoors`, and `-director` with everything.
5. Only if you want it: `src/sim/choice/offer/`. My old `choice.ts` and `difficulty.ts` with notes, `tactics.ts`, and a repair for `lure.ts`.

`Level.evidence` (4, 3, 2) is still missing in `difficulty.ts`. Until it is there, `answers.ts` uses these numbers itself.

## Tested

- All of `tests/sim` and `tests/lab` with the patches: 443 pass, 1 fails (`occupied.test.ts`, "only 3 buildings have the set"). It fails without my files too, the city data here is incomplete.
- **Lab, all 16 missions, 226 games on each side, against an army that knows all eight habits from the start**, so that the answers really come. 15 of 16 finish as often as before, `10-epiphany` 16 of 19 and not 18. That is its big moment, which can be missed: in the three further seeds that were played to the end on each side, not the same three, it was 13 of 18, before and after. New notes: one "goal out of reach" in `14-office-hours`, and over 34 games on each side three notes there and two before.
- An army that knows nothing yet: 01, 08 and 16 played again, note for note as before. The run over all 16 still had the repair for `lure.ts` in it, which is no longer in the set: none finished less often, `09-top-down` 17 of 19 and not 15.
- Cost, rests, difficulty and the eight bots: `src/sim/choice/NOTES.md`. In short: 0.002 ms a tick (0.05 allowed), the rhythm stays, no answer costs a third.

## Where I depart from the design, and why

- **Stakes and a rope across the way**: there is no object for either, in the simulation or on the screen. A block of spears stands on the road (wheels), and dogs with spears in the lane (run). What one has to do is the same.
- **"No shield wall" (blast)**: pressure.ts forms it for each player, not for each group. While a group that keeps apart is near, nobody forms one.
- **Planks**: the friend says "Throw something!" and not "Go around!". Whoever went around did worse than whoever ignored them.
- **run, wheels, indoors** need a place on his way, or him in a house, and never come right after another post. If there is none for three seconds, an ordinary group comes.

## Pictures, please

`yard-smoke`, `yard-spread`, `yard-mantlet` and `yard-decoy`, 90 s each. Can one see within four seconds what is different, without reading the line? With `yard-decoy`: does one notice that they look at the other man?

## Needs from others

- **`src/client/core/save.ts`**: per person `habits: number[]`, eight whole numbers from 0 to 100. At the end of a mission comes the signal `habits/<player id>/0.0.0.40.0.12.0.0`. Each client keeps the one with its own id and sends it in `SessionConfig.players[].habits` next time, over the hello for whoever joins. The server should take exactly eight numbers from 0 to 100 and drop anything else. Without this nothing goes from one mission to the next.
- Voices for the eight lines in `answers.ts`, a shout for soldiers, a sound for the wheels of the planks.
- Stakes and a rope, as objects one can see and drive into.
- `tests/quick.txt`: `answers-shapes`, `answers-bots` and `answers-fair` take 15 to 30 s each.
- `BANDS` in `choice.ts` waits for plans called `shields`, `drum`, `riders`, `hooks`, `archers`, `falcon` and `smoke`. Those in `cloud/encounter-groups` are called `shieldWall`, `drumOfficer`, `ridersFoot`, `hookmen`, `archersFoot`, `falconDogs` and `smokeRush`. As they are, only the engineers would ever come.
- `content/missions/12-quiet-floor/places.ts` does not export `soundSources`, so nobody in the lab can play 11-last-mile by its script.

## Open

- **"The opposite habit does better against it than before" (section 8) is only shown for `roof`** (+18 ± 5 %). For the other seven the opposite is as good as before, or a little worse against `officer` (−7 ± 5) and `far` (−12 ± 4). What does hold: whoever changes his ways when a friend says so does better than whoever does not.
- **`roof` and `indoors` cost a bot nothing**, he even gains (+20 ± 10 and +15 ± 7 %). `run` changes nothing for one who only runs. Whether people feel cornered, a bot cannot say.
- **The army is slow to learn**: the first answer comes after four to five minutes on regular, as the three fights of the design ask for. In a short mission nobody will see one unless the save works. Fewer fights would be the number to turn.
- With the eight groups of `cloud/encounter-groups` I have not tried this version. Groups with a plan carry no answer, so the more of them there are, the rarer the answers.
- Nobody has played this over a network, or looked at it. Whether it is fun, whether people notice that the army has noticed, and whether the gestures can be read, I cannot judge.
