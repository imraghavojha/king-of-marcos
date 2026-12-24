state: working
step: second step of the crew task, the table. All 32 games with four players are in crew/ (sum-4.txt is the table, pages/ one page a game); one, two and three players are still being played on f295c93c
## Has each of four friends a part to play? The tool
`tools/lab/crew.ts` plays a mission with one to four persons and writes down, twice a second, what each of them does, what there was to do within 45 m, and what the others did meanwhile.
- One game: `node --experimental-strip-types tools/lab/crew.ts 09-top-down --crew 4 --seed 1 --raw game.jsonl`. Then `sum *.jsonl` for one table of many games, `show game.jsonl` for a page again without playing.
- For each act and player: something that counts (fights, uses, carries, drives, climbs, distracts, helps up, plays his part in a big moment), walks behind, nothing. Also the longest time without anything that counts, with place and second; how far apart; when two are needed at once and what the others do; who has each step of the big moment on his screen (the game's own camera, as in `lab moments`); who lies on the ground, how long, and how fast a standing friend could get there by the way he has to go.
- **What it cannot see.** Bots all walk to the same goal. They do not split up, talk, or notice that a friend could use them elsewhere. So what they did and what was there to do are measured apart: where nothing was there, people would find nothing either. Time in which the bots lost their way is marked and never counted as waiting. None of this says whether it is fun; only people can.

## Measured: answers to strong habits, missions 11 to 16
Clean checkout of 77ac5f7d, `tools/lab/answers.ts`, one player, seeds 1 and 2, the four pairs of habits, 12 minutes at most. **All 48 games ran**, none ended with an error (the longest took 59 s). Raw lines: `balance4/all.txt`, summary: `balance4/sum.txt`.
```
mission                   games  seen in  groups sent  two at once
11-last-mile                  8       0%          0.0          0 s
12-quiet-floor                8     100%          2.4         34 s
13-bus-loop                   8      88%          4.5         68 s
14-office-hours               8     100%          4.0          0 s
15-open-gym                   8      63%          1.1          0 s
16-first-day                  8      25%          0.9          0 s
all                          48      63%          2.1        102 s
```
**An answer was seen in 30 of 48 games.** Bots play, two games for each cell.

| mission | games with an answer seen | games in which one was wanted at all | seconds wanted, mean |
|---|---|---|---|
| 11 | 0 of 8 | 2 | 52 |
| 12 | 8 of 8 | 8 | 302 |
| 13 | 7 of 8 | 8 | 405 |
| 14 | 8 of 8 | 8 | 274 |
| 15 | 5 of 8 | 7 | 165 |
| 16 | 2 of 8 | 2 | 32 |

**What became of the groups** (`became`, all 48 games). Taken on: 74 times by men who live there (`at home`, in 31 games), and by 20 of the 93 groups that came while an answer was wanted (`answer`, in 15 games). Why the other 73 did not:

| reason | groups | games |
|---|---|---|
| not asked: fuse | 13 | 11 |
| no place | 12 | 10 |
| two in a row | 12 | 10 |
| somebody else was sent | 11 | 7 |
| not in this act | 10 | 6 |
| another one is still there | 7 | 5 |
| the same goal again | 5 | 5 |
| not asked: bell | 2 | 2 |
| not asked: drum | 1 | 1 |

No reason stands out. `fuse` is the first by a hair, 8 of its 13 in mission 14.

What I see in it:
- **Where nothing was seen, mostly nothing was wanted.** In 13 of the 18 games without an answer `wanted` is 0 s: the army never had a habit to answer, so no reason appears in `became` either. That is 6 of 8 games in mission 11 and 6 of 8 in mission 16, and one in mission 15. As I read `review()`, the habit was then below the threshold every time they looked. No act of these missions switches the answers off.
- Mission 11: in the two games in which an answer was wanted (`run,wheels`, 186 and 234 s) nobody took it on: once `no place`, once no group came while it was wanted.
- Men who live there carry most of it: 74 of 94.
- **The answer is often to another habit than the one the game began with.** One of the two given habits was answered in 19 games, only another one in 11. Of 12 games each: indoors 7, still 6, officer 4, roof 2, blast 1, **far, run and wheels 0**. In all 48 games no answer to `far`, `run` or `wheels` was ever seen.
- Two at once, which the head of the tool says should never be: 34 s in mission 12 (`still,blast`, seed 1) and 68 s in mission 13 (`roof,indoors`, seed 2).
- In three games men took an answer on and nobody saw it: 13 `run,wheels` seed 1, 15 `still,blast` seed 1, 15 `far,officer` seed 2. In the last one `sent` is 1 but `became` is empty, so one way of taking it on is not counted.
## Measured: balance, missions 01 to 04
Clean checkout of build 8529f1c2. **All 144 games ran and all 144 are in the table**; none ended with an error, none was stopped (the slowest took 146 s). Four at a time. `balance/all-01-04.txt`, `balance/sum-01-04.txt`.
```
                          games  downs/10 min/player  encounters/10 min  same group  same goal  hurt/min  unseen
01-quiet-hours               36                  2.4                3.2          5%         3%        28     16%
02-toll-road                 36                  2.5                9.3          5%         6%        35     24%
03-dine-in                   36                  0.4                3.3          0%         0%        18     36%
04-new-year                  36                  4.2                0.0          0%         0%        81     12%
all                         144                  2.4                3.9          4%         4%        40     18%
easy, 1 player               12                  2.3                2.7          0%         0%        40     12%
easy, 2 players              12                  2.1                3.3          0%         5%        37     12%
easy, 3 players              12                  0.7                3.7          0%         0%        26     17%
easy, 4 players              12                  1.5                4.5          7%         4%        32     24%
hard, 1 player               12                  3.8                3.8          9%         0%        51     12%
hard, 2 players              12                  2.6                4.4          4%         0%        49     16%
hard, 3 players              12                  3.1                5.2          3%        10%        41     17%
hard, 4 players              12                  3.5                5.0          3%         7%        49     20%
regular, 1 player            12                  2.9                2.5          7%         0%        45     20%
regular, 2 players           12                  2.2                4.0          0%         8%        41     18%
regular, 3 players           12                  2.1                3.7          9%         5%        40     15%
regular, 4 players           12                  2.8                4.3          4%         8%        44     20%
```
What I see in it, three seeds for each cell, bots only:
- **Mission 04: not one encounter in 36 games of five minutes**, and yet the most downs of the four (4.2). Alone 6.7 / 8.7 / 8.7 on easy / regular / hard, with four players 1.2 / 2.8 / 4.0: it is hardest for one.
- Mission 01 the other way round: alone 0.0 / 0.7 / 1.3, with four players 2.8 / 6.3 / 4.8.
- Easy against regular: hardly any difference alone and with two (2.3 to 2.9, 2.1 to 2.2), a clear one with three and four (0.7 to 2.1, 1.5 to 2.8). Mission 03 is almost free of downs on every level.
## Measured: network, missions 09 to 12, old (0d072bad, `net/`) against new (86eaa4c4, `net3/`)
**All 28 jobs ran on both sides. No job stopped on an error, none took more than twenty minutes** (the longest 284 s). `net2/` was stopped after your correction and is not on the branch. The plain tables of `evening.ts sum` are in `net/sum-tour.txt`, `net/sum-play.txt`, `net3/sum-tour.txt`, `net3/sum-play.txt`.
Test files on 86eaa4c4, each once: `life.test.ts` 8 of 8, `moments.test.ts` 19 of 19, `together.test.ts` 12 of 12. **Nothing fails, nothing was skipped.** Outputs: `net3/test-*.txt`. They play mission 13 and small stages, not 09 to 12.

Old → new. `tour` is 30 s in every act, `play` up to 12 minutes or until the mission is finished.

| run | mission | ping | >5cm/min | >30cm/min | of these on foot | jumps | jerks/min | KB/s | not heard | late | minutes |
|---|---|---|---|---|---|---|---|---|---|---|---|
| tour | 09-top-down | 20 | 17.4 → 5.2 | 6.65 → 0.22 | 5.78 → 0.22 | 80 → 0 | 13.1 → 0.6 | 14.0 → 14.3 | 21 → 21 | 0 → 0 | 3.6 → 3.6 |
| tour | 09-top-down | 80 | 12.0 → 8.6 | 2.72 → 0.70 | 1.96 → 0.31 | 19 → 1 | 6.3 → 4.6 | 13.7 → 12.9 | 0 → 0 | 0 → 0 | 3.6 → 3.6 |
| tour | 09-top-down | 150 | 38.1 → 6.5 | 6.10 → 0.90 | 4.04 → 0.00 | 40 → 8 | 8.7 → 2.2 | 15.2 → 14.0 | 0 → 0 | 0 → 0 | 3.6 → 3.6 |
| tour | 10-epiphany | 20 | 3.8 → 18.6 | 2.21 → 0.26 | 0.18 → 0.26 | 21 → 0 | 7.8 → 5.6 | 23.3 → 21.8 | 17 → 17 | 2 → 2 | 3.1 → 3.1 |
| tour | 10-epiphany | 80 | 7.7 → 10.9 | 3.27 → 2.09 | 0.20 → 1.09 | 23 → 12 | 7.8 → 5.3 | 23.4 → 22.4 | 0 → 0 | 0 → 0 | 3.1 → 3.1 |
| tour | 10-epiphany | 150 | 15.2 → 11.5 | 6.13 → 1.91 | 1.64 → 1.05 | 35 → 5 | 12.3 → 5.2 | 23.6 → 23.1 | 0 → 0 | 0 → 0 | 3.1 → 3.1 |
| tour | 11-last-mile | 20 | 13.7 → 19.5 | 1.30 → 0.78 | 0.00 → 0.00 | 0 → 0 | 4.4 → 1.2 | 13.0 → 12.9 | 2 → 2 | 0 → 0 | 3.1 → 3.1 |
| tour | 11-last-mile | 80 | 17.4 → 23.1 | 2.48 → 3.26 | 0.30 → 1.00 | 2 → 2 | 3.2 → 1.4 | 10.8 → 14.1 | 0 → 0 | 0 → 0 | 3.1 → 3.1 |
| tour | 11-last-mile | 150 | 13.9 → 10.5 | 2.40 → 2.10 | 0.65 → 0.19 | 2 → 2 | 3.6 → 3.5 | 11.9 → 12.8 | 0 → 0 | 0 → 0 | 3.1 → 3.1 |
| tour | 12-quiet-floor | 20 | 1.6 → 3.6 | 0.11 → 0.10 | 0.11 → 0.10 | 0 → 0 | 5.0 → 4.0 | 6.8 → 7.1 | 4 → 4 | 2 → 2 | 2.6 → 2.6 |
| tour | 12-quiet-floor | 80 | 3.7 → 5.5 | 0.36 → 0.98 | 0.36 → 0.98 | 0 → 0 | 3.7 → 2.2 | 7.2 → 7.4 | 0 → 0 | 0 → 0 | 2.6 → 2.6 |
| tour | 12-quiet-floor | 150 | 4.6 → 8.0 | 0.78 → 0.80 | 0.39 → 0.80 | 0 → 0 | 3.0 → 2.7 | 7.6 → 8.3 | 0 → 0 | 0 → 0 | 2.6 → 2.6 |
| play | 09-top-down | 20 | 7.1 → 3.8 | 1.45 → 0.40 | 1.01 → 0.32 | 16 → 1 | 5.6 → 1.5 | 13.9 → 13.3 | 21 → 21 | 0 → 0 | 4.5 → 3.3 |
| play | 09-top-down | 80 | 8.8 → 5.4 | 1.94 → 0.79 | 1.32 → 0.32 | 18 → 0 | 3.2 → 1.9 | 13.6 → 14.6 | 0 → 0 | 0 → 0 | 3.9 → 3.5 |
| play | 09-top-down | 150 | 69.2 → 12.3 | 14.90 → 0.37 | 3.48 → 0.07 | 26 → 1 | 6.7 → 0.9 | 13.9 → 12.6 | 0 → 0 | 0 → 0 | 3.5 → 3.9 |
| play | 10-epiphany | 20 | 4.4 → 4.3 | 2.27 → 1.19 | 0.05 → 0.08 | 36 → 4 | 8.7 → 5.1 | 19.4 → 18.9 | 17 → 17 | 4 → 2 | 5.2 → 3.1 |
| play | 10-epiphany | 80 | 3.9 → 5.6 | 1.19 → 1.05 | 1.02 → 1.05 | 5 → 0 | 1.8 → 0.7 | 20.5 → 21.4 | 0 → 0 | 0 → 0 | 3.6 → 2.9 |
| play | 10-epiphany | 150 | 8.1 → 6.2 | 2.56 → 1.13 | 1.07 → 0.96 | 29 → 4 | 4.3 → 3.1 | 15.8 → 19.3 | 0 → 0 | 0 → 0 | 9.7 → 5.2 |
| play | 11-last-mile | 20 | 5.5 → 7.4 | 0.70 → 0.73 | 0.19 → 0.18 | 6 → 0 | 2.8 → 2.3 | 10.1 → 9.5 | 2 → 36 | 0 → 0 | 12.1 → 12.1 |
| play | 11-last-mile | 80 | 9.8 → 8.8 | 2.45 → 0.78 | 0.66 → 0.14 | 9 → 1 | 2.1 → 1.5 | 8.6 → 11.7 | 1 → 0 | 6 → 0 | 12.1 → 12.1 |
| play | 11-last-mile | 150 | 10.7 → 8.8 | 2.89 → 1.28 | 0.50 → 0.29 | 7 → 0 | 3.0 → 1.2 | 9.9 → 9.1 | 0 → 27 | 0 → 0 | 12.1 → 12.1 |
| play | 12-quiet-floor | 20 | 3.1 → 2.8 | 0.38 → 0.22 | 0.36 → 0.22 | 0 → 4 | 5.6 → 3.9 | 6.6 → 7.2 | 4 → 4 | 4 → 4 | 12.1 → 12.1 |
| play | 12-quiet-floor | 80 | 5.3 → 5.7 | 0.86 → 1.31 | 0.81 → 1.01 | 1 → 0 | 6.3 → 5.0 | 7.2 → 6.8 | 0 → 0 | 0 → 0 | 12.1 → 12.1 |
| play | 12-quiet-floor | 150 | 15.9 → 5.3 | 4.30 → 0.72 | 2.04 → 0.72 | 1 → 0 | 3.3 → 4.6 | 8.1 → 7.7 | 0 → 0 | 0 → 0 | 12.1 → 6.6 |

**The test itself has changed between the two commits**, so not every column compares the game alone:
- `>5cm`: the new test leaves out who is put somewhere, gets in or out, or is dead. I have worked out the old numbers by the same rule here; `net/sum-*.txt` has them as they were printed.
- `>30cm` and `jumps`: the new test no longer judges anybody who is dragged, held, lifted, or on a rope, nor passengers. A part of the gain is this. **"Of these on foot" (on foot and in a crowd) is the fair column**, nearly the same rule on both sides.
- `not heard`: the new test also counts projectiles, hooks and `moved`. The 36 and 27 in mission 11 are crossbow bolts (and at 20 ms the two of tick 1), so they are not a loss against the old state. The numbers at 20 ms (21, 17, 2, 4) are the same on both sides and all from tick 1, before anybody has begun.
- One run for each cell. A difference in a single row can be chance.

**Better**
- Mission 09, clearly and in all six runs: corrections over 30 cm on foot from 1.0 to 5.8 a minute down to 0 to 0.3, jumps from 199 to 11 in all.
- Jumps over 2.5 m, all 24 runs together: 376 → 45 (a part of it is the rule above).
- Jerks of the picture: fewer in 23 of 24 runs.
- Mission 09, somebody away for more than two minutes: 192 panels differed for two friends, now good.

**Worse, or not mended**
- Mission 09, `late`: "three seconds after the fourth came: 192 panels stand differently for friend 0" (1, 2 and 3 as well). Before, only a told thing was missing there. The number is the one that the case `back` had before.
- Mission 09, `loading` (a new case, so no old value): "after twenty seconds of loading: 44 panels stand differently for friend 0" (1 and 2 as well).
- Mission 09, `asleep`, the same as before: "the tab is in front again: 84 panels stand differently for friend 0" (1 and 2 as well).
- Mission 09, walls: in all six runs on both sides everybody had at some moment at least 190 panels that stood differently. In the new run `play` at 150 ms two friends had 940.
- Mission 10, `stall`: "after three dead seconds: friend 1 knows 14 of 15 things that were told". It was good before.
- Small corrections (5 to 30 cm) on foot are more frequent in some runs: mission 10 `tour` at 20 ms, 14 → 206 of them. In all, `>5cm` is lower in 14 runs and higher in 10.
- Mission 12 at 80 ms and mission 10 `tour` at 80 ms: more corrections over 30 cm on foot than before (0.36 → 0.98, 0.81 → 1.01, 0.20 → 1.09).
- Mission 11, driver at the wheel: 27 → 60 corrections over 30 cm in six runs, but the worst is smaller (4.0 → 2.2 m). How long somebody drove differs from run to run.
- Mission 11 `tour` at 80 ms: one correction of 1828 m on foot, on both sides (1837 m before). Probably the jump of the tour to another act; I have not looked into it.

`life.ts`, all other cases: good, on both sides.
## Take over
- `src/sim/groups/`, `tests/sim/groups-*.ts`, `content/missions/yard/groups.ts`. `nest.ts` and its line in `index.ts` are yours and unchanged. Nothing outside of these was touched. You have the state of `e9abf43`; everything since then is better at showing its idea, and **two things were wrong on the way** (engineers stood about instead of building, and the drum of mission 6 waited for nobody; your own tests found both): take the tip of the branch, not a commit on the way.
- Tip against `e9abf43`: men stand straight behind the big shields and the front waits for them; fewer roles end a group when they are gone; phases have names your sound knows. Giving up was called `loose` and sounded like a bow being drawn. It is called `apart` now.
- Your line in `ground.ts` (errands out of sight) is in, with a test that fails without it.
- To try: `?mission=yard-shields`, `yard-drum`, `yard-riders`, `yard-engineers`, `yard-hooks`, `yard-archers`, `yard-falcon`, `yard-smoke`.
- For whoever writes the next plan: the last section of `src/sim/groups/README.md`.
- Units: no plan needs others than `BANDS` has. A handful of residents: new test `tests/sim/groups-residents.test.ts`, 24 random handfuls for each plan, with every goal. Either the plan begins with those who fit and the others stay as they were, or it does not begin at all and nobody is touched.
## Tested
- Groups: 112 tests, green. For each group one where it works and one for every way to break it, the same after a restore, somebody who joins late, one to four players, fair from the player's side (warning, at most one thing that takes control). With each patch alone and with `ready` and `men` together: green.
- All test files of the repository on this build (3f38f4c), without and with my branch: the same 21 fail on both sides (some because this machine lacks parts of the built assets), 1264 pass there and 1270 here.
- `npm run lab`, all 16 missions, 256 games each, **played on the build before this one (68df753)**, as were the numbers below: 244 finished on the build and 244 with my branch, mission by mission the same, with the same problems. With `ready` and `men` 242; the one game of mission 13 that hangs has no group near it. The build has my groups of `e9abf43` in it. Against a build with no groups at all I compared earlier, and no difference could be shown there either.
- `lab numbers`, 13 missions, 52 games each, what the bots got to see:

| | groups formed | main act shown | down in 10 min |
|---|---|---|---|
| my branch | 43 | 23 | 2.2 |
| with `ready` | 42 | 18 | 2.4 |
| with `ready` and `men` | 32 | 10 | 2.4 |

  All eight kinds came. Main acts on my branch: drum 8, shields 7, engineers 4, riders 2, archers 1, falcon 1, **hooks 0, smoke 0**: these two form, but are beaten or left behind before the throw or the rush.
- Forms when the director sends it between houses, distance to the player, eight games each: 4 to 16 m as it is, 21 to 34 m with `ready.patch`.
- Cost, 300 awake men and four players: bands and groups take 1.5 to 2.9 % of a tick with one to five of them at once, about 0.03 ms. A whole tick, p95: 1.37 to 1.41 ms without groups on this build, 1.32 to 1.62 with them, depending on how the fight goes. **So single fights are over the 1.5 allowed**, and the build alone is close to it. At most 0.7 KB of state for each group.
- 200 games with random goals, places and players: no crash, no broken number.
## Pictures, please
Each of the eight yards, player at [1458.5, -37, -240] looking north, 16:00, clear, 45 s of film with sound. They come 3 s after the start, from 38 m. What I want to know:
- Can one tell from 40 m, without the name, which group it is?
- `yard-shields`: do the gaps show when it opens? `yard-drum`: does one see the officer step out at the roll? `yard-hooks`: does the swinging before the shields look like swinging (it is the `operate` animation)?
- `yard-engineers`: do the mantlets look like something two men have just hammered together?
- `yard-smoke`: do men stick out of the clouds while they gather?
## Needs from others
Patches in `src/sim/groups/patches/`, each alone, in any order, each with a test that fails without it:
1. **`ready.patch`** (`bands.ts`, `population.ts`, one number in my `ground.ts`), owner of the soldiers: a group with a plan gets ready round the corner and waits there, up to ten seconds, instead of forming under the player's nose. I expected more main acts from it, and the bots did not see more (table above). What it does give is distance: nobody has a drum forming at his elbow. A matter of taste, so look at it in a yard with houses.
2. **`stones.patch`** (mission 09, `cloth.ts`, two lines): a bug that is there without my groups. `cloth/1` means both "player 1 carries it" and "stone 1 has been thrown". With player 1 or 2 on the ground after red cloth was hung, a stone comes in every tick for 2.4 s: 172 instead of 3 in its test. `tests/missions/top-down.test.ts` (four players) turned red on it with my branch on the build before the last, and green with this patch. On the present build it is green either way, by luck of the seed.
3. `men.patch` (`choice.ts`): big shields for those the idea depends on. **I advise against it as it is.** On an open field it helps a lot, but the groups get larger (six men instead of four for the engineers), so the director has room for a quarter fewer of them. Worth another look only if the limits of the acts go up.
Also:
- Missions with a group of their own called `riders` (02, 03, 07, 08, 13), `hooks` (03, 07, 13) or `shields` (09) never get the plan of that name. If they should: `plan: 'riders'` in that line.
- The director's announced `falcon` and `drum` (`specials` in `director.ts`) have these names as well, but no plan.
- `band/<plan>/there` says that they stand at the door, the captive or the cargo. What becomes of it is up to the mission; the plans free and take nothing themselves.
- Sound: `line` (spears down, the horses come next), `cry` and `quiet` (before the rush out of the smoke) have only the drum that every unknown phase gets.
- Lab: in mission 10 the player of the lab gets stuck in the hole at -180, -26.6, 727.7. In mission 07 a lone spearman stood stuck at 511, -40, 119 (seen on the build before this one).
## Open
- **I cannot judge whether it is fun, how it looks or how it sounds.** Nothing was rendered or heard. The tests show that it works and is fair, nothing more.
- In the open at 28 m a good shot still beats some of them before they have done anything: of 12 games each, engineers finished a wall in 5 and riders charged in 4, even with `men.patch`. They need corners.
- Groups are rare: less than one in a game of eight minutes, and 43 of them showed 23 main acts, several of these from the same group. On open ground a test proves each of them; in the missions `hooks` and `smoke` have not shown theirs once on this branch. If you want to see more of them, the lever is the director's limits, not the plans.
- A small effect on "big moments" that fail in the lab cannot be excluded: one other random number changes as many of them as the groups do.
- When a group breaks, those who come back are ordinary soldiers.
- Not built: meat for the dogs, taking a horse, naming the officer, stakes and platforms, wind other than storm, arrows on a fixed place.
- Of the sources in `SOURCES.md` I read only the excerpts a search shows, not the whole texts.
