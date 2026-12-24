state: done
step: all six steps of the brief are finished. Films are asked for below; nobody has played it yet
## Take over
- `content/missions/03-dine-in/` (new: `table.ts`, `sign.ts`, `boss.ts`)
- `src/client/stage/missions/03.ts`
- `src/client/stage/film/scenes/dine-in.ts`
- `tests/missions/dine-in.test.ts`
- section 03 of `content/missions/SIGNALS.md`
## Tested
All on the last state, with `build` merged in.
- `npm run lab -- 03 --seeds 3 --budget 300`: 41 games of 41, 184 minutes of play in 118 s. **All 41 finish, 0 by accident, 0 s too quiet, 17 KB/s at most.** Two findings, one game each, both replayed:
  - soldier frozen, (2709, -32, -374): a guard walks against a lamp post (metal column at (2709.2, -374.2)) for 10 s, 60 m from the player. Engine.
  - soldiers stacked, (2664, -32, -337): two spearmen push into the same corner of the hall for 3 s. Engine.
  - The findings change from run to run. The run before had one other: a man against the edge of an open front door. The doors now go down with the sign.
- `npm run lab -- moments 03 --draw`: all seven players see it. Seeds 1, 2 and 3: 7 of 7. Seed 4: 6 of 7, "stays behind" misses `roof` (0 %) and is just under half in `through` (48 %).
- `tests/missions/dine-in.test.ts`: 29 of 29. Every ending of the supper but `silent` and `late`, the sign, contradictions, the doorway, the strays, the Quartermaster by aim, book, strap and flour, a late joiner and save and restore in all five acts, a crew of four at the table, the net alone and with four.
- `tests/missions/caught.test.ts`: 4 of 4.
- `tests/stage/stage.test.ts`: 50 of 52. The two that fail failed before my first change in the client: `12-quiet-floor starts from any act`, `blackout, toppling, active shot points`.
- `tests/missions/c-signals.test.ts`: 14 of 16, missing are missions 01 and 04.
- `tests/missions/strip.test.ts`: **13 of 16. The three that fail are mine**, see "Needs from others".
- `npx tsc --noEmit`: one error, not mine: `tests/missions/c-pilot.ts(5)`.
## Pictures, please
Night, hour 21.4, rain. World metres.
1. **Film, act `among` from the start, about 60 s, with the opening.** Does one understand that the sign is being taken down by the men on the roof? Is the walk through the camp quiet or empty? Still: camera (2644.9, -30.8, -341.0), target (2656.3, -27.3, -336.1).
2. **Film, act `supper`, one player, from sitting down until the sign lies on the floor, about 65 s. The most important one.** Does one see that a nod was understood? Does one notice the candles go out? Is it plain that he sees nothing while he writes? Stills: from the bench, camera (2660.6, -31.1, -334.7), target (2662.2, -31.1, -332.5); from the counter, camera (2659.9, -30.6, -328.3), target (2660.2, -31.3, -334.4).
3. **Stills of the sign on the ropes, lying on the roof, coming through, on the floor** (0.5, 4, 6.5 and 13 s after the last word). Camera (2659.9, -30.6, -328.3), target (2659.7, -29.3, -333.5). Do rope, hole and rain look right? Does the hall turn violet? Is the seated player's body in the bench?
4. **Film, act `house`, the Quartermaster, about 40 s.** Does one understand that he counts the shots? Is the flour cloud where the fire is? Still: camera (2662.7, -30.6, -325.6), target (2666.7, -31.1, -325.5).
## Needs from others
- `tests/missions/strip.test.ts`: please remove `supper ends by itself when the last spoon is down`, `raising a gun ends supper at once` and `walking away from the invitation has a price`. They play the old supper on flat ground; the new one needs the real house. The first two are covered in `dine-in.test.ts`. The third no longer holds: whoever walks away is brought back.
- `src/sim`, prompt: while somebody is on a `squeeze` line `p.use` is null, so nothing on the screen says that E eats. Wish: a line may carry a prompt.
- `src/client`: a body that sits. On a `squeeze` line the player crouches. Wish: `pose: 'sit'` on a line.
- `src/sim/army.ts`, around "The actor's centre is still a capsule radius away": the step round an obstacle tries only the world's x and z. Against a thin edge at 45° (a door leaf, a post) both fail and he walks on the spot.
- `tests/missions/c-pilot.ts(5)` asks for `soundSources` from mission 12.
## Open
- **Not judged, because bots cannot:** whether it is fun; whether a nod with the mouse feels natural; whether 47 s of supper is long or slow; whether anybody reads the candles. A person has to play it.
- `silent` and `late` have no test of their own. Bots reach them.
- Nothing has been seen as a picture: light, candles, ropes, rain and flour are built from numbers.
- The study of the scenes rests on search extracts, the pages could not be opened from here. NOTES.md marks what is from memory.
