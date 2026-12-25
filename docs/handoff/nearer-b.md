# Nearer, part b: missions 10, 08 and 16 with three and four players (25 December)

Order of the lead: soldiers who are already in the mission stand nearer and come from two sides, only with three and four players. With one and two the same seed gives the same game to the last number. No new men, no more damage, no shorter warning, nothing in `src/sim`.

## What stands
| Mission | Where | What is different with three and four |
|---|---|---|
| 10 | `dark.ts`, act `power` | The men in the dark come out of the nearest dark places, left and right in turn. A man on his way takes nobody's turn before he is within 10 m, at most three on their way beside those |
| 08 | `fight.ts`, act `herald` | After the second wound the three of the second lot who shoot come up the east ramp, not all seven up the west one |
| 16 | `fray.ts`, act `wall` | Each player has four men of his own who may come, and one with a crossbow. Before, four players shared nearly the same four |

One commit each, any order, each with its notes and tests. Hashes, proof and the orders for the testers are in `STATUS.md`.

## What was found
One game each with four, seed 1, on cloud/next 41800018 with a06459f2 and 743baaa7. The three lines for each mission are in its NOTES.md.
- **10:** the downs are the judge's, all ten in that game, nine of them in the hall. In `wire`, `drag` and `power` nobody lost any health. In `wire` and `drag` the men do arrive and are shot at arm's length: bringing them nearer would change nothing there.
- **08:** everybody starts 2 to 16 m away. Archers do the harm, 854 of 909 health in the three fights.
- **16:** `wall` had 34 men in the field and 1.45 different men for each player. `quad` has somebody within 10 m for 188 of 199 dangerous seconds and most of the downs. Left alone, and so is `breach`.

## Learnt
- **The lab's players never shoot at a man in a pose** (`person.ts:92`), people do. A man who walks in a pose for longer before he is let go looks better in the count and is not better in the game. I did not use that.
- `hidden` in `director.ts` calls everything within 12 m seen, and so in the theatre nearly every door. My first version for 08 brought them through a side door only if nobody could see it: in a whole game with four it never happened. **Compare the hash with four as well: the same hash means the change does nothing.**
- Four at the cord in 10 who all look at the Square: nobody comes at all, before and after. See "Needs from others" in STATUS.md.
- Not every man has to be brought nearer. In 16 enough were called for, only the same ones four times.

## Tool
`tools/lab/zz-where.ts <mission id> <crew> <seed>` writes one line of JSON, `… table <files>` prints it. `WHERE=20` lists who stood how far off while nobody was near, `LOST=<act,act>` where each man began and fell, `TRACE=<act>` a line every five seconds, `START=<act>` and `UNTIL=<act>` play only a part. The table has a hash over all positions and healths of every second: equal hash, same game. One whole game takes one to three minutes.

## Open
One test of 08 is red since the pressure commits, with or without my change: a soldier drops off the gantry in the last scene with four. What is known is in STATUS.md, "Needs from others".

## Next
1. The count. Bars and what I expect are in STATUS.md. Look hard at the restarts in 16.
2. If 10 stays under 2: the judge decides it, not the soldiers. Rather leave it.
3. If 16 stays under 2: `wall` once more. The next brake is `AT_ONCE` with the pause after a wound (`AFTER`), and both are the lead's to change.
