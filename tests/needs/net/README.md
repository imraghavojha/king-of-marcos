# Repairs of the network faults, one patch each

**For builds from `5a86579a` on take the set in `on-3f44bfb3/`.** What follows is build `4866962e`.

Nothing of this is applied in this branch: take what you want, in this order.

```bash
git apply tests/needs/net/1-load.patch
```

Every patch brings its own test in `tests/net`, which fails without it. 1, 2 and 3 apply alone. 1b and 4 need 1. 5 and 6 are written on top of all
before them and only apply in that order.
No patch touches `src/shared/movement.ts`, the movement of soldiers or any speed.

**The rule** (without a bad line nothing changes): 33 recordings of all sixteen missions on the unpatched build, played again with the patch.
State and events are compared at every mark, to the last digit.

| patch | for whom | needs | the rule |
|---|---|---|---|
| `1-load` | engine, server side: `src/sim/players.ts` | | 33 of 33 the same |
| `1b-dragged-on-the-load` | engine, client: `src/client/core` | 1 | 33 of 33 the same |
| `2-told` | engine: `src/sim/index.ts` | | state 33 of 33 the same; six more `moved` events in two recordings, see below |
| `3-locked-door` | engine: `src/sim/vehicles.ts` | | 33 of 33 the same |
| `4-horse` | engine, vehicles: `drive()` in `src/sim/vehicles.ts` | 1 | 33 of 33 the same, played with 1 to 5 together |
| `5-use-key` | engine: `src/sim/vehicles.ts`, client: `src/client/core/mirror.ts` | 1 to 4 | 33 of 33 the same, played with 1 to 5 together |
| `6-hung-by-hand` | engine: `src/sim/index.ts`; the author of 02 for information | 1 to 5 | 33 of 33 the same, played with all together |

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

**Chosen:** a rail that only exists in the mission and takes back his own step (04, the deck of the tower on newer builds) is not told, he stays where he was.
Less than 30 cm is not told, or the screen would blink whenever somebody leans on a rail (10 pushes 14 cm a tick there).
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

## 4 The horse (15 `ride`)
**Was the suspicion true? Half of it.** `aboard()` in `src/shared/vehicle.ts` is right. The steps in `drive()` in `src/sim/vehicles.ts` are the cause.
`drive()` set the clock of every vehicle to the tick before this one, also in ticks in which its driver's steps did not arrive. The horse waited, its clock did not.
When the steps came, `aboard()` looked for the pen in the wrong place, and the horse fell behind until the mission carried it back.
It is the same fault as with the passengers of the crane. The mission already counts on a clock that waits (`late` in `ride.ts`), it only never did.

**Repair.** The vehicle goes on from the tick it had come to, on the piece that carries it, like its driver in patch 1.

**Proof.** The ride alone, use key held back in the saddle, so that only this fault is left:

| ping | jerks a minute while riding | corrections of the horse over 30 cm | the worst of them |
|---|---|---|---|
| 80 | 14.0 → 8.6 | 8 → 3 | 3.57 → 0.58 m |
| 150 | 45.9 → 8.7 | 71 → 33 | 3.76 → 2.11 m |

**What is left:** nearly all corrections are 0.31 to 0.44 m, one tick at 10 to 12 m/s, when a step is lost for good. They slide. The other jerks of about 0.21 m come
at the ramp of the pool, for all four, and on a clean line as well: the way of the pens has kinks there. That is for the author of 15, not for the network.
Test: `horse.test.ts`.

## 5 The use key (08 `page`, 15 `ride`)
**Cause.** Two. In 08 the mission puts whoever gets out back into the bus in the same tick, but on the last seat, so everybody behind him moves up.
In between, the seats had already been handed out without him. And whoever really gets in, out or on to another seat was moved there from one frame to the next.

**Repair.** Online, whoever is put back in the same tick has his old seat, and nobody moves. For real changes the eye glides over, in 0.35 s, whoever pressed the key.

**Proof.** Everybody presses all the time, patches 1 to 5 together, jerks a minute while riding, and the worst:

| ping | 08 `page` before | after | 15 `ride` before | after |
|---|---|---|---|---|
| 20 | 183.3, 3.91 m | **0** | 30.6, 1.95 m | 18.7, 0.22 m |
| 80 | 209.9, 5.10 m | **0** | 27.4, 3.11 m | 14.0, 0.21 m |
| 150 | 203.7, 5.02 m | **0** | 90.5, 6.50 m | 13.8, 0.22 m |

What is left in 15 is the 0.21 m of the ramp.
**Not covered:** the figures of the friends are placed by seat number in `src/client/characters/players`. When somebody really changes seats in an ordinary car, his figure
still hops. There is no graphics chip here, so I have not touched it. Alone at home nothing changes, also not in 08. Test: `seats.test.ts`.

## 6 The hang that his own screen does not know (02 `out/9`)
**Cause.** Not the edge and not `grab()`. The mission hangs him there by hand: `reach()` in `content/missions/02-toll-road/moment.ts`, for whoever has let go or run back
over the lip. It sets only the hang, not the place, and the next ticks pull him over. So nothing had moved in the mission's turn, nobody was told, and his own screen let him run on.

**Repair.** Online, a hang, grip or pull on an edge that a mission sets by hand counts as a place, and is told once like any other.

**Proof.** 02, seven minutes at ping 150. Before, he was hung there and heard nothing; the worst correction was 4.80 m (300.1 s, friend 0).
After, six hangs set by hand are told, each once, and the eye blinks over them. The worst jerk on foot in the whole evening goes from 4.64 to 0.32 m.
**What is left:** about 1.1 m where the climb goes over into the hang, and up to 1.8 m when the mission pulls somebody up. Both slide. The mission pushes the climbers on a little
in every tick, and his own machine does not know that. Test: `hung.test.ts`.

## All of them together
Applied in this order on `4866962e`:
- `tests/net` 102 of 102, `tests/sim` 715 of 715, no new type error.
- `life.ts` for 02, 03, 08, 14 and 15: 40 of 40 cases good, as before.
- `tests/missions`: `b-game`, `command`, `dine-in`, `epiphany`, `gym`, `life-14`, `life-15` and `office`, 285 of 285, as before. `toll-road` was stopped after 400 s with and
  without the patches, so it has shown nothing. The other files were not played.
- 33 of 33 recordings the same in every digit of the state, and only the six `moved` of patch 2 in the events.
- The recordings are games without a room. In a room with a clean line 3, 5 and 6 do change something: see 3 for the locked door, 5 for the seats and the glide, 6 for the blink.

Evenings, one seed each, jumps over 2.5 m on any screen:

| | before | after |
|---|---|---|
| 02, five minutes at 80 | 8 | 0 |
| 02, seven minutes at 150 | 14 | 0 |
| 14, two minutes at 80 | 12 | 0 |
| 14, two minutes at 150 | 20 | 0 |
| 04, eight minutes, and 10, the tour, at 150 | 0 | 0 |
| 09, the tour at 150 | 0 | 2 |

The two in 09 are one moment (151.9 s, 2.77 m): somebody takes a friend's hand at an edge and the engine moves him 2.2 m over to him, which his own screen does not know.
That is `src/sim/heave.ts`, in no patch, and it did not come up in the evening before because the test players went another way.

Patch 2 got the exception for rails after these evenings. The recordings and all tests of `tests/net` and `tests/sim` were repeated with it, the evenings were not.
