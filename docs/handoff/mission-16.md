# Mission 16, "First Day": the breach and the end

Written 24 December, 19:22, for a cloud session with an empty memory that has only the repository.

## 1. Who and what
You own mission 16 alone, the end of the campaign: the breach (stands), then `wall` (half done), the silence, the climb and the king, the last picture. You do the work yourself, no subagents.
- Yours: `content/missions/16-first-day/`, `src/client/stage/missions/16-first-day.ts`, `src/client/stage/host-lamps.ts`, `src/client/stage/siege/last.ts`, `tests/missions/{first-day,breach,life-16}.test.ts`, section 16 of `content/missions/SIGNALS.md`, row '16' of `src/client/audio/told.ts`, `src/client/audio/picture.ts`.
- Others': the rest of `siege/` ("Siege pictures", formerly Gladiator: they keep the calls last.ts uses), `src/client/stage/film/scenes/` ("Film moments, part 3": write first), the engine.
- `felt` in the moments test is off the table. `unmoved: ['hill']` in index.ts must stay.

## 2. Finished
- **The breach is in the game**: aefd4270 in `cloud/next`, 6da7fa3f = tonight's build, e026f750 in `build`. Nine steps, each a checkpoint: `light, goes, silence, meet, crush, hand, hold, turns, look`. All of it is in breach.ts, its comments explain it.
- **Not committed, five files.** They lie changed in the Mac's shared folder, copies in `docs/handoff/mission-16/tomorrow/` (same paths): `content/missions/16-first-day/{breach,night,friends,ladders}.ts`, `src/client/stage/missions/16-first-day.ts`. **A cloud session does not have them until the coordinator puts them on its branch.** They hold two pieces of work:
  a. *Repairs of the breach after the first film.* The wreck of the second tower lay across the heap as a picture only, hid the falling tower and carried the light of the first tower: everything was orange. It now falls out into the field, and the light hangs on the tower that burns. Whoever left the wall is back on it 0.6 s before the blast (the picture blinks black when somebody is moved). Helpers leave the middle of the heap. Nobody drops off its back while the tower falls. No flames beside the gate during the light.
     Proof, on cloud/next 8646000b: types clean, breach 4/4, first-day 21/21, life-16 41/41, stage 46 pass / 11 skipped, **moments: 21 of 21 games (7 habits, 3 seeds) see every step**. Before: 20 of 21, the impatient player missed the finish.
  b. *First half of `wall`*, see 3.2. Types clean, first-day 21/21. Breach and stage were green one small change earlier (before the stronger men for three and four); life-16 has not run since `wall` changed.
- **One line for a rare standstill**, `docs/handoff/mission-16/one-line/breach.ts` (= committed breach.ts plus `p.health > 0 &&` in `collar`): a player down at the back foot of the heap was stood up without health and nobody could revive him. The coordinator has it, for a late repair or first thing tomorrow. It is also in the five files.

## 3. Half done, in this order
1. **Very next step:** have the five files on your branch, run the four test files and the types on them, then hand them to the coordinator. The lead wanted a film seen first for 2a: section 6.
2. **`wall`.** Changed: opening 22 s instead of 32, first men 11 s after the lamps, a friend calls as soon as a ladder stands and nobody is there (12 s there, 22 s at most, wall before house, never the same twice running), more men per ladder, friends shoot less with three or four players, own warm lamps from 9000 to 3600.
   Bar / before / now, alone (6 seeds): near 60 % / 56-63 / 69-80; attacked: no bar / 1-2 % / 1-14 %; longest quiet 10 s / 13-14 / 9; health a minute 40-80 / 10-23 / **3-40, average 23: still too little**; downs in 10 min 1-3 / - / 0-2.6, average 1.3.
   With four (3 seeds, before the stronger men): near 59-71 %, attacked 1-3 %, health **1-5 a minute, far too easy**, downs 0.3-1.5 (bar 2-4). With knights and men-at-arms for three and four players (2 games, seeds 3 and 4): near 69-70 %, attacked 2-5 %, health 11 and 20 a minute, downs 0.3 and 1.7: better, still too easy.
   Then: less burning ground (it was 54 % of the damage alone, not counted again), rack nudge only if `counters.seen` is undefined, no other line for 4 s after `quad/seen`, no basket marker before the mechanic has spoken.
3. **The lead's notes on the breach film that are yours** (docs/handoff/mission-16/film-notes-1224.md, section 16):
   - Note 3, "everything is one orange. The cold work lamps from the west do not arrive": cause found and repaired in 2a, not seen yet.
   - Note 5, "Friends stand upright in white shirts with both arms up, for 20 s, while men shoot up at them. They should crouch, hold the boards, hand up things": only half done. The helpers (`person` 'breach/k') now go to the ends of the heap and become armed friends after 6 s at most. Those armed friends still stand in pose 'wait': give them a crouch, and something to do.
   - Note 6, "Rubble: large clean blocks of one grey, too much alike; the round logs have flat pale ends": not begun. The blocks are not drawn by a file of mine that I know of (look in src/client/stage/heave*.ts, ask its owner); the round logs are `heap/log` in the stage file.
   - Note 7, "A piece of fire hangs in the night sky without anything that burns": not begun. My suspicion, not proven: the fire on their stockade (`SIGNAL`, `burn` in night.ts, 170 m away), drawn far too large at that distance, its mast invisible in the dark.
4. **Silence, climb, king** (`king.ts`, not begun). Findings (all of them in `mission-16/critique-16.md`): goal "Hold the rope" from `asked` on (today it stays "The king"); the surgeon's `idleRope` after 6 s without a hand, not after 45; without any hand nothing goes on before 60 s; two pairs of hands twice as fast. At the gate in `quad`: "There's a beam across it. Cover me." once within 12 m, marker stays while `c.work('bar') > 0` and moves after 90 s, "We can go round." at most twice. A free seat for each of four in class.
   My plan for the deed: while the player holds the rope, those he has freed take hold behind him one after the other (`FRIENDS`, `here(f, freed)`), each with one sentence; the stage draws three nameless `hand` people there today. The sentences are not written; they need voices.
5. **The last picture:** `src/client/stage/film/scenes/first-day.ts` is a placeholder.
6. NOTES.md and SIGNALS.md: `breach/groans` waits 2.6 s now, not 3.6; the calls at the ladders. Lines that need a voice: cook, "They're in the house! Somebody!" (stand-in: `callHouse`).

## 4. Orders of the lead that still hold
- New, 24 December: nothing of any size beyond what is planned (breach, `wall`, king, last picture stay). Counting is done by the Sonnet testers in the cloud: try a change once or twice, then order the count from them (commit, act, seeds, bar). The film of the breach is made on the Mac and comes to you as notes.
- Breach: "Each step a checkpoint, dying costs five seconds. Everybody of the crew has something to do at the same time. Bar: in `npm run lab -- moments 16` six of the seven kinds of player see every step; the first hit and the finish are missed by nobody." "Take the staging and the rhythm, never pictures, music, words or characters." "give the breach other light as well (moon, dust that turns grey, white flares, lamps of the friends)"
- `wall`: "somebody within reach at least 60 % of the time, no quiet stretch above ten seconds, one breath in the middle, four places at once, friends who call him. At most two strike at one player at once, 40 to 80 health a minute lost alone, 1 to 3 downs in ten minutes, with four 2 to 4." "your own lamps still give over 60 %, so take them down."
- King: "This is the end of a whole campaign, weapons down. ... A deed, not a menu; ninety seconds. The people you saved are here and say something if you saved them, each at most one sentence, dry, never a joke that explains itself. The last scene in the classroom stays as it is: it is the best line of the game."
- Last picture: "Make the real one, together with 'Film moments, part 3' if it needs a camera path (they own that folder, write to them first)."
- "After each of the four steps, short, plain English: what a player now goes through, the numbers before and after, what is not proven. Do not claim that something is fun."
- "The simulation is deterministic (30 Hz, src/sim, src/shared), no Math.random, no Date; exact replays must stay exact. Words on the screen: few, varied, never confusing."
- "Do not commit, reset, stash or clean" in the Mac's shared folder; only the Cloud coordinator commits there. "Files of others: write to them first." "Before you delete something you did not make, look at what is in it." "Never publish or upload anything in refs/. No sound out loud, no money, no new accounts." Pictures only on the Mac, through the ordinary line.

## 5. Learnt
- **The moments test only knows the simulation.** Things that are only drawn (wrecks, props, friends) do not block its sight: it gave 98 % while a wall of planks filled the picture. After every change of the breach somebody has to look at a film.
- In `breach` and `quad` the stage's `found[0]` is the SECOND tower; the first is the course piece `burning`. The engine's tower falls to its own right.
- `haul()` stands somebody up but gives no health: never call it for somebody who is down without setting `p.health`. `past(c, id)` includes the running step. `{herd}` needs `way: null`.
- The end of a throw must lie a hand above the ground: exactly on it, one of two players sank through.
- First hit and finish are the steps whose actions hold `do: 'start'` or a blast; that is why the light is started from code. Test rows come in order of completion, not of seed.
- Breach tests need the real city. An act that starts by itself has not played the one before: `breach()` marks lamps and towers itself, `ruins(c)` does it for the acts behind.
- Commands: `npm run -s lab -- moments 16 --draw --habit "runs back"` (plays along, looks away, stops, runs back, shoots elsewhere, goes down, stays behind); `node tests/run.mjs tests/missions/breach.test.ts`; `npx tsc --noEmit -p .`; counts of `wall`: `sh tools/lab/zz-wall.sh <crew> <seeds>` (if tools/lab lacks it, both files are in scripts/), one line for each game with scripts/wallsum.py; `HURT=wall` or `WHERE=1` before it prints every wound or every 8 s.
- Scripts beside this file, in `mission-16/scripts/` (they expect to lie in `tools/zz-first-day/`): watchlog.ts `<seed> <step> <habit>` plays the exact test game and prints place, angle and nearest men; onto.py, many.py and grab.py send jobs from the Mac and bring the answers, a cloud session does not need them.

## 6. Running or waiting
- Cloud counts of `wall` with four, sent from the Mac, answers on branches `ran/<id>` (file OUT): old men 1224-191206-6649002 (seeds 1, 2) and -6649003 (3, 4); **with the stronger men 1224-191720-8313100 (1, 2)**; seeds 3 and 4 of those are in 3.2. Or simply count again.
- Film of the breach with the repairs of 2a, process 27395 on the Mac since 19:01, waits for the graphics chip: log `reports/logs/20261225-010148-27359-film-16-moment.txt`, its last lines name the folder. Look at: is the falling tower free to see, is the light mixed now, is the blast no longer black, is the lens free at `hand`. Stop it with `kill 27395`.
- `tools/zz-first-day/` in the shared folder is my scratch, only mine; it can go once the counts are fetched.

## 7. Not proven
Nobody has seen the repaired breach or the darker lamps in a picture, and nobody has heard any of the breach. The stronger men were counted in two games with four only, never with three. Whether real players shove ladders is unknown. The two-player games of the test are the only ones with a crew in the breach; three and four have not been played there on the new state.
