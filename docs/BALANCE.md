# Balance

**What this is worth.** Machines played this. They show what is broken, missing, too long or too hard for them. Whether it is fun they cannot say.

**Which game.** Commit b62c332c of `build`, no patch applied. On that commit the lab walks the **old** way, because the new walk is switched on by `?gait=2` in the address only. The numbers for the new walk come from its own branch, the ones for the old walk on the same commit (e0ef4115) are in `acts-old-walk.jsonl` and at the top of `STATUS.md` of the branch `cloud/green-tests`.

**The table in short.**
- All sixteen are written in acts. Nobody stands in the old chain any more.
- Whoever sees the marker gets to the end everywhere, with one exception: **a pair in 12 `fire`** (two of four seeds; whoever is alone gets through). It is no dead end, the way is open all the time. The big moment waits for somebody who *stays* in `scribes`: 7 s when a friend is missing, 12 s when he does not look at the first piece. The marker stands 2.5 m inside that area. The lab's player stopped one metre behind its edge, looked elsewhere, left after 8 s, and later only touched the edge, eleven times in five minutes, while his friend was in the town. A person who walks up to the marker starts it. One who looks in at the door does not, and nothing tells him to wait. An area that begins three metres earlier would end it.
- Two missions have no big moment built as `Act.big`: **11 and 16**. In 4 and 13 it is missed by nearly everybody, also by whoever plays along. In 13 it is one step, `street`, which came in today: nobody sees it.
- The rule broken most often, in thirteen missions, is *stranger lost*: somebody who does not look at the marker does not find the way by light, voices and people. That stops nobody who has the marker. It says that the place itself does not lead.

**How to read the table.**
- *Everybody gets to the end*: the players of the lab, who play the game wrongly for three minutes (walk back, sit, shoot everything, run for the border, split up, go straight into a later act and so on, see `tools/lab/README.md`), then somebody who cannot be hurt tries to finish from exactly where that left off. The one who behaves is among them. The stranger, who does not see the marker, has a column of his own. Each mission was played alone, to the last game, with 900 s of computing for each game so that none is cut off.
- *Can it be missed*: seven people at the big moment. One plays along, the others look away, stop, run back, shoot at something else, go down, stay behind. Missed means that a named part of it was in their sight for less than half of its time.
- *Whose*: the mission's author, unless the rule points at what all missions share (steps over 33 ms, over 40 KB/s, soldiers, checkpoints). "Place" is a spot in the city or in the mission's own building. Whoever looks first may find that it is the other one.
- *A tell*: a sound, a line or a movement that announces the blow. *Control taken*: net, hook, dogs, stun. `docs/GAMEPLAY.md` allows one in 20 s and never while somebody else strikes.
- One seed for each player so far. "Yes" means that nobody failed in this many games, no more.

## The sixteen missions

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
| 09-top-down | 3.5 different in a game, 3.6 in 10 min, 0x the same within two | 0x, 0 of 0 less than 20 s after the last; struck meanwhile 0x | 0 of 27, 17 not known | 0.5 · 0.0 · 0.3; waiting 27% · 30% | 4 of 4 |
| 10-epiphany | not measured yet | | | | |
| 11-last-mile | not measured yet | | | | |
| 12-quiet-floor | not measured yet | | | | |
| 13-bus-loop | 9.5 different in a game, 11.8 in 10 min, 3x the same within two | 2x, 0 of 0 less than 20 s after the last; struck meanwhile 0x | 0 of 133, 24 not known | 3.6 · 0.5 · 0.5; waiting 19% · 17% | 3 of 4 |
| 14-office-hours | 6.0 different in a game, 10.5 in 10 min, 0x the same within two | 1x, 0 of 0 less than 20 s after the last; struck meanwhile 0x | 0 of 71, 26 not known | 0.0 · 1.7 · 1.8; waiting 21% · 18% | 4 of 4 |
| 15-open-gym | not measured yet | | | | |
| 16-first-day | not measured yet | | | | |

## Every broken rule

| | Rule | Act | What | Where | Games | Whose |
|---|---|---|---|---|---|---|
| 01 | moment missed | run | "front" missed by whoever plays along. plays along: "front" in sight for 46% of the 5.4 s, more than half is needed | 3581, -31, -312 | 1 | author |
| 01 | stranger lost | armed | 2 strangers got lost here. The first: 60 s without getting nearer, still 130 m to go. Followed light "back/light" 18x, light "flockGlow" 11x, light "lotGlow" 4x. At the goal there is light "loungeLamp", but it did not draw him | 3628, -33, -348 | 2 | author |
| 01 | stranger lost | run | 180 s, most of them with enemies about, without getting nearer, still 162 m to go. Followed light "life/pramGlow" 2x. At the goal there is light "courtLamp", but it did not draw him | 3448, -33, -256 | 1 | author |
| 01 | stranger lost | truck | 180 s, most of them with enemies about, without getting nearer, still 90 m to go. Followed light "amber" 3x, light "doorLamp" 2x, light "lotGlow" 2x. At the goal there is light "worklight" and light "amber", but it did not draw him | 3583, -26, -317 | 1 | author |
| 01 | soldiers stacked | truck | two men in one place for 3 s | 3581, -31, -326 | 1 | engine, soldiers |
| 02 | moment never began | out | nothing big began for whoever stays behind | 2684, -32, -440 | 1 | author |
| 02 | stranger lost | gate | 2 strangers got lost here. The first: 60 s without getting nearer, still 37 m to go. Followed light "oncrookBcandle" 9x, light "ondeskcandle" 9x, light "gapFire" 9x. At the goal there is light "fire" and light "gateFireB", but it did not draw him | 2584, -27, -434 | 2 | author |
| 02 | stranger lost | motel | 60 s without getting nearer, still 107 m to go. Followed light "pierFire" 4x, light "deckFire" 3x. At the goal there is light "foot", but it did not draw him | 2625, -20, -432 | 1 | author |
| 04 | moment missed | The tower | "tips" missed by whoever goes down, plays along, runs back, shoots elsewhere, stays behind. plays along: "tips" in sight for 48% of the 5.3 s, more than half is needed | 1260, -22, -176 | 5 | author |
| 04 | moment missed | The tower | "tunnel" missed by whoever runs back, shoots elsewhere, stays behind. runs back: "tunnel" in sight for 27% of the 9.0 s, more than half is needed | 1296, -36, -178 | 3 | author |
| 04 | moment missed | The tower | "midnight" missed by whoever goes down, looks away. goes down: after the fall in "midnight", "midnight" in sight for 3% of the 2.6 s, more than half is needed | 1264, -22, -177 | 2 | author |
| 04 | moment missed | The tower | "thousands" missed by whoever goes down. goes down: after the fall in "midnight", "thousands" in sight for 40% of the 5.0 s, more than half is needed | 1259, -36, -177 | 1 | author |
| 04 | moment missed | The tower | "rows" missed by whoever looks away. looks away: "rows" in sight for 32% of the 3.1 s, more than half is needed | 1263, -22, -178 | 1 | author |
| 04 | moment missed | The tower | "mast, second player" missed by whoever stays behind. stays behind, second player: "mast" in sight for 18% of the 4.2 s, more than half is needed | 1261, -22, -178 | 1 | author |
| 04 | goal out of reach | Below | no way on foot to "Below", 51 m away | 1355, -35, -222 | 1 | author |
| 04 | stranger lost | Below | 180 s, most of them with enemies about, without getting nearer, still 98 m to go. Followed light "way/glow" 6x, light "life/usherfire" 6x, gaze "way/guard" 4x. At the goal there is voice "guard: Straight on. Don’t run at them." and light "mouth", but it did no | 1419, -37, -177 | 1 | author |
| 04 | stranger lost | The road | 60 s without getting nearer, still 198 m to go. Followed voice "aadin: Who’d tell them to?", voice "mohit: No you won’t.". At the goal there is no light, nobody looks there and no voice comes from there | 1287, -36, -311 | 1 | author |
| 05 | fixed wait | reeds | takes 39 s for everybody, whatever they do | 633, 0, -185 | 12 | author |
| 06 | stranger lost | pens | 2 strangers got lost here. The first: 60 s without getting nearer, still 71 m to go. Followed light "fire" 24x, light "fireLight" 19x, light "shaft" 7x. At the goal there is light "shaft" and light "cell/SW-lamp", but it did not draw him | 537, -38, 98 | 2 | author |
| 06 | stranger lost | out | 2 strangers got lost here. The first: 60 s without getting nearer, still 70 m to go. Followed light "shaft" 39x, light "boardGlow" 9x, light "courtTable" 8x. At the goal there is light "tunnelLight", but it did not draw him | 588, -36, 81 | 2 | author |
| 06 | stranger lost | missing | 2 strangers got lost here. The first: 60 s without getting nearer, still 26 m to go. Followed light "shaft" 10x, light "lockerLight" 5x, light "candles" 4x. At the goal there is light "lockerLight", but it did not draw him | 599, -36, 141 | 2 | author |
| 06 | stranger lost | board | 2 strangers got lost here. The first: 60 s without getting nearer, still 227 m to go. Followed light "candles" 4x, light "tunnelLight". At the goal there is no light, nobody looks there and no voice comes from there | 711, -39, 254 | 2 | author |
| 06 | stranger lost | zero | 60 s without getting nearer, still 120 m to go. Followed light "clock" 15x, light "brandLight" 8x, light "ringShine" 4x. At the goal there is no light, nobody looks there and no voice comes from there | 699, -37, 33 | 1 | author |
| 06 | stranger lost | box | 60 s without getting nearer, still 44 m to go. Followed light "clock" 17x, light "brandLight" 6x, voice "dhruv: It just clicks. It’s not doing anything, it just clicks.". At the goal there is light "boxShine", but it did not draw him | 593, -36, 121 | 1 | author |
| 06 | stranger lost | keys | 60 s without getting nearer, still 75 m to go. Followed light "shaft" 12x, light "fire" 4x, light "dryingLight" 3x. At the goal there is light "keyShine", but it did not draw him | 544, -38, 76 | 1 | author |
| 07 | stranger lost | dam | 2 strangers got lost here. The first: 60 s without getting nearer, still 181 m to go. Followed light "torchLight" 18x, light "fireLight" 12x, light "boatLight" 7x. At the goal there is light "basketFire" and light "wedgeLight", but it did not draw him | 408, -43, 196 | 2 | author |
| 07 | stranger lost | drum | 2 strangers got lost here. The first: 60 s without getting nearer, still 130 m to go. Followed light "bridgeLight" 6x, light "fireLight" 5x, light "boatLight" 3x. At the goal there is light "wagonLight" and light "torchLight", but it did not draw him | 418, -43, 195 | 2 | author |
| 07 | stranger lost | lake | 2 strangers got lost here. The first: 60 s without getting nearer, still 96 m to go. Followed gaze "person:gardener" 3x, light "parkLightrice" 2x, light "boatLight" 2x. At the goal there is no light, nobody looks there and no voice comes from there | 412, -40, 159 | 2 | author |
| 07 | stranger lost | tide | 60 s without getting nearer, still 71 m to go. Followed light "parkLightrice" 5x, gaze "person:gardener" 4x, light "boatLight" 4x. At the goal there is light "anglerLampfire", but it did not draw him | 418, -41, 208 | 1 | author |
| 08 | stranger lost | herald | 60 s without getting nearer, still 52 m to go. Followed light "barfly/" 11x, light "footlight" 7x, light "tieLamp" 6x. At the goal there is light "footlight" and light "promptLampfire", but it did not draw him | 100, -35, 267 | 1 | author |
| 08 | stranger lost | battle | 180 s, most of them with enemies about, without getting nearer, still 34 m to go. Followed light "footlight" 4x, light "tieLamp" 3x, light "barfly/" 3x. At the goal there is light "footlight" and light "backdrop", but it did not draw him | 119, -37, 264 | 1 | author |
| 09 | moment missed | lean | "hangs and falls" missed by whoever runs back, stays behind. runs back: "hangs and falls" in sight for 20% of the 16.4 s, more than half is needed | 136, -7, 64 | 2 | author |
| 09 | moment missed | lean | "hangs and falls, second player" missed by whoever stays behind. stays behind, second player: "hangs and falls" in sight for 7% of the 90.0 s, more than half is needed | 138, -7, 62 | 1 | author |
| 10 | stranger lost | houses | 2 strangers got lost here. The first: 60 s without getting nearer, still 75 m to go. Followed light "droppedLight" 6x, light "ovenLight" 4x, light "bulbIn" 3x. At the goal there is light "bulbOut" and light "hersIn", but it did not draw him | -212, -25, 702 | 2 | author |
| 10 | stranger lost | two | 2 strangers got lost here. The first: 60 s without getting nearer, still 106 m to go. Followed light "bulbIn" 10x, light "droppedLight" 9x, light "drillLampfire" 5x. At the goal there is light "bulbIn" and light "bulbOut", but it did not draw him | -215, -25, 700 | 2 | author |
| 10 | stranger lost | wire | 2 strangers got lost here. The first: 60 s without getting nearer, still 28 m to go. Followed light "bulbIn" 11x, light "drillLampfire" 7x, voice "imani: They said it had a demon in it. It’s a rental.". At the goal there is light "taperLight" and light "herTor | -163, -26, 688 | 2 | author |
| 10 | stranger lost | drag | 2 strangers got lost here. The first: 60 s without getting nearer, still 29 m to go. Followed light "hersIn" 12x, light "bulbOut" 4x, light "droppedLight" 2x. At the goal there is light "bulbIn" and light "bulbOut", but it did not draw him | -143, -26, 665 | 2 | author |
| 10 | stranger lost | power | 2 strangers got lost here. The first: 60 s without getting nearer, still 52 m to go. Followed light "bulbOut" 11x, light "droppedLight" 8x, light "hersOut" 6x. At the goal there is light "bulbOut", but it did not draw him | -209, -25, 701 | 2 | author |
| 10 | stranger lost | list | 60 s without getting nearer, still 43 m to go. Followed light "bulbOut" 7x, light "droppedLight" 6x, light "hersIn" 4x. At the goal there is light "fuseLight" and light "bulbIn", but it did not draw him | -172, -25, 696 | 1 | author |
| 10 | stranger lost | court | 60 s without getting nearer, still 80 m to go. Followed light "vigilLight" 8x, light "ringLight" 3x, light "hole" 2x. At the goal there is light "ringLight" and light "hole", but it did not draw him | -204, -23, 659 | 1 | author |
| 10 | stranger lost | star | 60 s without getting nearer, still 56 m to go. Followed light "bulbOut" 6x, light "evening" 2x, light "droppedLight" 2x. At the goal there is light "bulbOut" and light "hersIn", but it did not draw him | -198, -25, 692 | 1 | author |
| 11 | stranger lost | load | 2 strangers got lost here. The first: 60 s without getting nearer, still 136 m to go. Followed light "life/shrineLight" 4x, voice "mohit: Holland Street needs this by dark.". At the goal there is no light, nobody looks there and no voice comes from there | -131, -29, 595 | 2 | author |
| 11 | stranger lost | chase | 2 strangers got lost here. The first: 60 s without getting nearer, still 95 m to go. Followed light "life/shrineLight" 3x, voice "aadin: They’ve been watching us drive.", voice "mohit: They have the truck!". At the goal there is no light, nobody looks there an | -116, -29, 761 | 2 | author |
| 11 | stranger lost | wagons | 2 strangers got lost here. The first: 60 s without getting nearer, still 88 m to go. Followed voice "ybarra: Holland Street. That cooler is mine.", voice "dhruv: They watch the street. Not the yards.". At the goal there is no light, nobody looks there and no v | -1046, 19, 46 | 2 | author |
| 12 | cannot finish | fire | left at "fire", nothing new for 4 minutes in "fire" | -405, 13, 54 | 1 | author |
| 12 | moment missed | fire | "slide" missed by whoever goes down. goes down: after the fall in "nods", "slide" in sight for 37% of the 7.0 s, more than half is needed | -398, 15, -2 | 1 | author |
| 12 | stranger lost | quiet | 2 strangers got lost here. The first: 60 s without getting nearer, still 100 m to go. Followed light "stepFire" 21x, light "under" 7x, light "guide0fire" 4x. At the goal there is no light, nobody looks there and no voice comes from there | -386, -3, 75 | 2 | author |
| 12 | stranger lost | dark | 2 strangers got lost here. The first: 60 s without getting nearer, still 37 m to go. Followed light "under" 6x, light "stepFire" 5x, light "deskinkfire" 4x. At the goal there is no light, nobody looks there and no voice comes from there | -374, 0, 48 | 2 | author |
| 12 | stranger lost | door | 2 strangers got lost here. The first: 60 s without getting nearer, still 47 m to go. Followed light "fire/rim21/real" 2x, light "fire/rim15/light" 2x, light "fire/rim22/real" 2x. At the goal there is no light, nobody looks there and no voice comes from there | -392, 22, 24 | 2 | author |
| 12 | soldiers stacked | fire | two men in one place for 3 s | -388, 0, 31 | 1 | engine, soldiers |
| 13 | moment missed | tower | "street" missed by whoever goes down, looks away, plays along, runs back, shoots elsewhere, stays behind, stops. plays along: "street" in sight for 0% of the 4.2 s, more than half is needed | -616, 25, -37 | 7 | author |
| 13 | moment missed | tower | "street, second player" missed by whoever stays behind. stays behind, second player: "street" in sight for 0% of the 4.2 s, more than half is needed | -609, 25, -43 | 1 | author |
| 13 | stranger lost | tower | 2 strangers got lost here. The first: 60 s without getting nearer, still 99 m to go. Followed light "garage" 10x, light "fieldFire" 8x, gaze "ballroom" 8x. At the goal there is no light, nobody looks there and no voice comes from there | -577, 14, -57 | 2 | author |
| 13 | stranger lost | rain | 180 s, most of them with enemies about, without getting nearer, still 304 m to go. Nothing at all drew him. At the goal there is light "head" and light "busStrip", but it did not draw him | -371, -6, 163 | 1 | author |
| 14 | moment missed | site | "hook" missed by whoever goes down. goes down: after the fall in "hook", "hook" in sight for 35% of the 5.9 s, more than half is needed | -797, 23, 267 | 1 | author |
| 14 | stranger lost | site | 2 strangers got lost here. The first: 180 s, most of them with enemies about, without getting nearer, still 98 m to go. Followed light "life/wait/glow", light "loadWork", voice "dhruv: Hear that? They’ve got the machine shop running. During break.". At the goa | -797, 3, 300 | 2 | author |
| 14 | stranger lost | learned | 2 strangers got lost here. The first: 60 s without getting nearer, still 169 m to go. Followed light "struck" 43x, light "storeOut" 15x, light "life/stamp/lamp" 6x. At the goal there is light "porchLamp" and light "porchOut", but it did not draw him | -718, 5, 218 | 2 | author |
| 14 | stranger lost | forge | 60 s without getting nearer, still 201 m to go. Followed light "roll" 23x, light "forge" 13x, light "forgeFire" 12x. At the goal there is light "forgeRoof" and light "chimney", but it did not draw him | -488, -3, 138 | 1 | author |
| 14 | stranger lost | store | 60 s without getting nearer, still 180 m to go. Followed light "fire" 9x, light "burnt" 9x, voice "student: I’ve been wanting to do that since Tuesday.". At the goal there is light "storeIn" and light "storeOut", but it did not draw him | -611, -8, 304 | 1 | author |
| 14 | stranger lost | gun | 180 s, most of them with enemies about, without getting nearer, still 241 m to go. Followed light "life/fish/lampfire" 5x, voice "aadin: My ears. Whose idea was that?". At the goal there is light "hoistLight", but it did not draw him | -891, 11, 245 | 1 | author |
| 15 | stranger lost | officers | 2 strangers got lost here. The first: 60 s without getting nearer, still 404 m to go. Followed light "life/lampLight" 4x, voice "mohit: Look at them run. All the same way. That’s where they live, isn’t it?", voice "dhruv: Blanco. Front door’s open. The rope’s  | -1479, 23, -124 | 2 | author |
| 15 | stranger lost | ready | 60 s without getting nearer, still 87 m to go. Followed light "lantern" 14x, light "fall" 12x, light "hornLamp" 8x. At the goal there is light "hornLamp", but it did not draw him | -1074, 22, 111 | 1 | author |
| 15 | fixed wait | ridge | takes 23 s for everybody, whatever they do | -1468, 0, -180 | 12 | author |
| 16 | stranger lost | hill | 2 strangers got lost here. The first: 60 s without getting nearer, still 273 m to go. Followed light "far/signal" 9x, light "life/lesson/lampfire" 4x, voice "aadin: They’re not looking at us.". At the goal there is no light, nobody looks there and no voice com | -274, -6, -52 | 2 | author |
| 16 | stranger lost | king | 2 strangers got lost here. The first: 60 s without getting nearer, still 15 m to go. Followed gaze "life/receipts/man" 9x, light "life/receipts/lampfire" 9x, light "wardLamp6fire" 6x. At the goal there is voice "king: You took your time. So did we." and light  | 5, 23, -13 | 2 | author |
| 16 | stranger lost | quad | 180 s, most of them with enemies about, without getting nearer, still 213 m to go. Followed voice "cook: Go! We’re right behind you!". At the goal there is no light, nobody looks there and no voice comes from there | -342, -5, 45 | 1 | author |
| 16 | soldiers stacked | wall | two men in one place for 3 s | -318, -7, 38 | 1 | engine, soldiers |
