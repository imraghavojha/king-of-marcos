# Balance

**What this is worth.** Machines played this. They show what is broken, missing, too long or too hard for them. Whether it is fun they cannot say.

**Which game.** Commit e1cccb2a of `build`, the first players' build: the **new** walk for everybody, no patch applied but `tests/needs/person.patch`, which mends the lab's own person: without it he turns his eyes away from big moments. The table of this afternoon, commit b62c332c with the **old** walk, stands further down to compare. What both say is about the mission. What only one says is about the walk, or chance.

**The table in short.**
- All sixteen are written in acts.
- Whoever sees the marker gets to the end everywhere but in three places. **8 `bridge`**: the bus stood 10 m from where one can walk, the last of the four could not get aboard and went round the pond for ever. The patch is `tests/needs/bus.patch`. **2 `motel`**: the marker springs to and fro between two goals 90 m apart, up to ten times a second, on the line where one comes out from under the new bridge. A pair hung there for four minutes. The patch is `tests/needs/arrow-motel.patch`. **12 `fire`**: one of twelve stood at the marker for some seconds, went down again, and the big moment never began, with the new walk as with the old. It waits for somebody who *stays* in `scribes`, 12 s when he does not look at the first piece, and the marker stands 2.5 m inside its edge: whoever stops a metre short of it stands on the edge itself. An area that begins three metres earlier would end it.
- No big moment as `Act.big`: **11 and 16**.
- In 13 nobody sees the step `street`, with either walk, not even whoever plays along: from the wall a quarter of the lines to it arrive, the parapet hides the rest.
- *Stranger lost* is broken almost everywhere: whoever does not look at the marker does not find the way by light, voices and people alone. That stops nobody who has the marker. It says that the place itself does not lead.

**How to read the table.**
- *Everybody gets to the end*: the players of the lab, who play the game wrongly for three minutes (walk back, sit, shoot everything, run for the border, split up, go straight into a later act and so on, see `tools/lab/README.md`), then somebody who cannot be hurt tries to finish from exactly where that left off. The one who behaves is among them. The stranger, who does not see the marker, has a column of his own. Each mission was played alone, to the last game, with 900 s of computing for each game so that none is cut off.
- *Can it be missed*: seven people at the big moment. One plays along, the others look away, stop, run back, shoot at something else, go down, stay behind. Missed means that a named part of it was in their sight for less than half of its time.
- *Whose*: the mission's author, unless the rule points at what all missions share (steps over 33 ms, over 40 KB/s, soldiers, checkpoints). "Place" is a spot in the city or in the mission's own building. Whoever looks first may find that it is the other one.
- *A tell*: a sound, a line or a movement that announces the blow. *Control taken*: net, hook, dogs, stun. `docs/GAMEPLAY.md` allows one in 20 s and never while somebody else strikes.
- One seed for each player so far. "Yes" means that nobody failed in this many games, no more.

> **Still from before the mending of the lab's person: the last column and "moment missed" of missions 1, 5, 7 and 14.** They are being played again. Until then nobody need look for a fault there.

## The sixteen missions

2026-12-25 01:13 UTC, commit e1cccb2a, lab build 4d176ec6-557235a7, 333 games, each played to its end.

| Mission | Written in | Everybody of the lab gets to the end, from wherever they had got to | And without seeing the marker | Rules still broken, and whose | Big moment | Can it be missed? |
|---|---|---|---|---|---|---|
| 01-quiet-hours | acts, 6 | **yes**, 12 of 12 | 2 of 2 | moment missed 4x (author), stranger lost 3x (author) | yes: run | **yes**, by 5 of 7: goes down, plays along, runs back, shoots elsewhere, stays behind |
| 02-toll-road | acts, 7 | **not all**, 11 of 12. Not: pair 1 in "motel" | 1 of 2, still in "gate" after 25 minutes | cannot finish (author), moment missed (author), stranger lost (author) | yes: out | **yes**, by 1 of 7: stays behind |
| 03-dine-in | acts, 10 | **yes**, 12 of 12 | 2 of 2 | stranger lost (author) | yes: supper | no, 7 of 7 saw it |
| 04-new-year | acts, 5 | **yes**, 12 of 12 | 0 of 2, still in "Out", "The road" after 25 minutes | moment missed 7x (author), goal out of reach (author), stranger lost (author) | yes: The tower | **yes**, by 7 of 7: goes down, looks away, plays along, runs back, shoots elsewhere, stays behind, stops |
| 05-still-water | acts, 11 | **yes**, 12 of 12 | 0 of 2, still in "coats", "coats" after 25 minutes | soldiers stacked (engine, soldiers) | yes: hall | no, 7 of 7 saw it |
| 06-home-court | acts, 12 | **yes**, 12 of 12 | 0 of 2, still in "missing", "dark" after 25 minutes | stranger lost 5x (author), fixed wait (author) | yes: board | no, 7 of 7 saw it |
| 07-high-water | acts, 10 | **yes**, 12 of 12 | 0 of 2, still in "drum", "dam" after 25 minutes | moment missed (author), stranger lost (author) | yes: water | **yes**, by 1 of 7: goes down |
| 08-command-performance | acts, 13 | **not all**, 11 of 12. Not: pacifist 1 in "bridge" | 0 of 2, still in "herald", "death" after 25 minutes | cannot finish (author), soldier frozen (engine, soldiers) | yes: death, fall | no, 14 of 14 saw it |
| 09-top-down | acts, 13 | **yes**, 12 of 12 | 2 of 2 | moment missed 2x (author), stranger lost (author) | yes: lean | **yes**, by 2 of 7: goes down, runs back |
| 10-epiphany | acts, 14 | **yes**, 12 of 12 | 0 of 2, still in "court", "power" after 25 minutes | stranger lost 5x (author) | yes: star | no, 7 of 7 saw it |
| 11-last-mile | acts, 8 | **yes**, 12 of 12 | 0 of 2, still in "load", "load" after 25 minutes | fixed wait (author) | **none** | - |
| 12-quiet-floor | acts, 6 | **not all**, 11 of 12. Not: jumper 1 in "fire" | 2 of 2 | cannot finish (author), stranger lost 3x (author), soldiers stacked (engine, soldiers) | yes: fire | no, 7 of 7 saw it |
| 13-bus-loop | acts, 5 | **yes**, 12 of 12 | 2 of 2 | moment missed 2x (author), stranger lost 2x (author) | yes: tower | **yes**, by 7 of 7: goes down, looks away, plays along, runs back, shoots elsewhere, stays behind, stops |
| 14-office-hours | acts, 6 | **yes**, 12 of 12 | 1 of 2, still in "gun" after 25 minutes | moment missed 6x (author), stranger lost 2x (author) | yes: site | **yes**, by 5 of 7: goes down, plays along, runs back, shoots elsewhere, stays behind |
| 15-open-gym | acts, 9 | **yes**, 12 of 12 | 2 of 2 | moment missed (author), stranger lost (author), fixed wait (author) | yes: ride | **yes**, by 1 of 7: shoots elsewhere |
| 16-first-day | acts, 5 | **yes**, 12 of 12 | 2 of 2 | stranger lost 2x (author), soldiers stacked 2x (engine, soldiers), snapshot (engine, network) | **none** | - |

## Variety, control, warning, company

People who play it, nothing made easier, two seeds alone and one game each for two and four. Downs are for each player in ten minutes, alone · two · four.

| Mission | Groups with an idea | Control taken | Hits without a tell | Downs and waiting | To the end |
|---|---|---|---|---|---|
| 01-quiet-hours | not measured yet | | | | |
| 02-toll-road | not measured yet | | | | |
| 03-dine-in | not measured yet | | | | |
| 04-new-year | not measured yet | | | | |
| 05-still-water | not measured yet | | | | |
| 06-home-court | not measured yet | | | | |
| 07-high-water | not measured yet | | | | |
| 08-command-performance | not measured yet | | | | |
| 09-top-down | not measured yet | | | | |
| 10-epiphany | not measured yet | | | | |
| 11-last-mile | not measured yet | | | | |
| 12-quiet-floor | not measured yet | | | | |
| 13-bus-loop | not measured yet | | | | |
| 14-office-hours | not measured yet | | | | |
| 15-open-gym | not measured yet | | | | |
| 16-first-day | not measured yet | | | | |

## Every broken rule

| | Rule | Act | What | Where | Games | Whose |
|---|---|---|---|---|---|---|
| 01 | moment missed | run | "quiet" missed by whoever goes down, plays along, runs back, stays behind. plays along: "quiet" in sight for 17% of the 9.0 s, more than half is needed | 3588, -32, -366 | 4 | author |
| 01 | moment missed | run | "wing" missed by whoever plays along, runs back, shoots elsewhere. plays along: "wing" in sight for 38% of the 8.2 s, more than half is needed | 3585, -32, -356 | 3 | author |
| 01 | moment missed | run | "front" missed by whoever plays along, runs back. plays along: "front" in sight for 41% of the 6.2 s, more than half is needed | 3581, -31, -313 | 2 | author |
| 01 | moment missed | run | "corner" missed by whoever shoots elsewhere, stays behind. stays behind: "corner" in sight for 28% of the 7.0 s, more than half is needed | 3573, -31, -311 | 2 | author |
| 01 | stranger lost | run | 2 strangers got lost here. The first: 81 s without getting nearer, still 69 m to go. Followed voice "neighbour: Oh my God. Get inside. Get inside!". At the goal there is light "courtLamp", but it did not draw him | 3518, -32, -318 | 2 | author |
| 01 | stranger lost | drive | 81 s without getting nearer, still 158 m to go. Followed light "amber", light "highBeams". At the goal there is light "busFireA" and light "busFireB", but it did not draw him | 2942, -30, -412 | 1 | author |
| 01 | stranger lost | armed | 81 s without getting nearer, still 188 m to go. Followed light "back/light" 11x, light "loungeLamp" 6x, light "flockGlow" 4x. At the goal there is light "worklight" and light "amber", but it did not draw him | 3483, -32, -266 | 1 | author |
| 02 | cannot finish | motel | left at "batteries", nothing new for 4 minutes in "motel" | 2632, -32, -429 | 1 | author |
| 02 | moment missed | out | "falls" missed by whoever stays behind. stays behind: "falls" in sight for 29% of the 4.4 s, more than half is needed | 2627, -19, -430 | 1 | author |
| 02 | stranger lost | gate | 81 s without getting nearer, still 24 m to go. Followed light "gateFireA" 8x, light "washLight" 6x, light "fire" 6x. At the goal there is light "fire" and light "gateFireB", but it did not draw him | 2576, -31, -419 | 1 | author |
| 03 | stranger lost | among | 2 strangers got lost here. The first: 81 s without getting nearer, still 55 m to go. Followed light "camp" 5x, light "lanternfire", light "way2fire". At the goal there is light "neonPole", but it did not draw him | 2689, -32, -373 | 2 | author |
| 04 | moment missed | The tower | "tips" missed by whoever goes down, plays along, runs back, stays behind. plays along: "tips" in sight for 38% of the 5.3 s, more than half is needed | 1256, -35, -177 | 4 | author |
| 04 | moment missed | The tower | "midnight" missed by whoever goes down, looks away. looks away: "midnight" in sight for 14% of the 2.6 s, more than half is needed | 1262, -22, -179 | 2 | author |
| 04 | moment missed | The tower | "tunnel" missed by whoever runs back, shoots elsewhere. runs back: "tunnel" in sight for 27% of the 9.0 s, more than half is needed | 1296, -36, -178 | 2 | author |
| 04 | moment missed | The tower | "thousands" missed by whoever goes down. goes down: after the fall in "midnight", "thousands" in sight for 43% of the 5.0 s, more than half is needed | 1259, -36, -175 | 1 | author |
| 04 | moment missed | The tower | "rows" missed by whoever looks away. looks away: "rows" in sight for 32% of the 3.1 s, more than half is needed | 1262, -22, -179 | 1 | author |
| 04 | moment missed | The tower | "mast, second player" missed by whoever stays behind. stays behind, second player: "mast" in sight for 18% of the 4.2 s, more than half is needed | 1261, -22, -178 | 1 | author |
| 04 | moment missed | The tower | "mast" missed by whoever stops. stops: "mast" in sight for 22% of the 4.2 s, more than half is needed | 1262, -22, -179 | 1 | author |
| 04 | goal out of reach | Below | no way on foot to "Below", 51 m away | 1355, -36, -222 | 1 | author |
| 04 | stranger lost | Out | 243 s, most of them with enemies about, without getting nearer, still 94 m to go. Followed light "life/oddsLight" 3x. At the goal there is no light, nobody looks there and no voice comes from there | 1299, -36, -267 | 1 | author |
| 05 | soldiers stacked | house | two men in one place for 3 s | 684, -33, -452 | 1 | engine, soldiers |
| 06 | stranger lost | pens | 2 strangers got lost here. The first: 81 s without getting nearer, still 64 m to go. Followed light "shaft" 25x, light "fire" 21x, light "fireLight" 20x. At the goal there is light "shaft" and light "cell/NE-lamp", but it did not draw him | 544, -37, 84 | 2 | author |
| 06 | stranger lost | out | 2 strangers got lost here. The first: 81 s without getting nearer, still 85 m to go. Followed light "shaft" 9x, light "tunnelLight" 5x, light "courtTable" 2x. At the goal there is light "tunnelLight", but it did not draw him | 628, -36, 221 | 2 | author |
| 06 | stranger lost | missing | 2 strangers got lost here. The first: 243 s, most of them with enemies about, without getting nearer, still 77 m to go. Followed light "shaft" 30x, light "courtTable" 8x, light "boardGlow" 8x. At the goal there is light "lockerLight", but it did not draw him | 585, -36, 78 | 2 | author |
| 06 | stranger lost | doors | 81 s without getting nearer, still 172 m to go. Followed light "tunnelLight" 8x, voice "neighbour: It’s her coat. She’ll say she isn’t cold. She’s cold.", voice "mohit: There’s a tunnel from the pool. I had weights here Tuesdays.". At the goal there is light " | 684, -38, 277 | 1 | author |
| 06 | stranger lost | keys | 81 s without getting nearer, still 55 m to go. Followed light "fire" 23x, light "fireLight" 19x, light "shaft" 15x. At the goal there is light "shaft" and light "cell/NW-lamp", but it did not draw him | 543, -38, 68 | 1 | author |
| 06 | fixed wait | ready | takes 104 s for everybody, whatever they do | 578, 0, 78 | 12 | author |
| 07 | moment missed | water | "run" missed by whoever goes down. goes down: after the fall in "pin", "run" in sight for 46% of the 2.4 s, more than half is needed | 467, -44, 55 | 1 | author |
| 07 | stranger lost | dam | 2 strangers got lost here. The first: 81 s without getting nearer, still 134 m to go. Followed light "fireLight" 10x, light "bridgeLight" 7x, light "boatLight" 6x. At the goal there is light "basketFire" and light "wedgeLight", but it did not draw him | 441, -41, 162 | 2 | author |
| 08 | cannot finish | bridge | left at "queue", nothing new for 4 minutes in "bridge" | 143, -35, 275 | 1 | author |
| 08 | soldier frozen | swords | walks on the spot for 10 s | 144, -35, 250 | 1 | engine, soldiers |
| 09 | moment missed | lean | "hangs and falls" missed by whoever goes down. goes down: after the fall in "splits", "hangs and falls" in sight for 41% of the 18.7 s, more than half is needed | 137, -7, 62 | 1 | author |
| 09 | moment missed | lean | "slides" missed by whoever runs back. runs back: "slides" in sight for 45% of the 6.3 s, more than half is needed | 140, -9, 65 | 1 | author |
| 09 | stranger lost | door | 2 strangers got lost here. The first: 81 s without getting nearer, still 20 m to go. Followed light "ways/deskLampfire" 7x, light "ways/doorFoot" 4x, voice "driver: If anybody’s got this radio, I’m on the hill road. Bring my brother.". At the goal there is lig | 143, -4, 67 | 2 | author |
| 10 | stranger lost | houses | 2 strangers got lost here. The first: 81 s without getting nearer, still 114 m to go. Followed light "droppedLight" 8x, light "vigilLight" 5x, light "hersOut" 3x. At the goal there is light "bulbOut" and light "hersIn", but it did not draw him | -191, -28, 749 | 2 | author |
| 10 | stranger lost | wire | 2 strangers got lost here. The first: 81 s without getting nearer, still 39 m to go. Followed light "taperLight" 12x, light "bulbOut" 4x, light "droppedLight" 4x. At the goal there is light "taperLight" and light "herTorch", but it did not draw him | -170, -25, 696 | 2 | author |
| 10 | stranger lost | drag | 2 strangers got lost here. The first: 81 s without getting nearer, still 26 m to go. Followed light "bulbOut" 4x, light "droppedLight" 3x, light "engineLight" 2x. At the goal there is light "kingLampfire" and light "bulbIn", but it did not draw him | -149, -26, 668 | 2 | author |
| 10 | stranger lost | two | 81 s without getting nearer, still 35 m to go. Followed light "hersOut" 4x, light "bulbIn" 2x, light "bulbOut" 2x. At the goal there is light "candleIn", but it did not draw him | -188, -25, 686 | 1 | author |
| 10 | stranger lost | power | 81 s without getting nearer, still 17 m to go. Followed light "droppedLight" 5x, light "evening" 4x, light "smallLight" 3x. At the goal there is light "engineLight" and light "bulbOut", but it did not draw him | -182, -25, 681 | 1 | author |
| 11 | fixed wait | ride | takes 41 s for everybody, whatever they do | -1248, 0, 100 | 12 | author |
| 12 | cannot finish | fire | left at "candles", nothing new for 4 minutes in "fire" | -430, 13, 9 | 1 | author |
| 12 | stranger lost | quiet | 2 strangers got lost here. The first: 81 s without getting nearer, still 54 m to go. Followed light "deskcellarfire" 6x, light "under" 5x, voice "aadin: They’ve got candles and paper in there and they still say shh.". At the goal there is light "deskcellarfire | -411, -3, 13 | 2 | author |
| 12 | stranger lost | dark | 2 strangers got lost here. The first: 81 s without getting nearer, still 43 m to go. Followed light "deskcellarfire" 5x, light "novice" 2x, voice "mohit: No candles up here at all.". At the goal there is light "deskcellarfire" and light "step3fire", but it did | -395, -3, 24 | 2 | author |
| 12 | stranger lost | door | 2 strangers got lost here. The first: 81 s without getting nearer, still 87 m to go. Followed voice "aadin: Nobody say shh.", light "fire/deep", light "fire/high". At the goal there is light "cableLed", but it did not draw him | -406, -3, 0 | 2 | author |
| 12 | soldiers stacked | quiet | two men in one place for 3 s | -363, -5, 146 | 1 | engine, soldiers |
| 13 | moment missed | tower | "street" missed by whoever goes down, looks away, plays along, runs back, shoots elsewhere, stays behind, stops. plays along: "street" in sight for 0% of the 4.2 s, more than half is needed | -614, 25, -37 | 7 | author |
| 13 | moment missed | tower | "street, second player" missed by whoever stays behind. stays behind, second player: "street" in sight for 0% of the 4.2 s, more than half is needed | -609, 25, -43 | 1 | author |
| 13 | stranger lost | rain | 2 strangers got lost here. The first: 243 s, most of them with enemies about, without getting nearer, still 195 m to go. Nothing at all drew him. At the goal there is light "head" and light "hazard", but it did not draw him | -399, 0, -27 | 2 | author |
| 13 | stranger lost | tower | 2 strangers got lost here. The first: 81 s without getting nearer, still 82 m to go. Followed light "way" 14x, light "life/sign" 9x, light "floor2fire" 5x. At the goal there is no light, nobody looks there and no voice comes from there | -598, 13, -49 | 2 | author |
| 14 | moment missed | site | "out" missed by whoever goes down, plays along, runs back, shoots elsewhere, stays behind. plays along: "out" in sight for 22% of the 4.6 s, more than half is needed | -782, 24, 267 | 5 | author |
| 14 | moment missed | site | "round" missed by whoever goes down, plays along, runs back, shoots elsewhere, stays behind. plays along: "round" in sight for 20% of the 4.4 s, more than half is needed | -772, 22, 300 | 5 | author |
| 14 | moment missed | site | "street" missed by whoever goes down, plays along, runs back, stays behind. plays along: "street" in sight for 21% of the 4.0 s, more than half is needed | -670, 6, 313 | 4 | author |
| 14 | moment missed | site | "in" missed by whoever plays along, runs back. plays along: "in" in sight for 50% of the 5.6 s, more than half is needed | -651, -3, 264 | 2 | author |
| 14 | moment missed | site | "hook" missed by whoever runs back. runs back: "hook" in sight for 45% of the 13.0 s, more than half is needed | -790, 25, 267 | 1 | author |
| 14 | moment missed | site | "quiet" missed by whoever runs back. runs back: "quiet" in sight for 0% of the 6.0 s, more than half is needed | -740, -4, 320 | 1 | author |
| 14 | stranger lost | site | 2 strangers got lost here. The first: 81 s without getting nearer, still 33 m to go. Followed light "stairHigh" 83x, light "stairLow" 72x, light "wayLightstair" 13x. At the goal there is light "craneTip" and light "loadWork", but it did not draw him | -795, 16, 280 | 2 | author |
| 14 | stranger lost | store | 243 s, most of them with enemies about, without getting nearer, still 72 m to go. Followed light "burnt" 9x, light "fire" 6x, noise "explosion" 4x. At the goal there is light "wayLightstore" and light "storeIn", but it did not draw him | -672, 1, 215 | 1 | author |
| 15 | moment missed | ride | "saddles" missed by whoever shoots elsewhere. shoots elsewhere: "saddles" in sight for 19% of the 6.5 s, more than half is needed | -1109, 21, 61 | 1 | author |
| 15 | stranger lost | officers | 81 s without getting nearer, still 107 m to go. Followed light "watchLight" 26x, light "watch" 23x, light "hall/spill" 13x. At the goal there is light "hall/porch0fire" and light "hall/porch1fire", but it did not draw him | -1240, 17, 160 | 1 | author |
| 15 | fixed wait | ridge | takes 23 s for everybody, whatever they do | -1468, 0, -180 | 12 | author |
| 16 | stranger lost | hill | 2 strangers got lost here. The first: 81 s without getting nearer, still 122 m to go. Followed light "far/signal" 6x, light "fire", voice "mohit: Stop shooting. Stop! They’d stopped!". At the goal there is no light, nobody looks there and no voice comes from t | -45, -16, 79 | 2 | author |
| 16 | stranger lost | king | 2 strangers got lost here. The first: 81 s without getting nearer, still 32 m to go. Followed gaze "life/receipts/man" 9x, light "life/receipts/lampfire" 7x, light "wardLamp6fire" 7x. At the goal there is light "wardLamp3fire" and light "wardLamp6fire", but it | -1, 11, -13 | 2 | author |
| 16 | soldiers stacked | wall | two men in one place for 3 s | -260, -10, 39 | 1 | engine, soldiers |
| 16 | soldiers stacked | quad | two men in one place for 3 s | -320, -4, 4 | 1 | engine, soldiers |
| 16 | snapshot | hill | 40 KB/s for one player, 40 are allowed | -137, -9, 9 | 1 | engine, network |

## This afternoon, with the old walk

- All sixteen are written in acts. Nobody stands in the old chain any more.
- Whoever sees the marker gets to the end everywhere, with one exception: **a pair in 12 `fire`** (two of four seeds; whoever is alone gets through). It is no dead end, the way is open all the time. The big moment waits for somebody who *stays* in `scribes`: 7 s when a friend is missing, 12 s when he does not look at the first piece. The marker stands 2.5 m inside that area. The lab's player stopped one metre behind its edge, looked elsewhere, left after 8 s, and later only touched the edge, eleven times in five minutes, while his friend was in the town. A person who walks up to the marker starts it. One who looks in at the door does not, and nothing tells him to wait. An area that begins three metres earlier would end it.
- Two missions have no big moment built as `Act.big`: **11 and 16**. In 4 and 13 it is missed by nearly everybody, also by whoever plays along. In 13 it is one step, `street`, which came in today: nobody sees it.
- The rule broken most often, in thirteen missions, is *stranger lost*: somebody who does not look at the marker does not find the way by light, voices and people. That stops nobody who has the marker. It says that the place itself does not lead.



2026-12-24 23:03 UTC, commit b62c332c, lab build 0c89775d, 332 games, each played to its end.

| Mission | Written in | Everybody of the lab gets to the end, from wherever they had got to | And without seeing the marker | Rules still broken, and whose | Big moment | Can it be missed? |
|---|---|---|---|---|---|---|
| 01-quiet-hours | acts, 6 | **yes**, 12 of 12 | 1 of 2, still in "drive" after 25 minutes | moment missed (author), stranger lost 3x (author), soldiers stacked (engine, soldiers) | yes: run | **yes**, by 1 of 7: plays along |
| 02-toll-road | acts, 7 | **yes**, 12 of 12 | 2 of 2 | moment never began (author), stranger lost 2x (author) | yes: out | **yes**, by 1 of 7: stays behind |
| 03-dine-in | acts, 10 | **yes**, 12 of 12 | 2 of 2 | none | yes: supper | no, 7 of 7 saw it |
| 04-new-year | acts, 5 | **yes**, 12 of 12 | 1 of 2, still in "Out" after 25 minutes | moment missed 6x (author), goal out of reach (author), stranger lost 2x (author) | yes: The tower | **yes**, by 6 of 7: goes down, looks away, plays along, runs back, shoots elsewhere, stays behind |
| 05-still-water | acts, 11 | **yes**, 12 of 12 | 0 of 2, still in "coats" after 25 minutes, 1 given up after 600 s of computing | fixed wait (author) | yes: hall | no, 7 of 7 saw it |
| 06-home-court | acts, 12 | **yes**, 12 of 12 | 0 of 2, still in "roof", "zero" after 25 minutes | stranger lost 7x (author) | yes: board | no, 7 of 7 saw it |
| 07-high-water | acts, 10 | **yes**, 12 of 12 | 1 of 2, still in "horse" after 25 minutes | stranger lost 4x (author) | yes: water | no, 7 of 7 saw it |
| 08-command-performance | acts, 13 | **yes**, 12 of 12 | 1 of 2, still in "herald" after 25 minutes | stranger lost 2x (author) | yes: death, fall | no, 14 of 14 saw it |
| 09-top-down | acts, 13 | **yes**, 12 of 12 | 2 of 2 | moment missed 2x (author) | yes: lean | **yes**, by 2 of 7: runs back, stays behind |
| 10-epiphany | acts, 14 | **yes**, 12 of 12 | 2 of 2 | stranger lost 8x (author) | yes: star | no, 7 of 7 saw it |
| 11-last-mile | acts, 8 | **yes**, 12 of 12 | 2 of 2 | stranger lost 3x (author) | **none** | - |
| 12-quiet-floor | acts, 6 | **not all**, 11 of 12. Not: pair 1 in "fire" | 2 of 2 | cannot finish (author), moment missed (author), stranger lost 3x (author), soldiers stacked (engine, soldiers) | yes: fire | **yes**, by 1 of 7: goes down |
| 13-bus-loop | acts, 5 | **yes**, 12 of 12 | 1 of 2, still in "tower" after 25 minutes | moment missed 2x (author), stranger lost 2x (author) | yes: tower | **yes**, by 7 of 7: goes down, looks away, plays along, runs back, shoots elsewhere, stays behind, stops |
| 14-office-hours | acts, 6 | **yes**, 12 of 12 | 2 of 2 | moment missed (author), stranger lost 5x (author) | yes: site | **yes**, by 1 of 7: goes down |
| 15-open-gym | acts, 9 | **yes**, 12 of 12 | 2 of 2 | stranger lost 2x (author), fixed wait (author) | yes: ride | no, 7 of 7 saw it |
| 16-first-day | acts, 5 | **yes**, 12 of 12 | 2 of 2 | stranger lost 3x (author), soldiers stacked (engine, soldiers) | **none** | - |

### Variety, control, warning, company (as far as it was played)

People who play it, nothing made easier, two seeds alone and one game each for two and four. Downs are for each player in ten minutes, alone · two · four.

| Mission | Groups with an idea | Control taken | Hits without a tell | Downs and waiting | To the end |
|---|---|---|---|---|---|
| 09-top-down | 3.5 different in a game, 3.6 in 10 min, 0x the same within two | 0x, 0 of 0 less than 20 s after the last; struck meanwhile 0x | 0 of 27, 17 not known | 0.5 · 0.0 · 0.3; waiting 27% · 30% | 4 of 4 |
| 13-bus-loop | 9.5 different in a game, 11.8 in 10 min, 3x the same within two | 2x, 0 of 0 less than 20 s after the last; struck meanwhile 0x | 0 of 133, 24 not known | 3.6 · 0.5 · 0.5; waiting 19% · 17% | 3 of 4 |
| 14-office-hours | 6.0 different in a game, 10.5 in 10 min, 0x the same within two | 1x, 0 of 0 less than 20 s after the last; struck meanwhile 0x | 0 of 71, 26 not known | 0.0 · 1.7 · 1.8; waiting 21% · 18% | 4 of 4 |

