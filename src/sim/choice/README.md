# An army that notices and answers

Steps 2 and 3 of [docs/DIRECTOR.md](../../../docs/DIRECTOR.md), section 9, and what ordinary men do with the goals of step 1. What it was modelled on, and what was measured: [NOTES.md](NOTES.md).

| File | |
|---|---|
| `../habits.ts` | What each player does again and again, and who lived to tell |
| `../answers.ts` | What the army does about it, one thing at a time |
| `../tactics.ts` | How a group comes, what an ordinary group really does at the truck, the door, the crate and the prisoner, and how well its officer judges |
| `hooks/` | The few lines that connect it, as patches. [How to apply them](hooks/README.md) |
| `content/missions/yard/director.ts` | Nine yards to try it in: `?mission=yard-director`, `-spread`, `-mantlet`, `-smoke`, `-decoy`, `-watch`, `-hounds`, `-stakes`, `-indoors` |

Who comes, what for, from where and when nobody comes is decided by `choice.ts` and `director.ts` of the base, and how hard it is by `difficulty.ts`. None of the three belongs to this folder.

## How they come

Only for ordinary men who come for the players. A group with a plan of its own has its own way.

| | |
|---|---|
| `press` | all at once |
| `waves` | in two halves, 7 s apart |
| `pincer` | from two sides at the same moment. The first half waits out of reach |
| `screen` | behind smoke |

Never the same twice running, as long as the officer knows more than two and the group is large enough.

## What they do there

| Goal | What you see | It ends when |
|---|---|---|
| `burn` | They run at the truck, 5 s with a hissing fuse | one shot, or you drive off |
| `steal` | A crate is picked up in 1.5 s and carried off | one shot, it lies where he falls |
| `door` | They lean on the way out of the house you are in | you come within 3 m, or their patience ends |
| `free` | Six seconds at their own man, in the open | one shot |

They have eyes for nothing else. Whoever is hurt turns on you, and the others with him. The truck is burnt at most twice in a mission, a man is freed once, and there is never more than one group at the same errand.

## What the army does about you

| Habit | Counts when | What you see | What it opens |
|---|---|---|---|
| `roof` | you fight 2.6 m or more above them | two crossbows look up all the time, one carries a rope | a man less in the street, and nobody looks at it |
| `blast` | your kills are explosions | they keep four metres apart | no shield wall, everybody alone |
| `far` | your shots hit beyond 36 m | planks on wheels come first (from day 2) | slow, open from the sides, all of them in one spot |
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

Same wounds, same health, same weapons. Blows and warnings are in `RULES` (`pressure.ts`), men, rests, gifts and clumsiness in `LEVELS` (`difficulty.ts`). Here, in `WITS` (`tactics.ts`), is only how well an officer judges:

| | Easy | Regular | Hard |
|---|---|---|---|
| Ways to come | press, waves | all four | all four |
| How much of a good idea he sees | 0.15 | 0.6 | 1 |
| Share from which a habit is answered | 0.68 | 0.55 | 0.42 |
| Patience of a pincer, and of men at a door | 12 s | 22 s | 40 s |

After a restart he is one level worse, like everything in `levelOf()`.

**The proof** (`tests/sim/choice-bot.ts`). Two players with the same hands and the same eyes. One keeps moving, steps out of what is announced and shoots the man who matters. The other stands in the street and shoots whoever is closest. 150 s, one player, 120 games each for the second and 200 for the first. In brackets the same without the files of this folder:

| | Easy | Regular | Hard |
|---|---|---|---|
| Whoever does not think lasts | 79 s (80) | 58 s (69) | 52 s (58) |
| Whoever thinks gets through | 93 % (96) | 89 % (92) | 82 % (87) |
| Men who fall in a minute, with thinking | 11.5 (11.2) | 11.3 (12.4) | 13.3 (13.4) |

- **Hard is not slower to beat.** As many men fall in a minute as on easy.
- **It is the officers who make the difference.** Blows of easy with the officers of hard: 58 s in place of 79. Blows of hard with the officers of easy: 70 s in place of 52. The number of men was held fixed in both.
- **It is a little harder than before, for the careful one too**: 88 of 100 get through and not 92, over 600 games on each side.

## For authors

In `Act.pressure`, except for the last. Without any of it everything can be learned and answered.

```ts
answers: false                                        // or a list, ['still', 'far']
learn: false                                          // nothing is noted here
ctx.habit('roof')                                     // 0 to 1, for a line or a boss who has studied you
habits: [0, 0, 0, 40, 0, 0, 0, 0]                     // in the mission: what they have heard about whoever brings none
```

`goals`, `bands`, `things` and `encounter` belong to the base, see DIRECTOR.md.

| Signal, with its place in `at` | |
|---|---|
| `goal/<what for>/work`, `done`, `stopped`, `gone` | They are at it, it is done, somebody stopped them, the crate is gone. Also in `ctx.counters` |
| `answer/<habit>/on`, `seen`, `over` | They have decided on it, somebody has seen it (with a line), they have given it up |
| `answer/officer/order`, `answer/officer/fell` | The real one shouts, every 3.5 s. The coat has fallen |

There are few names and always the same ones, because every signal of a mission stays in the snapshot ([told.ts](../told.ts)).
