# Lab commands and how to read them

Everything here plays the game without pictures. It finds hangs, crashes, clipping of bodies and changes in difficulty. It cannot say whether something looks, feels or plays well, and it turns nothing "verified" ([ACCEPTANCE.md](ACCEPTANCE.md)). On this Mac each command goes through `tools/heavy.sh`. More commands: [tools/lab/README.md](../tools/lab/README.md).

| Question | Command (04 = mission) | How to read it |
|---|---|---|
| Does a mission end, alone and with four? | `npm run lab -- acts 04 --seeds 3 --crews 1,4` | "finished": all. "put at the goal" means the player stood still for two minutes and was helped: that is a hang, look there first. Downs, minutes and quiet are hints about difficulty, their limits are our own guesses |
| Does it break when played badly? | `npm run lab -- 04 --budget 480` | each failure has mission, seed and second |
| Is the big moment seen? | `npm run lab -- moments 04 --draw --seeds 3` | seven kinds of players; which of them missed a step, and why |
| Who hides the player, who shows nothing? | `npm run lab -- blocked 04 --seeds 3` | places to look at, not a verdict |
| What passes through what? | `npm run lab -- contact 04 --seeds 2 --crews 4` | cases by the classes in [CONTACT.md](CONTACT.md). Bodies only. What is drawn is counted by `tools/clip` |
| What stands wrong when an act is set up? | `npm run lab -- standing 04` | also things nobody has touched yet |
| Tests | `tools/heavy.sh node --test --import ./tests/fixtures/legacy-speed.mjs --experimental-strip-types --no-warnings <files>` | compare by the test's name with the build before |

**Traps**
1. Write down the commit. Changed files make another game.
2. Three seeds, always the same. One seed is chance.
3. Compare only numbers made with the same command and the same kind of player. Numbers from before 93d394b2 (old walk) and lab players from before 7dffbea6 are from another game.
4. "0 games", an empty file or a stopped run has shown nothing. That is "not tested".
5. The lab's player knows the way. A finished game says that the way exists, not that anybody finds it.
6. A test that ran out of time on a busy machine is not red. Run it again alone, and only that answer counts.
7. A film that failed because of the load is not a fault of the game.

The instructions for counting on cloud machines are in the [archive](archive/2026-12-24-cloud-testers.md); nothing runs there now. `tools/cloud` and `tools/lab/testers.sh` stay as they are.
