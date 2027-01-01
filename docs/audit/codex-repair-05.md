# Still Water repairs

Branch `t3/repairs-the-logic-of-mission-5`, base `88263d76a`. Developer tested. The [review](../evidence/codex/logic-m05-06.md) has the repeat locations and the commit per finding. Seed 27, built city. Code changes through `c9b448e59` are ready for integration.

## What changed

* In `src/sim/runtime.ts` the sky signal no longer disarms everyone. The finale in `16-first-day/king.ts` locks weapons itself on release. The post-save shot at the keeper spent a round. The short release in 16 still locked weapons.
* In `05-still-water/quiet.ts` a swim starts its own timer. A wreck gives up the spare tag and a replacement launches clear of it. Three active replacements became one with a route. In `index.ts` only the room can release the floor, which stayed at −29.91 after a shot. The scripted proximity collapse stays. In `room.ts` reaching the stand collects a missed key before it moves.
* The wetland route reaches the keeper from coats, hall or lake. In `walk.ts`, `talk.ts` and stage `05.ts` the student cannot join or advise them on that route. Her boardwalk warning waits for her arrival. In `house.ts` the dive caption clears and an occupied boat no longer triggers a loss. An act-only restart restores the sleeper at the coil.
* In `life.ts` the rack checks Use and the actual offer. No changes to shared hand logic. Bells offer only their current action. Two older test setups needed correction. One activated the rack remotely from the slip, the other activated the coat again after it was gone. They now press at the rack and pull the exposed rope. All original assertions remain.
* The crossbow moved 0.8 m clear of the post. With four players the post blocked it at ticks 1 and 30 before the change. The same probes cleared the clerk both times, so he stayed put.
* The floating pistol in `booth.jpg` is the equipped player weapon (tick 11, crossbow still offered). Mission 05 places only the crossbow there. Shared weapon mounting in `src/client/combat/rig.ts` belongs to the movement and animation team.
* Shared `src/client/stage/lines.ts` treats a downed character’s queued line like an absent character’s recording, with no player assigned. A fall still cuts a line already in progress. Playback and lip movement were not checked.

## Evidence and next check

`tests/missions/still-water-logic.test.ts` and `tests/stage/who-speaks.test.ts` passed 27 tests on `9598dac5c`. Six more tests passed in parts on the same build, covering the resumed shot, the rope release in 16, the swimmer, theatre guidance, staging directions and the fourth bell. The first combined run reached the quick limit after three passes. The other three passed separately. See `reports/repair-05/missions.txt` and `existing.txt`. Local evidence in `reports/repair-05/logic.txt`, `booth.jpg` and `booth.jsonl`. The one silent page showed Take crossbow at tick 11. TypeScript passed before each commit.

An empty goal tells `guidance` in `src/sim/acts.ts` to leave it blank. Deleting the goal restored the act caption locally. This has no bearing on vehicle tags. `server/host-sim.ts` omits all tags from guest packets. Only a host runs the mission lookup. The two voice cases failed before `c9b448e59`. All six follow-up cases passed with it, including a local guest decoding an acknowledged update with a wreck and one healthy replacement, and a fresh host loading the disk journal with only the replacement tagged `spare`. See `reports/repair-05/followup.txt`.

The tests sample act decisions, full simulation ticks and stage output. No whole playthrough or separate machines. The rack can distinguish an idle friend, but simultaneous users still share one activation. Exact attribution for buffered and simultaneous presses belongs with the interactions team. Next, run the full mission suite on the integrated branch and play from the air boxes to the lamp with a second player waiting at the planks.
