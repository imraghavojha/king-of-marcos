# Missions 4, 8, 12 and 16

State of 31 December 2026, branch `t3/missions-4-8-12-16-make-the-way-forward`. **Developer tested** is the most claimed here. Older rounds are in the history of this file.

## Played with ordinary keys and pictures

| Mission | How far | What was seen |
| --- | --- | --- |
| 04 | From the start, cell to siege tower. From the arena on a script pressed the keys; not every sheet was looked at | Cell, passage and tunnel read. Levy, Anselm and riders done, one death in the riders' round. The tower and its lit ropes read close up; from behind the tower the ropes are hidden and the call and the prompt carry it |
| 16 | Parts of the wall only | Yard, gate and stair read. Crews leaving the towers have not been seen on film |
| 08, 12 | Not played through in this round | |

The lab player finishes 16 in 12.3 minutes with 2 downs, and 04 in 11.6 minutes with 1 down (one game each, seed 1).

## Repaired, each with its test

| Commit | What one saw | Test |
| --- | --- | --- |
| `6c913dab3` | 04 road: turning round, one could not get back through one's own people; marker and group disagreed on the ramp. 16: bed in the ward door. 15 (another owner): the rider missed the hall door, `herd.ts` | `road-04` "group: whoever turns round" |
| `65f68f044` | 04 road: two men at the fires sat 0.9 and 1.4 m up on parked cars; a car left on the ramp hid the mark. 12: the blind man was moved on every restart | `road-04` "camp: they do something else", "way: with the truck"; `quiet-floor` "whoever goes down during the alarm" |
| `f4b19ab7a` | 12 door: two ammo finds behind a machine that is solid now | `detours-12` (one starting point moved 1.2 m) |
| `c8e43bcf3` | 08 bridge: the four ran into each other on the way to the bus | `command-departure` "keep a step" |

Earlier contact cases: 04 `ours/4` in another prisoner (0.04 m) now never nearer than 0.35 m, measured in the simulation with the player among them. Not recounted with `tools/lab/contact.ts`.

## Faults of others

- **Horses, shared:** `horses-firm` for 04 is red. A horse sent home is in a wall for 4 ticks at (1337.4, -36.1, -184.3); 3 are allowed.
- **Prompt and subtitle, shared UI:** "E Cut rope" and the spoken line lie on top of each other when the thing is low in the picture (04, siege tower).
- **Dropped gear, shared:** a round shield stood on its rim for about two seconds (04, arena, seen once).
- **Mission 3:** three cues without a description in `SIGNALS.md`.

## Open

- 04: the light at the turn into the tunnel, moved from the blank wall to its end (`concourse.ts`), has not been seen in the picture. Champion, ladder, way out and road have not been played this round. A blind player once stood before the king without knowing why; cause not found.
- 04: legs through the seats of the stands, horses hanging under them: not looked at again.
- 08, 12 and 16 from start to end, 16 with the tower crews on film.
- 16 takes the lab 544 s of computing against 120 to 155 s for the other three (older record). Probably why it broke a 700 s limit; not measured further.
- `road-04` "a checkpoint in the middle" takes over a minute, so it does not fit the quick lane and was not run.

**Next step:** finish 04, then 08 from its first act.
