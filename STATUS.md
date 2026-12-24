state: working
step: merged with build 8e9ab0e and measured again there. The lab over all missions is still running, for build and for this branch

## Take over

1. `src/sim/answers.ts`: your version from build, with what I learned after you took mine. `habits.ts` is yours, unchanged.
2. `tests/sim/`: `answers*`, `habits.test.ts` and `choice-*`.
3. Nine yards in `content/missions/yard/director.ts`. The list of missions gets them with `git apply src/sim/choice/hooks/yards.patch`: `?mission=yard-habit-smoke`, `-mantlet`, `-watch`, `-spread`, `-decoy`, `-hounds`, `-stakes`, `-indoors`, and `-director` with everything. All my other patches are in build already.
4. Not part of the game: `src/sim/choice/offer/`, my old `choice.ts`, `difficulty.ts` and `tactics.ts`. Delete them when you have looked.

New in `answers.ts` against build:

- **The false officer was hardly ever understood.** He shouted before anybody could see him: 1 of 29 shouts was seen. Your test "every answer is told once" fails on build because of it here. Now the first shout waits up to seven seconds for somebody to see it.
- Groups that cannot carry an answer (horses, dogs, those with a plan) stay in the list and are not sent home. Sending them home was a present to the habit.
- Smoke is smaller and shorter, and they do not strike through it at somebody who has left.
- Two climb and two look up against somebody on a roof.
- If nobody has the breath to shout, they wait up to three seconds for somebody who has.
- Planks: "Throw something!" and not "Go around!". Whoever went around did worse than whoever ignored them.

## Tested

- `tests/sim` and `tests/lab`: 5 tests fail, and the same 5 on an untouched build here: `balk`, `occupied`, `courage` and two in `drag`. All 38 of habits and answers pass.
- Bots, cost, difficulty and rhythm, all on the new base: `src/sim/choice/NOTES.md`. In short: 0.002 ms a tick (0.05 allowed), no answer costs a third, as many careful players get through and as many rests as with an army that knows nothing.
- Lab: running.

## Where I depart from the design, and why

- **Stakes and a rope across the way**: there is no object for either. A block of spears stands on the road (wheels), and dogs with spears in the lane (run). What one has to do is the same.
- **"No shield wall" (blast)**: pressure.ts forms it for each player, not for each group. While a group that keeps apart is near, nobody forms one.
- **run, wheels, indoors** need a place on his way, or him in a house, and never come right after another post. If there is none for eight seconds, an ordinary group comes.

## Pictures, please

`yard-habit-smoke`, `-spread`, `-mantlet` and `-decoy`, 90 s each. Can one see within four seconds what is different, without reading the line? With `-decoy`: does one notice that they look at the other man?

## Needs from others

- Voices for the eight lines in `answers.ts`, if they are not made yet. The one for `far` has changed.
- Stakes and a rope, as objects one can see and drive into.
- `tests/quick.txt`: `answers-shapes`, `answers-bots` and `answers-fair` take 15 to 30 s each.
- `content/missions/12-quiet-floor/places.ts` does not export `soundSources`, and `11-last-mile/places.ts` not `spurs`. So nobody in the lab can play 11-last-mile by its script.

## Open

- **"The opposite habit does better against it than before" (section 8) is not met.** Closest is `roof` (+15 ± 9 %). `run`, `wheels` and `indoors` stay as they were, `blast` too within the error, and against `still`, `officer` and `far` the opposite is a little worse (−13 to −14 ± 6). It is still far better than the habit, except for the officer.
- **`roof` is a present to a bot** (+49 ± 14 %), `far` perhaps (+15 ± 9). More men come up, and he shoots them. Whether people feel cornered, a bot cannot say.
- **The army is slow to learn**: the first answer came after four to five minutes on regular (measured on the base before), as the three fights of the design ask for. In a short mission it depends on the save.
- With the eight groups answers come once or twice in two minutes, because a group with a plan carries none.
- Nobody has played this over a network, or looked at it. Whether it is fun, whether people notice that the army has noticed, and whether the gestures can be read, I cannot judge.
