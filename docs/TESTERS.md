# Manual for testers
You count what happens in the game. You do not design it, repair it or judge it. You get an order, run commands on your cloud machine, and answer with a table. Follow this page exactly. If the order says something else than this page, the order wins.

**Never write a word about fun.** A number outside the bar is reported, not explained away. You change no file, commit nothing and push nothing.

## Start
```sh
git fetch origin build && git checkout --detach <commit from the order>
git log -1 --format=%h            # must be the commit of the order
git status --porcelain            # must print nothing
tools/cloud/setup.sh --no-check   # about two minutes, once for every machine and every commit
```
If one of these goes wrong, stop and report it.

## How to run something
Every count runs through one script. It works on by itself, keeps every answer, and repeats a broken run once.
```sh
tools/lab/testers.sh one <name> <command …>    # one count from an order; choose a new short name each time
tools/lab/testers.sh a                         # the fixed list of the first machine (last section)
tools/lab/testers.sh b                         # the fixed list of the second machine
tools/lab/testers.sh show                      # what is there so far
```
- Set the time limit of the command to ten minutes. After nine minutes the script ends with code **4**: that means "not done yet". **Call the same command again at once**, until it ends with 0. Do not wait in between, a machine without work goes to sleep.
- **One count at a time.** Each one already uses all four processors. Two side by side are slower and may break.
- Results: `reports/testers/<commit>/<name>.txt`, and what broke in `<name>.err`.
- Code 1 in `<name>.code` is an answer: something is outside the bar. `BROKEN` means it broke twice: report it with the last three lines of `<name>.err`. Do not try a third time.

## What is counted
`04` stands for the mission, 01 to 16. `all` instead of `04` counts all of them. "Time" is for one mission on a free machine, with three seeds.

### 1. Moments: does everybody see the big moment?
`tools/lab/testers.sh one moments-04 npm run -s lab -- moments 04 --draw --seeds 3` · time: 3 to 5 minutes

Seven kinds of player come to it: plays along, looks away, stops, runs back, shoots elsewhere, goes down, stays behind. For each step the report says how many of the seven saw it, once for each seed: `mast 3/5/5`.
- **Bar:** a step passes with 6 of 7 or more in two of three seeds, if the one who missed it is "runs back". 5 of 7 is a **near miss**: write "near miss", it still fails.
- **The first hit and the finish may be missed by nobody.** The last lines of the report name these two steps of every mission, and who missed them. MISSED there is OUTSIDE, also if the step passed above.
- Copy: every step with its three numbers. For each step that fails: the kind of player, the seed and the percent. "never began", "out of reach" or "has no big moment yet": copy the sentence.
- **Something in the way** (after "Something within 1.5 m of the lens"): share of a step's pictures in which something close hides the player or the thing that falls, once for each seed. **Bar:** under 5 % in two of three seeds. It never makes code 1. Copy every line that begins with `over` as it is, and the line `under`. Things that are only drawn (ropes, smoke, flags) are not in it: a low number does not prove a clear picture.

### 2. Whole games and acts: is it too easy, too hard, too empty?
`tools/lab/testers.sh one acts-04 npm run -s lab -- acts 04 --seeds 3 --crews 1,4` · time: 3 to 5 minutes

Somebody who plays like a person plays the whole mission, alone and with four. Only one act: add `--act <name>`; it plays the whole game all the same and prints that act.

| Number in the report | What it means | Bar |
|---|---|---|
| downs in ten minutes | downs of **one player** in ten minutes of their play, falls included. The same number in every order and every tool | alone **1 to 2.5**, with four **2 to 4.5** |
| finished | games that came to the end | all of them |
| minutes | length of the game | 10 to 14 |
| longest quiet | seconds with no enemy near, no wound, nobody speaking, nothing new | 60 at most |
| put at the goal | the player stood still for two minutes and had to be helped | never |
| near, attacks, health a minute (each act) | share of the time with an enemy within 25 m; share in which somebody strikes or shoots; health lost | from the order |

Copy: the line under each heading, and the row of every act the order names. For "longest quiet" and "put at the goal" also the time and the seed.

### 3. People and soldiers who show nothing, and blocked pictures
`tools/lab/testers.sh one blocked-04 npm run -s lab -- blocked 04 --seeds 3` · time: 2 to 3 minutes

| Line in the report | What it means | Bar |
|---|---|---|
| `hidden for … %` | the player is hidden behind something | none: number and three worst places |
| `more than half of the picture filled …` | something near fills the picture | none: seconds and three worst places |
| `within 12 m of a death …` | share that shows nothing, soldiers and people apart | **below 15 %**, each |
| table `close`, `between`, `about` | seconds: somebody fills the picture, somebody hides the player, the player has nothing to do | none: the sums and the worst of each |

Not counted as a fault: "holding on purpose" and "head and eyes only, on purpose". This count never ends with code 1, so read the numbers. Below ten people or soldiers in total, write "too few to say".

### 4. Tests: red or green
`tools/lab/testers.sh one tests node tests/run.mjs` · time: about 15 minutes for all of them. A single file: put its path at the end.

- **Bar:** no test is red that was green in the build before. Tests that were red before are listed too, apart.
- Compare by the **name of the test**, not by the number of red ones. The order brings the list of the build before. If it does not, say so, and run only the red files again on the commit before (`git checkout --detach <commit before>`, setup, run, then back).
- **"not finished after 240 s" is not red.** The machine was too busy. Run these files again by themselves (`node tests/run.mjs <file> <file>`), and only that answer counts.
- Copy: how many pass, fail and are left out, and the name and first line of the error of each red test.

### 5. The short check of a mission
`tools/lab/testers.sh one lab-04 npm run -s lab -- 04 --budget 480` · time: 9 minutes. Only when an order asks for it.

Plays many short games and looks for crashes, players who are stuck, and rules that are broken. **Bar:** no failure. Copy each failure with its mission, seed and second, and the last line (how many games, how many had no time).

## The order you get
```
commit:   1a2b3c4d          before: 9f8e7d6c (or: numbers of the build before)
count:    moments | acts | blocked | tests | lab | list a | list b
mission:  04                act: siege (or: all)
kinds:    all seven, or alone and four
seeds:    3
bar:      this page, or: siege near ≥ 60 %, attacks 8 to 20 %
```
If the commit, the count or the mission is missing, ask once. If the bar is missing, use this page; if it has none either, write the number and "no bar".

## The answer you give
```
Commit 1a2b3c4d, no changed files. Seeds 1, 2, 3.
| Mission, act | Number | Before | Now | Bar | Result |
|---|---|---|---|---|---|
| 04 siege | downs in ten minutes, alone | 0.4 | 1.3 | 1 to 2.5 | ok |
| 04 "midnight" | step mast, seen by | 3/5/5 | 6/7/5 | 6 of 7 in two seeds | ok, seed 3 near miss |
Look at: 04, seed 2, 6:41, act siege: 71 s quiet.
Did not run: nothing.   (or: blocked 09, broke twice, "<last lines>")
```
"Result" is one of: ok, near miss, OUTSIDE, no bar, did not run. "Before" is "not counted" if nobody has the number. Never guess one. No long logs: write where the file lies.

## Traps that make a count worthless
1. **Wrong commit or changed files.** The script says "CAREFUL: files differ". Then say it in the first line of the answer.
2. **The old walk.** Numbers from before commit `93d394b2` are from another game. Never put them under "Before".
3. **A player who stands still.** "put at the goal" or a game that is not finished: its downs and minutes say little. Report the standstill first.
4. **Old recordings.** Play new games. Never count a recording (`blocked <report>`) of another build.
5. **Two seeds only.** One or two seeds are chance. Three, always the same: 1, 2, 3. If one is missing, write "only two seeds" beside the number.
6. **Nothing played.** "0 games", "did not run" or an empty file has shown nothing. That is not "ok".
7. **Another player.** Compare only numbers made with the same command. `--who stranger` or `--who quiet` is another player. So is every game played before 7dffbea6 (25 December): from there on the lab's player looks for walls from himself on, and not from 2.6 m before the lens. That goes for `acts`, `moments` and `blocked`.

## What is counted on every build before it goes to people
Two machines side by side, each alone with its list (measured on 24 December on two cloud machines with 4 processors: list a 85 minutes, list b 83 minutes, never less than 7.8 GiB of memory free): the first runs `tools/lab/testers.sh a`, the second `tools/lab/testers.sh b`. In the order of importance:
1. **Tests** (a): nothing red that was green before.
2. **Moments** of every mission, three seeds (01 to 09 in a, 10 to 16 in b).
3. **Whole games** of every mission, alone and with four, three seeds (b): finished, nobody put at the goal, downs, quiet, minutes.
4. **People, soldiers and blocked pictures** of every mission (a). One seed only: add up all missions for the 15 %. A single mission over 15 % is counted again with three seeds.

If the time runs out, the rest of the list did not run: say so. The answer has one table for each of the four, with every mission in it.
