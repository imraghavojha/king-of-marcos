state: ready

Branch cloud/lab-tests, from cloud/second-step. Tests in commit 42d34603, both in tests/lab/person.test.ts. Nothing under src/, content/ or tools/ changed.

## Test 1: he hits a close man with the lens near his head (14-office-hours)
Four places indoors (printers, second lab, lounge, lobby of Sima Hall), man 3.5 or 4 m before him, 4 s each. The test asserts the lens under 0.35 m beside his eye and a wall within 1 m.

| | brought down | test |
|---|---|---|
| with the cure | 4 of 4 | green |
| old line (`side = (0.5 - 0.1 * camera.zoom) * camera.shoulder`, height 0.08) | 0 of 4, each man left with 15 health | red |

The old line is also red with a limit of 8 s or 10 s (1 of 4).
The places were picked by trying many: in others the old line still hits often, because the man is wide enough. So the test proves the fault in these places, not everywhere.

## Test 2: he stops under a marker high above him (10-epiphany, act star)
Marker 20 m above WAIT, eight seeds, 20 s each. Within 3.5 m, no fall, pitch over 0.8 from the 5th second on.

| | seeds that pass | pitch | test |
|---|---|---|---|
| with the cure | 8 of 8 | at least 1.07 from 5 s on, at most 0.14 m from the place | green |
| `floor = null` | 0 of 8 | never over 0.57, 2.8 to 4.7 m from the place | red |

The pitch and distance numbers come from a script with the same setup that runs all 20 s; the test stops at its first fault (seed 1 at 5.0 s, pitch 0.57).
In the 20 s he did not fall from the platform without the cure either; that test is red for the pitch and the distance.

## Run
- The two tests together: about 46 s (under 60 s), on 4 cores.
- All of tests/lab: 181 of 181 pass, 120 s.
- npx tsc --noEmit: clean.
