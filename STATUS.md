state: working
step: lab, please: c945afe8 (thank you for b004b468, shares 1 and 3 have arrived; what they showed is mended here)

## What this state is
Order b and c, the first rough cut, **not to be taken into build**. The lab on this branch plays with `gait=2` by itself (`tools/lab/gait.ts`); `LAB_GAIT=1` plays the old way.
Every speed of a soldier or of somebody from the town goes through one rule, `fit` in `src/shared/stride.ts`, taken from `PACE` in `src/shared/gait.ts`: 6.4 becomes 4.9, a horse at 9.4 becomes 7.4, a stroll stays a stroll. New since the rough cut: soldiers start, brake and bend by what they carry (`src/sim/legs.ts`).
Four more rules in the same file, each one for all: a warning is a third of a second longer (`heed`), an assault is measured by the gun and not by the legs of the player (`storm`), a push throws a man as far as before (`jolt`), and a time limit for a way grows with the way (`stretch`).
With the switch off nothing changes: 49 scenes with every kind of soldier, contingent, group and boss end in the same state to the last digit.

## What the lab said so far
Against c18095e3 every mission can still be finished. What broke in b004b468 were the lab's own players, who circled round corners, planned too short and walked 240 m with the gun at their cheek (half as fast as before, 1.55 for 3.1). They have learnt it.
Of the missions one thing: in 6 the marker of the act "doors" turns round six metres before the north gate and sends whoever stands there back and forth, in the old way of walking too.

## Take over
Nothing yet. b and c come as one state.
