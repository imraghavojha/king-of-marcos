state: working
step: gestures from your patch are in; now behind the supper: a new act `call` after the car wash (she follows the wrong light, they have to make another one)
## Take over
- `content/missions/03-dine-in/` (new: `kitchen.ts`, `boy.ts`, `keys.ts`, `lane.ts`, `ride.ts`)
- `src/client/stage/missions/03.ts`
- `tests/missions/dine-in.test.ts`
- section 03 of `content/missions/SIGNALS.md`
## What is new
Nine acts now: `among`, `kitchen`, `supper`, `house`, `keys`, `lane`, `ride`, `wash`, `home`. NOTES.md, "The shape", says what each is for.
1. **Before supper**: in as help. Four bowls to four people, a tray that slides if you run, the cook in the cooler, who sits where. What was told there is asked for at the table, and always asked of somebody who was not told.
2. **At the table**: a boy who lay under her van is brought in. "Whose is he?" He comes along, or he does not.
3. **After the roof**: 16 s of silence. He has his men count off, one does not answer, then he comes. The cook does not walk past him while he stands there.
4. **Her keys**: they hang by the counter, so somebody goes back into the hall they have eaten in. Dark, the sign in the soup, everybody has run out except three men by the wall, with a gap between two of them. A party with lanterns comes in and has them count off. Whoever sits in the gap is "Three". Then the Quartermaster has his say, and that was decided at the table: fed him, he covers for you and the men at her van are called away; lied to him twice, he gives you up.
5. **The wrong house**: the whole camp searches the front of a dark hall while they walk out of the back. The van does not start and has to be pushed.
6. **The chase**: they follow the light. The delivery car has the only violet sign that still works, so somebody drives it away from her. Along the shops the plug falls out.
7. **The car wash**, still running: belt, brushes, foam, men who feel their way along the car. Out of the car in there, and the light goes on without them.
8. **The end**: two riders come back for the lamp and ride off with it. It gets quiet. Two headlights that are not headlights. The net.

**Other than you asked, and why.** You asked for a chase. It is a chase to be followed, not to get away: whoever shakes them off sends them back to her. That gives driving, foam and hiding one reason. They leave the car in the foam, because otherwise the wash is only a tunnel. And `keys` is my own addition: a place that comes back changed, pretending a second time, and a rest between the two fights that used to run into each other.
## The curve
`npm run lab -- curve 03 --seeds 6`: one player who goes straight for the goal and answers nothing at the table. The tool has nothing to complain about.

| | before | now |
|---|---|---|
| straight through | 7:42 on the Mac, 8:03 and 9:30 here | 9:28, 7:50, 8:32, 9:25, 9:02, 10:31 (9:08 on average) |
| acts | 5 | 9 |
| longest fight of one kind | 3:20 on foot, from `house` on | 0:58 to 1:30 on foot in five games, 2:18 in one, around `lane` |
| nothing at all | not noted | 0 s, as the tool counts it |

**Still short of ten minutes on average, by 52 s, and I have not stretched it.** Only one game in six gets there. A player who answers him at the table and keeps low at the end (my own script, not the lab, three games) needs 9:38 to 10:19. The first four minutes are without a fight: sneaking, carrying, talking. If you want it longer: another round at the table is the place that suits this mission; I would not lengthen the walk to the van.

**Your number will differ from mine.** Between my last two measurements this mission hardly changed, but `build` did (147df8ab to 6680d1eb): six games went from 9:32 to 9:08 on average.

Kinds of play: sneaking in, pretending and carrying, talking, a duel, a rescue, pretending again in the dark, slipping past, pushing under attack, driving, no sight, hiding.
## Tested
All on the last state of the code, with `build` at 6680d1eb merged in.
- `npm run lab -- 03 --seeds 3 --budget 300`: 41 games, 41 finished, no findings.
- `npm run lab -- moments 03 --draw`: seeds 1 and 2: seen by all seven. **Seed 3: six of seven.** One runs out of the front door while the roof creaks and has that warning in sight for 45 % of 4.1 s. He sees the roof come down, as all 21 do. I left it: the only cure I know is an invisible wall in the doorway.
- `tests/missions/dine-in.test.ts`: 70 of 70. It was 41 before this assignment.
- `caught.test.ts` 4 of 4, `strip.test.ts` 13 of 13. `c-signals.test.ts`: 03 passes; 01, 02, 04, 11 and 14 lack lines.
- `tests/stage/stage.test.ts`: 57 tests in the file, 42 pass, 4 fail, 11 without a result. The same four fail on a clean copy of `build` 6680d1eb. **Correction:** my last report said "45 of 50"; I had counted only those with a result.
- Whole games through `03.ts`, one and three players: no position that is not a number, no unknown model, no key twice.
- `npx tsc --noEmit`: clean.
- Found on the way and fixed, all mine. The worst: **a man from the life scenes stood in the road as a statue, with no health left, for the rest of the game (in the game I looked at from 1:50 on).** That has been in `build` since the life scenes. Also: latecomers in the dark hall were enemies for a third of a second, so that somebody shot and lost the scene without a fault of his own; men stood inside each other; the camera slipped out through the broken window as the roof fell; whoever walked up to the empty car at the end was sitting in it again; the net fell on whoever had hidden well for a minute.
## Pictures, please
Night, rain. **None of the new parts has ever been rendered.** World metres.
1. **A film of the whole mission, one player, straight through.** Most of all: does the light read as the reason for everything after the roof?
2. `ride` and `wash`, 90 s from the driver's seat: the violet box on the roof, dark along the shops at about (2465, -409), the brushes and the foam in the bay at about (2349, -371). The brushes are turning cloths, because there is no round brush among the models. **Is it a car wash, or washing in the wind? And does one really see nothing in the foam?**
3. `home`: two riders lift the lamp off the car at about (2339, -327) and ride away with it. Then the two lights, side by side, that come apart after 6.5 s.
4. `keys`: the dark hall, from (2664, -30.6, -338) to (2664, -31.6, -329): dust, three men by the wall, lanterns coming in. **Does one see the gap, and that it is meant for you? Is it dark, or only black?**
5. `kitchen`: tray and bowl in the hands of the one who carries, standing and running.
6. Stills of the three new situations: tins behind the stoves (act `kitchen`), the cart before the shops at (2460, -399) (act `ride`), the shirts in front of the car wash (act `wash`).
7. The film for life from last time (act `among`, 60 s, nobody shoots) is still open, if you have not done it.
## Needs from others
- **Models, whoever makes them:** a car-wash brush (upright, about 2 m, bristles, turns) and a delivery sign for a car roof. Until then cloths and a cooler box stand in.
- `tools/lab`: the players never answer a question at the table and never keep low when somebody searches. So the curve of this mission is measured too short, and nobody in the lab hears the ending in which they are not found.
- The curve's help rule (120 s without getting nearer) does not know that an act can have several goals one after the other.
- `src/sim/population.ts`: two squads on one way walk inside each other, because both leaders have the same place; and a man who comes past may stop inside one who has orders to stand. I keep them apart in this mission (`apart` in `lane.ts`); others will have it too.
- `src/sim/course`: a line of kind `squeeze` takes hold of whoever walks into it. Wish: a line that only takes whom the mission puts on it. I shut it by hand now.
- As before: gestures for soldiers of a mission (`write`, `mend`, `nap`), a dentist and an old couple among the people, `people.json` in the cloud inputs, a prompt on a `squeeze` line.
## Open
- **Not judged, because nothing here can see, hear or play:** whether one understands that they follow the light; whether the foam is frightening or only annoying; whether the silence after the roof is long or only slow; whether carrying four bowls is a pleasure the second time; whether anybody hopes when the two lights come.
- The lab's players rarely push the van; it then catches by itself after 60 s. Whether a person sees that it wants pushing, I do not know.
- `phone: false` is set: nobody rings during supper.
- The lab's players and my script seldom keep still in the gap, so in their games the lanterns mostly find them. That the count works, with each of his answers, is shown by tests, not by games.
- Whether anybody thinks of sitting down in the gap without being told. If they stand about, they are told once, and then have two and a half seconds.
