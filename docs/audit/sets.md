# Stage sets and walking to marks

Developer tested in part, branch `t3/furniture-what-looks-solid-is-solid`, base `9a96f5575`. The lead has the shelters and guard post through `ef2e4b5ee`. Merge through `2bd64dd0a` together, including the fix to the trainer's route. No push. Local evidence below is under `reports/sets` unless marked otherwise.

## Findings across the campaign

[Repeat the sweeps](../../tools/sets/README.md). `index.md` orders 3,097 candidates in 143 acts, with 594 linked pairs of model and collision views, all present. Of 956 missing, 1,023 partial and 1,118 bare observations, 775 bare shapes touched the packed city mesh. These counts include false alarms. In 01 course props wait 60 m underground. In 04 the tower and mast use a separate renderer. Do not take out collision merely because one stage note was absent. `reviewed.json` records outstanding findings so that new discrepancies fail the check.

`reports/ways/occupied.md` lists blocked starts, objectives, people, patrols and film marks by mission. `reports/ways/index.md` includes every other warning. Seed 1 solo, 8,483 probes across all 16 missions. 5,049 checked walks, 701 blocked marks (34 objectives), 991 without a floor within one step and 1,742 other route warnings. No unfinished searches. A 0.31 m radius, 1.66 m body must fit the requested x,z. The check follows beacons from preceding marks and tests the actual links against the live world. It reproduced 16 class, turn201 to inside201 in furniture 158/96020. A grid can miss a door. A cue, area centre, passenger or saddle need not be a standing place. There are no silent exemptions. The stage sweep asks for each occupied 12 m cell by storey (49,136 samples). It uses ticks 1 and 12, not every later event or dynamic renderer.

## 04 New Year

The bowl, seed 1, beside the golf cart. E, wait 2 s, W 2.5 s, W+D 1.5 s, S 1 s. The wedge at bowl (37,57) hid much of the drive. See `0002.mp4` and `king-of-marcos-play/set04/0002.mp4` with logs, `cart-before.jpg` and `cart-after.jpg`. No sustained canvas over the camera after `582a7cd9f`. The cart still stalled near crates. Lead owns driving. Page closed.

Ten tents had no bodies and five lean-tos only two posts each. `04-new-year/shelter.ts` shares the pitched canvas, supports and tables with the renderer. A single box would shut the entrances. Loose cloth and straw give way. `gear.ts` pairs the guard post, taping table, sleds, camp gear and roadside cargo with their course pieces. Moved the marshal turn clear of stakes. Moving five actors clear of tunnel walls removed 17 blocked placements across acts. See `reports/ways/04-tunnel-before.json` and `04.json`. Two failures in `life04.log` exposed a trainer walking through the new table and an unreachable roll of tape. Route him around the ends and offer the tape above the surface. Both passed on rerun (`trainer.log`), also all five tests in `trainer-marks.log`, including interrupted walks. `acts04.log` at `00d514647` finished in 11:58 with no restart or forced goal. Downs 3.3 per ten minutes exceed the 2.5 target. `aisle.log`, `ways-tests.log`, `check04.log` and `reports/ways/check.log` cover shelters, gates, cargo restore, synthetic faults, clean detours and the long corridor.

## 08 Command Performance

`stage-table.ts` pairs three tables with tops and legs, even on a return from the bridge. Moved the sewing table clear of the door, the understudy clear of the mirror and cast0 and cast1 clear of the rack. Removed 26 occupied cast marks (`reports/ways/08-before.json` to `08.json`). `tables.log`, `cast08.log` and `detours08.log` passed. Causeway combat failed with “nobody shoots” both before and after (`before08.log`, `more08.log`). Mission team owns combat. Type check passed.

## Still open

On 04 three other failures in `life04.log` also failed against `9a96f5575` (see `before04-*.log`). Prisoners with the lamp and the chalk cross match exactly. The dog at the drain failed earlier on the old build, so the difference needs study. Reported to the lead for the mission team. Nine further suites passed in `mission04.log`. The slow ones, cell exit, contact and road, are queued again without the short timeout (PID 32723, `long04.log`). The 08 solo lab run is queued (PID 52826, `acts08.log` and `acts08.json`).

The complete lists went to the lead for the mission teams. Check 02 and 03 carts, 07 shelters and tables, 09 hospital carts, 10 upright people inside furniture, 11 oxen and mare, 13 moving soup cart, 14 trolley, all 44 herd marks in 15 and 16 inside201. In 04 check the line machines, shirt cannon, patient seats and hanging reel. No independent play or proof of the whole campaign.
