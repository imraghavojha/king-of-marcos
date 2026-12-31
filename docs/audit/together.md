# Playing together

By the owner of playing together, who also repaired it: **developer tested, nothing here is independently approved.** One Mac, seed 1, [real pages](../../tools/play/TOGETHER.md) at Low 800 × 450, real WebSockets and Room, 80 ms and 2 % loss unless it says otherwise. No judgment on two separate machines, sound or loading time.

## Repaired

| What one saw | Cause | Now | Check that was red before |
|---|---|---|---|
| Whoever sat beside the driver and shot hit nobody: 3 of 19 aimed rounds at 80 km/h | He is drawn in the car as it was 200 ms ago and aims at the men of that moment. The room let his round start where the car is by now | It starts where he saw himself (`shotFrom()` in `src/sim/combat.ts`): 18 of 19, 19 of 19 at a standstill | `tests/net/deck.test.ts` |
| On the deck of the glass boat under way he stood 2.2 m off his place on his own screen. Whoever drove saw him up to 6.2 m behind it | Boat and man came from different moments. In a hole in the line the boat went on and he did not | His steps are taken on the boat, and he is drawn on it where it is drawn: less than 1 mm | the same |
| – | The playout evened out a stuck car in the very packet that the prediction stands on | It has its own copy | the same |
| Among many men he was pulled back again and again (mission 3: 28 times over 25 cm in 45 s) | His own machine knew only the men named in the newest packet, and none of them walked while it replayed his steps | It knows all of them, and they walk on (`march()` in `src/client/core/mirror.ts`): 5 times | `tests/net/men.test.ts` |
| Whoever came back while his friend sat, hung or crept had no body for as long as that lasted, 45 s in mission 3 | `comeBack()` took no friend with a `stunt` | Beside him after three seconds. Not seen on real pages since | `tests/net/away.test.ts` |
| A late guest saw nothing of the opening film, and stood in it | The film was an event, and events are not repeated | The snapshot says which film runs and since when. He joins it where the others are; if it is over, he stands beside them, free | `tests/net/mission-start.test.ts`, `tests/stage/film/film.test.ts` |
| Pushed by a car after a lost packet he shot 0.54 m ahead of it at 6 m/s | **Not** a field shared by crowd and car: there was no crowd in any tick. The push began in a hole of 250 ms, and his machine heard of it three ticks late, with six steps on their way. Nobody can know it earlier, so the 0.54 m remain | On his screen he goes there at 2.5 to 3.3 m/s | `tests/net/cars.test.ts` |

**Slipping round the end of a wall** (`stride()`): no correction. 0.000 m at wall ends, doorways of 0.8 and 1.2 m, along a wall and in the open, 24 walks each, 80 and 150 ms. A shift of 0.1 m made on purpose was reported as 0.100 m.

## What two pages saw, missions 3 to 14

Played by the lab's person, who knows the way, at the real keys (`--bots`). Staged: the guest away for six seconds, 999 damage to the guest, then to both. No page error in any of them. At the end of each order act, goal, health, stance, weapon and seat of both were compared: 37 of 40 pairs the same, three apart by one change that one page had already shown and the other not yet. Every return gave a body at once, except in mission 3. Builds: 3 and 4 on 6af39459a, 5, 6 and 8 on af96ad235, 7, 9 and 10 on af96ad235 with the repairs of 48fbff1f9 half made.

| Mission | Acts | Wipe | What did not agree, and what it was |
|---|---|---|---|
| 3 | among to supper | restored | no body after the return, repaired. Falling sign, ticks 6392 to 6542: each of them is fetched twice, 3 to 10 m, with a black blink (**3 7 11 15**) |
| 4 | Below, The bowl | none: in a battle the dead rise again on ground already reached, here 20 m away | – |
| 5 | lake, sky, house | restored | on deck and in the boat, repaired. Played before that repair |
| 6 | yard to missing | restored | 0.3 to 0.8 m among the men beside the gate |
| 7 | rain, bed | restored twice, the first without staging | – |
| 8 | battle, swords | restored | knocked over by a blow: 0.8 m |
| 9 | roof to down | restored | 0.3 to 1.8 m where he takes hold of the ladder: only the room starts that (**interactions**) |
| 10 | market to list | restored | 0.3 to 0.8 m, 17 times in the market |

Mission 11, `wagons` to `gold`, on 63a72da50, 126 s: both on the truck, the guest away and back into his seat, checkpoint saved while he was away, restored twice with both in it. During a hole in the line the truck is drawn up to 2.1 m from where it was.

Mission 12, `candles` to `fire`, on a4075c26f, 216 s: no page error, the guest away and back in `dark`, helped up in `fire`, both restored after the wipe and on to "Jump onto the sheet". The pages agreed at the end of every order. Right after the restore both were corrected once, 1.4 and 2.2 m, and for 20 ticks each saw the other 0.6 to 1.4 m off: cause not looked for.

Paused on 31 December, by order:

| Mission | Two pages |
|---|---|
| 13 | not played: it was still loading |
| 14 | **unfinished**, on a4075c26f: `site` and `forge`, helped up once, the guest away while he lay down and back beside his friend with 45 health. In `site` 0.5 to 1.3 m between the pages nine times, thrown 0.5 m once. The wipe was not reached |
| 15, 16 | not started |
| 3 (the return) and 5 (boarding the boat) | the repairs were not filmed |

Seen in the pictures, not mine: harsh white bands behind swimmers in mission 5 (`t05/005-1.jpg`, **1 5 9 13**); dark triangles through the bald head of a hostage in mission 6 (`t06/004-1.jpg`, **2 6 10 14**).

## Open

- **Mission 10, market.** Men step aside for him in the room, and his own machine lets them walk straight on; he brushes against somebody who has gone. The rules agree in every step (0 of 1776 differ). Ruled out: the crowd's lean in `sim/pressure.ts` never happens there.
- A jump on the moving boat leaves him behind, alone as well as together: at 14 m/s he comes down 9 m behind it, in the arena (**driving**). `carryDeck()` in `src/sim/water.ts` takes only who stands, and he jumps off without the speed of the boat.
- **Two friends who run into each other: written, not proved.** They ran through each other, 3 cm from middle to middle. Now `brush()` in `src/shared/movement.ts` leads them past, shoulder to shoulder (0.46 m), online only; both feel it, nobody stops. Measured once at 0, 80 and 150 ms: no way lost in the open, 0.35 of 6.6 m in a doorway, corrections up to 0.10 m. `tests/net/bump.test.ts` and all other tests have not run with it, except `net/cars`.
- **Hit by a car at full speed** (`tests/net/cars.test.ts`). The first correction is the blow itself, 2.8 to 7.4 m. The largest one after it, in seeds 5, 6 and 7: 0.4, 0.7 and 1.3 m at 80 ms, 1.0, 1.6 and 0.8 m at 150 ms. The test runs seed 5 and allows four below 1.3 m; at 150 ms seeds 6 and 7 are red. To be brought down, then the limit. A slow push: 0.25 m at 80 ms, 0.45 to 0.60 m at 150 ms. Measured on b3f19c600 with the unproved shoulders of two friends in it; not known whether 6 and 7 were red before.
- On a horse his machine knows the riders around him (`gone()` in `mirror.ts`, b93e9cb0e, by its owner): not looked at yet.
- Four pages were tried in mission 2 only. Not tested with four since.
- Getting into the boat was measured in the room (to its side, over the rail, then the seat) and not filmed.
- The test "three thousand in a press cost little" is red on this Mac while it is busy. Old and new code in turns, three times each: 9.5 to 10.5 ms against 10.0 to 11.9. It is the Mac.

## Reuse before further development

- Next trial: [geckos Snapshot Interpolation](https://github.com/geckosio/snapshot-interpolation) (BSD-3-Clause) for remote players and vehicles, by the rules in [REUSE.md](../REUSE.md), limits committed first. It cannot correct local shoves.
- [Colyseus](https://github.com/colyseus/colyseus) (MIT) for seats, joins and retries, [Lance](https://github.com/lance-gg/lance) (Apache-2.0) for replays: read, not tried. [NetplayJS](https://github.com/rameshvarun/netplayjs) (ISC) rewinds peer games, a poor fit for partial views of 1,500 soldiers.
