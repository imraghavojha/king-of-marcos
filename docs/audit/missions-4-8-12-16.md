# Missions 4, 8, 12 and 16

State of 1 January 2027, branch `t3/missions-4-8-12-16-make-the-way-forward`. **Developer tested** is the most claimed here. Older rounds are in the history of this file.

## Played with ordinary keys and pictures

| Mission | How far | What was seen |
| --- | --- | --- |
| 04 | From the start, cell to siege tower. From the arena on a script pressed the keys; not every sheet was looked at | Cell, passage and tunnel read. Levy, Anselm and riders done, one death in the riders' round. The tower and its lit ropes read close up; from behind the tower the ropes are hidden and the call and the prompt carry it |
| 16 | Parts of the wall only | Yard, gate and stair read. Crews leaving the towers have not been seen on film |
| 08, 12 | Not played through in this round | |

The lab player finishes 16 in 12.3 minutes with 2 downs, 04 in 11.6 minutes with 1 down, and 08 in 12.7 minutes with 5 downs (one game each, seed 1).

## Repaired, each with its test

| Commit | What one saw | Test |
| --- | --- | --- |
| `6c913dab3` | 04 road: turning round, one could not get back through one's own people; marker and group disagreed on the ramp. 16: bed in the ward door. 15 (another owner): the rider missed the hall door, `herd.ts` | `road-04` "group: whoever turns round" |
| `65f68f044` | 04 road: two men at the fires sat 0.9 and 1.4 m up on parked cars; a car left on the ramp hid the mark. 12: the blind man was moved on every restart | `road-04` "camp: they do something else", "way: with the truck"; `quiet-floor` "whoever goes down during the alarm" |
| `f4b19ab7a` | 12 door: two ammo finds behind a machine that is solid now | `detours-12` (one starting point moved 1.2 m) |
| `c8e43bcf3` | 08 bridge: the four ran into each other on the way to the bus | `command-departure` "keep a step" |
| `18d128e50` | 12: people who follow came to 0.46 m of each other; now they go round each other. Shared file `roles.ts` | `contact-12`, walking and standing |
| `b4c7b3ed0` | 16, tests only: the blast is seen on the player's body; whoever falls off the ridge | `breach` "blast is local", `roof-edge-16` "whoever falls" |
| this commit | 16 `breach`: the crowd stood on the heap out of nothing when the wall broke, and after a restart friends were 3 to 35 m further in the next picture. Now 36 men (45 against four) of the host run up while the light runs, stand behind their shields and go into the dust. Friends and helpers come round the corner of the ruin if somebody could see their place | `breach` "the first glimpse", "begun again in the middle"; also green again: "whoever backs away", "nothing lies or stands where the lens", "where the tower throws him" |

Films of the breach, 16: from the field [before](../evidence/breach-16/field-before.jpg) and [after](../evidence/breach-16/field-after.jpg), two pictures a second from 27.5 s on. In the third row the wall breaks: before, the square is empty and half a second later the heap is full. From the wall one sees no difference in where they come from; the heap hides it in both. The friends after a restart are measured, not filmed.

Earlier contact cases: 04 `ours/4` in another prisoner (0.04 m) now never nearer than 0.35 m, measured in the simulation with the player among them. Not recounted with `tools/lab/contact.ts`.

## Faults of others

- **Horses, shared, 04:** `horses-firm` is green since `b8987255e`. Not over: of 28 riders sent home around the bowl, 6 stood at floor level 12 to 53 m from the player for 39 to 56 s and were still there when the 60 s ended. All 28 were still in the game then. Measured in the simulation, not seen in a picture; cause not found.
- **Prompt and subtitle, shared UI:** "E Cut rope" and the spoken line lie on top of each other when the thing is low in the picture (04, siege tower).
- **Dropped gear, shared:** a round shield stood on its rim for about two seconds (04, arena, seen once).
- **Mission 3:** three cues without a description in `SIGNALS.md`.

## Open

- 04: the light at the turn into the tunnel, moved from the blank wall to its end (`concourse.ts`), has not been seen in the picture. Champion, ladder, way out and road have not been played this round. A blind player once stood before the king without knowing why; cause not found.
- 04: legs through the seats of the stands: not looked at again.
- 12, `fire-12` with four players: only two of the four jump into the sheet (the reader saw three). The other two go down the well at the banner, from the seventh floor to the fourth in under three seconds, and show full health. Whether they fall or are carried down, and why, is not known. The test still asks for two.
- 08, 12 and 16 from start to end, 16 with the tower crews on film.
- 16 takes the lab 544 s of computing against 120 to 155 s for the other three (older record). Probably why it broke a 700 s limit; not measured further.
- `road-04` "a checkpoint in the middle" takes over a minute, so it does not fit the quick lane and was not run.

**Next step:** finish 04, then 08 from its first act.
