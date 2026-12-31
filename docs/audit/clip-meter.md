# The drawn-clip meter `tools/clip`: how far it can be believed

Developer tested, 31 December, by the one who built it. Nobody independent has tried it. How to run it: [tools/clip/README.md](../../tools/clip/README.md). Details behind every number here: [drawn-clips.md](drawn-clips.md).

## What it finds
Limbs, clothes, weapons and horses in walls, furniture, cars, set pieces and each other; a body in itself (hand in hip, own weapon in the chest, legs through the coat of a standing man, head through the helmet); feet above the ground; sliding feet; jumps; things that vanish in sight; the lens in something;
a limb whose skin is drawn long between two bones, or whose shoe stands beside it.

| proof | result |
|---|---|
| 34 faults built in, and the untouched figure beside each (build 732f30ed8) | 29 found at first, 33 after I had repaired three causes and judged the same recordings again. Two lines are only partly found, one of them is really a miss (coats of sitting men, 3 of 54) |
| 19 clean scenes | 16 silent. Of the three reported two were not clean, I had put a hand into a wide skirt and a man into a stair; the third are three real clips of the game |
| Mission 15 `field`, seen by eye before | all three found: limbs torn apart while he mounts (98 cm, 0.5 s), the ridden horse through a standing one (74 cm), a horse through the ping-pong table (76 cm; I led a horse there, the ride of this recording does not pass it) |
| ten stretches of real play, looked at first without the meter (build 223dcda05) | of 17 real faults 14 found, 3 missed. Before the repairs of this week 7 were missed |

## What it misses
- **Small things swallowed whole**: one of two pistols in the middle of the chest is still not told.
- **The coat of a man who sits or kneels**: 3 of 54 found.
- **Bushes, small plants, leaves, grass, wires, banners**: not recorded. Whoever runs through a bush is not told.
- **A pose that is wrong but touches nothing**: walking on in the air while he falls, legs splayed without the skin tearing.
- **A jump that looks like a cut**: the picture leaps while the player boards a car.
- **A contact shorter than a tenth of a second**, and soldiers beyond the nearest 90; beyond 18 m only every third picture.
- Arm in arm and leg in leg of one body, the pack, hair, crests, clothes of the stage's people, shawls.
- Mission scenes `talk` (14) and `menu` have no recording.

## Where it says too much
- **Most of what it counts nobody would notice.** Of 40 by lot 10 were clear clips, 13 not, 8 undecidable, 9 faults of motion. The bare number is no measure of the game. Use *seconds in sight* by cause, and look at the pictures.
- **Depth is the way out for the whole limb.** For a long shaft that only scratches a shoulder it says 53 cm; for a forearm over the edge of a board 18 instead of about 10. Two horses 30 cm beside each other read 81. Good for the order, not as a length.
- Hands in sleeves and shawls count although they are meant.
- The tail of a horse counts like a limb: 27 cm in the floor for nine seconds. It is named `tail`.
- `seen` is too high behind leaves, which are not recorded.

## How long it takes
Filming 40 to 210 s for a recording, one at a time with the line for the graphics chip on top. Measuring 9 to 13 s for one on average when ten or twelve are done together (87 and 150 s), up to 35 s for a full field of horses. The proof with built-in faults: 11 minutes for the films, 2 for measuring, plus the wait in the line. Planning plays the mission in Node up to the scene: from under a minute to half an hour. All 16 missions are 52 recordings.
A new commit in `src/sim` or a mission makes the plans old: `apart` says so, then plan again.

## Comparing with older numbers
The 1,228 of build 7d340c200 were counted without `own body` and `stretched`, and without the legs of horses. Compare like with like: leave out these two kinds and Mission 15, or judge both builds again with this meter (the recordings of 7d340c200 are gone, only its results are kept).
