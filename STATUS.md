state: ready
step: network matrix on 86eaa4c4 is running, net3/ is PARTIAL. Balance (balance/) and the old matrix (net/, 0d072bad) are finished. net2/ was stopped as you asked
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
## Measured: network, missions 09 to 12, commit 0d072bad
All 28 jobs ran; none ended with an error, none took more than twenty minutes. Outputs in `net/`. Each cell is one run.
`--tour 30`:
```
mission                 ping  runs  minutes  >5cm/min  >30cm/min  jumps  KB/s  top 5 s  not heard  late
09-top-down               20     1      3.6      19.3       6.65     80  14.0     34.1         21     0
09-top-down               80     1      3.6      15.7       2.72     19  13.7     29.9          0     0
09-top-down              150     1      3.6      40.2       6.10     40  15.2     38.7          0     0
10-epiphany               20     1      3.1       6.2       2.21     21  23.3     39.6         17     2
10-epiphany               80     1      3.1       9.8       3.27     23  23.4     39.9          0     0
10-epiphany              150     1      3.1      17.7       6.13     35  23.6     40.3          0     0
11-last-mile              20     1      3.1      45.4       1.30      0  13.0     29.8          2     0
11-last-mile              80     1      3.1      21.6       2.48      2  10.8     26.0          0     0
11-last-mile             150     1      3.1      41.8       2.40      2  11.9     26.4          0     0
12-quiet-floor            20     1      2.6       3.4       0.11      0   6.8      9.8          4     2
12-quiet-floor            80     1      2.6       5.7       0.36      0   7.2      9.7          0     0
12-quiet-floor           150     1      2.6       6.7       0.78      0   7.6     10.7          0     0
```
`--minutes 12` (a run ends when the mission is finished):
```
mission                 ping  runs  minutes  >5cm/min  >30cm/min  jumps  KB/s  top 5 s  not heard  late
09-top-down               20     1      4.5       9.8       1.45     16  13.9     33.0         21     0
09-top-down               80     1      3.9       8.9       1.94     18  13.6     39.5          0     0
09-top-down              150     1      3.5      69.2      14.90     26  13.9     33.4          0     0
10-epiphany               20     1      5.2       4.4       2.27     36  19.4     39.6         17     4
10-epiphany               80     1      3.6       4.0       1.19      5  20.5     39.9          0     0
10-epiphany              150     1      9.7       8.2       2.56     29  15.8     40.3          0     0
11-last-mile              20     1     12.1       6.8       0.70      6  10.1     29.8          2     0
11-last-mile              80     1     12.1      10.6       2.45      9   8.6     17.9          1     6
11-last-mile             150     1     12.1      12.2       2.89      7   9.9     25.0          0     0
12-quiet-floor            20     1     12.1       3.2       0.38      0   6.6     10.9          4     4
12-quiet-floor            80     1     12.1       5.4       0.86      1   7.2     12.0          0     0
12-quiet-floor           150     1     12.1      16.2       4.30      1   8.1     16.5          0     0
```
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
