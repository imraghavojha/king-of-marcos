state: working
step: second round: step cost, the floor under player 2, the leaning tower, a third way out of knocking

## Take over

Mission 9 is in acts now: `roof` → `knocking` → `cloth` → `out` → `look`. Everything is on `cloud/top-down`.

- `content/missions/09-top-down/`: `index.ts` acts, `tower.ts` the seven stages, the stone beside whoever stands still, the end and falling, `cloth.ts` the red cloth, `people.ts` guard, climbers, sewers, hospital, runners, `places.ts` every place, floor, window, pile and course piece. `stages.ts` is unchanged.
- `src/client/stage/missions/09.ts` and `09-floors.ts`: the staging. `09-floors.json` is unchanged.
- `src/client/stage/film/scenes/top-down.ts`: opening and ending. It is entered into `SCENES` from `09.ts`, because `film/index.ts` is not mine.
- `content/missions/SIGNALS.md`, section 09, and `NOTES.md`.
- `tests/missions/top-down.test.ts`.

## Tested

`npm run lab -- 09 --seeds 3 --budget 300`, 34 games:

```
09-top-down
player       finished  by accident  quiet s   KB/s  step ms   broken rules
control      1 of 1                       0     15      6.2   1
wanderer     3 of 3                       0     23      8.0   
jumper       3 of 3                       0     29     14.4   2
sitter       3 of 3                       0     30      7.0   
runner       3 of 3                       2     20      7.3   
vandal       3 of 3                       2     20      7.4   
driver       3 of 3                       2     20      8.1   
speedrunner  3 of 3                       0      9      7.2   
backtracker  3 of 3                       0     22      6.3   
trespasser   3 of 3                       0     31      7.5   
pair         3 of 3                       0     31      7.4   4
pacifist     3 of 3                       0     23      7.5   2 3
  1  too few ways in     knocking                    1 games   2 separate ways between "knocking" and the rest, three are needed   (145, -4, 60) 0:00 control 1
  2  slow                roof                        3 games   30 steps take longer than the 33 ms they may take, twice in a row, the longest 90 ms   (140, 8, 70) 1:46 jumper 3
  3  soldiers stacked    look                        1 games   two men in one place for 3 s   (105, -30, 40) 3:29 pacifist 3
  4  soldiers stacked    cloth                       1 games   two men in one place for 3 s   (151, -37, 134) 0:34 pair 3

34 games, 130 minutes of play in 190 s (597 s of computing). Lists: content/missions/<mission>/LAB.md
```

All 34 finish, none by accident, never quiet for more than 2 s. What is left on the list, with its proof:

1. *Too few ways* in `knocking`: the lab sees only the two stairs. The nets and the tipping floor lead out as well; the test "the nets carry somebody down from eight" and the lab's own runner use them.
2. *Slow* on the roof: `Game.restore` after a death. Replayed alone, every step above 33 ms in that report is a restart. In the other reports there was one other step above it, in `cloth` at 38 s, whose cause I have not looked for.
3. *Stacked* in `look`, tower metres (41.4, 5.7), and 4. in `cloth`, (−50.6, 54.5): both pairs are `out/street`, the engine's own population. Replayed, these four men were only ever in poses 1, 3, 4, 5 and 8. The mission moves men in pose 7, and its own groups; it has not touched them.

Other checks:

- `npx tsc --noEmit`: clean.
- `tests/missions/top-down.test.ts`: 24 of 24. Crews of one, two and four to the end with no floor falling under anybody living or downed, three ways out, the cloth on three sides, late joiner, four split over both stairs, the staging without doubles or lost positions, no camera in a wall.
- `tests/sim`: 291 of 291. `b-game`: 18 of 18.
- `all`: 25 of 26, `c-signals`: 3 of 5. The three failures are missions 13 and 14.
- `tests/stage/stage.test.ts`: 29 of 35. Five of the six failed before I began, "dam warning, thermos" among them, on mission 7. "Court performances" is new and comes from this rewrite, see Needs.
- Not looked at by anybody yet: how any of it looks or sounds. That needs the pictures.

## Pictures, please

World metres, camera → target. 09:12, weather as the mission sets it.

1. **Step 1, acts.** Film of real play from the start of `roof` to `look`, one player. Does a person who has never seen it know where to go on each floor, without reading more than the goal?
2. **Step 1, the ramp.** In `out`, (113.8, −31.2, 47.2) → (106.0, −30.9, 40.9). Is it visible as a way out of the ground floor, and does the timber look like timber?
3. **Step 3, the lesson.** In `knocking`, (142.7, −2.0, 63.6) → (132.4, −2.5, 56.6), from the signal `banner/up` for eight seconds. Is it clear that they hit their own man because he is holding red?
4. **Step 3, the cloth.** In `cloth`, (140.4, −16.7, 59.9) → (142.9, −17.4, 66.7): is five red at a glance, and do the rolls look like something to pick up? Then at a window on six, (136.2, −13.0, 67.4) → (120.6, −32.9, 93.8), from `cloth/hung` for ten seconds. Is the carried roll good on the shoulder, seen by a second player?
5. **Step 3, afterwards.** (115.0, −30.9, 102.0) → (125.0, −31.9, 88.3) after `cloth/took/front`. Does the slope of rubble look like the canopy that stood there? It is built from plaster slabs.
6. **Step 5, eight.** In `knocking`, (146.9, −5.7, 64.7) → (137.2, −6.4, 71.2), from `eight/groan` for twelve seconds, and once through the eyes of the player who slides. Does the piece that tips look like the floor that was there, or can the moment of the exchange be seen? Do the slabs flicker against each other?
7. **Step 6, the opening.** All 10.5 s. Is the cup on the coping and not in it, are the rings visible, does it read as "something hits the building"?
8. **Step 6, the ending.** All of it, from `look/back`. Is it black before the tower reaches the ground? Does the sheet of paper come across by sound alone?
9. **Step 4.** One still each: eleven (136.6, 5.3, 58.4) → (142.0, 4.6, 69.7), three (139.4, −24.0, 59.7) → (144.3, −24.7, 66.5). Known at a glance?

## Needs from others

- `src/client/stage/film/index.ts`: `roof: above, down` from `./scenes/top-down.ts` in `SCENES`. Until then `09.ts` does it with `Object.assign`. `ENDS` does not fit, because the fall is part of the last act.
- `src/client/audio/cues.ts`: a horn for `cloth/horn` (now `host/recall` is sent with it), a radio crackle for `radio/calls` and `radio/on`, a car horn for `van/horn` (now `cars/horns` is sent with it), and one sheet of paper landing (now `stacks/ledger`).
- `src/client/stage/lines.ts`: places for the speakers `surgeon` (the surgeon on three) and `driver` (the van; over the radio before that). They fall back to the party.
- `src/sim/nerve.ts`, `nerveTick`: a man in pose `flee` who hears a noise is put back on guard, because only spectators are let through before `b.pose[i] = POSED_GUARD`. A third of the ranks never got away. `if (b.pose[i] === POSED_FLEEING) continue;` beside the line for spectators would do; `runners` in `people.ts` works round it.
- `src/sim/army.ts`, pose `flee`: a man runs straight away from the first player and stops for good at the first obstacle, on top of the next one. `sidestep` in `people.ts` walks them round it for this mission.
- `src/sim`: a player who falls through a hole and steers back under the floor is pulled up onto its edge again, and again. Seen for about 25 s at the hole of six, tower metres (0.3, 5.1), 3 bots, seed 4. A second's pause after a grab that ended in a drop would do. The same for climb lines: letting go of a net catches it again at once.
- `src/sim`, `Land`: soldiers do not know course pieces and walk against them. `rubble` in `people.ts` cuts the squares out by hand.
- The engine takes a table top for a floor and puts people on it, who then walk on the spot. `tables` in `people.ts` puts them beside it.
- A priest who is the last of his group keeps walking to comrades he does not have, on one spot. The feast has no priest any more because of it.
- Soldiers on the hillside walk against the glass of the second floor under the bridge, tower metres (36.8, −1), three at a time for ten seconds.
- The lab does not count nets, holes or course lines as ways between acts. That is its "2 separate ways" in `knocking`: the third is the nets and the fourth the tipping floor.
- Going back to a checkpoint mends the whole tower in one step, 45 to 110 ms (`Game.restore` → `remap` → `Land.refresh`). That is the `slow` on the roof.
- `tools/city/heroes/jc-kellam`: the lobby's curved metal wall (panels 1709 to 1719) runs out through the outer wall beside the entrance, tower metres (8 to 12, 20.5 to 22). Between the two somebody could be shut in for good. The mission takes 1712, 1713 and 1714 out; other missions near the tower still have it.
- The client does not draw course pieces. I draw them from existing tiles. A broken concrete slab with reinforcement, a rope net and a bent window frame would do more than anything else for the look of eight.
- `tests/stage/stage.test.ts` still asks for steps of the old mission 9: lines 354 to 359 (`Wait for his keys`, `Look back`) and 426 to 431 (`Wait for his keys` with `flask`). Those lines can go; `top-down.test.ts` looks at the staging of the new one. "Court performances" fails because of it, "dam warning, thermos" already failed before, on mission 7.
- Weather: the plan wants torn cloud with a hard low sun from the south-east. There is only `overcast`.

## Open

From row 9 of `docs/SETPIECES.md`, what the engine does not carry yet:

- The whole tower does not lean. One piece of the eighth floor, 19.5 by 11 m, tips; the storeys above it stand still.
- What works: desks, chairs and men slide past you and end on six, you slide after them and can shoot, and there is an edge to jump from. Measured with six men on it: all six slid, one after the other, within four seconds.
- Looking back is a scene, not something you do with your own eyes, because the tower's last stages need the dark to end on.
- In the opening the plan has a hand take the cup. No body can do that yet, so the cup goes over the edge.
