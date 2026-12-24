state: working
step: lab, please: 1dad4903 (build itself, the old way of walking: missions 13 and 15 are new since c18095e3, and I need their "before"). Shares 1, 3 and 4 of 48013bb9 have arrived, thank you

## What this state is
Order b and c, the first rough cut, **not to be taken into build**. The lab on this branch plays with `gait=2` by itself (`tools/lab/gait.ts`); `LAB_GAIT=1` plays the old way.
Every speed of a soldier or of somebody from the town goes through one rule, `fit` in `src/shared/stride.ts`, taken from `PACE` in `src/shared/gait.ts`: 6.4 becomes 4.9, a horse at 9.4 becomes 7.4, a stroll stays a stroll. New since the rough cut: soldiers start, brake and bend by what they carry (`src/sim/legs.ts`).
Merged with build 1dad4903: its new chase (`src/sim/chase.ts`) runs at today's pace and with legs.
Four more rules in the same file, each one for all: a warning is a third of a second longer (`heed`), an assault is measured by the gun and not by the legs of the player (`storm`), a push throws a man as far as before (`jolt`), and a time limit for a way grows with the way (`stretch`).
With the switch off nothing changes: 49 scenes with every kind of soldier, contingent, group and boss end in the same state to the last digit, and so do 48 starts over all sixteen missions, against 1dad4903.

## What the lab said so far
Against c18095e3 every mission can still be finished. What broke in b004b468 were the lab's own players, who circled round corners, planned too short and walked 240 m with the gun at their cheek (half as fast as before, 1.55 for 3.1). They have learnt it.
Of the missions one thing: in 6 the marker of the act "doors" turns round six metres before the north gate and sends whoever stands there back and forth, in the old way of walking too.

## Broken in build itself
At 1dad4903, without anything of mine and with the switch off, two tests fail: `tests/sim/course.test.ts:266` ("whoever is stuck on a bad line is not crushed by a floor that has moved on without him": he falls through, height 0 for 26) and `tests/sim/pressure.test.ts` ("in the thick of them the ring closes": 0.864 for 0.9). And `npx tsc` complains about `tests/needs/speed/ways.ts`, which imports `Ways` from navigation.ts, where nobody has put it yet.

## Take over
Nothing yet. b and c come as one state.
