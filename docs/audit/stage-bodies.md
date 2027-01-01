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
- 08: a carpenter treads for 9 s against his paint pot. 09: a loaded bale has no body while the lift rides, and one stays at the top; 13 of 132 runners duck before the rubble in the finale.
- A dragged thing has no body where it is let go. People getting up step through their chair for a third of a second.

## Not mine
- **Movement, one number, changed on the lead's word:** `tangent` in [lure.ts](../../src/sim/lure.ts) tried 82° at most, and a man against a round trunk stood for ever (14, the fish; also without bodies). Now 12 directions, up to 98°: `life-14:392` is green. 26 files of walking tests: 652 pass, 13 red, and the same 13 are red with 10 directions, for the same reasons.
- Red without bodies too, or on the [waiting list](waiting.md) before: `life-13` luggage, `life-16` "life 5" and "on foot, quad" (no way to the English desk), `life-12:394`, `top-down-life:74`, `life-14:231`, `way-14:233`, `breach:371, 449`, `shelter-13`, `kick`, `trees:142`, `hand`, `gladiator`, `office-bench`, `dead-lie`. Files that ran into ten minutes were not each compared: `home-court`, `quiet-hours`, `dine-in`, `gate-1`, `-4`, `-8`. `herd:83` (a time) was red once in the long run and green alone.
- Mission 2: five men sunk at the trestle (y −18.6), with and without bodies. `src/sim/bosses/ride.ts:183`.

## What a named building draws past its own walls (1 January)

**Cause.** `g.box` in a model draws and gives no body, only `m.wall`, `m.slab` and `m.post` do. **Repair, first step:** [hung.mjs](../../tools/furniture/hung.mjs) finds such parts in the packed meshes, [reach.mjs](../../tools/furniture/reach.mjs) keeps those beside which somebody can stand, with the same rule as the stage, and they hang on their panel like furniture ([hung.json](../../src/shared/hung.json)). No panel gets another number.

- **06, the arena:** 180 bodies: piers of the entry, pilasters, 36 locker stalls, 24 stacks of plates. Same keys, above before, below after: [pillar](../evidence/stage-bodies/06-pillar.jpg), [lockers](../evidence/stage-bodies/06-lockers.jpg), [weights](../evidence/stage-bodies/06-weights.jpg).
- **04 and 06, backs of the seats:** known to the lens alone ([backs.mjs](../../tools/furniture/backs.mjs)), because between two rows are 33 cm of tread. 203 strips in 04, 1,243 in 06. [Before and after](../evidence/stage-bodies/04-seats.jpg).
- **05, hull at 854/−526:** has had its body since `47ae0734f`. The reviewer's own steps: [the hull is closed and he is seen](../evidence/stage-bodies/05-houseboats.jpg) in both turns.
- **Ways through the arena's own openings:** of ten, two lose places to stand, at the edge where the pillar by the ticket booth (569.2, 106.1) is drawn: panel 93, 1.31 m wide, 4 of 43; panel 94, 3.58 m wide, 2 of 203. The same player walks through both, there and back, in the middle and 40 cm from either side, before and after: 1.3 to 1.4 s each time, at most 0.1 s longer. The arena is loaded in 05, 06 and 07; tried in 06.
- **Processor time:** 06 0.94 ms a tick with, 0.95 without; making a game 507 and 565 ms. Only 05, 06 and 07 load the arena. 04, 09 and 16 get no body by this step. A ray of the lens costs under 1 µs in both places.
- **`home-court`, six red.** `:93`, `:855`, `:1593` were red before. `:451` too, and without any body of mine. `:197`: he with the shoes stands for 25 to 60 s in a doorway of the arena (600.4, 98.6), also without my bodies; with them longer, and the time of the test runs out. `:1500` is **new with this step**: with both doors barred everybody should come through the loading door, and siege group 2 starts in the corridor behind it. Seeds 1 to 6, groups that start inside the house: 8 of 24 without the new bodies, 8 of 24 with them; the seed of the test was a lucky one. `approachFrom` in [continuity.ts](../../src/sim/continuity.ts) picks from a sample of the walking map, and `entranceBoundary` is not asked for groups that are sent. Not repaired.
- **Left at the weights:** the lens comes so close behind him that only his arms are seen. A plate fills the left edge for a moment.

## Next
The other named buildings: first those in which one walks (09: desks, whiteboard, cooler, poster stand, stair rail), then fronts within reach of a street. Counted with this rule before anything is built.
