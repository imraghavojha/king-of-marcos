# What the stage draws and looks solid

31 December 2026, branch `t3/whatever-the-stage-draws-and-looks-solid`, up to the commit of this page; it contains `761a7edcb`. Developer tested. **The whole suite was not run on this state.** The long run of 31 December went over code that was still changing; what it found was repaired and tried in single files.

**The rule.** A thing is solid as long as it rests. It gives way if it is small (under 30 cm) or thin (poles, planks), soft, hanging or held, flat, alive, water, light or smoke, a ladder, afloat under water, to be picked up, on its way, or out of reach. Once per model: `YIELDS` and `SHAPES` in [solid.mjs](../../tools/sets/solid.mjs).

**How it works.** `node tools/sets/build.mjs` plays each score, fits boxes to what it draws, writes `content/missions/<id>/set.json`, with the acts and signals it stands in. The world takes it as one building ([stage-set.ts](../../src/sim/stage-set.ts)), so simulation, prediction, map, shots, throws and lens read one list. Whoever changes a score builds its set again. [The tests](../../tests/missions/sets/bodies.mjs) fail for a picture without a body, a body without a picture, and a dragged thing held by its own body. The first two put a crate on a stage and take one away, and expect to miss it; the third was red before its repair.

**Things with no body, before → now** (independent scan, before the last moves in 2, 5, 7; partly covered: 1,023 → 634)

| 01 | 02 | 03 | 04 | 05 | 06 | 07 | 08 | 09 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | all |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 65→59 | 60→20 | 85→67 | 20→15 | 132→121 | 17→15 | 113→54 | 60→28 | 95→57 | 36→14 | 95→55 | 11→8 | 18→10 | 57→9 | 34→5 | 58→36 | 956→573 |

Most of what is left gives way by the rule (lamps, garlands, reeds, flags, cloth, ropes, bags, gulls). Not all was looked at singly: 11 oak casks 20, planks 10, running boards 8; 07 tents 6; 03 crates 4, posts 4, cart 2, trolley 1.

**Processor time of a tick,** with / without, ms, one man walking, two games in turn: 01 3.95 / 4.04, 05 0.72 / 0.59, 11 1.82 / 1.98, 15 1.23 / 1.10, 09 4.21 / 3.60. First act only. A load costs about 0.1 s once in 14.

**Ways** before and after: no closed way found; last run over all 16 in the afternoon (17:30), 01 03 06 08 09 16 once more in the evening. Not repeated after the last moves in 02, 05, 07, 09 and 14.

**Contact count of 05: it was the bodies, not luck.** Severe in sight, seeds 1, 2, 3: with the old set 2, 1, 3; without any 3, 2, 0; repaired 0, 2, 0. With the old set each was the player in the hall, and each game had him in my tour boat. The room that slides into the lake takes one drawn boat along and pushes the other away; their bodies stayed. Now what hangs on a part of the town goes with that part (`leaves` in [build.mjs](../../tools/sets/build.mjs), for all missions). [Same keys, above before, below after](../evidence/stage-bodies/05-tour-boat.jpg): before, a boat that is not there holds him for 1.3 s while the room slides on under him. Test: "what hangs on a part of the town", red on the old set.

**Seen in films:** a man at a set thing in 02 04–12 14–16, 03 in part. **No film in 01 and 13.** Nobody has played it with keys from start to end.

## Open, mine
- **05, the bow of the tour boat in the window:** the boat that the room takes along (`barge` in `room.ts`) has no body of its own and never had one: one swims through its bow. Not changed.
- **05, two hunters out of nothing** (770, −464, in the act `lake`): in three of nine games, two of them without any set. A boat that the mission brings out of the fog, `behind()` in `quiet.ts`.
- 09: 13 of 132 runners duck before the rubble in the finale.
- **Red because of my bodies, found on 1 January by running each red once more without any of them:** `command:727`, `home-court:453`, `water` "the saw", `dine-in:1065`, `among`. Next.
- A dragged thing has no body where it is let go. People getting up step through their chair for a third of a second.

## Not mine
- **Movement, one number, changed on the lead's word:** `tangent` in [lure.ts](../../src/sim/lure.ts) tried 82° at most, and a man against a round trunk stood for ever (14, the fish; also without bodies). Now 12 directions, up to 98°: `life-14:392` is green. 26 files of walking tests: 652 pass, 13 red, and the same 13 are red with 10 directions. Of those, `tally`, `luggage`, `late joiner` and `ride` are red without any stage body too; `dine-in` (2), `among` and `command` (2) only with them, see above.
- Red without bodies too, or on the [waiting list](waiting.md) before: `life-13` luggage, `life-16` "life 5" and "on foot, quad" (no way to the English desk), `life-12:394`, `top-down-life:74`, `life-14:231`, `way-14:233`, `breach:371, 449`, `shelter-13`, `kick`, `trees:142`, `hand`, `gladiator`, `office-bench`, `dead-lie`. Files that ran into ten minutes were not each compared: `home-court`, `quiet-hours`, `dine-in`, `gate-1`, `-4`, `-8`. `herd:83` (a time) was red once in the long run and green alone.
- Mission 2: five men sunk at the trestle (y −18.6), with and without bodies. `src/sim/bosses/ride.ts:183`.

## Six reds of the whole run on `83c21f343`, and two old points (1 January)

- **02, [cart.ts](../../content/missions/02-toll-road/cart.ts): Walt never took the cart, and the act could not end without a player who pulls.** The cart is solid now, he gets to 1.41 m of its middle, and only from 1.3 m on did he count as being there. Now 1.7. `toll-road:1135, :1610, :1627` were red, are green.
- **02, the picket:** the middle horse stood in the trough, trough and rail were deeper than drawn (hay stalks turned the fitted boxes): moved 40 cm along the rail, shape by hand in [solid.mjs](../../tools/sets/solid.mjs).
- **06:** the bag of the act `pens` lay under the scorer's desk, and the nurse of the last film brushed it: both moved.
- **Tests, changed with the reason beside it:** `dine-in:526` (the dentist's patient sits in his own chair, and that is solid now); `home-court:93` took the cloth's own body for the floor; `command:881` looked for spectator 34 two metres behind the door and not in it; `toll-road:902` switches the horse's own body off while it asks.
- **Sets of 03, 10, 14** built again after a model got a new name. `session.test.ts:50`: what the stage puts there is no building ([hero-sets.ts](../../src/sim/hero-sets.ts)).
- **09, the bales on the lift** are pieces of their own that ride on the car (`bale0`, `bale1` in [places.ts](../../content/missions/09-top-down/places.ts)), and nothing stays behind in the shaft. `lift-guard-09` is green; the other tests of the lift are still in the line, **comes with the next commit**.
- **08, the carpenter** stops beside his paint pot and no longer treads against it.
- **Riders who are sent home, `horses-firm`, 04 and 16:** nothing of mine stands where they stick: 16 at −203.5/−58.4, beside a column of building 57, 32 ticks, nothing of the stage within 7 m; 04 at 1350.3/−182.1 (8 ticks) and 1341.3/−205.1, where something else than a wall stops them. With the stage's bodies the game takes another course; without them 04 is clean and 16 has 9 ticks, still over the limit of 5. Ten or twelve directions: the same numbers. Not repaired: `src/sim/horse.ts` is the movement team's.

## What a named building draws past its own walls (1 January)

**Cause.** `g.box` in a model draws and gives no body, only `m.wall`, `m.slab` and `m.post` do. **Repair, first step:** [hung.mjs](../../tools/furniture/hung.mjs) finds such parts in the packed meshes, [reach.mjs](../../tools/furniture/reach.mjs) keeps those beside which somebody can stand, with the same rule as the stage, and they hang on their panel like furniture ([hung.json](../../src/shared/hung.json)). No panel gets another number.

- **06, the arena:** 180 bodies: piers of the entry, pilasters, 36 locker stalls, 24 stacks of plates. Same keys, above before, below after: [pillar](../evidence/stage-bodies/06-pillar.jpg), [lockers](../evidence/stage-bodies/06-lockers.jpg), [weights](../evidence/stage-bodies/06-weights.jpg).
- **04 and 06, backs of the seats:** known to the lens alone ([backs.mjs](../../tools/furniture/backs.mjs)), because between two rows are 33 cm of tread. 203 strips in 04, 1,243 in 06. [Before and after](../evidence/stage-bodies/04-seats.jpg).
- **05, hull at 854/−526:** has had its body since `47ae0734f`. The reviewer's own steps: [the hull is closed and he is seen](../evidence/stage-bodies/05-houseboats.jpg) in both turns.
- **Ways of 05, 06 and 07:** the same with and without the new bodies, apart from the numbers of boxes. **The arena's own openings:** of ten, two lose places to stand, at the edge where the pillar by the ticket booth (569.2, 106.1) is drawn: panel 93, 1.31 m wide, 4 of 43; panel 94, 3.58 m wide, 2 of 203. The same player walks through both, there and back, in the middle and 40 cm from either side, before and after: 1.3 to 1.4 s each time, at most 0.1 s longer. The pillar reaches some 10 cm further in than the wall did, on the side from which one comes; the width in the middle stays. [Seen](../evidence/stage-bodies/06-openings.jpg): above before, below after. The arena is loaded in 05, 06 and 07; tried in 06.
- **Contact gate of 06** with the new bodies: 0 severe in sight in one whole game. Tests of 05 and 07: 182 pass, 4 red, all four also without the new bodies; three of them also without any stage body (`water`: the crew puts the wedge back in, a group after a save, one that is half out).
- **Processor time:** 06 0.94 ms a tick with, 0.95 without; making a game 507 and 565 ms. Only 05, 06 and 07 load the arena. 04, 09 and 16 get no body by this step. A ray of the lens costs under 1 µs in both places.
- **`home-court`, six red.** `:93`, `:855`, `:1593` were red before. `:453` too; I had written it is red without any body of mine, **that was wrong**: without the stage's bodies it is green. `:197`: he with the shoes stands for 25 to 60 s in a doorway of the arena (600.4, 98.6), also without my bodies; with them longer, and the time of the test runs out. `:1500` is **new with this step**: with both doors barred everybody should come through the loading door, and siege group 2 starts in the corridor behind it. Seeds 1 to 6, groups that start inside the house: 8 of 24 without the new bodies, 8 of 24 with them; the seed of the test was a lucky one. `approachFrom` in [continuity.ts](../../src/sim/continuity.ts) picks from a sample of the walking map, and `entranceBoundary` is not asked for groups that are sent. Not repaired.
- **Left at the weights:** the lens comes so close behind him that only his arms are seen. A plate fills the left edge for a moment.

## The open lockers of 06, and the household of 08 (1 January, on `fcfa7bb4e`)

- **The girl's small locker, 621.6/133:** opened, it had no body, and one walked straight through it (act `missing`, film `opened-old-1`, tick 1224 to 1245, x 620.95 to 622.83). Since `5cf96ce9a` the door opens only in somebody's hands, and the survey asked for it without hands: shut for ever. Now the survey asks where it stays ([survey.mjs](../../tools/sets/survey.mjs), the same lines as on the interactions' branch, which has the bars of 02, 15 and 16 too). Box, shut door and open door are solid where they are drawn. The inside of the box is full: it is 40 cm wide, nobody gets in, and a shot into it ends at its front. Now he is stopped and goes round it; shot down in front of it he falls beside it, in the picture (head out of it 2 of 50 ticks). [Before above, after in the middle, shot down below](../evidence/stage-bodies/06-girls-locker.jpg).
- **The two posts of the last bar** have their bodies again.
- **Shot down at the stalls, 614.2/141.7:** the stalls are solid since `f9f8f916a`, no board runs through the picture any more. **He is out of it as long as before:** his head 25 of the first 51 ticks, before 24. His body stands still 37 cm before the front, the falling animation takes the drawn head 0.3 m into it. Movement's. [Above before, below after](../evidence/stage-bodies/06-shot-down-lockers.jpg).
- **08, `command:492`, the household that did not leave the stage.** Two causes. The army went on driving the man whom the mission walked out: `a.coast[i] = 0` in `shown()`, [wardrobe.ts](../../content/missions/08-command-performance/wardrobe.ts). And at the edge of the stage the straight line to the next corner dipped over it by a few centimetres, so `walk()` refused the same stride for ever: now he first steps to the middle of his own square, [walk.ts](../../content/missions/08-command-performance/walk.ts). Six games: before, somebody was left in 3; now in none, the last one off after 11, 13, 13, 11, 15, 13 s. The second repair changes no tick of games 1 to 5. The test plays all six and asks that whom the mission walks stays on the floor. Film of one game with one player (`reports/base/spots/house-new-0.mp4`): they run off to the left and are gone after some 4 s; the old code does the same in that game, so the film proves nothing but that it looks right.
- **Not mine, seen with it, also with the old code:** who flees on the army's own feet takes the corner of the stage 1.55 m over the floor for 2 to 3 ticks (u −3.9, v −5.1), and far outside the house one runs for three seconds up to 0.89 m over or under the ground (u 38 to 52, v −1).

## Next
The other named buildings: first those in which one walks (09: desks, whiteboard, cooler, poster stand, stair rail), then fronts within reach of a street. Counted with this rule before anything is built.
