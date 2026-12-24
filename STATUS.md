state: working
step: lab, please: 2e600871 (instead of a1805efe: soldiers now have weight, pushes and shoves are as far as they were)

## What this state is
Order b and c, the first rough cut, **not to be taken into build**. The lab on this branch plays with `gait=2` by itself (`tools/lab/gait.ts`); `LAB_GAIT=1` plays the old way.
Every speed of a soldier or of somebody from the town goes through one rule, `fit` in `src/shared/stride.ts`, taken from `PACE` in `src/shared/gait.ts`: 6.4 becomes 4.9, a horse at 9.4 becomes 7.4, a stroll stays a stroll. New since the rough cut: soldiers start, brake and bend by what they carry (`src/sim/legs.ts`).
With the switch off nothing changes.

## Take over
Nothing yet. b and c come as one state.
