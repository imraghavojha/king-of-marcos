state: ready
step: answers.ts is ready on build 68df753, with tests, yards and measurements. Not everything section 8 asks for is met, see Open

## Take over

1. `src/sim/answers.ts`: your version from build, with what I learned after you took mine. `habits.ts` is yours, unchanged.
2. `tests/sim/`: `answers*`, `habits.test.ts` and `choice-*`.
3. Nine yards in `content/missions/yard/director.ts`. The list of missions gets them with `git apply src/sim/choice/hooks/yards.patch`: `?mission=yard-habit-smoke`, `-mantlet`, `-watch`, `-spread`, `-decoy`, `-hounds`, `-stakes`, `-indoors`, and `-director` with everything. All my other patches are in build already.
4. Not part of the game: `src/sim/choice/offer/`, my old `choice.ts`, `difficulty.ts` and `tactics.ts`. Delete them when you have looked.

New in `answers.ts` against build:

- **The false officer was hardly ever understood.** He shouted before anybody could see him: 1 of 29 shouts was seen, and none of 11 groups was told. Now the first shout waits until somebody sees it: 12 of 15, and 10 of 12.
- Until an answer has been seen once in a mission, only groups come that can carry it, as in your version. After that horses, dogs and groups with a plan stay in the list. Sending them home every time was a present to the habit.
- Smoke is smaller and shorter, and they do not strike through it at somebody who has left.
- Two climb and two look up against somebody on a roof.
- If nobody has the breath to shout, they wait up to five seconds for somebody who has. Nobody is chosen who is marching, has just been hit or is in a rage.
- Planks: "Throw something!" and not "Go around!". Whoever went around did worse than whoever ignored them.

## Tested

- `tests/sim` and `tests/lab`: 683 pass, 5 fail, and the same 5 on an untouched build 68df753 here: two in `blocks`, two in `drag`, `occupied`. All of habits and answers pass.
- **Lab, all 16 missions, 243 games on each side**, build 8e9ab0e against this branch, both with an army that knows all eight habits from the start. No mission finishes less often, `13-bus-loop` 17 of 19 and not 16. New notes, one or two games each: a frozen soldier in 08, a missed moment in 09, one inside a wall and stacked soldiers in 11, stacked soldiers in 15. I played them again: nobody in them carries an answer. **Not run on 68df753, which has missions 5, 6, 7 and 9 new.**
- **That says less than it sounds**, because answers are rare there: 24 groups in 318 minutes.
- Bots, cost, difficulty and rhythm: `src/sim/choice/NOTES.md`. In short: 0.002 ms a tick (0.05 allowed), no answer costs a third, as many careful players get through and as many rests as with an army that knows nothing. Difficulty and rhythm were measured shortly before the last changes to who shouts and who comes first.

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

- **In the campaign one hardly sees an answer.** Even an army that knows everything showed 20 in 318 minutes of the lab, in 10 of 16 missions. Half of the time there is no act or the director is off, and half of the groups have a plan or are horses or dogs. If it is to be a feature people talk about, more acts have to leave room for ordinary groups. That is a decision about the missions, not about `answers.ts`.
- **"The opposite habit does better against it than before" (section 8) is only met for `roof`** (+23 ± 8 %). `officer` (−13 ± 6) and `far` (−15 ± 6) are a little worse, the others as before within the error. Except for the officer, and for the roof and the house once they are answered, the opposite is still far better than the habit.
- **`roof` is a present to a bot** (+67 ± 16 %), `far` probably (+25 ± 13). More men come up, and he shoots them. Whether people feel cornered, a bot cannot say.
- **The army is slow to learn**: the first answer came after four to five minutes on regular (measured on 52c317e), as the three fights of the design ask for. In a short mission it depends on the save.
- Nobody has played this over a network, or looked at it. Whether it is fun, whether people notice that the army has noticed, and whether the gestures can be read, I cannot judge.
