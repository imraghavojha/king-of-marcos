state: ready
step: past ten minutes. New behind the supper: she follows the wrong light as well, and they have to make another one. Your patch with the gestures is in.
## Take over
- `content/missions/03-dine-in/` (new: `call.ts`; your patch in `life.ts`)
- `src/client/stage/missions/03.ts`
- `tests/missions/dine-in.test.ts`
- section 03 of `content/missions/SIGNALS.md`
## What is new
Eleven acts. `home` has become three: `hide`, `call`, `home`.

**`call`: everybody follows the light, and so does she.** The riders ride off with the violet lamp, the car wash comes to the end of its programme and goes dark, and her van drives past on the road: "Slow down! It's me! I'm right behind you!" Behind the wrong lamp. They need another light. The wash starts for anything heavy enough, and an army cart stands behind it. It has to be pulled to the brushes.
- It is your building block `heavy`: works alone, almost twice as fast with two.
- It rattles, and two who are late look round. Let go and stay low, and it is only a cart.
- A pilgrim with soap in his eyes hears a cart, takes the other end and vouches for them. He cannot see whose cart it is. Hit him, and he runs, and nobody vouches.
- Then the whole wash lights up. It was meant for her. It is not she who comes.

It takes about a minute and has no fight in it, unless somebody goes on pulling while they look. No new wave, no longer walk: the place is the one they are in, and it comes back changed.

**In `hide`**, being seen no longer ends the search: one of the two comes for whoever he has seen, the other fetches the lamp.
**Your patch** applied cleanly: the letter, the nets, the bowl. I use no other new gestures yet.
## The curve
`npm run lab -- curve 03 --seeds 6`: one player who goes straight for the goal. No stretch too long, nothing empty.

| | your measurement | my last report | now |
|---|---|---|---|
| straight through | 4:47, 6:11 | 7:50 to 10:31, 9:08 on average | **10:45, 9:57, 10:48, 12:46, 12:24, 10:35; 11:12 on average** |
| acts | 5 | 9 | 11 |

**The tool measures `call` too long.** The lab's player does not know how to pull something heavy, so he waits until the pilgrim does it for him: 70 to 77 s. I ran the same player with that one ability added (my own script, seeds 1 to 3): **11:10, 9:33, 10:14, so 10:19 on average.** It is over the ten minutes, but only just, and a quick game stays under. Somebody who also answers at the table and keeps low needs 11:05, 10:53 and 12:43.

**The same game is not the same length twice.** On `build` e94549d5 the six games took 11:29 on average, on c18095e3 11:12, with no change of mine in between.

**The tool now says "flat": 0.17, where 0.2 is asked for.** It looks at the first game only; the six have 0.17, 0.40, 0.25, 0.37, 0.23, 0.29. It counts men awake close by and health lost, and there is little of either here: the first four minutes and the last three have no fight. For a negotiation I think that is right, and the cure would be more men, so I have left it. **Your decision** if you see it otherwise.

Behind the supper, in seconds: `house` 21 to 79, `keys` 16 to 35, `lane` 58 to 113, `ride` 56 to 74, `wash` 17, `hide` 31 to 46, `call` see above, `home` 40 to 65.

**What it costs:** from the wash to the net there are now about two minutes without a fight. They are full of things to do, but it is the longest quiet after the supper. If it drags when somebody plays it, `HEARS` in `call.ts` brings the pilgrim sooner.
## Tested
All with `build` at c18095e3 merged in. It already contained my last version, unchanged; for my files I kept the new one.
- `npm run lab -- 03 --seeds 3 --budget 300`: 41 games, 41 finished, no findings.
- `npm run lab -- moments 03 --draw`: seeds 1 and 2: seen by all seven. Seed 3: six of seven, the same one as last time (runs out of the front door while the roof creaks, has the warning in sight for 45 %, sees the roof come down). Left as it is.
- `tests/missions/dine-in.test.ts`: 74 of 74, four of them new, for `call`: alone, with two, without the pilgrim, seen and not seen, nobody does anything, saved in the middle.
- `caught.test.ts` and `strip.test.ts`: 17 of 17. `c-signals.test.ts`: 03 passes; 01, 02, 04, 10, 12, 14 and 16 lack lines.
- `tests/stage/stage.test.ts`: 57 tests, 42 pass, 4 fail (01, blackout, wardrobe, the civilian wrist), 11 without a result. All four failed on a clean copy of `build` e94549d5 as well; I did not repeat that comparison for c18095e3.
- Whole games through `03.ts`, one and two players: no position that is not a number, no unknown model, no key twice.
- `npx tsc --noEmit`: clean.
- **Correction to my last report:** I wrote that my script answers him at the table in all three games. In one of them (seed 1, 9:38) it never sat down and never answered. It does now; one can answer standing as well.
## Pictures, please
Night, rain. **None of the parts after the supper has ever been rendered.** World metres.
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
- **Models, whoever makes them:** a car-wash brush (upright, about 2 m, bristles, turns) and a delivery sign for a car roof. Until then cloths and a cooler box stand in.
- **`tools/lab/person.ts`: the player does not pull heavy things.** When `use` says `drag` he presses nothing. One line would do: hold `use` while it says so, and walk to the marker. Without it every mission with `heavy` is measured wrongly.
- `tools/lab`: the players never answer a question at the table and never keep low when somebody searches. So the curve of this mission is measured too short, and nobody in the lab hears the ending in which they are not found.
- The curve's help rule (120 s without getting nearer) does not know that an act can have several goals one after the other.
- `src/sim/population.ts`: two squads on one way walk inside each other, because both leaders have the same place; and a man who comes past may stop inside one who has orders to stand. I keep them apart in this mission (`apart` in `lane.ts`); others will have it too.
- `src/sim/course`: a line of kind `squeeze` takes hold of whoever walks into it. Wish: a line that only takes whom the mission puts on it. I shut it by hand now.
- As before: a dentist and an old couple among the people, `people.json` in the cloud inputs, a prompt on a `squeeze` line.
- **Voices:** every line of the game is spoken now, but the 15 new ones of `call` are not (`lines.ts`, from `behindYou` to `idleCart`).
## Open
- **Not judged, because nothing here can see, hear or play:** whether one understands that they follow the light; whether the foam is frightening or only annoying; whether the silence after the roof is long or only slow; whether carrying four bowls is a pleasure the second time; whether anybody hopes when the two lights come.
- **Whether anybody understands that a cart can start a car wash.** It is said in one line and marked; nothing here can tell whether that is enough.
- The lab's players rarely push the van; it then catches by itself after 60 s. Whether a person sees that it wants pushing, I do not know.
- `phone: false` is set: nobody rings during supper.
- The lab's players and my script seldom keep still in the gap, so in their games the lanterns mostly find them. That the count works, with each of his answers, is shown by tests, not by games.
- Whether anybody thinks of sitting down in the gap without being told. If they stand about, they are told once, and then have two and a half seconds.
