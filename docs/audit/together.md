# Playing together

Developer tested on one Mac. [Tool](../../tools/play/TOGETHER.md), seed 1, muted Low 800 × 450 Chrome contexts, real WebSockets and Room. Exact orders, paired pictures, films and page logs under `reports/together/` in this worktree (`orders.sh`). 30 Hz controlled playback. No judgment on hardware latency, retry time or sound.

## What each saw

- **01 home, 31c74cf70, 0 ms.** Play → With friends. Escape showed ABCDE. Join accepted it 0.6 s late. At tick 94 the host reached for his bedside phone while the guest saw him standing at the desk. Space skipped for one and jumped for the other (`home/004` films). After W and D both saw two standing by the chair, unarmed, 100 health, “Look around”. A 1 s absence kept the body. Guest returned as player 1.
- **01 overpass → 02 line, 81d43cce4, 2% loss.** `cross/` at 80 ms. Same closing line and skip. Only host could choose Interstate 35. Both reloaded into the rainy pickup scene. Earlier `change/` left the guest in the bedroom during the ending. Fixed the tool in cab273d7d by staging the group after all joins. In 02 they exited, walked and fired together, both pistols at 13. At 150 ms, placed at opposite doors, E 0.4 s apart seated both. Passenger fired to 10, exited and was placed ahead. The truck pushed him without damage. The crosshair landed on his own cap (`025`). A staged wipe restored both seats.
- **Four pages, 02 line.** `road/`, cab273d7d, 150 ms, 2% loss. Two standing in the bed. All agreed on seats 0–3, ammo 15/12/15/13, 100 health, “Get past the bridge”. Staged roadside damage and held E. Host saw Help, guest Getting up, others progress. All reported 78 health after rescue. Guest placed ahead of pickup moved 1.25 m without further damage. Wipe returned just the driver seated. `repeat/021` on 81d43cce4 confirmed checkpoint 498 had exactly that arrangement.
- **81d43cce4, 0/80/150 ms, 2% loss.** `doors/` all four exited and reboarded manually at each delay. At displayed tick 610 two pages counted two occupants and two counted three. Waiting two seconds before aiming let rear passengers finish boarding. All agreed on four riders, then 15/11/9/9 rounds while driving. `fight/` staged two by the blue sedan. Firing side by side they differed by one round at tick 374. Both saw fallen enemies, empty pistols then 15 each after reload. After 5.5 s offline the host saw “Aadin lost connection”. Guest 1 returned with health 78, 15 rounds and the same goal.
- **Cost excluding queues.** `home` took 42.7 s including rejoin. Summed process RSS rose from 4,895 MiB to 7,805 (+2,910), peak sampled 7,847. Four pages took 34–45 s to first capture and 61–79 s including 24–30 game seconds. Sampled peaks 8,560–14,064 MiB. Shared pages may count twice.

## Shared repairs

**3b561c4ed** fixed `tests/net/door.test.ts` at 150 ms. Client prediction alone left 0.296 m because the room walked a late batch before handling Use. Both now choose the offered door in `shared/boards.ts`. `predict.ts` replays Use and `sim/players.ts` starts the walk mid-batch. Only the room seats anyone. Eight boarding tests and the moving deck case passed without the 0.4 m exception.

**31c74cf70** fixed the second slow pickup correction in `tests/net/cars.test.ts`, red on d6d7700cc. Player 1 extrapolated to x 1.70 while the room stopped at 1.33. Releasing the shove at the moving flank reduced 0.43 to 0.12 m. **0.54 m remains** when movement resumes after loss. Crowd and car pushes share a field, so source is inferred. All four car tests and types passed. The isolated two-player 01 first-shot test passed on 81d43cce4 (`shot-full.log`, built city). No mission edits.

## Reuse before further development

Source review only. No `src/net` here. `server/room.ts` owns seats and input batches, `src/shared/codec.ts` sends deltas. In `src/client/core`, transport resumes tickets, net-playout buffers remote bodies, mirror and predict replay inputs.

- Try [geckos Snapshot Interpolation](https://github.com/geckosio/snapshot-interpolation) (BSD-3-Clause) first for remote players and vehicles. Measure its [JSON copy and ID matching](https://github.com/geckosio/snapshot-interpolation/blob/master/src/snapshot-interpolation.ts) before including soldiers. It cannot correct local shoves.
- [Colyseus](https://github.com/colyseus/colyseus) (MIT) merits a separate [Room](https://github.com/colyseus/colyseus/blob/master/packages/core/src/Room.ts) and [reconnect](https://docs.colyseus.io/room/reconnection) trial for seats, joins and retries. Pass binary updates through. Check identity across token renewal, reload, host loss and full seats.
- [Lance](https://github.com/lance-gg/lance) (Apache-2.0) [replays inputs and spreads corrections](https://github.com/lance-gg/lance/blob/master/src/syncStrategies/ExtrapolateStrategy.ts). Try one pickup if its world can handle zero to many inputs per tick. [NetplayJS](https://github.com/rameshvarun/netplayjs) (ISC) rewinds peer games, a poor first fit for partial server views of 1,500 soldiers.

Before trials commit [limits](../REUSE.md). Compare identical seeded lines, both corrections, moving decks, battles and reconnect across retry. Judge paired films blind, response within 100 ms, seats, events, CPU, memory and 40 KB/s per player. No retention decision yet.

**Next** repeat the late opening and bumper close-up with cutscene and camera owners. Full games, 03–16 and separate machines remain untested here.
