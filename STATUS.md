state: done
step: life in the places we have: ten small situations for mission 3 (docs/LIFE.md), staged, tested, one line each in NOTES.md. Films are asked for below; nobody has seen it yet
## Take over
- `content/missions/03-dine-in/` (new: `life.ts`)
- `src/client/stage/missions/03.ts`
- `tests/missions/dine-in.test.ts`
- section 03 of `content/missions/SIGNALS.md`
## Tested
All on the last state, with `build` at 8e9ab0e merged in.
- `npm run lab -- 03 --seeds 3 --budget 300`: 41 games of 41, 196 minutes of play in 115 s. **All finish, 0 by accident, 0 s too quiet, 15 KB/s at most, no findings.** Before, on the merged `build` without my change (`--budget 60`, 24 games): 22 finished, three findings, all "moment missed".
- `npm run lab -- moments 03 --draw`, seeds 1 to 4: 7 of 7 each time. It varies a little: an earlier state of today had 27 of 28.
- `npm run lab -- curve 03`: nothing to complain about.
- `tests/missions/dine-in.test.ts`: 41 of 41, eleven of them new. Ten for life: every situation goes through all it does with nobody near; watching changes nothing; whoever stands in the way is waited for; every use and what follows from it; a shot; save and restore in the middle, alone and with four.
- One fault of my own found on the way and fixed: the Quartermaster stepped back into one of his own shields and walked on the spot. The new test fails without the fix (10 s).
- `tests/missions/caught.test.ts`, `strip.test.ts`: pass. `c-signals.test.ts`: 03 passes, missing are 01, 04 and 11.
- `tests/stage/stage.test.ts`: 45 of 50. The same five fail on a clean copy of `build`: `12-quiet-floor starts from any act`, `blackout, toppling`, and three that need `assets/built/characters/people/people.json`, which is not in the cloud inputs.
- `npx tsc --noEmit`: three errors, not mine: `tests/missions/c-pilot.ts`, `tests/missions/c-places.ts`.
## Pictures, please
Night, hour 21.4, rain. World metres, camera then target. Colours were not tuned against the grass.
1. **The film for life: act `among` from the start, 60 s, nobody shoots, walking.** Way: start (2737, -400), the nets (2722, -407), the soup cart (2698, -400), the bowls (2684, -383), the pole sign (2664, -353), the speaker (2679, -333). Is it plain in each place what they want, before one is close? Does it look like people, or like men who change poses? Too much in one place?
2. Stills, one each, to see whether hands and things meet. Nothing of this has been rendered:
   - net in the air and on him: (2722.5, -30.4, -414.5) to (2718, -31.4, -410.5), 4 s and 8 s after the start
   - bowl with violet light: (2664.5, -30.8, -352.5) to (2662, -31.6, -349.2), 3 s and 12 s
   - shield over the letter: (2654, -30.8, -386) to (2657, -31.6, -382.8), 8 s and 16 s
   - toothache: (2706, -29.9, -366.5) to (2708.6, -30.7, -369.4), 8 s and 12 s
   - the old man, his car, somebody in it: (2688.5, -30.4, -410.5) to (2685, -31.2, -414.8), 26 s
   - speaker, bags, pennies, tickets: (2674, -30.7, -336) to (2674, -31.6, -331.5), 11 s
   - eleven bowls: (2684, -30.2, -381.5) to (2684, -32, -386.6)
   - the pot, act `house`: (2664, -30.7, -325) to (2660.8, -31.5, -324.4)
3. The four from last time (opening and walk, supper with one player, the sign, the Quartermaster) are on your list already.
## Needs from others
- `src/client/stage/blocking.ts`: a mission cannot give its soldiers the new gestures (`write`, `mend`, `nap`, `groom`, `chat`). Wish: a score may say `f.gesture(place, 'write')` for the soldier nearest to it. The letter, the nets, the friend by the wall and the washing of the bowls would gain most. Until then they use the old movements.
- "Residents": a dentist in a clinic tunic with a head torch (person `dentist`, now `student`), and an old couple (`old`, now `neighbour`; she sits in the car as `elder`). `common.ts` gives a person of the simulation only the poses wait and run: an old man with a bowl should walk.
- The cloud inputs lack `assets/built/characters/people/people.json`.
- As before: a prompt while somebody is on a `squeeze` line (E eats), a body that sits there, and in `src/sim/army.ts` the step round a thin edge at 45 degrees.
## Open
- **Not judged, because nothing here can see or play:** whether one understands the situations without words, whether they are funny or touching, whether ten are too many on one car park. The straight way to the door passes 3, 4 and 9 and comes near 6 and 8; 1, 2, 5 and 7 are for whoever looks round.
- 10 is met mostly in the fight after supper, because the kitchen is closed before. That is meant, but he may go unnoticed there.
- `silent` and `late` have their own test since last time.
