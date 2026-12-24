state: ready
step: mission 14, the bench merged with "Film moments, part 2"

## Take over

`build` 05868b4 is merged in. **My first part is in `build` already**, although it did not look like it: fbde4cf has `bench.ts`, `voice.ts`, `places.ts`, `life.ts` and `way.ts` exactly as in my 86e8a26, and that `bench.ts` was made by hand on top of e6117009. 05868b4 brought the rest. I have no open lines for `index.ts`, `works.ts`, `lines.ts`.

What is new now is small: two rules of the bench are again as its author wrote them. I had softened them.
- `content/missions/14-office-hours/bench.ts` (two places) and `NOTES.md` (two rows)
- `tests/missions/office-bench.test.ts`

## For the author of the bench: what I changed in `bench.ts`

Untouched: the table, the places at it, where the gun is taken and laid down, all steps of `rule` with `FACES`, `NEAR` and `pass`, the look before the first question, who is led there and who is not. Your tests from e6117009 pass, all 15; two of them need more time (16 to 20 s, 6 to 12 s), because sentences are read to the end now.

1. **What the critic asked for:** while he talks the chain is out of reach, the marker is on him and the goal is "Answer him"; afterwards all three are back. Everything below is my doing, not the critic's.
2. **Your three rules** (`leaves()`, hands on the table, one warning at the chain) still end the talk. New is only that each waits until the sentence before it has been read, that "Hands. On the table." is said once and not every two seconds, and that the hand at the chain is seen by key and eyes, because the chain itself no longer moves.
3. **One sentence at a time:** "That was my door." comes after "Come here. Slowly.", because it cut off "Down! Put it down, all of you!"; an answer gets one sentence and not two; his questions and orders carry `must: true`, so that the screen does not drop them; looking at him from the far side no longer counts as looking at the tank.
4. **After the nod** everybody runs first, then the printers go and Mohit says what they print ("firing pins", the critic's words), then the valve; whoever was sent out stays out for 90 seconds; the goal says "Stand back" and "Get out".
5. **At the start** he lets others finish their sentence, and whoever has not moved seven seconds after the landing is led to the table; during the talk the goal also says "Nod, or shake" and "Show them the gun" when that is what is missing.

One thing I only saw and did not change: whoever is still 10 m away when he shouts, and stays 11 m away for three seconds, has "walked out" (1 of 8 games in the lab's way of playing).

## The five, in their order

1. **`forge`: the goal spoiled the scene.** As long as he talks the chain is out of reach, the marker is on him and the goal is "Answer him". Further than the critic asked: "Nod, or shake" if somebody does not find out how one answers, "Show them the gun", "Stand back", "Get out". While his back is turned the chain is free: whoever sees that has earned it.
   - Two things behind it. The prisoner's "Ten minutes, leave it, go!" lasted 20 s, and then everybody came back into the yard: the best end was punished. Now they stay out. And whoever stays on the load after the landing is led to the bench after 7 s, because from there the forge hides him.
   - "That was my door." had cut off "Down! Put it down, all of you!" after 2.6 s. He says it now while they walk up to him. "Hands. On the table." came every 1.9 s, now once, and after that it costs patience, as its author wrote it.
2. **Opening.** `gatemen` stand round the corner, 73 m away.
3. **`site`: the plan is spoken**, at 17.7 and 22.3 s. The hammer is a sound now, no longer a beat.
4. **`store`:** goal and reminder as the critic wrote them, and "From further away than that!" is out.
5. **`gun`:** once lit, the barrel stays and nobody names a target.

**Every place, not only the named ones:** all sentences of the acts are in one list, `voice.ts`. Each has the time in which it is true. One at a time, never into another, and not at all once its moment is over. After the crash through the door four seconds without a word, after the shot five.

**With the new rule of the screen** (`src/client/core/turns.ts`, in `build` since b6c5193) two sentences got lost. Both are mended: "Down! Put it down, all of you!" was swallowed in one of four games, because somebody else had just begun to shout. Now nobody begins once he is about to look up. "My ears. Whose idea was that?" fell into the four quiet seconds of the picture, in every game. Now it comes after them. His questions, and where one has to stand, carry `must: true`.

Also from the critique: the three sentences for the way in front of the gun; the flag; "Those are firing pins…", also if somebody has shot the printers before; "Okay. So they know." only if nothing more important is going on; the men at `lower` on the way home are gone. On that way every second looter now really has a gun: before, none ever had one, and "Was that a gun?" was said by the clock. Now it is said at the shot.

**Not done:** a machine for the way home (a new act, not a correction). The fire pots in the yard with four are as they were. Downs there went from 12 to 3 in four games, because the people of the shop no longer come back.

**Where the critic is not quite right**
- "The screen reads the goal every frame": it does, but it shows it only for four seconds when the *act* changes (`src/client/ui/index.ts` 108, `id !== shownGoal`). Without `engine.patch` "Answer him" is only seen by somebody who holds Tab.
- "That's my steel they're wearing." is in, but it hardly ever plays: the act `forge` ends with the boiler, so by the time of the gun the forge is out for everybody who has not walked past it. In my 10 games: never.
- The four seconds without a word were there before for the crash through the door and for the shot: in 20 pictures out of ten games not one word. Now a rule keeps it that way.

## Tested

Before is the mission before the critique (`build` 5a86579), after is this branch with `build` 05868b4. Ten games each, six alone, four with four, same starting numbers, recorded second by second like the critic's. Not everything between the two is mine: `build` has changed as well.

| | Before | After |
|---|---|---|
| sentences cut off before one can read them | **80 of 396** | **2 of 428**, both by the phone or by friends |
| what the talk lasts, from his first word | 0 to 6 s in 9 of 10 | 30 to 63 s in 10 of 10 |
| hit during the opening, nobody touches anything | 4 of 5 starting numbers | 0 of 16 (measured before the last merges; none in these ten games either) |
| "Every door…" and "You want to go in by crane." | 0 of 10 | 10 of 10 |
| the barrel starts again after lighting | 4 of 10 | 0 of 10 |
| somebody says what the printers print | 8 of 10 | 10 of 10 |
| downs, alone / with four | 17 / 87 | 10 / 22 |

One game (alone, 5, same starting number), the scene at the bench. After: before the last merges, the order is the same now:

| Before | | After | |
|---|---|---|---|
| 1:07.1 | goal "Break the chain", marker on the chain, to the end | 1:07.5 | goal "Break the chain" |
| 1:10.7 | "Down! Put it down, all of you!…", cut off | 1:14.9 | "Down! Put it down, all of you!…", goal "Answer him" |
| 1:13.3 | "That was my door.", cut off | 1:18.3 | "Come here. Slowly. Hands on my table." |
| 1:14.1 | "Come here. Slowly…", cut off | 1:21.0 | "That was my door." |
| 1:15.3 | "Not the chain.", cut off | 1:27.4 | "Are you smiths?", then every question with its answer |
| 1:16.1 | "Enough. The scholar goes on the wagon…", cut off | 1:57.8 | the nod, goal "Stand back" |
| 1:17.6 | "I told them it's a water heater… Run!" | 2:00.2 | "Everybody out! Break!…" |
| 1:22.4 | "They're printing triggers." | 2:03.7 | "They're printing firing pins." |
| | | 2:07.4 | "… Run!", goal "Get out" |
| 1:26.3 | after the bang | 2:15.9 | after the bang |

**Length.** Alone 5:43 to 10:19, all six through (before 5:13 to over 15:00, five of six). With four 6:50 to 13:35 (before 6:09 to 14:55). `forge` takes about a minute instead of 24 s, because the talk is heard.

**`lab -- 14 --seeds 3 --budget 400`: 6 findings, as many as before the critique.** Four times a stranger lost (`site`, `forge`, `store`, `learned`: this machine follows lights and voices and never reads the goal). "hook" missed by whoever goes down: dice, on `build` b6c5193 the old mission and the new one each missed it in 3 of 12. "waiting" in `forge`: replayed, two machines stand in the talk and cannot nod; it ends with his patience.

**`moments 14`:** six of seven kinds of player see everything, "goes down" misses the hook, see above. "rope" is seen by all since 05868b4.

**What the screen's rule keeps back** (`tools/lab/words.ts 14 --rule`, two alone, one with four): 0 of 94 sentences.

**Tests**, this state: `office` 10, `office-bench` 16, `screen-14` 10, `voice-14` 5, `way-14` 16, `life-14` 37. All pass. `tsc` complains only about `tests/sim/gait.test.ts`, which came with `build`.

## Pictures, please

One film: act `forge` with `engine.patch`, on foot from the roll-up door, nod to every question, bring the gun, nod. What I want to know: does one see "Answer him" in time? Is the marker on his chest or in his face? Do all of them really leave after "Everybody out!"?

## Needs from others

1. **`engine.patch`** (`git apply content/missions/14-office-hours/engine.patch`), three lines in `src/client/ui/index.ts`: the goal is shown again when its words change, not only when the act does. **Without this nobody sees "Answer him" unless they hold Tab.** I have not seen it on a screen. Two more pieces that I had here before are no longer needed, `turns.ts` does their work.
2. **Beats with `once: false`** (`src/sim/acts.ts` 315) reset the pause and the reminder every time. In 14 that is solved without it. Whoever has such a beat elsewhere has the critic's fault 3.
3. **Voices** to record. Without a clip so far: master "That was my door.", "Come here. Slowly. Hands on my table.", "Hands. On the table."; mohit "Those are firing pins. They're printing firing pins.", "His arm's down. To the side. The SIDE!"; student "One shot, through the window.", "The window. Shoot it.", "It goes round, so you go round! Stay in front of it!", "That's my steel they're wearing. The forge is still running!", "Those guns are from the printers. We left the printers on!"; aadin "They've stopped. Why have they stopped? Oh no. They want to watch.", "They're lying down. Every time that flag goes up, they lie down."
4. `setup.sh` misses three things with the new packs: `assets/built/menu/title.jpg`, `title.mp4`, `assets/built/vegetation/`.

## Open

- I could not judge how any of this looks or sounds.
- With four the way home can go wrong: in one of the twelve games of my last three states (starting number 3, the state just before the last merge) they needed 499 s and went down 40 times on the lawn, with up to 48 opponents within 40 m. In the final state the same number took 158 s. I have not looked for the cause.
- Every second looter with a gun on the way home is my own addition. With four it cost no more downs (nine starting numbers: 0, before 1). If you do not want it: `guns(c)` in `life.ts`.
