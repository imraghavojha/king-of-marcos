state: working
step: lab, please, twice: (1) 05868b40, build itself, the old way of walking, as the new "before". (2) the newest commit of this branch **with two patches on it**, because missions are not mine to change: `git apply tools/lab/gait/1-rule.patch tools/lab/gait/2-authors.patch`, then the lab as always; it plays the new way by itself. 5a86579a and 16b25ba8 have arrived, thank you. Meanwhile I write the table by mission

## What this state is
Order b and c, the first rough cut, **not to be taken into build**. The lab on this branch plays with `gait=2` by itself (`tools/lab/gait.ts`); `LAB_GAIT=1` plays the old way.
Every speed of a soldier or of somebody from the town goes through one rule, `fit` in `src/shared/stride.ts`, taken from `PACE` in `src/shared/gait.ts`: 6.4 becomes 4.9, a horse at 9.4 becomes 7.4, a stroll stays a stroll. New since the rough cut: soldiers start, brake and bend by what they carry (`src/sim/legs.ts`).
Merged with build 05868b40. The player's new brake (hard first, soft at the end) is the soldiers' brake too, each in his share, and every push goes through `strike()` of "Locomotion"; my own `jolt` is gone.
Four more rules in the same file, each one for all: a warning is a third of a second longer (`heed`), an assault is measured by the gun and not by the legs of the player (`storm`), a blow from one of the many moves a man as far as before (`nudge`; commanders, cars and blasts throw in full), and a time limit for a way grows with the way (`stretch`).
With the switch off nothing changes: 49 scenes with every kind of soldier, contingent, group and boss end in the same state to the last digit, and so do 48 starts over all sixteen missions, against 1dad4903.

## What the lab said so far
Against c18095e3 every mission can still be finished. What broke in b004b468 were the lab's own players, who circled round corners, planned too short and walked 240 m with the gun at their cheek (half as fast as before, 1.55 for 3.1). They have learnt it.
Of the missions one thing: in 6 the marker of the act "doors" turns round six metres before the north gate and sends whoever stands there back and forth, in the old way of walking too.

## Broken in build itself
At 5a86579a, without anything of mine: `tests/sim/gait.test.ts` "from any speed to any other he gets there" fails with the switch on and off, because it measures the brake without the new `PUSH.harder`. `npx tsc` complains about `World.dive` in `tools/lab/arrow.ts` (three times) and one missing `override` in `tests/lab/film.browser.ts`. The two failures I named at 1dad4903 are mended.
In mission 15 there is a hole one cannot get out of, old way or new: under the floor at [-1176.5, 19.6, 60.1] and at [-1183.8, 19.6, 61.3] there are 1.2 to 1.3 m of room, he creeps in and is stuck for good (lab, speedrunner and pair).

## Take over
Nothing yet. b and c come as one state.
