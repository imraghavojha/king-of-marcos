# A director that chooses and learns

Built after [docs/DIRECTOR.md](../../../docs/DIRECTOR.md). What it was modelled on, and where that came from: [NOTES.md](NOTES.md).

| File | |
|---|---|
| `../choice.ts` | What comes next: who, how, what for, from where, and when nobody comes |
| `../habits.ts` | What each player does again and again, and who lived to tell |
| `../answers.ts` | What the army does about it, one thing at a time |
| `../difficulty.ts` | How well the enemy thinks |
| `hooks/` | The few lines that connect it, as patches. [How to apply them](hooks/README.md) |
| `content/missions/yard/director.ts` | Nine yards to try it in: `?mission=yard-director`, `-spread`, `-mantlet`, `-smoke`, `-decoy`, `-watch`, `-hounds`, `-stakes`, `-indoors` |

`director.ts` still decides **when** and **how many**, and keeps the rhythm. It calls `compose(g)` where it used to pick a mixture.

## An encounter

Four words. The next one shares neither who nor what for with the two before it, and gives way on the direction last.

| | |
|---|---|
| Who | Twelve formations in `FORMATIONS`, filled from the mission's own `mix`, or a plan of `bands.ts` |
| How | `press` all at once, `waves` in two halves 7 s apart, `pincer` from two sides at the same moment, `screen` behind smoke, `wait` where you are going |
| What for | `kill`, `cut` you off from your friend, `burn` the truck, `steal` a crate, bar the `door`, `free` their own man, `hold` the way |
| Where from | ahead, left, right, behind, as seen from the way you are going. Always out of sight, always with a real way to you |

Men who burn, steal, bar or free have eyes for nothing else. They run in the open, take 1.5 to 6 s, and one shot ends it: then they turn on you. What a thief carries lies where he falls.

## What the army does about you

| Habit | Counts when | What you see | What it opens |
|---|---|---|---|
| `roof` | you fight 2.6 m or more above them | two crossbows look up all the time, one carries a rope | a man less in the street, and nobody looks at it |
| `blast` | your kills are explosions | they keep four metres apart | no shield wall, everybody alone |
| `far` | your shots hit beyond 36 m | planks on wheels come first (from day 2) | slow, blind to the sides, all of them in one spot |
| `still` | you stay within 5.5 m for 10 s of a fight | pots fly, half a second later there is smoke | it hides you too, they storm an empty corner, a blast clears it |
| `run` | you sprint past three or more without a shot | dogs and spears stand across the way (barking) | they are all in front: go round, or back |
| `officer` | he falls while three of his men still stand | the coat says nothing, a plain man at the back shouts (from day 1) | the real one has no mail and no guard |
| `wheels` | you fight from a truck | a block of spears across the road (from day 1) | shoulder to shoulder, looking down the road |
| `indoors` | you fight under a roof | they go for the door and bar it, smoke before the next one | nobody comes in there: another way out, or through that door |

Rules that hold for all of them, each with a test:

- **No witness, no lesson.** Every ten seconds somebody who was there and is still alive passes on what he saw. If none is, it is forgotten.
- A habit is a share of what you do, not a count. A dozen men, or a minute of a fight, make one or undo one. In quiet it halves in seven minutes.
- One answer at a time. Never with the first group, never with three in a row, and after three groups they try something else.
- It is in sight for four seconds before its first blow, unless you run into it.
- Somebody in the crew says it once in a mission.
- It changes who comes, never how strong they are, and costs the group a man where it can.

**In co-op** everybody has his own habits. The strongest in the crew is answered, and smoke or an ambush is meant for whoever has it. Whoever leaves takes his along, whoever joins late brings his.

**Over the campaign** the two strongest go home with each player at half strength: eight whole numbers, `[0,0,0,40,0,12,0,0]`. At the end of a mission comes `habits/<player id>/0.0.0.40.0.12.0.0`, and `SessionConfig.players[].habits` takes them back in.

## Easy, regular, hard

Same wounds, same health, same weapons. In `RULES` (`pressure.ts`): how many strike at once, how often, and the length of every warning, × 1.4, × 1 and × 0.7, never under 0.35 s. In `MINDS` (`difficulty.ts`):

| | Easy | Regular | Hard |
|---|---|---|---|
| Coordination: what an officer can do | press, waves | all five | all five |
| Groups with a plan at once | 1 | 1 | 2 |
| Men in a group, and time to the next, in the same measure | × 0.75 | × 1 | × 1.6 |
| How much of a good idea he sees | 0.15 | 0.6 | 1 |
| Orders the first thing that comes to his mind, or a man spoils it | 4 in 10 | 2 in 10 | 1 in 20 |
| Warning before those who are announced | 4.9 s | 3.5 s | 2.5 s |
| Patience in an ambush | 12 s | 22 s | 40 s |
| Use of the ground: prefers a way in nobody watches | no, and never from behind | a little | yes |
| Rest | × 1.3 | × 1 | × 0.75 |
| Time between two gifts, quiet / fight | 11 / 28 s | 15 / 40 s | 20 / 55 s |
| Men in the field | × 0.85 | × 1 | × 1.1 |
| Share from which a habit is answered | 0.68 | 0.55 | 0.42 |

After a restart the officer is one level worse, on top of the smaller numbers there were before. One more player means 25 % more men, not 55 %.

**The proof** (`tests/sim/choice-bot.ts`). Two players with the same hands and the same eyes. One keeps moving, steps out of what is announced and shoots the man who matters. The other stands in the street and shoots whoever is closest. 150 s, one player, 120 games each for the second and 30 for the first:

| | Easy | Regular | Hard |
|---|---|---|---|
| Whoever does not think lasts | 74 ± 3 s | 57 ± 2 s | 51 ± 3 s |
| Whoever thinks gets through | 100 % | 93 % | 90 % |
| Damage in a minute, without and with thinking | 102 / 7 | 127 / 10 | 141 / 14 |
| Men who fall in a minute, with thinking | 13.7 | 12.3 | 12.8 |

So hard is not slower to beat, and nearly all of it can be avoided by whoever does the right thing. It is the officers who make the difference: with the strikes of easy and the mind of hard the second one lasts 60 s, with the strikes of hard and the mind of easy 70 s.

## For authors

In `Act.pressure`. Without any of it everything that fits the place can happen.

```ts
goals: ['burn', 'hold'], bands: ['wall', 'works']     // only these
things: { burn: 'truck', free: 'marshal' }            // what they are about: the tag of a car, a person, an area, a place
answers: false                                        // or a list, ['still', 'far']
learn: false                                          // nothing is noted here
{ encounter: { band: 'wall', goal: 'kill', from: 'behind' } }   // an action: this one, now
ctx.habit('roof')                                     // 0 to 1, for a line or a boss who has studied you
```

| Signal, with its place in `at` | |
|---|---|
| `encounter/<who>/<what for>`, `encounter/leave` | A group is on its way. Nobody comes for a while |
| `goal/<what for>/work`, `done`, `stopped`, `gone` | They are at it, it is done, somebody stopped them, the crate is gone. Also in `ctx.counters` |
| `answer/<habit>/on`, `seen`, `over` | They have decided on it, somebody has seen it (with a line), they have given it up |
| `answer/officer/order`, `answer/officer/fell` | The real one shouts, every 3.5 s. The coat has fallen |

There are few names and always the same ones, because every signal of a mission stays in the snapshot ([told.ts](../told.ts)).
