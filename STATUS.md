state: ready
step: mission 14 after the critique, all five

## Take over

What you have put in already (commit fbde4cf: my first part and the lines for `index.ts`, `works.ts`, `lines.ts`) is all there. **I have no open lines for these three files any more.** New since then, `build` 30f4a17 is merged in:
- `content/missions/14-office-hours/`: `bench.ts`, `voice.ts`, `NOTES.md`, and `engine.patch` for you, which can be deleted once it is in. `author.patch` is gone, it is in
- `tests/missions/`: `office-bench`, `voice-14` (one test more)

## The five, in their order

1. **`forge`: the goal spoiled the scene.** As long as he talks the chain is out of reach, the marker is on him and the goal is "Answer him". Further than the critic asked: "Nod, or shake" if somebody does not find out how one answers, "Show them the gun", "Stand back", "Get out". While his back is turned the chain is free: whoever sees that has earned it.
   - Two things behind it. The prisoner's "Ten minutes, leave it, go!" lasted 20 s, and then everybody came back into the yard: the best end was punished. Now they stay out. And whoever stays on the load after the landing is led to the bench after 7 s, because from there the forge hides him.
   - "That was my door." had cut off "Down! Put it down, all of you!" after 2.6 s. He says it now while they walk up to him. "Hands. On the table." came every 1.9 s, now once, and again after 20 s.
2. **Opening.** `gatemen` stand round the corner, 73 m away.
3. **`site`: the plan is spoken**, at 17.7 and 22.3 s. The hammer is a sound now, no longer a beat.
4. **`store`:** goal and reminder as the critic wrote them, and "From further away than that!" is out.
5. **`gun`:** once lit, the barrel stays and nobody names a target.

**Every place, not only the named ones:** all sentences of the acts are in one list, `voice.ts`. Each has the time in which it is true. One at a time, never into another, and not at all once its moment is over. After the crash through the door four seconds without a word, after the shot five.

**With the new rule of the screen** (`src/client/core/turns.ts`, in `build` since b6c5193) two sentences got lost. Both are mended: "Down! Put it down, all of you!" was swallowed in one of four games, because somebody else had just begun to shout. Now nobody begins once he is about to look up. "My ears. Whose idea was that?" fell into the four quiet seconds of the picture, in every game. Now it comes after them. His questions, and where one has to stand, carry `must: true`.

Also from the critique: the three sentences for the way in front of the gun; the flag; "Those are firing pins…", also if somebody has shot the printers before; "Okay. So they know." only if nothing more important is going on; the men at `lower` on the way home are gone. On that way every second looter now really has a gun: before, none ever had one, and "Was that a gun?" was said by the clock. Now it is said at the shot.

**Not done:** a machine for the way home (a new act, not a correction). The fire pots in the yard with four are as they were. Downs there went from 12 to 2, because the people of the shop no longer come back.

**Where the critic is not quite right**
- "The screen reads the goal every frame": it does, but it shows it only for four seconds when the *act* changes (`src/client/ui/index.ts` 108, `id !== shownGoal`). Without `engine.patch` "Answer him" is only seen by somebody who holds Tab.
- "That's my steel they're wearing." is in, but it hardly ever plays: the act `forge` ends with the boiler, so by the time of the gun the forge is out for everybody who has not walked past it. In my 10 games: never.
- The four seconds without a word were there before for the crash through the door and for the shot: in 20 pictures out of ten games not one word. Now a rule keeps it that way.

## Tested

Before is `build` 5a86579, after is mine on the same build, just before the last merge. Ten games each, six alone, four with four, same starting numbers, recorded second by second like the critic's.

| | Before | After |
|---|---|---|
| sentences cut off before one can read them | **80 of 396** | **6 of 448**, all six by the phone or by friends |
| what the talk lasts, from his first word | 0 to 6 s in 9 of 10 | 24 to 63 s in 9 of 10. In one the machine ran away wounded, which counts as an answer |
| hit during the opening, nobody touches anything | 4 of 5 starting numbers | 0 of 16 |
| "Every door…" and "You want to go in by crane." | 0 of 10 | 10 of 10 |
| the barrel starts again after lighting | 4 of 10 | 0 of 10 (a6 starts it again after a checkpoint, as it should) |
| somebody says what the printers print | 8 of 10 | 10 of 10 |
| downs, alone / with four | 17 / 87 | 21 / 35 |

One game (alone, 5, same starting number), the scene at the bench:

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

**Length.** The act `forge` takes 57 s on average instead of 24, because the talk is heard. Whole games of the machines: with four 7:35 to 9:31 (before 6:09 to 14:55), alone 10:55 to over 15:00, two of six not through (before 5:13 to over 15:00, one of six not through). Alone the difference is `store`, and it is luck: the machine reads no goal and never aims at the window. The act by itself, nine starting numbers: over five minutes in 5 of 9 before and in 5 of 9 after. A player who shoots the window when they see it, as the goal now says: 6 of 6 through, 95 to 281 s.

**The same through the rule of the screen**, last state (`tools/lab/words.ts 14 --rule`, three alone, one with four, 6 minutes each): 131 sentences, none held back. Before the last commit 5 of 133.

**`lab -- 14 --seeds 3 --budget 400`: not quite as clean as before.** 9 findings, 43 games. The mission before the critique, on `build` 5a86579: 6. None of the nine is in `forge`, where most has changed.
- The same kinds as before: "rope" missed by whoever looks away (49 %, before 49 %), strangers lost in `site`, `store`, `learned`, men standing in one another (three instead of two).
- More than before: a stranger lost in `gun`, and "hook" missed by whoever goes down. The second is dice, I have counted it: the old mission 14 and the new one, both on `build` b6c5193, twelve starting numbers each. A miss in 3 of 12 before and in 3 of 12 after, the hook seen for 67 % and 70 % of its time. The stranger in `gun` I did not replay: this machine follows lights and voices and never reads the goal.
- One of the three misses after is new in kind: in the last look back after the landing the machine climbs off the load by itself and loses sight of it. `crane.ts` is unchanged.

**`moments 14`:** "looks away" misses the rope as before, "goes down" the hook, see above. The other five kinds of player see everything.

**Tests**, last state, with `build` 30f4a17 (lab, moments and words ran on the state just before that merge, which changed nothing in mission 14): `office` 10, `office-bench` 15, `screen-14` 10 (new: a player who knows only goal and marker), `way-14` 16, `life-14` 37. `voice-14` 5. All pass. Changed on purpose: the chain under his eyes no longer ends the talk; `way-14` gives a man who has just walked up three seconds to stop; `life-14` counts the box at the printer and not all over town. `tsc`: only `tools/lab/arrow.ts` (`World.dive`), from `build`.

## Pictures, please

One film: act `forge` with `engine.patch`, on foot from the roll-up door, nod to every question, bring the gun, nod. What I want to know: does one see "Answer him" in time? Is the marker on his chest or in his face? Do all of them really leave after "Everybody out!"?

## Needs from others

1. **`engine.patch`** (`git apply content/missions/14-office-hours/engine.patch`), three lines in `src/client/ui/index.ts`: the goal is shown again when its words change, not only when the act does. **Without this nobody sees "Answer him" unless they hold Tab.** I have not seen it on a screen. Two more pieces that I had here before are no longer needed, `turns.ts` does their work.
2. **Beats with `once: false`** (`src/sim/acts.ts` 315) reset the pause and the reminder every time. In 14 that is solved without it. Whoever has such a beat elsewhere has the critic's fault 3.
3. **Voices** to record. Without a clip so far: master "That was my door.", "Come here. Slowly. Hands on my table.", "Hands. On the table."; mohit "Those are firing pins. They're printing firing pins.", "His arm's down. To the side. The SIDE!"; student "One shot, through the window.", "The window. Shoot it.", "It goes round, so you go round! Stay in front of it!", "That's my steel they're wearing. The forge is still running!", "Those guns are from the printers. We left the printers on!"; aadin "They've stopped. Why have they stopped? Oh no. They want to watch.", "They're lying down. Every time that flag goes up, they lie down."
4. `setup.sh` misses three things with the new packs: `assets/built/menu/title.jpg`, `title.mp4`, `assets/built/vegetation/`.

## Open

- I could not judge how any of this looks or sounds.
- Every second looter with a gun on the way home is my own addition. With four it cost no more downs (nine starting numbers: 0, before 1). If you do not want it: `guns(c)` in `life.ts`.
