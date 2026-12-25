# Balance

**What this is worth.** Machines played this. They show what is broken, missing, too long or too hard for them. Whether it is fun they cannot say.

**Which game.** Commit 993f1e0f of `build`: the second players' build, the missions after the gameplay pass, the new walk for everybody, no patch applied. The table of the first players' build stands further down to compare.

**The table in short.**
- All sixteen are written in acts, and **every player of the lab gets to the end of every one: 192 of 192 games.** On the build before it was 189.
- No big moment as `Act.big` in **11**. In 16 there is one now, `breach`.
- Rules still broken: a wait of 59 s in 5 `sky` that nobody can shorten, and soldiers who stand in one another in 6, 13 and 16. In 6 `board` it happens in all twelve games.
- **Nobody misses a big moment any more but whoever looks away on purpose**, in 6 `board` and 16 `breach`. On the build before, 4 and 13 were missed by all seven.
- The player who does not see the marker has not been played on this build. On the one before he was lost in nearly every mission, see further down.

**How to read the table.**
- *Everybody gets to the end*: the players of the lab, who play the game wrongly for three minutes (walk back, sit, shoot everything, run for the border, split up, go straight into a later act and so on, see `tools/lab/README.md`), then somebody who cannot be hurt tries to finish from exactly where that left off. The one who behaves is among them. The stranger, who does not see the marker, has a column of his own. Each mission was played alone, to the last game, with 900 s of computing for each game so that none is cut off.
- *Can it be missed*: seven people at the big moment. One plays along, the others look away, stop, run back, shoot at something else, go down, stay behind. Missed means that a named part of it was in their sight for less than half of its time.
- *Whose*: the mission's author, unless the rule points at what all missions share (steps over 33 ms, over 40 KB/s, soldiers, checkpoints). "Place" is a spot in the city or in the mission's own building. Whoever looks first may find that it is the other one.
- *A tell*: a sound, a line or a movement that announces the blow. *Control taken*: net, hook, dogs, stun. `docs/GAMEPLAY.md` allows one in 20 s and never while somebody else strikes.
- *Hits without a tell*: what the measuring tool could not match with a raised arm or a warning. Bosses are counted as not known, because it does not see their arm. The 36 in mission 8 are pinpricks of 4 to 6 health in the crowd, 25 of them in the one game with four players.
- *To the end*: where a game is missing there, the tool had used up its computing time. Nobody was stuck.
- One seed for each player so far. "Yes" means that nobody failed in this many games, no more.

## The sixteen missions

2026-12-25 05:33 UTC, commit 993f1e0f, lab build 213dfbf6-ad8b9c61, 304 games, each played to its end.

| Mission | Written in | Everybody of the lab gets to the end, from wherever they had got to | And without seeing the marker | Rules still broken, and whose | Big moment | Can it be missed? |
|---|---|---|---|---|---|---|
| 01-quiet-hours | acts, 6 | **yes**, 12 of 12 | - | none | yes: run | no, 7 of 7 saw it |
| 02-toll-road | acts, 9 | **yes**, 12 of 12 | - | none | yes: out | no, 7 of 7 saw it |
| 03-dine-in | acts, 10 | **yes**, 12 of 12 | - | fixed wait (author) | yes: supper | no, 7 of 7 saw it |
| 04-new-year | acts, 5 | **yes**, 12 of 12 | - | goal out of reach (author) | yes: The tower | no, 7 of 7 saw it |
| 05-still-water | acts, 11 | **yes**, 12 of 12 | - | fixed wait (author) | yes: hall | no, 7 of 7 saw it |
| 06-home-court | acts, 12 | **yes**, 12 of 12 | - | moment missed (author), soldiers stacked 2x (engine, soldiers) | yes: board | **yes**, by 1 of 7: looks away |
| 07-high-water | acts, 10 | **yes**, 12 of 12 | - | none | yes: water | no, 7 of 7 saw it |
| 08-command-performance | acts, 13 | **yes**, 12 of 12 | - | none | yes: death, fall | no, 14 of 14 saw it |
| 09-top-down | acts, 13 | **yes**, 12 of 12 | - | none | yes: lean | no, 7 of 7 saw it |
| 10-epiphany | acts, 14 | **yes**, 12 of 12 | - | none | yes: star | no, 7 of 7 saw it |
| 11-last-mile | acts, 8 | **yes**, 12 of 12 | - | none | **none** | - |
| 12-quiet-floor | acts, 6 | **yes**, 12 of 12 | - | none | yes: fire | no, 7 of 7 saw it |
| 13-bus-loop | acts, 5 | **yes**, 12 of 12 | - | soldiers stacked (engine, soldiers) | yes: tower | no, 7 of 7 saw it |
| 14-office-hours | acts, 6 | **yes**, 12 of 12 | - | none | yes: site | no, 7 of 7 saw it |
| 15-open-gym | acts, 9 | **yes**, 12 of 12 | - | none | yes: ride | no, 7 of 7 saw it |
| 16-first-day | acts, 6 | **yes**, 12 of 12 | - | moment missed (author), soldiers stacked 3x (engine, soldiers) | yes: breach | **yes**, by 1 of 7: looks away |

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
| 03 | fixed wait | home | takes 77 s for everybody, whatever they do | 2339, 0, -327 | 12 | author |
| 04 | goal out of reach | Below | no way on foot to "Below", 51 m away | 1355, -36, -222 | 1 | author |
| 05 | fixed wait | sky | takes 59 s for everybody, whatever they do | 651, 0, -379 | 12 | author |
| 06 | moment missed | board | "shuts" missed by whoever looks away. looks away: "shuts" in sight for 50% of the 5.2 s, more than half is needed | 585, -31, 86 | 1 | author |
| 06 | soldiers stacked | board | two men in one place for 3 s | 589, -36, 83 | 12 | engine, soldiers |
| 06 | soldiers stacked | missing | two men in one place for 3 s | 599, -36, 163 | 1 | engine, soldiers |
| 13 | soldiers stacked | rain | two men in one place for 3 s | -403, -3, -8 | 1 | engine, soldiers |
| 16 | moment missed | breach | "look" missed by whoever looks away. looks away: "look" in sight for 7% of the 9.0 s, more than half is needed | -311, -6, 45 | 1 | author |
| 16 | soldiers stacked | breach | two men in one place for 3 s | -266, -10, 43 | 5 | engine, soldiers |
| 16 | soldiers stacked | quad | two men in one place for 3 s | -190, -10, 24 | 2 | engine, soldiers |
| 16 | soldiers stacked | wall | two men in one place for 3 s | -318, -7, 40 | 2 | engine, soldiers |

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

