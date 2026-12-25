# Balance

**What this is worth.** Machines played this. They show what is broken, missing, too long or too hard for them. Whether it is fun they cannot say.

**Which game.** Commit 993f1e0f of `build`: the second players' build, the missions after the gameplay pass, the new walk for everybody, no patch applied. The table of the first players' build stands further down to compare.

**The table in short.**
- All sixteen are written in acts, and **every player of the lab gets to the end of every one: 192 of 192 games.** On the build before it was 189.
- No big moment as `Act.big` in **11**. In 16 there is one now, `breach`.
- Rules still broken: a wait nobody can shorten in 3 and in 5 (`sky`, 59 s), once no way on foot to the goal in 4 `Below` (the jumper, 51 m away), and soldiers who stand in one another in 6, 13 and 16. In 6 `board` that happens in all twelve games.
- **Nobody misses a big moment any more but whoever looks away on purpose**, in 6 `board` and 16 `breach`. On the build before, 4 and 13 were missed by all seven.
- The player who does not see the marker reaches the end of **6 of 16** missions. Where he gets lost, and what he followed, stands further down.

**How to read the table.**
- *Everybody gets to the end*: the players of the lab, who play the game wrongly for three minutes (walk back, sit, shoot everything, run for the border, split up, go straight into a later act and so on, see `tools/lab/README.md`), then somebody who cannot be hurt tries to finish from exactly where that left off. The one who behaves is among them. The stranger, who does not see the marker, has a column of his own. Each mission was played alone, to the last game, with 900 s of computing for each game so that none is cut off.
- *Can it be missed*: seven people at the big moment. One plays along, the others look away, stop, run back, shoot at something else, go down, stay behind. Missed means that a named part of it was in their sight for less than half of its time.
- *Whose*: the mission's author, unless the rule points at what all missions share (steps over 33 ms, over 40 KB/s, soldiers, checkpoints). "Place" is a spot in the city or in the mission's own building. Whoever looks first may find that it is the other one.
- *A tell*: a sound, a line or a movement that announces the blow. *Control taken*: net, hook, dogs, stun. `docs/GAMEPLAY.md` allows one in 20 s and never while somebody else strikes.
- *Hits without a tell*: what the measuring tool could not match with a raised arm or a warning. Bosses are counted as not known, because it does not see their arm. The 36 in mission 8 are pinpricks of 4 to 6 health in the crowd, 25 of them in the one game with four players.
- *To the end*: where a game is missing there, the tool had used up its computing time. Nobody was stuck.
- One seed for each player so far. "Yes" means that nobody failed in this many games, no more.

## The sixteen missions

2026-12-25 22:08 UTC, commit 993f1e0f, lab build 213dfbf6-ad8b9c61, 320 games, each played to its end.

| Mission | Written in | Everybody of the lab gets to the end, from wherever they had got to | And without seeing the marker | Rules still broken, and whose | Big moment | Can it be missed? |
|---|---|---|---|---|---|---|
| 01-quiet-hours | acts, 6 | **yes**, 12 of 12 | 0 of 1, still in "armed" after 25 minutes | stranger lost (author) | yes: run | no, 7 of 7 saw it |
| 02-toll-road | acts, 9 | **yes**, 12 of 12 | 0 of 1, still in "strip" after 25 minutes | none | yes: out | no, 7 of 7 saw it |
| 03-dine-in | acts, 10 | **yes**, 12 of 12 | 1 of 1 | stranger lost (author), fixed wait (author) | yes: supper | no, 7 of 7 saw it |
| 04-new-year | acts, 5 | **yes**, 12 of 12 | 1 of 1 | goal out of reach (author), stranger lost (author) | yes: The tower | no, 7 of 7 saw it |
| 05-still-water | acts, 11 | **yes**, 12 of 12 | 0 of 1, still in "coats" after 25 minutes | fixed wait (author) | yes: hall | no, 7 of 7 saw it |
| 06-home-court | acts, 12 | **yes**, 12 of 12 | 0 of 1, still in "ready" after 25 minutes | moment missed (author), stranger lost 4x (author), soldiers stacked 2x (engine, soldiers) | yes: board | **yes**, by 1 of 7: looks away |
| 07-high-water | acts, 10 | **yes**, 12 of 12 | 0 of 1, still in "drum" after 25 minutes | stranger lost 2x (author) | yes: water | no, 7 of 7 saw it |
| 08-command-performance | acts, 13 | **yes**, 12 of 12 | 0 of 1, still in "battle" after 25 minutes | none | yes: death, fall | no, 14 of 14 saw it |
| 09-top-down | acts, 13 | **yes**, 12 of 12 | 1 of 1 | stranger lost (author) | yes: lean | no, 7 of 7 saw it |
| 10-epiphany | acts, 14 | **yes**, 12 of 12 | 0 of 1, still in "star" after 25 minutes | stranger lost 6x (author) | yes: star | no, 7 of 7 saw it |
| 11-last-mile | acts, 8 | **yes**, 12 of 12 | 0 of 1, still in "load" after 25 minutes | none | **none** | - |
| 12-quiet-floor | acts, 6 | **yes**, 12 of 12 | 1 of 1 | stranger lost 3x (author) | yes: fire | no, 7 of 7 saw it |
| 13-bus-loop | acts, 5 | **yes**, 12 of 12 | 0 of 1, still in "out" after 25 minutes | stranger lost 2x (author), soldiers stacked (engine, soldiers) | yes: tower | no, 7 of 7 saw it |
| 14-office-hours | acts, 6 | **yes**, 12 of 12 | 0 of 1, still in "store" after 25 minutes | stranger lost (author) | yes: site | no, 7 of 7 saw it |
| 15-open-gym | acts, 9 | **yes**, 12 of 12 | 1 of 1 | stranger lost 3x (author) | yes: ride | no, 7 of 7 saw it |
| 16-first-day | acts, 6 | **yes**, 12 of 12 | 1 of 1 | moment missed (author), stranger lost (author), soldiers stacked 3x (engine, soldiers) | yes: breach | **yes**, by 1 of 7: looks away |

## Variety, control, warning, company

People who play it, nothing made easier, two seeds alone and one game each for two and four. Downs are for each player in ten minutes, alone · two · four.

| Mission | Groups with an idea | Control taken | Hits without a tell | Downs and waiting | To the end |
|---|---|---|---|---|---|
| 01-quiet-hours | 4.3 different in a game, 6.3 in 10 min, 2x the same within two | 3x, 0 of 0 less than 20 s after the last; struck meanwhile 0x | 0 of 84, 2 not known | 0.0 · 2.1 · 2.8; waiting 15% · 14% | 3 of 4; 4 players: the measuring time was up in "truck" |
| 02-toll-road | 6.3 different in a game, 9.1 in 10 min, 14x the same within two | 5x, 0 of 1 less than 20 s after the last; struck meanwhile 0x | 0 of 88, 25 not known | 1.3 · 1.9 · 0.0; waiting 15% · 12% | 3 of 4; 4 players: the measuring time was up in "out" |
| 03-dine-in | 3.3 different in a game, 3.4 in 10 min, 1x the same within two | 6x, 0 of 0 less than 20 s after the last; struck meanwhile 0x | 0 of 61, 13 not known | 0.0 · 0.4 · 0.5; waiting 21% · 20% | 4 of 4 |
| 04-new-year | 2.0 different in a game, 1.4 in 10 min, 0x the same within two | 20x, 0 of 12 less than 20 s after the last; struck meanwhile 0x | 7 of 371: cavalry 7, 99 not known | 2.1 · 0.8 · 0.4; waiting 12% · 12% | 4 of 4 |
| 05-still-water | 0.0 different in a game, 0.0 in 10 min, 0x the same within two | 12x, 0 of 5 less than 20 s after the last; struck meanwhile 0x | 5 of 32: crossbowman 4, lantern 1, 2 not known | 0.0 · 0.0 · 1.1; waiting 26% · 22% | 3 of 4; 2 players: the measuring time was up in "reeds" |
| 06-home-court | 4.0 different in a game, 4.4 in 10 min, 0x the same within two | 6x, 0 of 2 less than 20 s after the last; struck meanwhile 0x | 0 of 15, 3 not known | 0.5 · 0.0 · 0.0; waiting 16% · 21% | 4 of 4 |
| 07-high-water | 6.8 different in a game, 6.2 in 10 min, 9x the same within two | 0x, 0 of 0 less than 20 s after the last; struck meanwhile 0x | 2 of 83: manAtArms 2, 15 not known | 1.5 · 0.0 · 0.9; waiting 10% · 11% | 4 of 4 |
| 08-command-performance | 2.0 different in a game, 2.0 in 10 min, 0x the same within two | 19x, 5 of 11 less than 20 s after the last; struck meanwhile 0x | 36 of 126: levy 31, manAtArms 4, spearman 1, 40 not known | 1.1 · 1.7 · 1.4; waiting 20% · 18% | 3 of 4; 4 players: the measuring time was up in "herald" |
| 09-top-down | 3.5 different in a game, 4.1 in 10 min, 0x the same within two | 5x, 3 of 3 less than 20 s after the last; struck meanwhile 0x | 0 of 23, 19 not known | 0.0 · 1.5 · 0.5; waiting 21% · 26% | 2 of 4; 2 players: the measuring time was up in "lift" after 1 restarts; 4 players: the measuring time was up in "lift" |
| 10-epiphany | 0.0 different in a game, 0.0 in 10 min, 0x the same within two | 0x, 0 of 0 less than 20 s after the last; struck meanwhile 0x | 0 of 79, 71 not known | 3.9 · 1.7 · 1.0; waiting 17% · 20% | 4 of 4 |
| 11-last-mile | 5.0 different in a game, 5.7 in 10 min, 0x the same within two | 0x, 0 of 0 less than 20 s after the last; struck meanwhile 0x | 28 of 252: crossbowman 22, manAtArms 3, levy 1, 147 not known | 2.1 · 7.9 · 1.2; waiting 5% · 7% | 4 of 4 |
| 12-quiet-floor | 5.5 different in a game, 10.3 in 10 min, 0x the same within two | 5x, 0 of 1 less than 20 s after the last; struck meanwhile 0x | 0 of 63, 45 not known | 0.0 · 1.0 · 0.6; waiting 19% · 19% | 4 of 4 |
| 13-bus-loop | 7.5 different in a game, 9.9 in 10 min, 1x the same within two | 2x, 0 of 0 less than 20 s after the last; struck meanwhile 0x | 0 of 97, 16 not known | 1.9 · 1.7 · 1.7; waiting 14% · 13% | 3 of 4; 4 players: the measuring time was up in "out" |
| 14-office-hours | 9.3 different in a game, 14.3 in 10 min, 0x the same within two | 3x, 0 of 0 less than 20 s after the last; struck meanwhile 0x | 0 of 129, 44 not known | 1.5 · 1.4 · 1.0; waiting 16% · 17% | 3 of 4; 4 players: the measuring time was up in "learned" |
| 15-open-gym | 2.0 different in a game, 2.2 in 10 min, 0x the same within two | 2x, 0 of 0 less than 20 s after the last; struck meanwhile 0x | 1 of 85: knight 1, 26 not known | 1.1 · 1.2 · 2.3; waiting 15% · 13% | 4 of 4 |
| 16-first-day | 7.5 different in a game, 9.7 in 10 min, 4x the same within two | 3x, 0 of 1 less than 20 s after the last; struck meanwhile 0x | 1 of 105: levy 1, 15 not known | 0.9 · 0.8 · 1.6; waiting 16% · 17% | 4 of 4 |

## Every broken rule

| | Rule | Act | What | Where | Games | Whose |
|---|---|---|---|---|---|---|
| 01 | stranger lost | run | 243 s, most of them with enemies about, without getting nearer, still 185 m to go. Followed light "life/starLight". At the goal there is light "courtLamp" and gaze "person:runner", but it did not draw him | 3438, -33, -406 | 1 | author |
| 03 | stranger lost | among | 81 s without getting nearer, still 55 m to go. Followed light "camp" 5x, light "cartLampfire", light "stove". At the goal there is light "neonPole", but it did not draw him | 2689, -32, -373 | 1 | author |
| 03 | fixed wait | home | takes 77 s for everybody, whatever they do | 2339, 0, -327 | 12 | author |
| 04 | goal out of reach | Below | no way on foot to "Below", 51 m away | 1355, -36, -222 | 1 | author |
| 04 | stranger lost | The road | 81 s without getting nearer, still 380 m to go. Followed light "torchLight" 10x, light "way/glow" 4x, light "road/0/fire" 2x. At the goal there is no light, nobody looks there and no voice comes from there | 1221, -37, -76 | 1 | author |
| 05 | fixed wait | sky | takes 59 s for everybody, whatever they do | 651, 0, -379 | 12 | author |
| 06 | moment missed | board | "shuts" missed by whoever looks away. looks away: "shuts" in sight for 50% of the 5.2 s, more than half is needed | 585, -31, 86 | 1 | author |
| 06 | stranger lost | pens | 81 s without getting nearer, still 57 m to go. Followed light "fire" 30x, light "fireLight" 25x, light "shaft" 17x. At the goal there is light "shaft" and light "cell/SE-lamp", but it did not draw him | 554, -37, 102 | 1 | author |
| 06 | stranger lost | out | 81 s without getting nearer, still 81 m to go. Followed light "shaft" 38x, light "boardGlow" 9x, light "courtTable" 9x. At the goal there is light "tunnelLight", but it did not draw him | 607, -36, 72 | 1 | author |
| 06 | stranger lost | missing | 81 s without getting nearer, still 95 m to go. Followed light "tunnelLight" 8x, light "candles" 5x, light "lockerLight" 5x. At the goal there is light "lockerLight", but it did not draw him | 693, -37, 132 | 1 | author |
| 06 | stranger lost | ready | 81 s without getting nearer, still 24 m to go. Followed light "shaft" 42x, light "courtTable" 9x, light "boardGlow" 9x. At the goal there is voice "neighbour: Weights go in front of the south gate. Come on, push.", but it did not draw him | 587, -37, 28 | 1 | author |
| 06 | soldiers stacked | board | two men in one place for 3 s | 589, -36, 83 | 12 | engine, soldiers |
| 06 | soldiers stacked | missing | two men in one place for 3 s | 599, -36, 163 | 1 | engine, soldiers |
| 07 | stranger lost | bed | 81 s without getting nearer, still 171 m to go. Followed light "torchLight" 18x, light "fireLight" 8x, light "bridgeLight" 8x. At the goal there is light "basketFire" and light "wedgeLight", but it did not draw him | 427, -43, 193 | 1 | author |
| 07 | stranger lost | dam | 81 s without getting nearer, still 180 m to go. Followed light "fireLight" 9x, light "torchLight" 4x, light "basketFire" 3x. At the goal there is light "basketFire" and light "wedgeLight", but it did not draw him | 436, -44, 201 | 1 | author |
| 09 | stranger lost | door | 81 s without getting nearer, still 19 m to go. Followed light "rack" 29x, light "ways/deskLampfire" 6x, light "ways/doorFoot" 2x. At the goal there is light "rack", but it did not draw him | 135, -11, 59 | 1 | author |
| 10 | stranger lost | houses | 81 s without getting nearer, still 59 m to go. Followed light "bulbOut" 11x, light "droppedLight" 10x, light "evening" 6x. At the goal there is light "bulbOut" and light "hersIn", but it did not draw him | -199, -25, 695 | 1 | author |
| 10 | stranger lost | list | 81 s without getting nearer, still 59 m to go. Followed light "hersIn" 14x, light "evening" 3x, light "bulbOut" 2x. At the goal there is light "bulbIn", but it did not draw him | -213, -25, 702 | 1 | author |
| 10 | stranger lost | two | 81 s without getting nearer, still 37 m to go. Followed light "droppedLight" 5x, light "bulbOut" 3x, light "bootBlaze" 3x. At the goal there is light "candleIn", but it did not draw him | -190, -16, 659 | 1 | author |
| 10 | stranger lost | wire | 81 s without getting nearer, still 39 m to go. Followed light "bulbIn" 7x, light "drillLampfire" 5x, light "bulbOut" 4x. At the goal there is light "herTorch" and light "bulbOut", but it did not draw him | -171, -25, 695 | 1 | author |
| 10 | stranger lost | drag | 81 s without getting nearer, still 54 m to go. Followed light "bulbOut" 6x, light "evening" 5x, light "droppedLight" 5x. At the goal there is light "bulbIn" and light "bulbOut", but it did not draw him | -210, -16, 668 | 1 | author |
| 10 | stranger lost | power | 81 s without getting nearer, still 15 m to go. Followed light "bulbOut" 5x, light "hersOut" 4x, light "engineLight" 2x. At the goal there is light "engineLight" and light "bulbOut", but it did not draw him | -156, -26, 666 | 1 | author |
| 12 | stranger lost | quiet | 81 s without getting nearer, still 90 m to go. Followed light "stepFire" 9x, light "under" 8x, light "guide0fire" 5x. At the goal there is light "deskcellarfire" and light "step3fire", but it did not draw him | -408, -3, 68 | 1 | author |
| 12 | stranger lost | dark | 81 s without getting nearer, still 55 m to go. Followed light "novice" 5x, light "guide6fire" 4x, noise "explosion" 4x. At the goal there is light "deskcellarfire" and light "step3fire", but it did not draw him | -407, -3, 29 | 1 | author |
| 12 | stranger lost | door | 81 s without getting nearer, still 102 m to go. Followed voice "aadin: Nobody say shh.". At the goal there is no light, nobody looks there and no voice comes from there | -417, 9, 4 | 1 | author |
| 13 | stranger lost | rain | 243 s, most of them with enemies about, without getting nearer, still 273 m to go. Nothing at all drew him. At the goal there is light "head" and light "busStrip", but it did not draw him | -353, -2, 87 | 1 | author |
| 13 | stranger lost | tower | 243 s, most of them with enemies about, without getting nearer, still 207 m to go. Followed light "head" 9x, light "hazard" 8x, light "busStrip" 5x. At the goal there is no light, nobody looks there and no voice comes from there | -576, 6, -195 | 1 | author |
| 13 | soldiers stacked | rain | two men in one place for 3 s | -403, -3, -8 | 1 | engine, soldiers |
| 14 | stranger lost | site | 81 s without getting nearer, still 73 m to go. Followed light "stairLow" 62x, light "stairHigh" 47x, light "wayLightstair" 27x. At the goal there is light "loadWork" and light "loadBlink", but it did not draw him | -799, 3, 253 | 1 | author |
| 15 | stranger lost | stable | 81 s without getting nearer, still 230 m to go. Followed light "fall" 16x, light "saddlesLamp" 6x, voice "dhruv: Is that… does the gym smell like a farm?". At the goal there is no light, nobody looks there and no voice comes from there | -1272, 22, -7 | 1 | author |
| 15 | stranger lost | ready | 243 s, most of them with enemies about, without getting nearer, still 73 m to go. Followed light "dusk" 13x, light "alarmLight", voice "groom: Easy. Easy! They’ll go through the wall if you do that.". At the goal there is light "saddlesLamp", but it did not dr | -1195, 19, 73 | 1 | author |
| 15 | stranger lost | officers | 81 s without getting nearer, still 46 m to go. Followed light "watch" 21x, light "watchLight" 18x, light "hall/spill" 14x. At the goal there is light "hall/porch0fire" and light "hall/porch1fire", but it did not draw him | -1318, 22, 169 | 1 | author |
| 16 | moment missed | breach | "look" missed by whoever looks away. looks away: "look" in sight for 7% of the 9.0 s, more than half is needed | -311, -6, 45 | 1 | author |
| 16 | stranger lost | hill | 81 s without getting nearer, still 107 m to go. Followed light "far/signal" 7x, voice "aadin: They’re not looking at us.", light "fire". At the goal there is no light, nobody looks there and no voice comes from there | -135, -7, -5 | 1 | author |
| 16 | soldiers stacked | breach | two men in one place for 3 s | -266, -10, 43 | 5 | engine, soldiers |
| 16 | soldiers stacked | quad | two men in one place for 3 s | -190, -10, 24 | 2 | engine, soldiers |
| 16 | soldiers stacked | wall | two men in one place for 3 s | -318, -7, 40 | 2 | engine, soldiers |

## Ten changes, each with its number

What `reports/gameplay/orders.md` already asks for is not repeated here. No mission was touched.

**How it was measured.** The lab's person, who plays as people do, from the first to the last act: every mission alone and with two, three and four, on easy, regular and hard, and nobody is invincible, nothing is refilled. Downs are for each player in that act, restarts for each game.

**What these numbers cannot say.** Whether it is fun. The lab's person does not learn how somebody fights, tries no levers, does not explore, takes guns and boxes only when he needs them and they lie within about 32 m, never waits for a friend with a car, and steers a boat badly. So "never used" under *things to work* mostly means that nobody has to use them. An act nobody gets through (five restarts, or four minutes without news) is noted, and the next one begins with full guns. There are few games for each setting: a difference of a third is chance, one of four times is not.

1. **Mission 10, `court`: a blow every three and a half seconds.** 301 health lost a minute for each player; the next longer act, `swords` in 8, takes 94. 1.8 downs for each player in 44 s, alone 2.3 and 0.5 restarts, and 94 of 94 at one place, -180, 720. He does warn, his arm is up for 1.6 s, and people will learn that where the lab does not: so this is the upper end. *Change:* after a blow that lands nothing for six seconds (now 3.4), so that whoever gets up sees the next one coming.
2. **Mission 4, `The bowl`: made for four, and played alone.** Alone 3.3 downs and 0.7 restarts, with four 0.3 downs; 109 health a minute against 60. *Change:* alone, half as many who attack at the same time. How many stand around and shout may stay.
3. **Mission 13, `out`: the bus leaves without whoever is alone.** Alone 389 s, 2.2 downs; with four 73 s and 0.1. In the longest game he still hung on the edge of the garage when the empty bus rolled off, and then went 300 m on foot through everybody. *Change:* in `ride()` (`crowd.ts`) it starts after 40 s as soon as he is 16 m away, and height counts threefold. It should not start while somebody is still above it, and alone `carts` begins with four, not six.
4. **Mission 13, `tower`: the other way round.** Alone 0.0 downs, with four 3.0 and 0.7 restarts; 6 of 24 games did not get on by themselves. Much of that is no question of difficulty but two faults: the marker sends whoever is on the stair down again as long as the first player fights below (`tests/needs/stair.patch`), and the big moment sometimes does not begin (`wallside.patch`). With both mended three games that were not over after 24 minutes take 4 to 10, but still 17 downs with four on regular and on hard. That rest is men: the whole act has 201 m² of floor. *Change:* each player more brings one man more (`bridge.ts`, `most`), the second ladder and from three on a third wave. The ladder yes, the men and the third wave no.
5. **Mission 14, `gun` and `learned`: hard is another game.** Restarts in the whole mission: easy 0.0, regular 0.5, hard 2.8. Downs in `learned` 0.5 on easy and 2.5 on hard. The guns are at 20 % when it begins, and in the act itself nobody has a round for 19 % of the time somebody is near. On hard the director gives nothing away during a fight (`gifts` in `difficulty.ts`), and this mission lives on that. *Change:* one fixed box more at the start of `learned`, on the way and not only at the bend.
6. **Mission 6, all of it: nobody can lose.** 0.0 downs in 24 games, on hard as on easy, and 2.6 health lost a minute, the least of all missions (the middle one: 18.4). The guns are never below 68 % on average. *Change:* before anybody rewrites acts, look at the pressure: `board` allows four at a time and rests 30 to 45 s. Six and 15 to 25 s, and measure again.
7. **Mission 7, from `tide` to `drift`: nine minutes in which nothing can happen.** The four acts take 7.7 to 9.6 minutes of about fourteen, and in `lake`, `horse` and `drift` the intensity is below 0.1 for 98 % of the time. `drift` lasts 182 s whatever one does. GAMEPLAY allows one minute. *Change:* `horse` and `drift` one act of at most two minutes: whoever has both before that is through.
8. **Mission 8, `swords` and `herald`: two hard fights in the same corner.** 1.3 and 1.3 downs, 91 % of all restarts of the mission, and 62 of 63 and 77 of 82 at 144, 264. In the seven acts before nobody goes down at all. *Change:* the second of them somewhere else on the stage, and one bandage between them that lies in the light.
9. **Mission 11, `chase`: with friends it lasts one minute or thirteen, by luck.** Alone 81 s. With two to four between 71 and 720 s, 3 of 18 games over eight minutes. There is one marker for everybody, and it stays with whoever runs on foot: whoever has found a car sees it creep along in front of the runner, and drives at a walk. (Half of the long games that stood here until today were my driver's fault, who crawled behind the truck instead of jumping on it. He is mended and all of 11 was played again.) *Change:* there are as many seats beside the start as players, and nobody drives off without the others. Giving the marker to whoever is at a wheel is not enough, I tried it over all 18 games: the longest one falls from 807 to 408 s, the mean stays (217 and 219 s).
10. **Mission 2, from `batteries` to the end: hardly any ammunition for eight minutes.** `batteries` 25 %, `fare` 25 %, `gate` 16 %, `stall` 13 %, `out` 14 %, and in `stall` nobody has a round for 31 % of the time somebody is near. The ammunition and the bandage at 2726, -350 lie more than 40 m from every way anybody ever took. *Change:* put both at the gate.

**What the players who misbehave found**, one game for each of the twelve kinds in every mission. Each has a patch with a test in `tests/needs/`, none is applied:

- *One leaves, the other goes for the goal*: 7 of 16 missions stopped. Whoever dies comes back beside the friend who has run off, up to 1.3 km from the goal. With `run-off.patch` six of the seven acts are finished; the seventh, `run` in 11, was the lab's fault.
- *Shoots at everything*, mission 9: the whole game stood still for ever, a loop without an end (`sweeper.patch`). That one game is in the numbers as it went with the patch.
- *Walks back*, mission 9 with three: the last act waits for ever for whoever is still in the house, and tells nobody (`left-behind.patch`).
- *Never shoots*: 9 of 16 missions can be finished without a shot. Nobody has asked for more.

## Without the marker

The lab's stranger does not see the marker and follows what a person would: light, voices, noise, where people look. One game alone for each mission on 993f1e0f: **6 of 16 reach the end.** Lost means 81 s without getting nearer. What he went to instead stands beside it: often something draws him more than what is at the goal, and 5 times there is nothing there at all. Where he is still in an act without being lost, the lab only says that he did not get through, not why. He is a machine and people see the marker, so this is about how well a place explains itself, not about who gets through.

| mission | to the end | where he got lost |
|---|---|---|
| 01-quiet-hours | no, still in `armed` after 25 minutes | `run` (185 m to go, went to `life/starLight`) |
| 02-toll-road | no, still in `strip` after 25 minutes | - |
| 03-dine-in | yes, 13 minutes | `among` (55 m to go, went to `camp`) |
| 04-new-year | yes, 21 minutes | `The road` (380 m to go, went to `torchLight`, **nothing at the goal**) |
| 05-still-water | no, still in `coats` after 25 minutes | - |
| 06-home-court | no, still in `ready` after 25 minutes | `pens` (57 m to go, went to `fire`); `out` (81 m to go, went to `shaft`); `missing` (95 m to go, went to `tunnelLight`); `ready` (24 m to go, went to `shaft`) |
| 07-high-water | no, still in `drum` after 25 minutes | `bed` (171 m to go, went to `torchLight`); `dam` (180 m to go, went to `fireLight`) |
| 08-command-performance | no, still in `battle` after 25 minutes | - |
| 09-top-down | yes, 16 minutes | `door` (19 m to go, went to `rack`) |
| 10-epiphany | no, still in `star` after 25 minutes | `houses` (59 m to go, went to `bulbOut`); `list` (59 m to go, went to `hersIn`); `two` (37 m to go, went to `droppedLight`); `wire` (39 m to go, went to `bulbIn`); `drag` (54 m to go, went to `bulbOut`); `power` (15 m to go, went to `bulbOut`) |
| 11-last-mile | no, still in `load` after 25 minutes | - |
| 12-quiet-floor | yes, 23 minutes | `quiet` (90 m to go, went to `stepFire`); `dark` (55 m to go, went to `novice`); `door` (102 m to go, went to `aadin: Nobody say shh.`, **nothing at the goal**) |
| 13-bus-loop | no, still in `out` after 25 minutes | `rain` (273 m to go, nothing drew him); `tower` (207 m to go, went to `head`, **nothing at the goal**) |
| 14-office-hours | no, still in `store` after 25 minutes | `site` (73 m to go, went to `stairLow`) |
| 15-open-gym | yes, 22 minutes | `stable` (230 m to go, went to `fall`, **nothing at the goal**); `ready` (73 m to go, went to `dusk`); `officers` (46 m to go, went to `watch`) |
| 16-first-day | yes, 13 minutes | `hill` (107 m to go, went to `far/signal`, **nothing at the goal**) |

## The first players' build, e1cccb2a

What was found there and is mended by its authors in the second: the marker that sprang to and fro in 2 `motel`, whoever stood still in 12 `fire`, the towers of 4 and 13 that nobody saw whole. In missions 1, 5, 7 and 14 the last column is wrong: the lab's person of that build looked away while he hung from something. The table before that, with the old walk (b62c332c), is in this file at commit 6a6602a1 of `cloud/green-tests`.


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

<!-- Everything below is written by `tools/lab/balance.ts tell`. Everything above is by hand. -->

## The numbers

Build `213dfbf6-ad8b9c61`, 576 games, 119 hours of play, 2 seeds. 384 of them by people.

### All missions

People only. The length counts games that went from the first to the last act without help. Downs are for each player, restarts and lost time for each game. Calm is the share of the time with an intensity below 0.1, hard above 0.75. Ammunition is what is left at the end.

| mission | games | to the end | length, middle (10–90 %) | downs | restarts | lost to them | ammunition | calm | hard | every half minute |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 01-quiet-hours | 24 | 96 % | 12:39 (8:40–17:02) | 2.9 | 0.9 | 1:11 | 12 % | 34 % | 51 % | ▁▁▁▁▂▁▃▅▇█▇▆▆▇▆▆▆▆▆▆▇▆▅▆▇ |
| 02-toll-road | 24 | 100 % | 15:22 (12:14–19:42) | 1.0 | 0.3 | 0:23 | 18 % | 56 % | 23 % | ▃▆▅▅▄▅▄▃▂▂▂▂▂▂▂▃▂▃▃▃▃▃▃▃▂▃▄▄▃▂ |
| 03-dine-in | 24 | 100 % | 11:21 (9:56–13:22) | 0.4 | 0.2 | 0:11 | 10 % | 74 % | 13 % | ▁▁▁▁▁▁▁▁▂▄▆▄▃▃▃▂▂▂▁▁▂▂ |
| 04-new-year | 24 | 100 % | 13:08 (11:26–15:01) | 1.5 | 0.3 | 0:16 | 2 % | 46 % | 47 % | ▁▂▆██▇▆▇████▇▆▅▅▄▄▂▂▁▁▁▁▁▁ |
| 05-still-water | 24 | 100 % | 9:57 (8:34–10:56) | 0.3 | 0.0 | 0:00 | 92 % | 88 % | 4 % | ▁▁▁▁▁▁▁▂▂▁▁▁▁▁▁▁▁▁▂ |
| 06-home-court | 24 | 100 % | 9:54 (9:15–10:36) | 0.0 | 0.0 | 0:00 | 71 % | 77 % | 6 % | ▁▂▃▃▁▁▂▂▁▁▁▁▁▁▂▂▂▁▁ |
| 07-high-water | 24 | 100 % | 14:22 (12:30–18:32) | 0.8 | 0.2 | 0:15 | 23 % | 79 % | 11 % | ▁▄▄▃▃▄▅▃▂▂▂▂▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁ |
| 08-command-performance | 24 | 100 % | 10:33 (8:59–11:27) | 2.9 | 1.1 | 0:53 | 24 % | 56 % | 31 % | ▁▁▁▁▁▁▂▅▇▇▅▄▅▆▆▅▄▄▂▂▂ |
| 09-top-down | 24 | 100 % | 10:19 (9:36–11:46) | 0.4 | 0.1 | 0:07 | 85 % | 63 % | 16 % | ▁▆▆▅▁▁▂▅▄▄▄▄▂▁▁▁▁▁▁▁ |
| 10-epiphany | 24 | 96 % | 12:02 (10:49–13:25) | 2.9 | 0.8 | 0:15 | 84 % | 73 % | 13 % | ▁▁▁▁▄▆▆▄▂▁▁▁▁▁▁▁▂▂▁▁▁▂▂▂ |
| 11-last-mile | 24 | 83 % | 11:28 (8:51–13:27) | 2.4 | 0.8 | 0:50 | 21 % | 44 % | 27 % | ▁▃▃▃▄▅▄▃▃▃▄▄▄▄▅▅▅▅▅▃▃▂ |
| 12-quiet-floor | 24 | 96 % | 8:49 (7:49–9:48) | 1.1 | 0.4 | 0:24 | 21 % | 51 % | 28 % | ▁▂▄▆▆▅▃▂▁▁▁▂▃▄▄▅▆ |
| 13-bus-loop | 24 | 71 % | 9:52 (7:25–15:40) | 2.5 | 0.5 | 1:21 | 11 % | 39 % | 36 % | ▁▄▅▄▄▅▃▄▄▄▅▄▅▅▄▄▄▃▃ |
| 14-office-hours | 24 | 96 % | 10:36 (7:42–17:46) | 3.7 | 1.1 | 1:27 | 13 % | 28 % | 48 % | ▁▂▁▁▅▅▅▅▅▅▅▆▅▆▇▇▆▇▆▆▇ |
| 15-open-gym | 24 | 100 % | 8:37 (6:59–9:24) | 0.8 | 0.3 | 0:15 | 38 % | 54 % | 18 % | ▁▃▄▅▄▃▁▂▂▃▄▃▃▃▃▃▃ |
| 16-first-day | 24 | 100 % | 10:16 (8:44–12:00) | 1.5 | 0.4 | 0:21 | 10 % | 53 % | 28 % | ▁▁▁▅▄▅▅▅▆▄▄▅▅▅▄▃▂▂▂▂ |

### How hard, and for how many

Restarts for each game, and the share that got to the end by itself.

| mission | easy | regular | hard | one | two | three | four |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 01-quiet-hours | 0.1, 100 % | 0.6, 100 % | 2.0, 88 % | 1.0, 83 % | 1.2, 100 % | 0.5, 100 % | 1.0, 100 % |
| 02-toll-road | 0.0, 100 % | 0.0, 100 % | 1.0, 100 % | 0.0, 100 % | 0.8, 100 % | 0.3, 100 % | 0.2, 100 % |
| 03-dine-in | 0.0, 100 % | 0.1, 100 % | 0.4, 100 % | 0.2, 100 % | 0.3, 100 % | 0.2, 100 % | 0.0, 100 % |
| 04-new-year | 0.1, 100 % | 0.3, 100 % | 0.5, 100 % | 0.7, 100 % | 0.3, 100 % | 0.0, 100 % | 0.2, 100 % |
| 05-still-water | 0.0, 100 % | 0.0, 100 % | 0.0, 100 % | 0.0, 100 % | 0.0, 100 % | 0.0, 100 % | 0.0, 100 % |
| 06-home-court | 0.0, 100 % | 0.0, 100 % | 0.0, 100 % | 0.0, 100 % | 0.0, 100 % | 0.0, 100 % | 0.0, 100 % |
| 07-high-water | 0.1, 100 % | 0.3, 100 % | 0.3, 100 % | 0.3, 100 % | 0.3, 100 % | 0.2, 100 % | 0.0, 100 % |
| 08-command-performance | 0.8, 100 % | 1.0, 100 % | 1.6, 100 % | 1.3, 100 % | 1.8, 100 % | 1.0, 100 % | 0.3, 100 % |
| 09-top-down | 0.0, 100 % | 0.1, 100 % | 0.1, 100 % | 0.2, 100 % | 0.0, 100 % | 0.2, 100 % | 0.0, 100 % |
| 10-epiphany | 0.5, 100 % | 0.8, 100 % | 1.3, 88 % | 0.5, 100 % | 2.0, 83 % | 0.8, 100 % | 0.0, 100 % |
| 11-last-mile | 0.3, 63 % | 1.0, 88 % | 1.1, 100 % | 0.5, 100 % | 1.2, 67 % | 1.0, 83 % | 0.5, 83 % |
| 12-quiet-floor | 0.1, 100 % | 0.3, 100 % | 0.9, 88 % | 0.3, 100 % | 1.2, 100 % | 0.2, 100 % | 0.0, 83 % |
| 13-bus-loop | 0.5, 38 % | 0.4, 88 % | 0.6, 88 % | 0.2, 83 % | 0.5, 83 % | 0.7, 67 % | 0.7, 50 % |
| 14-office-hours | 0.0, 100 % | 0.5, 88 % | 2.8, 100 % | 0.5, 83 % | 1.3, 100 % | 1.2, 100 % | 1.3, 100 % |
| 15-open-gym | 0.1, 100 % | 0.3, 100 % | 0.5, 100 % | 0.7, 100 % | 0.2, 100 % | 0.3, 100 % | 0.0, 100 % |
| 16-first-day | 0.1, 100 % | 0.1, 100 % | 0.9, 100 % | 0.2, 100 % | 0.5, 100 % | 0.5, 100 % | 0.3, 100 % |

All missions together, for ten minutes of one player:

|  | games | downs | health lost | restarts for each game | to the end |
| --- | --- | --- | --- | --- | --- |
| easy | 128 | 0.7 | 152 | 0.2 | 94 % |
| regular | 128 | 1.3 | 205 | 0.4 | 98 % |
| hard | 128 | 2.0 | 265 | 0.9 | 97 % |
| 1 playing | 96 | 1.4 | 251 | 0.4 | 97 % |
| 2 playing | 96 | 1.3 | 220 | 0.7 | 96 % |
| 3 playing | 96 | 1.4 | 208 | 0.4 | 97 % |
| 4 playing | 96 | 1.3 | 191 | 0.3 | 95 % |

### The others

All missions together. Those who misbehave do so for three minutes, and then play like people.

| who | games | to the end | restarts | downs for each player | rules broken for each game |
| --- | --- | --- | --- | --- | --- |
| backtracker | 16 | 75 % | 0.1 | 1.6 | 0.3 |
| driver | 16 | 100 % | 0.1 | 1.7 | 0.1 |
| jumper | 16 | 88 % | 0.9 | 1.8 | 0.5 |
| pacifist | 16 | 56 % | 4.8 | 13.2 | 0.3 |
| pair | 16 | 56 % | 0.0 | 1.1 | 0.1 |
| person | 384 | 96 % | 0.5 | 1.6 | 0.2 |
| runner | 16 | 94 % | 1.4 | 3.5 | 0.3 |
| seeker | 16 | 94 % | 0.1 | 1.5 | 0.1 |
| sitter | 16 | 88 % | 0.1 | 0.8 | 0.3 |
| speedrunner | 16 | 94 % | 0.4 | 2.6 | 0.3 |
| trespasser | 16 | 81 % | 0.1 | 1.3 | 0.2 |
| vandal | 16 | 94 % | 1.6 | 4.0 | 0.1 |
| wanderer | 16 | 94 % | 0.6 | 2.8 | 0.2 |

### Which rule breaks how often

Share of all games of a mission in which it broke at least once. The rules are those of the lab, without the one about slow steps.

| mission | soldiers stacked | inside a wall | soldier frozen | goal out of reach | snapshot | stuck |
| --- | --- | --- | --- | --- | --- | --- |
| 01-quiet-hours | 14 % | 3 % | 6 % |  |  |  |
| 02-toll-road |  |  | 8 % | 3 % |  |  |
| 03-dine-in |  |  | 3 % |  |  |  |
| 04-new-year | 3 % |  | 6 % |  |  |  |
| 05-still-water | 6 % | 6 % |  | 14 % |  |  |
| 06-home-court | 92 % |  |  |  |  |  |
| 07-high-water | 11 % | 3 % |  |  |  |  |
| 08-command-performance | 3 % |  |  |  |  |  |
| 09-top-down |  | 6 % |  |  |  |  |
| 10-epiphany | 3 % |  |  |  |  |  |
| 11-last-mile | 6 % |  |  |  |  |  |
| 12-quiet-floor | 3 % |  |  |  |  |  |
| 13-bus-loop | 3 % | 6 % | 3 % |  |  | 6 % |
| 14-office-hours | 8 % |  |  |  |  | 3 % |
| 15-open-gym |  | 17 % |  |  |  |  |
| 16-first-day | 64 % |  | 3 % |  | 11 % |  |
| **all** | 13 % | 2 % | 2 % | 1 % | 1 % | 1 % |

### 01-quiet-hours

36 games, 24 by people. The act table is about people, everything else about everybody.

| act | games | time (10–90 %) | ends | downs | restarts | play lost | ammunition left | dry | intensity from begin to end, calm |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| home | 24 | 1:48 (1:16–2:13) | all pass | 0.0 | 0.0 | 0:00 | – | – | ▁▁▁▁▁▁▁▁▁▁ 100 % |
| run | 24 | 1:24 (1:16–1:27) | all pass | 0.3 | 0.2 | 0:11 | 100 % | 100 % | ▁▂▂▂▁▁▁▁▁▁ 83 % |
| armed | 24 | 3:11 (1:55–5:26) | all pass | 3.3 | 0.3 | 0:18 | 21 % | 38 % | ▂▆▇▇▇▇▇▇▆▆ 11 % |
| truck | 24 | 0:40 (0:00–1:50) | all pass | 0.7 | 0.1 | 0:06 | 22 % | 22 % | ▅▅▆▆▆▆▆▆▆▇ 20 % |
| drive | 24 | 4:46 (1:35–9:03) | 4 % late | 3.4 | 0.4 | 0:35 | 12 % | 40 % | ▇▆▆▆▅▆▄▆▆▆ 17 % |
| overpass | 24 | 0:07 (0:07–0:16) | all pass | 0.0 | 0.0 | 0:00 | 12 % | 69 % | ▅▅▄▄▄▅▄▄▄▄ 42 % |

**Ground.** `home`, `run`, `armed`, `truck`: 44,399 m², 50 % ever seen, 38 % in one game in twenty. `drive`: 56,106 m², 60 % ever seen, 35 % in one game in twenty. `overpass`: 1,293 m², 16 % ever seen, 9 % in one game in twenty. Every area is visited by somebody.

**Never used**, of 118 things: things to take: `phone at 3563, -377`, `brick at 3585, -372`, `brick at 3563, -403`, `heal at 3582, -371`, `ammo at 3583, -372`; things to work: `life/pot`, `life/ice`, `life/nurse`, `life/bulb`; cars: `jam3`; beats: `home/us`, `home/pat`, `home/warning`, `armed/saved`.

**In fewer than one game in ten:** things to take: `heal at 3535, -269`; things to work: `life/car`, `life/star`, `life/lamp`; cars: `left1`, `left3`, `jam1`, `jam2`; beats: `run/swords`.

**Rules:** soldier frozen in `drive` 6 % (walks on the spot for 10 s); soldiers stacked in `armed` 6 % (two men in one place for 3 s); soldiers stacked in `drive` 6 % (two men in one place for 3 s).

### 02-toll-road

36 games, 24 by people. The act table is about people, everything else about everybody.

| act | games | time (10–90 %) | ends | downs | restarts | play lost | ammunition left | dry | intensity from begin to end, calm |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| line | 24 | 0:19 (0:19–0:19) | all pass | 0.0 | 0.0 | 0:00 | 100 % | 0 % | ▁▁▁▁▁▁▁▂██ 65 % |
| strip | 24 | 2:07 (1:21–5:15) | all pass | 0.6 | 0.0 | 0:00 | 63 % | 0 % | ▄▇█▇▆▄▃▃▃▃ 32 % |
| ines | 24 | 2:11 (1:24–3:00) | all pass | 0.2 | 0.0 | 0:00 | 47 % | 1 % | ▂▁▂▃▃▄▃▄▄▂ 58 % |
| batteries | 24 | 2:13 (1:56–3:50) | all pass | 1.0 | 0.2 | 0:16 | 14 % | 7 % | ▁▂▂▂▂▃▄▄▅▄ 54 % |
| fare | 24 | 2:05 (1:35–2:18) | all pass | 0.0 | 0.0 | 0:00 | 14 % | 18 % | ▃▁▁▁▁▁▁▁▁▂ 93 % |
| gate | 24 | 1:24 (1:07–1:37) | all pass | 0.4 | 0.1 | 0:07 | 11 % | 22 % | ▂▁▁▂▄▅▅▆▆▅ 41 % |
| stall | 24 | 0:56 (0:33–1:06) | all pass | 0.1 | 0.0 | 0:00 | 7 % | 31 % | ▅▃▂▁▁▁▁▁▁▁ 73 % |
| out | 24 | 1:49 (1:29–2:38) | all pass | 0.3 | 0.0 | 0:00 | 10 % | 20 % | ▂▂▃▄▅▅▅▃▃▁ 46 % |
| motel | 24 | 0:56 (0:48–1:08) | all pass | 0.0 | 0.0 | 0:00 | 18 % | 25 % | ▁▁▁▁▁▁▁▁▁▁ 87 % |

**Ground.** `line`, `strip`, `ines`, `batteries`, `fare`, `gate`, `stall`: 65,555 m², 66 % ever seen, 44 % in one game in twenty. `out`: 24,415 m², 15 % ever seen, 11 % in one game in twenty. `motel`: 29,677 m², 25 % ever seen, 19 % in one game in twenty. Every area is visited by somebody.

**Never used**, of 137 things: things to take: `brick at 2631, -484`, `brick at 2390, -352`, `brick at 2512, -417`, `ammo at 2726, -350`, `heal at 2728, -347`, `brick at 2462, -346`, `repair at 2394, -372`; things to work: `bar`, `life/stocking`, `life/kettle`, `life/receipt`, `life/drill`, `life/window`, `horn/stuck`, `stall/push`, `trap/front`, `trap/back`, `pumps`; beats: `pumps`, `line/answer`, `strip/list`, `out/late`.

**In fewer than one game in ten:** things to take: `propane at 2630, -483`, `heal at 2579, -447`, `ammo at 2576, -424`, `ammo at 2658, -410`; things to work: `life/wash`, `life/wedding`, `life/towels`, `cart/pull`; beats: `line/march`, `line/march2`.

**Rules:** soldier frozen in `batteries` 6 % (walks on the spot for 10 s).

### 03-dine-in

36 games, 24 by people. The act table is about people, everything else about everybody.

| act | games | time (10–90 %) | ends | downs | restarts | play lost | ammunition left | dry | intensity from begin to end, calm |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| among | 24 | 1:35 (1:09–1:37) | all pass | 0.0 | 0.0 | 0:00 | 100 % | – | ▁▁▁▁▁▁▁▁▁▁ 100 % |
| kitchen | 24 | 1:32 (1:20–1:38) | all pass | 0.0 | 0.0 | 0:00 | 100 % | – | ▁▁▁▁▁▁▁▁▁▁ 100 % |
| supper | 24 | 1:25 (1:20–1:54) | all pass | 0.0 | 0.0 | 0:00 | 100 % | 0 % | ▁▁▁▁▁▁▁▁▂▃ 90 % |
| house | 24 | 0:57 (0:24–1:15) | all pass | 0.1 | 0.0 | 0:00 | 79 % | 0 % | ▁▂▆▇▇▇███▇ 17 % |
| keys | 24 | 0:39 (0:30–0:56) | all pass | 0.0 | 0.0 | 0:00 | 79 % | 0 % | ▆▃▁▁▁▁▁▁▁▁ 79 % |
| lane | 24 | 1:44 (1:21–3:16) | all pass | 0.4 | 0.1 | 0:10 | 19 % | 3 % | ▄▆▅▃▃▃▂▂▂▂ 47 % |
| ride | 24 | 1:06 (1:04–1:12) | all pass | 0.0 | 0.0 | 0:00 | 16 % | 13 % | ▁▁▁▃▅▂▂▁▃▆ 55 % |
| wash | 24 | 0:30 (0:27–0:32) | all pass | 0.0 | 0.0 | 0:00 | 16 % | – | ▄▂▁▁▁▁▁▁▁▁ 83 % |
| hide | 24 | 0:34 (0:24–0:50) | all pass | 0.1 | 0.0 | 0:01 | 18 % | 74 % | ▁▁▁▁▁▁▁▁▁▁ 92 % |
| home | 24 | 1:17 (0:51–1:17) | all pass | 0.1 | 0.0 | 0:00 | 10 % | 38 % | ▁▁▁▁▂▃▃▃▃▂ 73 % |

**Ground.** `among`: 18,031 m², 69 % ever seen, 48 % in one game in twenty. `kitchen`, `supper`, `house`, `keys`, `lane`: 18,184 m², 69 % ever seen, 49 % in one game in twenty. `ride`, `hide`, `home`: 35,011 m², 54 % ever seen, 36 % in one game in twenty. `wash`: 15,202 m², 39 % ever seen, 25 % in one game in twenty. Every area is visited by somebody.

**Never used**, of 98 things: things to take: `brick at 2676, -327`; things to work: `take/window`, `take/cold`, `take/wall`, `take/his`, `give/window`, `give/cold`, `give/wall`, `give/his`, `warm/1`, `stir`, `catch`, `catch2`, `sole`, `cutCords`, `secondBowl`, `cart`, `lantern`; cars: `van`; beats: `among/sole`, `among/riders`, `among/more`, `supper/wrap`, `supper/refused2`, `told`, `house/wrong`, `house/pots`, `lane/paid`, `lane/shoveBoy`, `lane/believed`.

**In fewer than one game in ten:** things to take: `ammo at 2666, -325`; things to work: `warm/3`, `book`, `holdShield`, `holdLight`, `push`; cars: `wagon`; beats: `among/thanks`, `among/hums`, `home/quiet`.

**Rules:** none in one game in twenty.

### 04-new-year

36 games, 24 by people. The act table is about people, everything else about everybody.

| act | games | time (10–90 %) | ends | downs | restarts | play lost | ammunition left | dry | intensity from begin to end, calm |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Below | 24 | 1:04 (0:36–1:25) | all pass | 0.0 | 0.0 | 0:00 | – | 100 % | ▁▁▁▁▁▁▁▁▁▂ 94 % |
| The bowl | 24 | 6:55 (5:33–8:35) | all pass | 2.4 | 0.3 | 0:16 | 0 % | 91 % | ██▇▆█▇████ 6 % |
| The tower | 24 | 1:00 (1:00–1:02) | all pass | 0.0 | 0.0 | 0:00 | 0 % | 85 % | ▇▅▄▂▁▁▁▁▁▁ 70 % |
| Out | 24 | 0:23 (0:22–0:32) | all pass | 0.0 | 0.0 | 0:00 | 1 % | 79 % | ▁▁▁▁▁▂▂▂▃▃ 75 % |
| The road | 24 | 3:47 (3:31–4:02) | all pass | 0.0 | 0.0 | 0:00 | 2 % | – | ▁▁▁▁▁▁▁▁▁▁ 98 % |

**Ground.** `Below`: 51,076 m², 19 % ever seen, 11 % in one game in twenty. `The bowl`: 76,338 m², 25 % ever seen, 14 % in one game in twenty. `The tower`, `Out`: 47,317 m², 14 % ever seen, 7 % in one game in twenty. `The road`: 75,281 m², 18 % ever seen, 10 % in one game in twenty. Nobody goes to `aroundWest` (5,419 m² at 1185, -195).

**Never used**, of 61 things: things to work: `farBack`, `grilleA`, `grilleB`, `grilleS`, `breaker`, `mastWinch`, `gift0`, `gift1`, `gift2`, `gift3`, `laneA0`, `laneB0`, `laneA1`, `laneB1`, `love`, `mood0`, `mood1`, `mood2`, `mood3`, `mood4`, `mood5`, `mood6`, `life/step`, `life/blot`, `life/end`, `life/fall`, `life/wall`, `life/scraps`, `life/girth`, `life/lamp`, `road/who`, `road/torches`, `road/heat0`, `road/heat1`, `road/heat2`, `road/heat3`, `road/heat4`, `road/heat5`, `road/heat6`.

**In fewer than one game in ten:** things to work: `farBars`, `wire`, `valveA`, `valveB`, `life/string`, `life/bet`, `road/lift`; cars: `truck`, `cart`.

**Rules:** soldier frozen in `The bowl` 6 % (walks on the spot for 10 s).

### 05-still-water

36 games, 24 by people. The act table is about people, everything else about everybody.

| act | games | time (10–90 %) | ends | downs | restarts | play lost | ammunition left | dry | intensity from begin to end, calm |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| shore | 24 | 0:11 (0:11–0:12) | all pass | 0.0 | 0.0 | 0:00 | 100 % | – | ▁▁▁▁▁▁▁▁▁▁ 100 % |
| coats | 24 | 1:48 (1:22–2:42) | all pass | 0.0 | 0.0 | 0:00 | 100 % | 0 % | ▁▁▁▁▁▁▁▁▁▁ 99 % |
| hall | 24 | 0:52 (0:50–0:56) | all pass | 0.0 | 0.0 | 0:00 | 100 % | 0 % | ▁▁▁▁▁▁▁▁▁▁ 98 % |
| lake | 24 | 0:54 (0:41–1:38) | all pass | 0.0 | 0.0 | 0:00 | 95 % | 0 % | ▁▁▁▂▃▃▃▄▄▃ 47 % |
| sky | 24 | 0:32 (0:29–1:04) | all pass | 0.1 | 0.0 | 0:00 | 94 % | 0 % | ▄▃▂▁▁▁▁▁▁▁ 80 % |
| house | 24 | 1:22 (1:10–2:28) | all pass | 0.0 | 0.0 | 0:00 | 93 % | 0 % | ▁▁▁▁▁▁▁▁▁▁ 97 % |
| reeds | 24 | 1:08 (1:01–1:19) | all pass | 0.0 | 0.0 | 0:00 | 93 % | 0 % | ▁▁▁▁▁▁▁▂▂▂ 87 % |
| far | 24 | 0:21 (0:21–0:24) | all pass | 0.0 | 0.0 | 0:00 | 93 % | 0 % | ▁▁▁▁▁▁▁▁▁▁ 89 % |
| ride | 24 | 1:45 (1:39–1:54) | all pass | 0.5 | 0.0 | 0:00 | 92 % | 0 % | ▁▁▁▁▁▁▁▃▃▂ 90 % |
| call | 24 | 0:16 (0:04–0:54) | all pass | 0.1 | 0.0 | 0:00 | 92 % | 0 % | ▂▂▂▂▂▂▂▂▂▂ 93 % |
| lamp | 24 | 0:00 (0:00–0:09) | all pass | 0.0 | 0.0 | 0:00 | 92 % | 0 % | ▂▂▂▂▂▂▂▂▂▂ 62 % |

**Ground.** `shore`: 16,207 m², 34 % ever seen, 17 % in one game in twenty. `coats`, `hall`, `lake`: 66,921 m², 23 % ever seen, 9 % in one game in twenty. `sky`: 66,737 m², 23 % ever seen, 9 % in one game in twenty. `house`: 70,343 m², 24 % ever seen, 9 % in one game in twenty. `reeds`: 4,074 m², 33 % ever seen, 14 % in one game in twenty. `far`: 11,702 m², 22 % ever seen, 15 % in one game in twenty. `ride`, `call`, `lamp`: 11,804 m², 22 % ever seen, 15 % in one game in twenty. Every area is visited by somebody.

**Never used**, of 47 things: things to take: `crossbow at 897, -511`, `bottle at 889, -503`, `bottle at 889, -502`, `ammo at 853, -554`; things to work: `bandstand`, `door`, `boards`, `knock`, `pull0`, `pull1`, `pull2`, `follower`, `taken`, `flap`, `ferry`, `others`, `lever`, `swimmer`, `shutter`, `crumbs`, `flock`, `cowl`, `line`, `cup`, `coat`, `skiff`, `ring`; guns: `crossbow`.

**In fewer than one game in ten:** things to take: `heal at 838, -543`; things to work: `hood`, `string0`, `string1`, `string2`.

**Rules:** goal out of reach in `ride` 14 % (no way on foot to "ride", 52 m away); inside a wall in `house` 6 % (the body is inside something solid for a second); soldiers stacked in `hall` 6 % (two men in one place for 3 s).

### 06-home-court

36 games, 24 by people. The act table is about people, everything else about everybody.

| act | games | time (10–90 %) | ends | downs | restarts | play lost | ammunition left | dry | intensity from begin to end, calm |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| yard | 24 | 1:12 (0:36–1:24) | all pass | 0.0 | 0.0 | 0:00 | 89 % | 0 % | ▁▁▁▃▂▂▂▂▂▁ 67 % |
| doors | 24 | 0:20 (0:08–0:30) | all pass | 0.0 | 0.0 | 0:00 | 86 % | 0 % | ▁▁▁▁▁▁▁▂▂▂ 75 % |
| keys | 24 | 0:17 (0:03–0:28) | all pass | 0.0 | 0.0 | 0:00 | 82 % | 0 % | ▂▂▃▃▄▄▄▄▄▄ 33 % |
| pens | 24 | 0:35 (0:23–0:49) | all pass | 0.0 | 0.0 | 0:00 | 82 % | 0 % | ▄▄▃▃▂▂▁▁▂▂ 56 % |
| out | 24 | 1:04 (0:58–1:12) | all pass | 0.0 | 0.0 | 0:00 | 75 % | 0 % | ▁▁▁▁▁▁▁▂▂▂ 77 % |
| missing | 24 | 0:52 (0:43–1:11) | all pass | 0.0 | 0.0 | 0:00 | 70 % | 0 % | ▂▁▁▃▃▃▃▂▁▁ 64 % |
| ready | 24 | 1:03 (0:56–1:11) | all pass | 0.0 | 0.0 | 0:00 | 73 % | 0 % | ▁▁▁▁▁▁▁▁▁▁ 99 % |
| board | 24 | 1:25 (1:18–1:34) | all pass | 0.0 | 0.0 | 0:00 | 82 % | 0 % | ▁▁▁▁▁▁▁▁▁▁ 90 % |
| dark | 24 | 1:20 (1:20–1:20) | all pass | 0.0 | 0.0 | 0:00 | 74 % | 0 % | ▁▁▁▁▁▃▃▄▄▄ 73 % |
| zero | 24 | 0:23 (0:18–0:28) | all pass | 0.0 | 0.0 | 0:00 | 69 % | 0 % | ▃▂▂▂▂▂▂▂▂▂ 68 % |
| roof | 24 | 0:40 (0:33–0:45) | all pass | 0.0 | 0.0 | 0:00 | 69 % | 0 % | ▂▂▂▁▁▁▁▁▁▁ 82 % |
| star | 24 | 0:43 (0:29–1:02) | all pass | 0.0 | 0.0 | 0:00 | 71 % | 0 % | ▁▁▁▁▁▁▁▁▁▁ 96 % |

**Ground.** `yard`, `doors`: 24,281 m², 34 % ever seen, 18 % in one game in twenty. `keys`, `pens`, `out`, `missing`, `ready`, `board`, `dark`, `zero`, `roof`, `star`: 29,088 m², 44 % ever seen, 29 % in one game in twenty. Every area is visited by somebody.

**Never used**, of 73 things: things to work: `keys`, `horn2`, `wave`, `balls`, `hatch`, `rope`, `breaker`, `buzzer`, `register`, `belt`, `coat`, `ringBox`, `ball`, `leash`, `horn`, `bread`, `throw`, `leaf`; beats: `dark/rows`.

**In fewer than one game in ten:** things to work: `phones`.

**Rules:** soldiers stacked in `board` 92 % (two men in one place for 3 s); soldiers stacked in `roof` 6 % (two men in one place for 3 s).

### 07-high-water

36 games, 24 by people. The act table is about people, everything else about everybody.

| act | games | time (10–90 %) | ends | downs | restarts | play lost | ammunition left | dry | intensity from begin to end, calm |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| rain | 24 | 0:19 (0:14–0:25) | all pass | 0.0 | 0.0 | 0:00 | 97 % | 0 % | ▁▁▁▁▁▁▁▁▁▁ 96 % |
| bed | 24 | 0:54 (0:28–2:06) | all pass | 0.2 | 0.0 | 0:03 | 67 % | 1 % | ▁▃▃▄▄▄▄▄▄▃ 38 % |
| dam | 24 | 1:26 (0:56–4:13) | all pass | 0.7 | 0.1 | 0:08 | 54 % | 15 % | ▄▃▃▃▃▂▂▂▂▂ 59 % |
| drum | 24 | 0:50 (0:25–1:29) | all pass | 0.3 | 0.0 | 0:05 | 40 % | 6 % | ▃▄▅▆▇▆▆▅▄▃ 30 % |
| water | 24 | 1:13 (1:05–1:35) | all pass | 0.1 | 0.0 | 0:00 | 36 % | 4 % | ▃▃▄▃▁▄▆▄▁▁ 54 % |
| tide | 24 | 1:36 (1:29–1:41) | all pass | 0.0 | 0.0 | 0:00 | 37 % | 0 % | ▁▁▁▁▁▁▁▁▁▁ 97 % |
| lake | 24 | 1:28 (1:18–5:00) | all pass | 0.0 | 0.0 | 0:00 | 23 % | 5 % | ▁▁▁▁▁▁▁▁▁▁ 97 % |
| horse | 24 | 2:41 (0:00–2:52) | all pass | 0.3 | 0.0 | 0:00 | 23 % | – | ▁▁▁▁▁▁▁▁▁▁ 97 % |
| drift | 24 | 3:02 (3:02–3:03) | all pass | 0.0 | 0.0 | 0:00 | 23 % | 0 % | ▁▁▁▁▁▁▁▁▁▁ 100 % |
| after | 24 | 0:19 (0:19–0:19) | all pass | 0.0 | 0.0 | 0:00 | 23 % | 0 % | ▁▁▁▁▁▁▁▁▁▁ 100 % |

**Ground.** `rain`: 6,577 m², 64 % ever seen, 53 % in one game in twenty. `bed`, `dam`, `drum`, `water`: 27,552 m², 75 % ever seen, 60 % in one game in twenty. `tide`, `lake`, `horse`, `drift`: 37,769 m², 62 % ever seen, 47 % in one game in twenty. `after`: 27,402 m², 75 % ever seen, 60 % in one game in twenty. Every area is visited by somebody.

**Never used**, of 92 things: things to take: `bottle at 450, 50`, `bottle at 480, 47`; things to work: `dam`, `save/bus`, `life/rope`, `life/candles`, `life/boat`, `life/cup`; cars: `truck`; beats: `rain/ranger2`; guns: `crossbow`.

**In fewer than one game in ten:** things to take: `crossbow at 397, 104`, `heal at 482, 219`; things to work: `lake/push`, `raft/plank1`, `life/shield`, `life/wedges`; beats: `rain/ranger`, `dam/tow`.

**Rules:** soldiers stacked in `tide` 6 % (two men in one place for 3 s).

### 08-command-performance

36 games, 24 by people. The act table is about people, everything else about everybody.

| act | games | time (10–90 %) | ends | downs | restarts | play lost | ammunition left | dry | intensity from begin to end, calm |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| queue | 24 | 0:12 (0:11–0:14) | all pass | 0.0 | 0.0 | 0:00 | 95 % | 0 % | ▁▁▁▁▁▁▁▁▁▁ 97 % |
| wardrobe | 24 | 0:16 (0:15–0:31) | all pass | 0.0 | 0.0 | 0:00 | 94 % | 0 % | ▁▁▁▁▁▁▁▁▁▁ 74 % |
| call | 24 | 0:27 (0:08–0:40) | all pass | 0.0 | 0.0 | 0:00 | 96 % | – | ▁▁▁▁▁▁▁▁▁▁ 99 % |
| play | 24 | 0:12 (0:03–0:21) | all pass | 0.0 | 0.0 | 0:00 | 96 % | – | ▁▁▁▁▁▁▁▁▁▁ 95 % |
| storm | 24 | 0:52 (0:42–1:06) | all pass | 0.0 | 0.0 | 0:00 | 97 % | 0 % | ▁▁▁▁▁▁▁▁▁▁ 95 % |
| wood | 24 | 0:57 (0:57–1:06) | all pass | 0.0 | 0.0 | 0:00 | 97 % | 0 % | ▁▁▁▁▁▁▁▁▁▁ 96 % |
| battle | 24 | 1:04 (0:53–1:10) | all pass | 0.2 | 0.0 | 0:00 | 81 % | 0 % | ▁▁▁▂▅▅▆▅▅▅ 49 % |
| swords | 24 | 1:13 (0:50–2:08) | all pass | 2.6 | 0.6 | 0:25 | 51 % | 0 % | ▆█████████ 4 % |
| death | 24 | 0:49 (0:46–0:58) | all pass | 0.1 | 0.0 | 0:00 | 60 % | – | ▆▃▁▁▁▁▁▁▁▁ 81 % |
| herald | 24 | 1:59 (1:29–3:23) | all pass | 3.4 | 0.4 | 0:19 | 24 % | 2 % | ▃▆▇▇▇▇▆▆▆▆ 11 % |
| fall | 24 | 0:53 (0:49–0:56) | all pass | 0.0 | 0.0 | 0:00 | 28 % | 0 % | ▅▂▁▁▁▁▁▁▁▁ 79 % |
| bridge | 24 | 0:32 (0:28–1:04) | all pass | 0.3 | 0.1 | 0:08 | 24 % | 2 % | ▁▁▁▁▂▄▄▃▃▂ 68 % |
| page | 24 | 0:14 (0:14–0:14) | all pass | 0.0 | 0.0 | 0:00 | 24 % | – | ▂▁▁▁▁▁▁▁▁▁ 91 % |

**Ground.** `queue`, `wardrobe`, `call`, `play`, `storm`, `wood`, `battle`, `swords`, `death`, `herald`, `fall`, `bridge`, `page`: 13,668 m², 48 % ever seen, 30 % in one game in twenty. Every area is visited by somebody.

**Never used**, of 73 things: things to take: `ammo at 138, 194`, `bottle at 152, 289`; things to work: `fly/0`, `fly/1`, `fly/2`, `tie/1`, `board`, `sever`, `spot`, `weight`, `mark`, `mark2`, `worn/king`, `worn/sergeant`, `worn/tree`, `thrown`; cars: `second`; beats: `bridge/spare`.

**In fewer than one game in ten:** things to take: `heal at 154, 257`; things to work: `coat/king`, `buy`, `net`; beats: `herald/bus`.

**Rules:** none in one game in twenty.

### 09-top-down

36 games, 24 by people. The act table is about people, everything else about everybody.

| act | games | time (10–90 %) | ends | downs | restarts | play lost | ammunition left | dry | intensity from begin to end, calm |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| roof | 24 | 1:12 (0:59–1:44) | all pass | 0.0 | 0.0 | 0:00 | 95 % | 0 % | ▁▁▁▂▃▄▆▇▇▇ 50 % |
| knocking | 24 | 0:15 (0:12–0:28) | all pass | 0.0 | 0.0 | 0:00 | 94 % | 0 % | ▆▆▆▇▇▇████ 7 % |
| door | 24 | 0:29 (0:20–0:49) | all pass | 0.0 | 0.0 | 0:00 | 94 % | 0 % | ▇▅▃▃▃▃▄▄▃▃ 39 % |
| down | 24 | 1:00 (0:55–1:08) | all pass | 0.0 | 0.0 | 0:00 | 93 % | 0 % | ▂▂▁▁▁▁▁▁▁▁ 90 % |
| lean | 24 | 0:41 (0:37–0:43) | all pass | 0.0 | 0.0 | 0:00 | 91 % | 0 % | ▁▁▁▃▄▄▃▃▂▁ 39 % |
| cloth | 24 | 1:30 (1:14–2:00) | all pass | 0.5 | 0.0 | 0:05 | 87 % | 0 % | ▄▇▇▇▆▅▃▃▃▄ 21 % |
| lift | 24 | 0:55 (0:52–1:07) | all pass | 0.2 | 0.0 | 0:03 | 85 % | 0 % | ▃▃▃▃▂▂▁▁▂▅ 51 % |
| ward | 24 | 1:04 (0:51–1:24) | all pass | 0.0 | 0.0 | 0:00 | 85 % | 0 % | ▅▁▁▁▁▁▁▁▁▁ 86 % |
| saws | 24 | 0:35 (0:30–0:45) | all pass | 0.0 | 0.0 | 0:00 | 85 % | 0 % | ▁▁▃▄▃▂▁▁▁▁ 70 % |
| last | 24 | 0:43 (0:40–0:45) | all pass | 0.0 | 0.0 | 0:00 | 85 % | – | ▁▁▁▁▁▁▁▁▁▁ 99 % |
| drive | 23 | 1:19 (1:15–1:32) | all pass | 0.0 | 0.0 | 0:00 | 85 % | – | ▁▁▁▁▁▁▁▁▁▁ 100 % |
| out | 1 | 0:25 (0:25–0:25) | all pass | 0.0 | 0.0 | 0:00 | 83 % | 0 % | ▁▁▁▁▁▁▁▁▁▁ 100 % |
| look | 24 | 0:15 (0:15–0:15) | all pass | 0.0 | 0.0 | 0:00 | 85 % | – | ▁▁▁▁▁▁▁▁▁▁ 100 % |

**Ground.** `roof`: 1,392 m², 66 % ever seen, 51 % in one game in twenty. `knocking`, `door`, `down`, `lean`: 1,689 m², 78 % ever seen, 68 % in one game in twenty. `cloth`, `lift`: 1,382 m², 85 % ever seen, 75 % in one game in twenty. `ward`, `saws`, `last`: 7,221 m², 39 % ever seen, 24 % in one game in twenty. `drive`, `out`: 23,780 m², 29 % ever seen, 16 % in one game in twenty. `look`: 20,326 m², 26 % ever seen, 13 % in one game in twenty. Every area is visited by somebody.

**Never used**, of 75 things: things to take: `huntingRifle at 134, 62`, `ammo at 131, 62`, `heal at 154, 54`, `grenadeLauncher at 132, 63`, `ammo at 148, 68`; things to work: `pair`, `cake`, `phoneShot`, `cleaner`, `bowl`, `planks`, `round/pane`, `sling`; beats: `drive/stones`; guns: `grenadeLauncher`.

**In fewer than one game in ten:** things to take: `ammo at 136, 61`, `ammo at 148, 63`, `heal at 148, 78`; things to work: `candles`, `copier`, `hook`, `rope2`, `pile6`; beats: `roof/crackle`, `away`, `saws/saws`, `last/nobody`, `drive/walk`.

**Rules:** inside a wall in `lean` 6 % (the body is inside something solid for a second).

### 10-epiphany

36 games, 24 by people. The act table is about people, everything else about everybody.

| act | games | time (10–90 %) | ends | downs | restarts | play lost | ammunition left | dry | intensity from begin to end, calm |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| market | 24 | 1:10 (1:01–1:34) | all pass | 0.0 | 0.0 | 0:00 | 100 % | – | ▁▁▁▁▁▁▁▁▁▁ 100 % |
| reader | 24 | 0:27 (0:21–0:37) | all pass | 0.0 | 0.0 | 0:00 | 100 % | – | ▁▁▁▁▁▁▁▁▁▁ 100 % |
| place | 24 | 0:09 (0:08–0:10) | all pass | 0.0 | 0.0 | 0:00 | 100 % | – | ▁▁▁▁▁▁▁▁▁▁ 100 % |
| shot | 24 | 0:24 (0:18–0:45) | all pass | 0.0 | 0.0 | 0:00 | 100 % | – | ▁▁▁▁▁▁▁▁▁▁ 100 % |
| houses | 24 | 1:32 (0:57–2:17) | all pass | 2.6 | 0.3 | 0:03 | 79 % | 0 % | ▂▇██▇▆▅▄▃▄ 18 % |
| list | 24 | 0:31 (0:22–1:02) | all pass | 0.0 | 0.0 | 0:00 | 74 % | 0 % | ▃▃▃▃▃▃▃▃▃▂ 55 % |
| two | 24 | 0:31 (0:24–0:49) | all pass | 0.0 | 0.0 | 0:00 | 74 % | 0 % | ▂▂▂▂▁▁▁▁▂▁ 81 % |
| one | 24 | 0:23 (0:18–0:32) | all pass | 0.0 | 0.0 | 0:00 | 77 % | 0 % | ▁▁▁▁▁▁▁▁▁▁ 91 % |
| wire | 24 | 1:31 (1:10–1:37) | all pass | 0.0 | 0.0 | 0:00 | 68 % | 0 % | ▁▁▁▁▁▁▂▄▄▂ 72 % |
| drag | 24 | 1:27 (1:20–1:42) | all pass | 0.0 | 0.0 | 0:00 | 74 % | 0 % | ▁▁▁▁▁▁▃▂▁▁ 83 % |
| power | 24 | 0:37 (0:28–0:56) | all pass | 0.0 | 0.0 | 0:00 | 67 % | 0 % | ▁▁▁▁▁▂▄▆▆▄ 56 % |
| star | 24 | 1:41 (1:33–1:57) | all pass | 0.0 | 0.0 | 0:00 | 80 % | – | ▂▁▁▁▁▁▁▁▁▁ 96 % |
| court | 24 | 0:41 (0:24–1:03) | 4 % lost | 3.9 | 0.5 | 0:11 | 82 % | – | ▁▃▅▅▆▆▆▆▅▃ 20 % |
| names | 24 | 0:37 (0:35–1:04) | all pass | 0.2 | 0.0 | 0:01 | 84 % | – | ▁▁▁▁▁▁▁▁▁▁ 93 % |

**Ground.** `market`, `reader`, `place`, `shot`, `houses`, `list`, `two`, `one`, `wire`, `drag`, `power`: 24,480 m², 55 % ever seen, 37 % in one game in twenty. `star`: 25,903 m², 54 % ever seen, 37 % in one game in twenty. `court`, `names`: 1,480 m², 45 % ever seen, 36 % in one game in twenty. Nobody goes to `east` (631 m² at -109, 774).

**Never used**, of 76 things: things to take: `ammo at -230, 670`, `heal at -205, 662`, `ammo at -199, 669`; things to work: `helmet`, `candle`, `bag`, `nails`, `light`, `boots`, `taper`, `beam`, `stay`, `awning`, `chain`, `knot`; beats: `stay`, `small`, `place/early`.

**In fewer than one game in ten:** things to work: `snowman`, `chair`, `flask`, `wedge`; cars: `horse`; beats: `powder`, `shot/rope`.

**Rules:** none in one game in twenty.

### 11-last-mile

36 games, 24 by people. The act table is about people, everything else about everybody.

| act | games | time (10–90 %) | ends | downs | restarts | play lost | ammunition left | dry | intensity from begin to end, calm |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| load | 24 | 0:15 (0:12–0:16) | all pass | 0.0 | 0.0 | 0:00 | 100 % | – | ▁▁▁▁▁▁▁▁▁▁ 99 % |
| chase | 24 | 1:26 (1:13–6:24) | 4 % late | 0.3 | 0.0 | 0:00 | 79 % | 11 % | ▁▂▂▃▃▃▃▃▂▂ 55 % |
| run | 24 | 3:49 (0:59–5:54) | 4 % late | 2.2 | 0.2 | 0:12 | 48 % | 3 % | ▃▄▄▄▃▄▄▃▃▃ 39 % |
| wagons | 24 | 2:23 (1:22–4:38) | 13 % no news | 3.2 | 0.6 | 0:38 | 22 % | 3 % | ▆▇▇▆▆▅▅▄▃▂ 24 % |
| bed | 24 | 0:21 (0:15–0:24) | all pass | 0.0 | 0.0 | 0:00 | 26 % | 7 % | ▂▂▂▂▂▂▂▂▁▁ 80 % |
| ride | 24 | 0:41 (0:41–0:42) | all pass | 0.2 | 0.0 | 0:00 | 26 % | 3 % | ▁▁▁▁▁▁▁▁▁▁ 85 % |
| gold | 24 | 0:33 (0:29–0:34) | all pass | 0.1 | 0.0 | 0:00 | 26 % | 2 % | ▁▂▁▅▆▆▆▆▅▇ 24 % |
| porch | 24 | 0:03 (0:03–0:03) | all pass | 0.0 | 0.0 | 0:00 | 26 % | – | █▇▇▇▇▇▇▇▆▆ 0 % |

**Ground.** `load`, `chase`: 12,179 m², 33 % ever seen, 17 % in one game in twenty. `run`: 3,015 m², 89 % ever seen, 81 % in one game in twenty. `wagons`: 3,903 m², 78 % ever seen, 69 % in one game in twenty. `bed`, `ride`: 1,188 m², 53 % ever seen, 40 % in one game in twenty. `gold`, `porch`: 716 m², 47 % ever seen, 41 % in one game in twenty. Every area is visited by somebody.

**Never used**, of 32 things: things to take: `repair at -186, 687`; things to work: `her`, `life/shrine`, `life/dog`, `life/jury`, `life/guard`, `life/mare`, `life/drum`, `life/joust`, `life/kite`, `life/light`, `oxen`, `camp/mare`.

**In fewer than one game in ten:** things to take: `heal at -168, 697`; things to work: `life/smith`; cars: `blue`, `big`, `bike`.

**Rules:** soldiers stacked in `gold` 6 % (two men in one place for 3 s).

### 12-quiet-floor

36 games, 24 by people. The act table is about people, everything else about everybody.

| act | games | time (10–90 %) | ends | downs | restarts | play lost | ammunition left | dry | intensity from begin to end, calm |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| candles | 24 | 0:09 (0:08–0:12) | all pass | 0.0 | 0.0 | 0:00 | 100 % | – | ▁▁▁▁▁▁▁▁▁▁ 100 % |
| quiet | 24 | 2:18 (1:48–3:10) | all pass | 0.0 | 0.0 | 0:00 | 71 % | 0 % | ▁▁▁▂▄▆▇▇▆▅ 39 % |
| dark | 24 | 1:07 (0:52–2:28) | 4 % late | 1.8 | 0.3 | 0:17 | 66 % | 1 % | ▄▅▅▅▄▃▂▂▃▃ 42 % |
| fire | 24 | 1:24 (1:17–1:30) | all pass | 0.0 | 0.0 | 0:00 | 65 % | 0 % | ▃▂▁▁▁▁▁▁▁▁ 91 % |
| door | 24 | 3:11 (2:35–3:54) | all pass | 0.8 | 0.1 | 0:07 | 21 % | 4 % | ▁▁▁▂▄▆▆▇▆▆ 46 % |
| names | 24 | 0:12 (0:02–0:12) | all pass | 0.0 | 0.0 | 0:00 | 21 % | – | ▄▄▄▃▃▃▂▂▂▂ 61 % |

**Ground.** `candles`: 8,125 m², 62 % ever seen, 34 % in one game in twenty. `quiet`: 23,435 m², 72 % ever seen, 48 % in one game in twenty. `dark`: 25,973 m², 57 % ever seen, 40 % in one game in twenty. `fire`, `door`: 33,548 m², 58 % ever seen, 38 % in one game in twenty. `names`: 7,358 m², 63 % ever seen, 35 % in one game in twenty. Every area is visited by somebody.

**Never used**, of 50 things: things to take: `bottle at -347, 43`, `brick at -371, 47`, `bottle at -414, 31`, `bottle at -421, 27`, `brick at -404, 21`, `bottle at -407, 25`, `bottle at -398, 60`, `brick at -392, 79`, `bottle at -397, 56`; things to work: `cable`, `switch`, `wick/reader`, `bar/west`, `names`, `blanket`, `gap`, `slot`, `shoes`, `mic`, `board`, `plug`.

**In fewer than one game in ten:** things to take: `ammo at -407, 20`; things to work: `breakIn`, `wick/kettle`, `wick/maps`, `exam`, `strap`, `volume`, `lookout`; beats: `candles/light`, `candles/names`.

**Rules:** none in one game in twenty.

### 13-bus-loop

36 games, 24 by people. The act table is about people, everything else about everybody.

| act | games | time (10–90 %) | ends | downs | restarts | play lost | ammunition left | dry | intensity from begin to end, calm |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| rain | 24 | 0:47 (0:39–1:32) | all pass | 0.0 | 0.0 | 0:00 | 96 % | 0 % | ▁▁▁▂▃▂▃▄▄▄ 56 % |
| queue | 24 | 3:24 (2:44–4:14) | all pass | 1.4 | 0.0 | 0:04 | 19 % | 10 % | ▅▅▄▄▅▄▄▄▄▅ 30 % |
| tower | 24 | 2:23 (2:07–4:36) | 17 % no news, 8 % late | 4.8 | 0.4 | 1:08 | 37 % | 38 % | ▅▄▄▄▄▄▄▅▅▄ 33 % |
| out | 24 | 1:29 (1:03–5:03) | 4 % late | 0.9 | 0.1 | 0:09 | 28 % | 11 % | ▁▁▁▂▃▄▄▄▄▄ 52 % |
| counted | 24 | 0:01 (0:01–0:01) | all pass | 0.0 | 0.0 | 0:00 | 28 % | – | ▅▅▅▅▅▅▅▅▅▅ 17 % |

**Ground.** `rain`: 43,746 m², 35 % ever seen, 20 % in one game in twenty. `queue`: 49,571 m², 49 % ever seen, 36 % in one game in twenty. `tower`: 201 m², 100 % ever seen, 100 % in one game in twenty. `out`: 21,400 m², 44 % ever seen, 30 % in one game in twenty. `counted`: 380 m², 0 % ever seen, 0 % in one game in twenty. Nobody goes to `lobby` (380 m² at -410, 262).

**Never used**, of 57 things: things to take: `repair at -576, -38`; things to work: `tally`, `waiter`, `attendant`, `pan`, `kettle`, `fuse`, `sign`, `stopsign`, `first`; cars: `second`; beats: `out/van`, `out/relief`.

**In fewer than one game in ten:** things to take: `ammo at -535, -17`; things to work: `ladderFar`, `nineteenth`, `button`, `soup`, `mat`, `seat`, `timetable`; beats: `queue/count`, `queue/where`.

**Rules:** inside a wall in `out` 6 % (the body is inside something solid for a second).

### 14-office-hours

36 games, 24 by people. The act table is about people, everything else about everybody.

| act | games | time (10–90 %) | ends | downs | restarts | play lost | ammunition left | dry | intensity from begin to end, calm |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| site | 24 | 1:39 (1:31–1:48) | all pass | 0.0 | 0.0 | 0:00 | 99 % | 0 % | ▁▁▁▂▂▂▂▁▁▁ 86 % |
| forge | 24 | 0:44 (0:37–1:10) | all pass | 0.0 | 0.0 | 0:00 | 97 % | 0 % | ▁▁▁▁▁▃▅▆▆▅ 53 % |
| store | 24 | 2:28 (0:41–4:51) | 4 % late | 2.1 | 0.2 | 0:14 | 33 % | 3 % | ▅▆▆▅▅▄▅▅▅▄ 23 % |
| gun | 24 | 3:51 (1:36–7:38) | all pass | 4.8 | 0.5 | 0:38 | 17 % | 14 % | ▅▆▆▆▆▇▆▆▅▄ 12 % |
| learned | 24 | 2:12 (0:59–5:27) | all pass | 3.5 | 0.5 | 0:35 | 18 % | 19 % | ▅▅▅▆▆▆▅▅▅▅ 16 % |
| last | 24 | 0:01 (0:01–0:01) | all pass | 0.0 | 0.0 | 0:00 | 18 % | – | ▄▄▄▄▄▄▄▄▄▄ 46 % |

**Ground.** `site`: 47,904 m², 40 % ever seen, 26 % in one game in twenty. `forge`: 27,143 m², 43 % ever seen, 31 % in one game in twenty. `store`: 12,402 m², 94 % ever seen, 85 % in one game in twenty. `gun`, `learned`: 10,149 m², 83 % ever seen, 67 % in one game in twenty. `last`: 11 m², 100 % ever seen, 82 % in one game in twenty. Every area is visited by somebody.

**Never used**, of 53 things: things to take: `grenadeLauncher at -661, 222`, `ammo at -647, 219`, `brick at -752, 293`, `ammo at -790, 286`, `ammo at -797, 283`, `heal at -803, 292`, `brick at -690, 178`, `bottle at -621, 200`, `heal at -722, 122`; things to work: `aim`, `life/printer`, `life/flag`, `life/stamp`, `life/wait`, `life/hats`, `life/planes`, `life/hours`, `life/aim`; beats: `forge/quiet`; guns: `grenadeLauncher`.

**In fewer than one game in ten:** things to take: `heal at -633, 208`; things to work: `bell`, `life/wedge`, `life/peg`, `life/fish`; beats: `site/opposite`, `gun/fourth`.

**Rules:** soldiers stacked in `store` 8 % (two men in one place for 3 s).

### 15-open-gym

36 games, 24 by people. The act table is about people, everything else about everybody.

| act | games | time (10–90 %) | ends | downs | restarts | play lost | ammunition left | dry | intensity from begin to end, calm |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| stable | 24 | 0:20 (0:16–0:33) | all pass | 0.0 | 0.0 | 0:00 | 96 % | 0 % | ▁▁▁▁▁▁▁▁▁▁ 96 % |
| ready | 24 | 1:09 (0:58–1:23) | all pass | 0.0 | 0.0 | 0:00 | 77 % | 0 % | ▁▁▂▄▄▄▄▄▄▄ 37 % |
| stampede | 24 | 0:38 (0:30–1:05) | all pass | 0.0 | 0.0 | 0:00 | 59 % | 0 % | ▄▄▄▄▄▄▅▅▅▆ 27 % |
| ride | 24 | 1:02 (0:52–1:06) | all pass | 0.1 | 0.0 | 0:00 | 55 % | 0 % | ▆▆▅▄▃▃▃▂▁▁ 35 % |
| field | 24 | 0:47 (0:40–0:48) | all pass | 0.1 | 0.0 | 0:00 | 50 % | 0 % | ▁▁▁▁▁▁▂▁▁▄ 82 % |
| duel | 24 | 1:07 (0:32–2:29) | all pass | 1.0 | 0.2 | 0:12 | 32 % | 8 % | ▅▂▂▃▃▃▂▂▂▃ 51 % |
| officers | 24 | 2:40 (2:04–3:48) | all pass | 0.6 | 0.1 | 0:03 | 38 % | 4 % | ▁▂▃▄▄▄▄▄▂▁ 57 % |
| ridge | 24 | 0:23 (0:23–0:23) | all pass | 0.0 | 0.0 | 0:00 | 38 % | – | ▁▁▁▁▁▁▁▁▁▁ 100 % |
| last | 24 | 0:01 (0:01–0:01) | all pass | 0.0 | 0.0 | 0:00 | 38 % | – | ▁▁▁▁▁▁▁▁▁▁ 100 % |

**Ground.** `stable`: 66,579 m², 24 % ever seen, 15 % in one game in twenty. `ready`, `ride`: 37,708 m², 28 % ever seen, 19 % in one game in twenty. `stampede`: 66,624 m², 24 % ever seen, 15 % in one game in twenty. `field`: 54,084 m², 31 % ever seen, 17 % in one game in twenty. `duel`: 62,876 m², 34 % ever seen, 21 % in one game in twenty. `officers`, `ridge`: 51,725 m², 32 % ever seen, 19 % in one game in twenty. `last`: 359 m², 15 % ever seen, 9 % in one game in twenty. Every area is visited by somebody.

**Never used**, of 67 things: things to take: `ammo at -1161, 91`, `brick at -1053, 42`, `bottle at -1154, 66`, `phone at -1114, 112`, `brick at -1192, 2`, `ammo at -1262, 140`, `ammo at -1290, -28`, `ammo at -1262, 58`, `ammo at -1284, 194`, `ammo at -1329, 263`, `heal at -1329, 263`, `ammo at -1338, 218`, `bottle at -1334, 209`, `bottle at -1336, 212`, `bottle at -1276, 262`, `ammo at -1319, 232`, `heal at -1372, -45`; things to work: `gateCourt`, `gateEast`, `winch`, `board`, `life/broom`, `life/tread`, `life/mare`, `life/beds`, `life/wall`, `life/pane`, `life/wash`, `life/lamp`, `hall/hammer`, `hall/plan`, `hall/switch`, `hall/strings`; cars: `grey`; beats: `ride/afoot`.

**In fewer than one game in ten:** things to take: `heal at -1144, 34`, `battleRifle at -1144, 32`, `heal at -1240, 99`, `heal at -1268, -60`, `heal at -1284, 194`, `heal at -1282, 253`; things to work: `life/goal`, `life/waits`, `hall/bell`; cars: `mare`; beats: `ready/early`; guns: `battleRifle`.

**Rules:** inside a wall in `stampede` 17 % (the body is inside something solid for a second).

### 16-first-day

36 games, 24 by people. The act table is about people, everything else about everybody.

| act | games | time (10–90 %) | ends | downs | restarts | play lost | ammunition left | dry | intensity from begin to end, calm |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| wall | 24 | 3:19 (3:04–3:46) | all pass | 0.2 | 0.0 | 0:00 | 7 % | 6 % | ▁▁▁▁▂▅▅▄▅▆ 56 % |
| breach | 24 | 1:48 (1:37–2:08) | all pass | 1.2 | 0.0 | 0:00 | 3 % | 37 % | ▆▆▄▃▅▇▇▇▆▃ 17 % |
| quad | 24 | 2:05 (1:08–3:21) | all pass | 1.8 | 0.2 | 0:11 | 4 % | 34 % | ▁▃▄▅▅▅▆▆▅▄ 34 % |
| hill | 24 | 0:38 (0:31–1:40) | all pass | 0.7 | 0.1 | 0:10 | 10 % | 47 % | ▄▄▄▄▄▃▃▂▁▁ 50 % |
| king | 24 | 1:28 (1:28–1:33) | all pass | 0.0 | 0.0 | 0:00 | 10 % | – | ▁▁▁▁▁▁▁▁▁▁ 99 % |
| class | 24 | 0:33 (0:28–1:05) | all pass | 0.0 | 0.0 | 0:00 | 10 % | – | ▁▁▁▁▁▁▁▁▁▁ 100 % |

**Ground.** `wall`, `breach`: 24,248 m², 28 % ever seen, 19 % in one game in twenty. `quad`: 40,802 m², 24 % ever seen, 17 % in one game in twenty. `hill`: 43,725 m², 11 % ever seen, 8 % in one game in twenty. `king`: 22,155 m², 7 % ever seen, 5 % in one game in twenty. `class`: 2,661 m², 43 % ever seen, 33 % in one game in twenty. Every area is visited by somebody.

**Never used**, of 38 things: things to take: `heal at -134, 6`, `ammo at -134, 6`; things to work: `basket`, `rope`, `bench`, `ladder0`, `ladder1`, `life/shirts`, `life/laces`, `life/english`, `life/relief`, `life/lesson`, `life/chess`, `life/receipts`, `life/birds`, `life/dog`, `life/phones`, `life/lesson/2`.

**In fewer than one game in ten:** nothing.

**Rules:** soldiers stacked in `breach` 42 % (two men in one place for 3 s); soldiers stacked in `wall` 28 % (two men in one place for 3 s); soldiers stacked in `quad` 11 % (two men in one place for 3 s); snapshot in `hill` 8 % (44 KB/s for one player, 40 are allowed).
