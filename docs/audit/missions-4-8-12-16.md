# Gameplay checks for missions 4, 8, 12 and 16

The second round starts from c7f024a8d. Times below are simulation ticks at 30 Hz, seed 1, one player unless specified. Coordinates are world metres in x, y, z order. Full-game ticks and starts at a named act have different origins. A rendered sample only establishes what was visible at that instant.

## Shared faults to reproduce

| Mission and act | Tick and place | Observed | Expected behaviour and owner |
| --- | --- | --- | --- |
| 08 Command Performance, queue | 990–998, west gantry stair, (131.83, −33.36, 259.05) | The director's hookman, slot 121, finished a climb into stagger. Vertical speed was zero while the ground was at −35.29. At 1002 he had begun to fall and at 1014 he was back on the floor. Reproduced by playing from the start with the lab player. | Army locomotion. A mantle off the stair should have a supported landing. After losing support, falling must continue even in stagger. Check climb completion and the stun branch together. |
| 08 Command Performance, death | 11596 and 12111, north bridge approach, (137.3, −35.8, 200.7) | The lead's full-game trace found a patrolling spearman from round above the floor by 0.62 m for 13 and 18 s. The built level has a bridge slab beside the mark and ground at −36.51 directly under it. | Patrol locomotion. Resolve support at the actual feet after the formation turns, including at a bridge edge. Check the patrol and walking-pose paths through the common solver. |
| 08 Command Performance, bridge | 36422, bus on south bank, (141.6, −35.9, 324.6) | The lead's full-game trace reports an eight-metre player jump in one tick beside the bus. The mission's own seating cut belongs to the later page act. | Vehicle interaction. Check entry and exit from both ends of the bus, and the handoff from walking to a passenger seat. Keep the player at a reachable door until boarding. |
| 08 Command Performance, storm | 780, stage left, (142, −35.3, 252.9) | In the second-round paired film the first divergent recording fingerprint was reported at 780. The scene continued. | Lab replay. Check the worker's simulation and the recorded inputs against the same build. Frames after divergence are separate observations. |
