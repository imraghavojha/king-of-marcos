state: done
step: Critic for missions 1 to 4. All four are written

## Take over
- `critique/01.md`, `critique/02.md`, `critique/03.md`, `critique/04.md`. Nothing in the missions has been changed.

## All changes, sorted by what a player gains
| | Mission, act, second | Change |
|---|---|---|
| 1 | 4 `The bowl`, from 4:07 | The opened cell and a shot near the king no longer break off the Champion's fight. Both wait until he kneels |
| 2 | 4 `The bowl`, 1:18 | The goal "Win the crowd" cannot be met before round 4. "Last until midnight" instead |
| 3 | 1 `truck`, 5:02 | The truck cannot burn down to a wreck, and the mechanic shouts when they light it |
| 4 | 1 `drive`, 6:22 | The marker stays at the truck while there is fighting around it |
| 5 | 4 round 3, 8:55 | The round is over when the tower lies there. 3 to 4 minutes less |
| 6 | 3 `lane`, 7:09 | "They come after anything with a light on it" and "Keep the sign lit" are said 4 s apart, not in the same tick |
| 7 | 3 `call`, 9:05 | The whole act is left out (72 s) |
| 8 | 4 round 4, 20:04 | The herald says that there is something to decide while the Champion kneels, and there is more time for it |
| 9 | 2 `out`, 6:52 | Whoever is on foot is picked up by the convoy. No riders at somebody alone on foot |
| 10 | 1 `run`, 3:04 | Three late sentences of the roommate are left out |
| 11 | 2 `batteries`, 2:48 | Alone, men who come close in place of the wall that shoots from the dark |
| 12 | 3 `house`, 4:28 | No shot can break off the count before "Where's three?" |
| 13 | 2 `line`, 0:09 | The wall opens once from far away, with the one sentence about the gap. Two others are left out |
| 14 | 4 round 1, 1:21 | The herald begins with the microphone, then says why we are here. No "They are standing still" while I am being hit |
| 15 | 1 `run`, 2:10 | "After them" instead of "Get out", and the roommate runs ahead |
| 16 | 3 `house`, 5:15 | The book can be taken only after he has come out once |
| 17 | 3 `supper`, 4:34 | One question changed, so that nobody honest is called a liar. "Eat while it's hot" waits |
| 18 | 2 `ines`, 0:35 | Two sentences instead of five, and the marker waits for them |
| 19 | 2 `batteries`, 2:59 | The marker stays on the cars once the cart moves |
| 20 | 1 `armed`, 3:33 | With friends, whoever took the cables has to bring them |
| 21 | 1 `home`, 1:10 | Finds no longer bring the horn closer. The horse is heard |

## Two missions that feel the same
- **1 and 2: a dead battery, "Red to red", and holding on while they come.** The same work with the same words, one mission after the other. In 1 it stays. In 2 somebody can notice: "Red to red." "I know. Twice this month."
- **2 and 3: a cart that somebody else pulls for me** (2 `batteries`, 3 `call`). One more reason to leave out `call`.
- **2 and 3: hit from outside the picture while the game holds my hands** (2 at 2:48, 3 at 4:49). One rule for both: nobody shoots from behind while I hold a button.
- **All four end with something large that breaks, and a look back** (building, bridge, sign, floodlight). Each is good alone. The sign in 3 is the smallest and could do without the look back.
- **In all four the important sentence is lost in a heap.** The screen shows one line, and a new one replaces the old at once. One rule for everybody: a line that explains something keeps the screen for 3 s, and small talk waits. That is worth more than any single change below number 6.

## Tested
- Only reading and playing: `tools/lab` was used, no file of a mission or of the lab was changed.
- `tools/cloud/setup.sh`: NOT READY. Types fail at `tests/needs/speed/ways.ts(5,16)`: `src/sim/navigation.ts` exports no `Ways`. Not mine.

## Pictures, please
None. Nothing in the list depends on one.

## Needs from others
Nothing.

## Open
- I have seen no picture and heard nothing. Everything is from the lab's person, the code and the lines.
- He is not curious, does not nod by himself and does not wait. In mission 4 he never brought the ten home, so the road there needs a real person.
- None of the changes has been tried out.
- Everything was played on build 4866962e. In 1dad490 the bowl of mission 4 and the places named in 1, 2 and 3 are unchanged. New there and not played: the finished road in 4, and the buzzer with the parcel box in 1.
