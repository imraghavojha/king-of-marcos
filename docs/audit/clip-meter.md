# The drawn-clip meter `tools/clip`: how far it can be believed

Developer tested, 31 December, by the one who built it. Nobody independent has tried it. How to run it: [tools/clip/README.md](../../tools/clip/README.md). Details behind every number here: [drawn-clips.md](drawn-clips.md).

## What it finds
Limbs, clothes, weapons and horses in walls, furniture, cars, set pieces and each other; a body in itself (hand in hip, own weapon in the chest, legs through the coat of a standing man, head through the helmet); feet above the ground; sliding feet; jumps; things that vanish in sight; the lens in something;
a limb whose skin is drawn long between two bones.

| proof | result |
|---|---|
| 31 faults built in, and the untouched figure beside each (build f27bc1ca4) | 29 found, 2 of those only on part of the men |
| 19 clean scenes | 17 silent. One of the two reported is a real clip of the game (three weapons), one cannot be decided |
| ten stretches of real play, looked at first without the meter (build 223dcda05) | of 17 real faults 14 found, 3 missed. Before the repairs of this week 7 were missed |

## What it misses
- **A thing swallowed whole** by a body (the pistol in the middle of the chest): no surface is crossed.
- **The coat of a man who sits or kneels**: 3 of 54 found.
- **Bushes, small plants, leaves, grass, wires, banners**: not recorded. Whoever runs through a bush is not told.
- **A pose that is wrong but touches nothing**: walking on in the air while he falls, legs splayed without the skin tearing.
- **A jump that looks like a cut**: the picture leaps while the player boards a car.
- **A contact shorter than a tenth of a second**, and soldiers beyond the nearest 90; beyond 18 m only every third picture.
- Arm in arm and leg in leg of one body, the pack, hair, crests, clothes of the stage's people, shawls.
- Mission scenes `talk` (14) and `menu` have no recording.

## Where it says too much
- **Most of what it counts nobody would notice.** Of 40 by lot 10 were clear clips, 13 not, 8 undecidable, 9 faults of motion. The bare number is no measure of the game. Use *seconds in sight* by cause, and look at the pictures.
- **Depth is the way out for the whole limb.** For a long shaft that only scratches a shoulder it says 53 cm; for a forearm over the edge of a board 18 instead of about 10. Good for the order, not as a length.
- Hands in sleeves and shawls count although they are meant.
- `seen` is too high behind leaves, which are not recorded.

## How long it takes
Filming 40 to 210 s for a recording, one at a time with the line for the graphics chip on top. Measuring 9 s for one on average when ten are done together (87 s for ten), about half of the machine's test share. Planning plays the mission in Node up to the scene: from under a minute to half an hour. All 16 missions are 52 recordings.
A new commit in `src/sim` or a mission makes the plans old: `apart` says so, then plan again.

## Comparing with older numbers
The 1,228 of build 7d340c200 were counted without `own body` and `stretched`. Compare like with like: leave out these two kinds, or judge both builds again with this meter (the recordings of 7d340c200 are gone, only its results are kept).
