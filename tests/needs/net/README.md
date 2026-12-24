# Repairs of the network faults, one patch each

On build `4866962e`. Nothing of this is applied in this branch: take what you want, in this order.

```bash
git apply tests/needs/net/1-load.patch
```

Every patch brings its own test in `tests/net`, which fails without it. Each applies alone, except where "needs" says otherwise.
No patch touches `src/shared/movement.ts`, the movement of soldiers or any speed.

**The rule** (without a bad line nothing changes): 33 recordings of all sixteen missions on the unpatched build, played again with the patch.
State and events are compared at every mark, to the last digit.

| patch | for whom | needs | the rule |
|---|---|---|---|
| `1-load` | engine, server side: `src/sim/players.ts` | | 33 of 33 the same |
| `1b-dragged-on-the-load` | engine, client: `src/client/core` | 1 | 33 of 33 the same |
| `2-told` | engine: `src/sim/index.ts` | | state 33 of 33 the same; six more `moved` events in two recordings, see below |
| `3-locked-door` | engine: `src/sim/vehicles.ts` | | being played |

Before and after of the replays: `before-after/`. The evenings are `tests/net/evening.ts`, seed 1.

## 1 The passenger who falls off the load of the crane (14, `site/3`)
**Cause.** While a passenger's line is stuck he takes no steps, and the load flies on. When his steps come, the room works off fewer than he has
missed. The first of them was counted from a tick at which the load was already gone from under him. So the search for the ground found none.
The same happened when he was silent for more than 30 ticks, and when the room worked off more steps than usual.

**Repair.** He goes on from the tick he had come to, at his place on the piece. What he has missed for good is made up on the piece, tick by tick.
`1b` is the other half: on his screen, whoever is dragged, and the friends, were guessed as if the load stood still.

**Proof.** 14, two minutes, jumps over 2.5 m on any screen:

| ping | before | with 1 and 1b |
|---|---|---|
| 80 | 12, worst 5.12 m | 0, worst 1.91 m |
| 150 | 20, worst 7.03 m | 0, worst 2.36 m |

With `1` alone at 150 nobody who walks jumps any more, but ten jumps of dragged friends stay. That is why there is a `1b`.
**Not better:** at ping 150 there are more small jerks, 11.9 a minute instead of 8.3, and more corrections over 30 cm (70 instead of 26),
because everybody now stays on the load instead of falling. They slide, they do not jump.

Tests: `load.test.ts`, `load-dragged.test.ts`.

## 2 Put-backs that are not told (04 The tower, 09 cloth, 10 court)
**Cause.** `unsaid()` compared the whole tick and allowed more for every step worked off in it. With seven late steps 5.6 m passed as walking.

**Repair.** It compares right before and right after the mission's turn. What changes in there was the mission, whatever the player did in the same tick.
Told once, not again while it holds him in the same place, and never if the mission says `brought` or `moved` itself.

**Proof.** Every setting by hand was logged in the mission code and compared with what was told, at ping 150:

| | set by hand | not told before | not told after |
|---|---|---|---|
| 04 `The tower` | 24 | 2 (29.7 s and 33.7 s, 5.58 m each) | 0 |
| 09 `cloth` | 16 to 17 | 2 (173.6 s 5.34 m, 178.2 s 6.47 m) | 0 |
| 10 `court` | says it itself on this build | 0 | 0 |

None is told twice. **One more fault came out of it:** in 02, seven minutes at ping 150, 82 blinks were told that nobody had set. Passengers blinked whenever
the late steps of their driver moved the car. Now 0.

**The rule:** the state is the same to the last digit. There are six more `moved`: three in 04 `The tower` (2.38 to 2.50 m) and three in 11 (1.03, 0.73 and 0.38 m).
All are settings by hand that were below the old limit, which is what you asked for. It does mean a blink in solo play there too.

**Chosen:** less than 30 cm is not told, or the screen would blink whenever somebody leans on a rail (10 pushes 14 cm a tick there).
In a vehicle the limit is 2.5 m, because 01 flies a car by hand at a metre a tick. Tests: `told.test.ts`.

## 3 The friend who runs past the van (03 `among`)
**Cause.** The van is locked. `enter()` puts him into it, and in the same tick the mission throws him out again with `exit()`, which stands him beside the door
with no speed. His own machine knows nothing of the lock and runs on. The test player presses use there all the time, so he was put back every time.
The footprints of parked cars, which I suspected first, are the same on both sides.

**Repair.** Online, in and out within one tick is only pulling at the door: he stays as he stood and keeps his speed. It works for every locked car
(03, 11, 13) without a change in a mission.

**Proof.** The fault was measured on `e5d77a39`. On `4866962e` the test players no longer pass that door in the same way, so before and after
were played on `e5d77a39`, twelve minutes at ping 150. Corrections beside the van over 30 cm: 42, worst 4.03 m → 0, worst 0.18 m.
On `4866962e` the test shows it: 57 corrections at 80 ms and 46 at 150 ms, up to 3.05 m → 0.

**One difference to know:** online this also holds on a good line, he is no longer put beside the door. Alone at home nothing changes. Test: `locked.test.ts`.
