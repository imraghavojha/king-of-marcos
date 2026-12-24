state: working
step: 2 of 5, Lampasas has rooms (see `tools/city/heroes/quad-lampasas/NOTES.md`). Its places test: 7 of 7. Flood and pictures still to come. Next: Taylor-Murphy
Second task on this branch (no new branch name was given): the rooms of `quad-lampasas`, `quad-taylor-murphy`, `quad-trauth-huffman`. Below, the state of the first task, Old Main, is unchanged.

## Take over
`tools/city/heroes/old-main/`, all of it. New: `props.py` (cheap things, sets), `ground.py`, `second.py`, `upstairs.py` (attic, towers, climb), `after.py`, `walks.json`, `hole.ts`, `places.test.ts` with its records, `cut.json` (seven floor pieces cut on purpose, reasons in `NOTES.md`). 119,745 triangles inside (budget 120,000), 148,746 outside as before.
## Tested
- `places.test.ts`: 5 of 5. Written before the first change.
- `quad-kit/walk.ts old-main`: 15 of 15 routes, with the game's own movement.
- `hole.ts`: 9 of 9. From the great room up the drummers' risers, two pistol rounds into the loose boards, into the attic, and down again.
- Flood `--ways`, all three parts: every named place can be reached with any one door on the way shut, except the drummers' gallery, which takes a jump (`hole.ts` jumps it).
- Tests that touch Old Main or mission 16: 168 tests, 159 pass, 9 fail, the same nine as before the change. `tests/missions/c-loft.ts` and `tests/sim/old-main.ts` crash on their first lines before and after (they ask for areas that mission 16 no longer has), so they show nothing.
- `quad-kit/leaks.ts`: 81 of 1.2 million rays reach the sky through joints of the roof, 187 before.
- Lab: `npm run lab -- 16 --seeds 3 --minutes 3 --budget 300`, before and after. Every player that finished 16-first-day still finishes (`pacifist` fails before and after, on the Quad). Same traffic, no new kind of broken rule. One difference: `runner`, `vandal` and `driver` now also show "soldiers stacked" in the act `king`, and `pair` no longer does. Those three played the same game, on the stairs of Old Main, where two files of soldiers follow the player and happen to halt on one landing. To see whether the rooms are to blame, 20 more games each way (four players, five seeds, own count of pairs near the house): 6 games with such a pair before (16 pairs), 5 after (6 pairs). So no worse, but the fault is still in the mission: files that halt on the stairs need more distance. `trespasser` got no turn within the 300 s after the change and was played by itself: finishes, same row as before. 16-quad: its control fails before and after with the same six rules, and nobody else gets through within 60 s of computing, so 16-quad shows nothing about these rooms.
- Not seen: the real picture. Shapes were checked with a plain-colour renderer, so light, glow, dust and dark corners are guesses.
## Pictures, please
World metres. Hour 7.9, clear, 31 December, power on, sets `court` and `occupation` shown, `after` hidden, unless a row says otherwise. Rows 17 and 18: hour 9.5, `court` and `occupation` hidden, `after` shown.

| # and view | Camera | Target | Question |
|---|---|---|---|
| 1 foot of the east stair, up | 10.8, 1.7, -12.6 | 17.8, 3.1, -13.1 | Does the stair ask to be climbed? |
| 2 first landing, down | 18.9, 4.5, -15.3 | 11.3, 0.0, -12.6 | What was put down, seen from above: one group, or litter? |
| 3 first landing, along and up | 19.0, 4.5, -15.3 | 19.6, 3.5, -10.7 | Card game under the arch window: does the light come in as morning? |
| 4 head of the first flight, up | 11.3, 6.6, -13.6 | 18.3, 8.7, -13.6 | Is it quieter than picture 1? |
| 5 second landing, down | 18.8, 9.9, -15.0 | 11.8, 5.0, -12.7 | The basket of telephones by the arch, the shields two floors down. |
| 6 second landing, along and up | 18.4, 9.9, -15.2 | 19.5, 8.8, -11.1 | One chair, one book: enough, or too little? |
| 7 attic door, the shoes | 11.3, 12.4, -13.6 | 13.3, 10.8, -15.4 | Shoes, or a lump? |
| 8 attic door, up | 10.2, 12.4, -13.9 | 5.8, 17.3, -11.9 | The steel stair up into the dark roof. |
| 9 catwalk, down into the south wing | -3.6, 18.7, -10.8 | -1.6, 11.2, 1.7 | The king's bed from above, dust in the light: visible, too much? |
| 10 catwalk, along | -2.6, 18.7, -10.9 | 0.6, 17.7, -10.4 | The scarf on the rail. |
| 11 studio hall to the south wing | -4.3, 12.4, -12.6 | -2.2, 14.1, 3.3 | Round window glowing, patch of light on the floor. |
| 12 the bed and the drawing | -3.1, 12.3, -0.2 | -0.3, 11.7, 3.0 | Is the drawing the thing one sees? |
| 13 great room from the corridor door | -7.4, 6.6, -8.2 | -2.1, 6.4, 1.3 | Set `court`. Throne and candle light against the windows. |
| 14 great room from the throne | -2.6, 6.9, 0.5 | -2.3, 7.2, -8.8 | Loose boards over the gallery: can one tell they are loose? |
| 15 south entrance hall | -3.6, 1.7, -7.2 | -2.6, 0.9, 2.9 | Field kitchen and barricade. |
| 16 gallery, ground-floor hall from the west | -20.1, 1.7, -8.1 | -4.0, 1.2, -10.6 | Half taken down: does it read so? |
| 17 great room, set `after` (hide `court` and `occupation`) | -3.6, 6.6, -7.6 | -2.3, 6.4, 2.3 | The same room at 9:30, sun, empty. Clean, or unfinished? |
| 18 west foyer, set `after` | -27.8, 1.7, -7.0 | -23.9, 0.7, -7.9 | Two rolled banners, a broom, a sheet on the wall. |

## Needs from others
1. `src/client/stage/campus.ts`, about line 135: circuit `court` should follow the set `court`, the way `camp` and `chapel` follow theirs. Until then its lamps burn whenever the power is on.
2. `src/sim/hero-sets.ts`, `last`: `'old-main': { after: 0 }`, so that the morning after does not show before mission 16 says so. Not tried here.
3. Mission 16, where the class begins: hide `court` and `occupation` and show `after` in Old Main. Until then both sets show at once; that was looked after, but the king's bed and throne stay for the class.
## Open
- Lab: soldiers of mission 16 halt inside each other on the stairs, before and after this work (see Tested).
- The height check says 29.7 m against 28.1 m, and "4 panels still stand with the ground storey gone". The first and three of the four are old. The fourth, `ne.a`, is the new contractor's stair and stands for the same reason.
- About 250 triangles are left inside. If a picture asks for more somewhere, something else has to go.
