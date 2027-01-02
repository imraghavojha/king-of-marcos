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
| `085fb57a3` | 16 `breach`: the crowd stood on the heap out of nothing when the wall broke, and after a restart friends were 3 to 35 m further in the next picture. Now 36 men (45 against four) of the host run up while the light runs, stand behind their shields and go into the dust. Friends and helpers come round the corner of the ruin if somebody could see their place | `breach` "the first glimpse", "begun again in the middle"; also green again: "whoever backs away", "nothing lies or stands where the lens", "where the tower throws him" |
| `13a5a370e` | 04 road. Riders: one hung behind the parked cars for 12 s (up to 40 s in the test), since none asked the map for a way; now each rides round them, the longest halt is 2.3 s. Whoever was the fourth to go home in the same tick never got a way and stood there (shared `entrance.ts`). Cart: the nose stuck in the foot of the ramp; the ramp is 18° now instead of 33°, and the cart drives up in 6.5 s. Begun from a save the old man's cart no longer jumps out of the ground | `road-04` "he liked it" (no halt over 3 s), "he did not like it", "the cart drives up the ramp", "begun afresh"; `sim/entrance` "ten riders who leave in one tick" |
| `812da2d89` | 16 `breach`, crush: a soldier stood before the lens, 25 of 249 ticks. After a few light steps his weight came back with a speed of long before and threw him into that lane; now 0 of 252. Measured, not filmed. `approach-16` counted the change of group at tick 78, long before the blast; now it counts bodies that are suddenly there, also from the field: 45 on the version before `085fb57a3`, none now | `breach` "nothing lies or stands where the lens", `approach-16` "four defenders" |
| `05b0d0b96` | 04 road: the sleeper is lifted out of the cart evenly; after a bearer who walked on he went faster and faster, 7.8 m/s in the end. Measured, not filmed. 16, test only: a friend counts as gone in the first picture without him, and not when one turns round to his empty place later | `road-04` "with the old man's cart"; `breach` "begun again in the middle" |
| `e4c9c0550` | 16 `breach`, four players: 17 of the 45 men of the crowd flared up on top of the heap and 12 died (16 alone), and no flame was to be seen there. What burned on the ground went on under the timber for up to 7 s. Now the heap smothers it after a second: nobody burns, all 45 come over. With so many alive a man stood before the lens: the engine's step and the mission's cancelled out. Now he takes one step, and whoever passes goes round those who stand | `press-16` "nobody of the crowd goes up in flames"; `breach` "nothing lies or stands where the lens", 12 of 241 ticks |
| `02568e317` | 16, the auditor's findings ([page](../evidence/codex/logic-m15-16.md)). Roof: helping up a friend beside the rope, or the key pressed at nothing, chose for everybody; now only taking the rope does. The bench goes when the king is dead or the others pull; the king crosses the roof even if two pull fast; he asks first and the ladder is called out after. Quad: a bay shot out of the stockade falls in the picture at once, and the gate bay opens it all; nobody says to turn round a wrecked engine; the four small scenes keep their people through the breach. Class: the chair goes to whoever pressed, nobody lies on the floor there, nobody shares a chair, nobody starts in the air over the stair. Breach, crush: men without a place at the player's back pressed others before the lens, 29 of about 250 ticks on seeds 2 and 3; they go outside round them now: 0, 5, 0 and 11 on seeds 1 to 4 | `logic-16`, nine tests, all red before; `breach` "nothing lies or stands where the lens" |
| this commit | 12 `fire`, four players: whoever was pushed to the end of the lip went down the well, and so did whoever stood on the strip behind it while it sagged. Now the cloth is taken from both ends of the lip, by whoever is on that strip, and still by the others while friends slide. Each one's own marker leads to the landing while he slides (it pointed back up), and nobody is told "Leave the gallery" on the cloth. The auditor's findings ([page](../evidence/codex/logic-m11-12.md)): a friend at the cars no longer ends the door for those upstairs, and nobody outside is sent in again; the blind man hits nobody through a shelf; nobody speaks who is dead, and no sheet without two who hold it; the door below cannot be pushed in the fire; the cable ends the alarm while it rings; shoes go to whoever presses | `fire-12` "the fire with four of them, seed 5" and "seed 1"; `logic-12`, nine tests, eight red before; `life-12`, Tally gets 20 m away |

Films of the breach, 16: from the field [before](../evidence/breach-16/field-before.jpg) and [after](../evidence/breach-16/field-after.jpg), two pictures a second from 27.5 s on. In the third row the wall breaks: before, the square is empty and half a second later the heap is full. From the wall one sees no difference in where they come from; the heap hides it in both. The friends after a restart are measured, not filmed.

Films of the heap, 16, four played pages, player 3, two pictures a second: [before](../evidence/breach-16/heap-four-before.jpg), men flare up on the crest, and [after](../evidence/breach-16/heap-four-after.jpg), they come over.

Film of a bay of the stockade, 16, two pictures a second: [before](../evidence/logic-16/bay-before.jpg) the boards still stand after the bay is shot out, and [after](../evidence/logic-16/bay-after.jpg) they fall at the shot that breaks them. The roof and the class are measured, not filmed.

Films of the banner, 12, four played pages, one picture a second: [before](../evidence/fire-12/banner-four-before.jpg), the marker points up while they slide, and [after](../evidence/fire-12/banner-four-after.jpg), it points to the landing. Nobody falls in either; the fall is measured in the simulation. That two wait at the edge is the player of my script, who does not like deep edges.

Films of the road, 04, one picture a second, brightened: riders [before](../evidence/road-04/riders-before.jpg) and [after](../evidence/road-04/riders-after.jpg); the cart driven with keys onto the ramp, [before](../evidence/road-04/cart-before.jpg) (stuck from the fourth picture on) and [after](../evidence/road-04/cart-after.jpg) (up on the road in the sixth; what it hits afterwards is the abandoned car, my script kept the key down).

Earlier contact cases: 04 `ours/4` in another prisoner (0.04 m) now never nearer than 0.35 m, measured in the simulation with the player among them. Not recounted with `tools/lab/contact.ts`.

## Faults of others

- **Horses, shared (`src/sim/horse.ts`), 04 and 16:** `horses-firm` is red. In 04 a rider up in the stand turns beside the column at 1368.7/-163.56, gets into it, and `weigh` lets him wait there for `HELD` (24 ticks) before it frees him: 25 ticks in one go. 16 the same beside a column of building 57. Of 26 riders sent home round the bowl one (local 32.9/-16, yaw 1.94) never gets his horse's head round and stays.
- **Cars, shared, 04:** the cart driven at 7 m/s against the upright wall beside the ramp climbs it, and lands on the road above, rolling.
- **Prompt and subtitle, shared UI:** "E Cut rope" and the spoken line lie on top of each other when the thing is low in the picture (04, siege tower).
- **Dropped gear, shared:** a round shield stood on its rim for about two seconds (04, arena, seen once).
- **Mission 3:** three cues without a description in `SIGNALS.md`.

## Open

- 04: the light at the turn into the tunnel, moved from the blank wall to its end (`concourse.ts`), has not been seen in the picture. Champion, ladder, way out and road have not been played this round. A blind player once stood before the king without knowing why; cause not found.
- 04: legs through the seats of the stands: not looked at again.
- 16: one runs round the stockade before the breach, and the three behind lose the staged siege. The trigger is proven, the way round is not walked by anybody yet.
- 12: the burning of the banner (`fire/clear`, drawn in `12-banner.ts`) is never called by the mission; it just hangs.
- 08, 12 and 16 from start to end, 16 with the tower crews on film.
- 16 takes the lab 544 s of computing against 120 to 155 s for the other three (older record). Probably why it broke a 700 s limit; not measured further.

**Next step:** the six jumps left in 16, then the chairs of `class-16`. 04 and 08 have helpers of their own.

## After Alpha 1.1

Seen or measured in the night of 2 January, not repaired:

- **12 `fire`, High:** in the very first picture of a direct start, boards and a slab of stone lie half transparent across the lower two thirds, in front of the lens (seen twice, at -413.16, 26.2, 14.17). Gone in the next picture, 0.9 s of play later. On Low it is not there. Cause not known; the desk beside the player does not look like it.
- **12 gallery:** the flat floor is put in while the house loads (`world/buildings/alkek.ts`), until the library is baked again. `model.py` has the right tile already; then both functions and their two calls can go.
- **Stage:** `stage.test.ts`, "a co-op retry at the foot of the heap restarts the guard's climb": 'hide' instead of 'run', red on `2766e8487` too. Not looked into.
- **16, attackers in plain sight at the palisade** (-307.5, -5.0, 27.5): by the code they appear on the ladder inside the siege tower (`ladders.ts`), behind its boards. Probably the contact counter does not know the tower. Not proved by a picture. Three more cases "in the slab of 82", 0.2 s long, have not been looked at.
- **16, the walk behind the wall:** its boards are thinner now (`BOARD` in `breach.ts`). Its fall has not been seen in a picture since.
- **16 `king`:** whoever walks in through the front door, instead of starting there, may still have its open leaf beside the lens for a moment.
- **16 `life-16`:** `HAND.english` stands at about the desk's z + 0.35. In "on foot, quad" the one who follows in the test stops at -294.31, -8.68, 28.91.
- **16 `tower-lanes-16`, unfinished:** counts 155 instead of 119; red, one man inside something at -264.32, 9.93.
- **4, the Champion, unfinished:** bolts and shots stop at his plate (`armor()` gives -1 with `guardBoss`), a stab at the bare side did not hit, and who struck him is not credited. Begun as `striker` in `champion.ts`; its last test in `duel-04` is red.
- **4:** a leg of the one who carries the sleeper is stretched for a moment when he stops.
- **Dead code:** `src/client/stage/arrivals.ts`, about line 160, `fire/saved`: nobody sends it since `56e2444bf`.

The two unfinished ones are on the branch `t3/4-and-16-unfinished`. It is red on purpose: do not merge it as it is.
