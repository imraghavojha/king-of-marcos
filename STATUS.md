state: ready
step: The critic, mission 12: `critique/12.md`. Next: the table of the words with the new state of 1 and 4 (and of 3, 11, 12 and 15, which have changed too)

## Take over
- `critique/12.md`, for the author of mission 12. Nothing in the mission is changed.
- From before, unchanged: `tools/lab/words.ts`, `tests/needs/words/` (rule, sentences, marks, table).

## All changes, sorted by what a player gains
| | Mission 12, act, second | Change |
|---|---|---|
| 1 | `candles`, 0:00 | The opening film holds the player for 14 s and the game runs on: the man on the steps sees him at 0.0 s and goes for the bell. He begins his round at the top instead. Tried: no bell |
| 2 | `door`, after the fire | Once it has burned, the alarmed door opens at the first push. No 75 s, no six men, nobody sent back up into the fire |
| 3 | `dark`, about 10 s in | "Don't move" comes before the first blow, and the first blow misses. Nine of eleven games: hit for 62 at once |
| 4 | `names`, the end | The names are read out. Now the mission is over 2 to 3 s after "I'll read them out" |
| 5 | `fire`, all of it | Whoever stands still for 0.3 s is put somewhere else: up to 22 times with four. 1.5 s instead |
| 6 | `fire`, the floors | "That was a floor. That was a whole floor." is left out: it is wiped away in every game by the sentence one needs |
| 7 | `quiet` | The goal is empty: "The seventh floor". A candle at the foot of each corner stair |

**Worth a look in every mission with an opening film:** does the game run on behind it, and does anybody see the player meanwhile? In 12 that decides the whole evening. I have not looked at the others.

## Tested
- Eight whole games of mission 12 (alone and with four, the lab's person and its careful one), three more up to the fire with the hands held for 14 s like in the film, change 1 as a try outside the repository. No test files run: nothing in the game has changed.

## Pictures, please
None.

## Needs from others
- **Missions 2, 3, 4, 6, 8, 9, 10, 13, 15, first of all:** `tests/needs/words/must/NN.patch`, each after `lines/NN.patch`. The rule is in build and these marks are not, so a question that waits for a nod (3) or the place one has to go to can be dropped like a remark.
- **Engine:** `tests/needs/words/rule.patch`, now only a few lines: what is said about the big moment comes after the silence instead of being lost.
- **Missions 1 to 16:** `tests/needs/words/lines/NN.patch`.
- **Voices:** 48 new sentences to record.
- **A decision:** alone, about a quarter of all sentences are said by a friend who is not in the game (more than half in 5, 7 and 15). They come out of the empty air three metres in front of him. The phone could say them, or nobody. I changed nothing about it.
- **Friends on the phone:** `tests/sim/crew.test.ts` fails in build since 30f4a17 or a little earlier: alone, a friend rings again after less than 90 seconds.
- **`docs/PLAYBOOK.md` does not say who the four are.** What I read out of their own sentences is in `tests/needs/words/README.md`, part 3. If it is right, it belongs in the playbook.

## Open
- The table is of build 1dad490. For the missions rewritten since, `words.ts NN` prints a new game in a few minutes.
- Lab people play, not testers. Conversations that want a nod or an answer are heard less often by them than by a real player, so “never said” (360 of 1252) is where to look first and not yet a verdict.
