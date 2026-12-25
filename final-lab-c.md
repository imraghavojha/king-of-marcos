# The lab on the final build, missions 02, 09, 14, 16, 03

Commit fff68294 (cloud/next), clean checkout, pack cloud-inputs-1224-1715. `npm run lab -- <mission> --seeds 2`, one mission after the other, every game played. 5 of 5 missions. The games that only watch the big moment are not in here.

**02, `line`:** one game does not end, the same as on 4d65fd8e. Nothing blocks the way there. The marker (`lanes`, content/missions/02-toll-road/index.ts, unchanged) jumps to and fro when he stands on the line 122 m before the bridge, 326 times in a minute, and the lab's player changes between walking and going back to the car each time (tools/lab/players.ts:469). For a person the marker flickers there, but the way is open. **No reason to hold the build.**

| Mission | Finished of all | Still getting on at the end of the time | Not finished | Standstills and falls | A stranger without the marker gets lost |
|---|---|---|---|---|---|
| 02-toll-road | **23 of 25** | 1 (stranger 1) | 1 (wanderer 2) | 1 | 2 |
| 09-top-down | **25 of 25** | 0 | 0 | 0 | 2 |
| 14-office-hours | **23 of 25** | 2 (stranger 1, stranger 2) | 0 | 0 | 3 |
| 16-first-day | **25 of 25** | 0 | 0 | 0 | 3 |
| 03-dine-in | **25 of 25** | 0 | 0 | 0 | 2 |

Finished: to the end, or two acts further after the misbehaviour. Falls: under the ground, into a wall, out for too long, crash of a game. The lab does not count how often a player goes down in a fight.

### 02-toll-road

| What | Act | Place x, y, z | Who, seed | When | Said |
|---|---|---|---|---|---|
| cannot finish | `line` | 2659, -26, -514 | wanderer 2 | 17:28 | left at "line", nothing new for 4 minutes in "line" |
| stranger lost | `gate` | 2508, -31, -440 | stranger 1 | 23:30 | 81 s without getting nearer, still 62 m to go. Followed light "fire" 9x, light "gapFire" 9x, light "gateFireA" 8x. At the goal there is light "fire" and light "gateFireB", but it did not draw him |
| stranger lost | `ines` | 2432, -30, -413 | stranger 2 | 5:40 | 81 s without getting nearer, still 136 m to go. Followed gaze "held" 8x, light "dining" 7x, light "washLight" 7x. At the goal there is light "queueLamp3candle", but it did not draw him |

Still getting on when the time was over: stranger 1 (in `out` after 25 min)

### 09-top-down

| What | Act | Place x, y, z | Who, seed | When | Said |
|---|---|---|---|---|---|
| stranger lost | `door` | 135, -11, 59 | stranger 1 | 6:20 | 81 s without getting nearer, still 19 m to go. Followed light "rack" 29x, light "ways/deskLampfire" 6x, light "ways/doorFoot" 2x. At the goal there is light "rack", but it did not draw him |
| stranger lost | `saws` | 139, -25, 70 | stranger 1 | 21:05 | 81 s without getting nearer, still 32 m to go. Followed light "glow3/" 27x, light "wardLamp2fire" 11x, light "ways/surgeonLampfire" 9x. At the goal there is light "glow2/" and light "glow3/", but it did not draw him |

### 14-office-hours

| What | Act | Place x, y, z | Who, seed | When | Said |
|---|---|---|---|---|---|
| stranger lost | `gun` | -737, 6, 219 | stranger 2 | 19:15 | 243 s, most of them with enemies about, without getting nearer, still 165 m to go. Followed light "life/fish/lampfire" 4x, light "storeFire" 3x, voice "aadin: My ears. Whose idea was that?". At the goal there is light "gunFire" and light "hoistLight", but it did not draw him |
| stranger lost | `site` | -799, 3, 253 | stranger 1 | 16:15 | 81 s without getting nearer, still 73 m to go. Followed light "stairLow" 62x, light "stairHigh" 47x, light "wayLightstair" 27x. At the goal there is light "loadWork" and light "loadBlink", but it did not draw him |
| stranger lost | `site` | -806, 3, 279 | stranger 2 | 9:40 | 243 s, most of them with enemies about, without getting nearer, still 74 m to go. Followed light "stairLow" 36x, light "wayLightstair" 30x, light "stairHigh" 29x. At the goal there is light "loadWork" and light "loadBlink", but it did not draw him |

Still getting on when the time was over: stranger 1 (in `store` after 25 min), stranger 2 (in `learned` after 25 min)

### 16-first-day

| What | Act | Place x, y, z | Who, seed | When | Said |
|---|---|---|---|---|---|
| stranger lost | `class` | 11, 5, -22 | stranger 1 | 14:15 | 81 s without getting nearer, still 32 m to go. Followed light "hallway" 11x, gaze "life/phones/he" 2x, light "wardLamp6fire". At the goal there is gaze "life/phones/he" and light "window", but it did not draw him |
| stranger lost | `hill` | -214, -10, 16 | stranger 1 | 8:45 | 81 s without getting nearer, still 195 m to go. Followed gaze "friend/guard", voice "aadin: They’re not looking at us.". At the goal there is no light, nobody looks there and no voice comes from there |
| stranger lost | `hill` | -163, -17, -79 | stranger 2 | 8:50 | 81 s without getting nearer, still 221 m to go. Followed light "far/signal" 6x, light "life/lesson/lampfire" 4x, voice "aadin: They’re not looking at us.". At the goal there is no light, nobody looks there and no voice comes from there |

Other rules: soldiers stacked in `wall`: jumper 1

### 03-dine-in

| What | Act | Place x, y, z | Who, seed | When | Said |
|---|---|---|---|---|---|
| stranger lost | `among` | 2689, -32, -373 | stranger 1 | 2:15 | 81 s without getting nearer, still 55 m to go. Followed light "camp" 5x, light "cartLampfire", light "stove". At the goal there is light "neonPole", but it did not draw him |
| stranger lost | `among` | 2689, -32, -373 | stranger 2 | 2:10 | 81 s without getting nearer, still 55 m to go. Followed light "camp" 5x, light "lanternfire", light "way2fire". At the goal there is light "neonPole", but it did not draw him |
