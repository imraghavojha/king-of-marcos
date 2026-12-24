state: ready
step: act `officers` of mission 15: rebuilt, tested and measured. Not merged with origin/build again, waiting for the word

## Take over
Task `blanco`, third job: the act `officers`, the way up through Blanco Hall. The ten situations of the second job are in `build`.
Mine and new: `content/missions/15-open-gym/blanco.ts`, `src/client/stage/missions/15-blanco.ts`, `tests/missions/blanco-15.test.ts`, the parts "Officers" of the mission's NOTES.md and of section 15 in SIGNALS.md. One line in my `15-life.ts` calls the new picture.

**What it is now.** Their captain is beaten, the field runs home. A horse and a round for everybody, 190 m behind them (riding). The lawn, only men with an order (a short fight, or round it). Then a house at dinner that does not know yet (sneaking), and that has a plan for the day somebody comes (fight, or outwit it). Then six seconds at the rope while they come up.

**Their plan, and its holes.** The boy rings the bell: take the hammer. The watch takes the stair that is loud, with casks down the well: be loud at the other one. The mess holds the door and the lawn does not come in: whoever is in has nobody behind him. The builders' stair has pans on strings: walk. Whoever puts the light out is found by two men with a lantern: then there are two fewer upstairs. All of it lies on paper in the clerk's room, until he burns it.

**Six ways up**, each tested to the rope: front stair, back stair, light, builders' stair, balconies, their own stair at the south wall. The table is in NOTES.md.

## Lines changed in files of the mission's author
`content/missions/15-open-gym/index.ts`:
1. Import: `import { hallProps, officers } from './blanco.ts';`
2. Gone: the encounters `officers`, the function `sits`, the list `house`.
3. Props: `...hallProps,` after `...lifeProps,`.
4. The whole act with `id: 'officers'` is now the one line `officers(works, lines.banner),`.
5. Prop `rope`: `work: 2.4` is now `work: 6`. The rope is the last stand of the act, and 2.4 s were over before anybody was up the stair.

One sentence in the mission's NOTES.md under "Blanco" (the men are no longer in `house`). `lines.idleBanner` in lines.ts is not used any more.

## Tested
- `blanco-15` 25 of 25, with today's gait and with `gait.on`: every way alone, four players, late joiner, save and restore, the way across the field. The walker in it uses his own legs over the real floor.
- `gym` and `life-15` 53 of 53, the three for mission 15 in `every` (late joiner, four players, checkpoint in every act), mission 15 in `c-signals`, types clean.
- Failing before my first line too, not touched: `c-signals` for missions 1, 2, 4, 10, 12, 14, 16; five in `stage.test.ts` (1 and 12 stale props, blackout, wrist, wardrobe). `tests/sim` not run, nothing in `src/sim` has changed.

## Measured
Before is 034954b, after is 6cfc980. Machines play these games; two or three of each kind, so small differences mean nothing.

| | Before | After |
|---|---|---|
| `lab -- 15 --seeds 3 --budget 480` | 36 games in the time, 33 finished | all 41 games, 37 finished |
| stays in `officers` | 1, on the roof at (-1299, 32, 244) | **0** |
| stays in `ready` (not mine, below) | 2 | 4 |
| `curve`, `officers` lasts | 169 and 179 s, both ended by the lab's help | 195 s (two downs, one restart) and 162 s |
| fighting in it | 97 % of the time | 42 % and 52 % |
| longest fight in it without ten seconds of breath | 177 and 187 s | **97 and 87 s** |
| `numbers`, longest at one thing, alone | shooting, 189 s, in `officers` | moving, 93 s, in `officers` |
| together | moving, 219 s, in `officers` | moving, 138 s, in `officers` |
| downs for each in 10 min, alone / together | 2.5 / 2.8 | 2.8 / 1.3 |
| shortest time between two losses, alone | 30.8 s | 26.8 s |
| wounds without a tell, alone / together | 1 of 50 / 0 of 147 | 1 of 53 / 1 of 81, both in `duel` |
| games together that reach the end in 12 min | 0 of 3 | 1 of 3 |
| `moments 15` | all seven saw it | all seven saw it. 61 of 64 steps within 6 points. Only "stays behind" differs: corner 72 instead of 92 % for the first player, 86 instead of 66 % for the second, sun 62 instead of 55 % |

The table's fight rows are the rule of `curve.ts`, applied between the first and the last second of the act. `curve` itself still prints two long fights: 6:39 from `ridge`, and 5:01 "from officers", of which 56 s are in the house and the rest in `ridge`.

**The machine that stayed twelve minutes.** With more time I got one of 36 on the old version, not five of 23. By replaying games second by second I found three causes:
- The act began 190 m from the door with an empty gun, and the streets were filled by chance. One game spent four minutes on the grass with `pistol 0/0`. Before, nobody saw that, because the lab's help put the player beside the rope. Now the field runs home, there is ammunition and a horse, and nobody stands on the lawn by chance.
- Two shells at the men on the landing took a flight of the stair away (352 health), and with it the way to the roof. In this act a flight holds 3200. A charge still brings it down, and then the beacon shows the other stair.
- Whoever fell on the stair began again on the field. Now the act saves once everybody is inside.

About the glass you were right: the short way inside was shut. Three doors stand open now, with lamps, a keg and light falling out of them, and the beacon leads to the nearer one and then floor by floor.

## Pictures, please
One film, 75 s, act `officers`, nobody shoots before second 45. I have seen none of it.
| s | From | Towards |
|---|---|---|
| 0–12 | (-1310, 22.5, 185) | the open portal (-1325, 24.9, 211): is it the door one takes? The other two should be black |
| 12–24 | (-1331, 23.7, 207), crouched | the table (-1337, 23.7, 211.6), then the boy at the rail (-1334.5, 26.5, 213) |
| 24–32 | (-1276, 18, 279) | the back door (-1279.8, 19.1, 273.1) with keg and lamp |
| 32–45 | (-1353.5, 23.7, 193) | up the shaft to the pans (-1355.2, 25.4, 192) |
| 45–60 | (-1339.8, 23.7, 224), shoot once | up the well (-1341.4, 29.4, 225.2): boots, the cask, does one hear and see it in time? |
| 60–75 | (-1277, 26.5, 253.5) | the plan on the table (-1279.6, 27.4, 250.9), and the clerk burning it |

## Needs from others
**tools/lab** (found while measuring, still true in c18095e and b8bc33e)
1. `route.ts`, `moves()`: a climb is checked at its upper end, but not for the ceiling between head and ledge. From a table on Blanco's top floor it "climbs" 1.8 m through the slab onto the roof, and machines push at the ceiling for minutes. Fix: the column from `y + 1.72` to `up` has to be free.
2. `players.ts`, `Body.go`: stuck is whoever covers less than 0.9 m in 12 ticks, that is 2.25 m/s. With the new gait everybody who crouches or climbs a steep stair is stuck, jumps and swerves, and falls into wells. Up the siege stair with `gait.on`: 1 of 12, today 11 of 12. **Before the gait is switched on this has to follow it, or every lab number with stairs in it is wrong.**
3. `curve.ts`: `least` is not reset when the target of an act moves. An act with a moving beacon gets "helped" although the player gets on.
4. `players.ts`, `seeker`: progress is the flat distance. On a spiral stair it does not shrink, and after 25 s he tries something else.

**Voices** for the new lines in blanco.ts: home, door, back, quiet, bell, silent, casks, plan, pans, dark, crash, bag, idleDoor, idleHall, idleRoof.
**Sounds:** where SIGNALS.md, "Officers", says "Sound". The act stands on four of them: the bell through all floors, boots overhead that go one way, the cask (creak, then boom), and forks on plates.

**The gym, for the author.** In `ready` machines fall into a gap half a metre wide at the outer wall, (-1158.5, 19.16, 43), and cannot get out. It is in 034954b too. Closing it, or a step in it, would end most of what is left of "cannot finish".

## Open
- Is it loud enough to be frightening without those sounds? I think not. Bell, boots and cask are how one knows what the house does.
- Whether people read the plan, take the hammer, or use the bell against them, no machine shows. The lab's players shoot. One person who does not know the house would tell more than thirty games.
- `ridge` now has the longest fight of the mission (4 to 7 minutes in `curve`; before 3 to 6). Its streets are filled by chance, as those of `officers` were. `quiet: true` and only its three groups would probably do the same for it. Not my act, not touched.
- For somebody who shoots well the house may be too gentle: several solo games came to the rope unhurt. `WATCH` and `CASK` in blanco.ts are the two places to turn.
