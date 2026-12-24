state: working
step: lab, please: the commit that holds this file (rough state of the new speeds, to see where it breaks)

## What this state is
Order b and c, the first rough cut, **not to be taken into build**. The lab on this branch plays with `gait=2` by itself (`tools/lab/gait.ts`); `LAB_GAIT=1` plays the old way.
Every speed of a soldier or of somebody from the town goes through one rule, `fit` in `src/shared/stride.ts`, taken from `PACE` in `src/shared/gait.ts`: 6.4 becomes 4.9, a horse at 9.4 becomes 7.4, a stroll stays a stroll. No build-up, no bends and no kinds of soldier yet.
With the switch off nothing changes.

## Take over
Nothing yet. b and c come as one state.
