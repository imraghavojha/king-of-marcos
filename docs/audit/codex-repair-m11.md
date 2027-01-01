# Last Mile · repair handoff

Developer tested on the branch from `c26f1a8d8`. See [the numbered findings and dispositions](../evidence/codex/logic-m11-12.md). The auditor's seed 1 script reproduced the Square theft at tick 69 without a driver and on a wreck, the jump from the Square to Academy, four players sharing three passenger positions, revival at 121 ticks with 479 bleed ticks left, the duplicate driver on a second pickup over the wreck, regrouping on Continue and the dead dog's active offer. It also reproduced the act-only failures.

- `1c29ad59b` uses the bonnet work to repair the pickup in place. A later wreck needs another press. A replacement crew must run from the kerb before the theft counts.
- `d52006be5`, `fc47f7f63` give the pickup a third bed position by the tailgate. Both seat tables and handling agree. The server and renderer use a separate balance value appended to the chassis. The initial fire tick of −1 no longer counts as a shot.
- `9be71053e` requires Ybarra at the camp, keeps the walk to a different pickup, excludes casualties from lifts and finds a clear point on the route for a replacement. The abandoned-truck test now places the passenger in the spare, keeping both original vehicle position checks.
- `3ed3e6611` exposes the retry tick in the game loop. Only a wipe regroups the crew. The older test toggled a private flag common to every restore. It now exercises three real retries.
- `f713ae8ce` remembers a lethal wound separately from the dog retiring out of sight, changes guides and reserves Ybarra's passenger place. The bike uses the same passenger offset in the stage and simulation.
- `101c5c099` moves the reminder from tick 91 to 406, three seconds after the normal opening releases control. Skipping the film leaves that deadline unchanged.

All 13 [regressions](../../tests/missions/interruptions-11.test.ts) failed on the original source (`reports/m11-red.log`) and passed at `101c5c099` (`reports/m11-focused2.log`). Six existing mission cases passed in that run before the minute limit. The remaining two, the surviving dog's reunion and the abandoned pickup, passed separately (`reports/m11-town.log`). The first run caught the fire-tick fault (`reports/m11-focused.log`). Type checks passed before each commit.

The silent opening on the build before the reminder change was still playing at tick 91 and ended by tick 336 (`reports/m11-opening.jsonl`, `reports/m11-opening.jpg`). The new deadline was tested in simulation. Seven network and five driving tests passed at `101c5c099` (`reports/m11-shared.log`). A local snapshot encode/decode probe retained all five occupant IDs and tailgate balance values 9, 42 and 0 across successive packets.

The shared Continue owner has 1, 7 and 20. No edits in start-at, offers, acts, players or runtime. A reserved place currently uses the existing door lock. To distinguish a full passenger seat from a locked door in the prompt, the interactions owner would need to count reserved places in offers and entry together. No new act or player hook is needed.

Next, replay the integrated Continue cases from actual campaign saves and inspect the four-player ride from each view. No independent play, network run, complete mission run or audio judgment here.

**Blocked crossing follow-up.** A wreck 10 m short of the pickup trapped her on both an 18 m and a 54 m walk (`reports/m11-block-red.log`). A straight step kept cancelling the route around the vehicle. After two seconds without progress `guest.ts` now leaves the detour to the shared errands code. For a permanently sealed path, `wagons.ts` allows six seconds plus the original distance at 2.4 m/s, then up to four more seconds if either end is visible, before she takes the driver's seat. That last resort can still be seen. Both distances, an unobstructed crossing and a sealed route across reload passed (`reports/m11-block-green.log`, [tests](../../tests/missions/change-trucks-11.test.ts)).
