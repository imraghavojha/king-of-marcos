state: done
step: life in mission 16: all ten situations, tested and measured; one film of 60 s would decide the rest

The finished work of the last task (`old-main`, `quad-lampasas`, `quad-taylor-murphy`, `quad-trauth-huffman`) is in `build`, file for file. Git counts its commits as missing there, because they went in as new ones. A merge without any change of files ties the two histories together, so that nothing has to be forced.

## Take over

New, all mine:
- `content/missions/16-first-day/life.ts`
- `src/client/stage/missions/16-life.ts`
- `tests/missions/life-16.test.ts`

At the end only: "Life" in `content/missions/16-first-day/NOTES.md` and at the end of section 16 in `content/missions/SIGNALS.md`.

The lines that hook it in, and nothing else in those files:
- `content/missions/16-first-day/index.ts`: the import of `life, lifeProps, lifeSetup`; `life` as the last tick of `wall`, `quad`, `hill`, `king` and `class`; `...lifeSetup` at the end of `setup`; `...lifeProps` at the end of `props`.
- `src/client/stage/missions/16-first-day.ts`: `import { life } from './16-life.ts';` and `life(f);` as the first call of the score.

| | Where | Echo of |
|---|---|---|
| 1 `shirts` | camp, by the soup: she irons for those who have class at eight | 2, the woman with the towels |
| 2 `laces` | camp, the bench: the jailer teaches a boy to tie his first trainers | 6, the jailer who was taught |
| 3 `english` | Derrick, lower floor: one man practises what one says when one is found | |
| 4 `relief` | Derrick, upper floor: the engineer goes round the model of the town | 7, the engineer of the dam |
| 5 `lesson` | the last trench, behind Comal: the chairs, four pupils, a door for a blackboard, two chairs free | 6, the clerk who could not read |
| 6 `chess` | south trail, between the lines: a move each night, and nobody has come since yesterday | |
| 7 `receipts` | Old Main, end of the hall: a slip for every sword | 2, the toll clerk |
| 8 `birds` | look-out of the south-west tower: five birds will not let him go home | 5, the Brother and the birds |
| 9 `dog` | Old Main, upper corridor: lies down beside one wounded after the other | 6, the coach's dog |
| 10 `phones` | the corridor of the last act: each finds somebody | 2, the phones in the tray |

Two outer doors of Derrick stand open for it (`DOORS` in life.ts, taken out in the setup like the motel doors of mission 2). They were metal and shut: without that only a shot opens the house.

## Tested

All on the real ground of this build, no picture seen.

- `tests/missions/life-16.test.ts`: 41 tests, all pass, 55 s in four heaps side by side. For each of the ten: watched and used, spoiled, and the same after save and restore and for somebody who joins late, each after nothing, after use and after spoiling. Further: 125 s of the Quad, 60 s of the king and 45 s of the class with nobody there (no jumps, on the floor, not inside anything); walking past at a few metres wakes nobody; from the start of its act a player gets to nine of them on foot with the real movement (the phones stand 4 m from where the class begins); never more than two in sight of each other. Most of these tests leave out the 1,250 on the hill, or each would take ten seconds. The lab and the shared tests have them.
- `npm run lab -- 16 --seeds 3 --budget 300`, before (build ce0c0466, my first commit) and after (0b2e2650): 34 of 34 games finished, both times. 263 and 265 minutes of play; 465 and 467 s a game. By act: wall 165 / 161 s, quad 60 / 51, hill 49 / 44, king 144 / 157, class 46 / 53.
- Broken rules of the lab, the same two as before, **but in more games**: "snapshot, hill" 5 instead of 3, up to 44 KB/s instead of 40; "soldiers stacked, king" 4 instead of 1. I looked into both. The stacked two in the reported game are `quad/street` and `captain/guild`, both the mission's own; I replayed that one, not the other three.
- **Nobody who ignores it loses time.** The lab's finisher through act `king`, four seeds: 151, 140, 198, 142 s without anything of mine, and the same to the second with it. A first version cost 57 s there: the machine tries every active prop when it has lost the way, and mine called it up the tower. Now a prop is active only while somebody stands within 7 m.
- Traffic: the lab measures five seconds in every thirty, so what it reports depends on where somebody stands at that moment. Measured in every window (12 games of misbehaviour and the control, on both versions): **the build without my part reaches 45 KB/s too**, 7 windows of 1,027 over 40, with mine 11 of 1,018, at most 45. On average 16.9 before and 18.0 after; the Quad 22.2 and 23.3. So I cost about 1 KB/s, and the limit was touched before me.
- `npm run lab -- moments 16`: unchanged, and that says nothing yet: before and after it answers "16-first-day has no big moment yet: its course has no piece that moves."
- Shared tests with my part in it: `first-day`, `command`, `epiphany`, the eight `every-*` in `tests/missions`, 138 pass, 1 fails; `tests/stage` with `tests/missions/all`, 74 pass, 6 fail, all in stage; `tests/sim`, 633 pass, 11 fail. Every one of these failures is there on the untouched build ce0c0466 as well, by name. The tests of the other missions I ran only before.
- `tools/cloud/setup.sh` ended with NOT READY **before I wrote a line**: 11 of 644 tests in `tests/sim` fail on the untouched build ce0c0466 (among them "one player who leaves takes the mission along", "whoever runs across the floor is found", "a pedestrian cannot walk through an empty sedan", "a driver turns a boat under walking passengers", "a column with its back to the gun starts within 0.3 s"). In `tests/missions` 14 of 604 fail there, among them "10 both ladders carry a player between street and roof", the staging descriptions of 01, 02, 04 and 14, and "the marker stays with one machine"; in `tests/stage` six, among them `people.test.ts` and "12-quiet-floor starts from any act without stale props".

## Pictures, please

**One film of 60 s in which nobody shoots.** The player walks, stops and looks. Six pieces of ten seconds, camera at the height of the eyes:

| | Act, hour | Camera | Target | What it has to show |
|---|---|---|---|---|
| 0:00 | `wall`, before the lamps, 5.85, clear | -348.3, -2.0, 41.7 | -353.4, -2.8, 39.6 | she irons, holds a shirt up, hangs it on the line |
| 0:10 | `wall` | -355.3, -2.0, 32.1 | -360.4, -2.9, 30.0 | the boy comes back limping, the jailer kneels |
| 0:20 | `quad`, 6.3, clear | -314.8, -1.9, -21.9 | -308.3, -2.6, -21.9 | the engineer goes round the table, not over it |
| 0:30 | `quad` | -155.8, -7.6, -33.2 | -150.0, -8.2, -28.6 | the class: door, chalk, four on chairs, two chairs free |
| 0:40 | `king`, 7.95, clear | -15.8, 1.7, -9.4 | -20.4, 0.9, -7.5 | the queue, the slips, the heap of swords |
| 0:50 | `king` | up through the hatch, -23.5, 19.8, 0.9 | -22.9, 18.6, 2.4 | five birds go up, circle and come back |

Questions, in this order: Does one understand each of them without a word? Is the chalk on the door seen, and does it look like writing? Do the shirts look like shirts (they are the hanging sheets, smaller) and the iron like an iron (it is a boot on its side)? Do the five gulls beat their wings or flicker?

## Needs from others

- **Derrick** (`tools/city/heroes/quad-derrick`): the sill of the south door. The ground ends at -7.31, the floor is at -7.24, and wall panel 125 stands out in front of the door by 20 cm. Who walks straight at it stops there for a second or two (at x -305.0 and west of it), who runs or jumps gets in. A ramp of 30 cm in front of the door would do. In front of the east door the terrace has an edge of 0.6 m at x -287.5; one gets in round its side.
- **Sound**: the list stands at the end of section 16 in SIGNALS.md.
- **Voices**: nothing new to record. The jailer says his line of mission 6 again ("Under, then pull. No. Your other left.").
- If the city is built anew and Derrick gets another number than 82, `DOORS` in life.ts needs it. The test "the two doors that stand open" says so.

## For the author of mission 16: the one change to its shape

**Let the wounded be carried. Act `king` is the hole in the curve.** In all six runs of `curve 16` I have (two before my work, four with it) it takes 207 to 235 s, with danger 0.00 to 0.01 and no kind of play named at all, and the player stands still for 77 to 106 s of it. The measure in GAMEPLAY section 7 is three minutes at most of anything. The mission as a whole has two kinds, fighting in the open and climbing, where four are asked for, and straight through it is at times too short (9:21, 9:54 and 10:21; 10 to 14 minutes are asked for).

The king already says it: "My wounded cannot climb. I have one rope and no hands left." So let it be true before he says it:

1. **At the west door** (-29, 0, -7.3) one of the household holds up his hands and points at the ward. Three litters lie where the wounded lie now: (-23, 0, -5), (-19.5, 0, -8.6), (-15.5, 0, -9.6).
2. **One carries them up**, by the west stair (-22.8, 0, -11.9), the upper corridor (-20.9, 5, -8.3), the attic stair (-26.4, 5, -1.6) and the loft to the room under the ridge (-4, 10.7, -10.6). That is about 80 m. The engine has all of it: `person` with `mode: 'carry'`, 0.6 of the pace, and whoever carries cannot aim. So the weapon goes down by itself, for a reason. I walked it empty-handed; about 40 s with somebody on the back.
3. **One litter for each player and one more.** The king's men bring the third, slowly, so it goes on without anybody. The second time down the stair one meets those who are being brought up.
4. **The rope then pulls people one has carried.** `LITTER`, `HORSE`, `LAST` in king.ts stay as they are. The timer "nobody has come up", 190 s after `house`, should start with the last litter.

It costs 70 to 80 s for one player, brings the short runs to about 10:40, cuts those 220 s into three pieces of 60 to 100 s, and adds rescue as a third kind. It touches nothing of the breach and the stairs. If a fourth kind is wanted: the engineer in Derrick gives dynamite and shows the weak place of the stockade, which is sabotage, 40 m off the way.

## Open

- **I could not judge** how any of it looks or sounds, whether one understands it at a glance, and whether ten are too many for one evening. No picture has been made of it.
- Whether people find the two in Derrick. A lamp, two helmets and a shield stand beside the south door, a lamp beside the east door, and no marker points there.
- Eight of the ten are echoes, three were asked for. If that is too much family, `birds` or `dog` can go without anything else changing. Say so, and I take it out.
- The class corridor: whoever runs straight to room 201 passes the phones at 5 m and may not notice them.
