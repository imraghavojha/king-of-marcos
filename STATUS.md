state: ready
step: life in mission 16: all ten situations run, end each way they are met, and can be reached on foot; the shared tests and the traffic are being measured again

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
