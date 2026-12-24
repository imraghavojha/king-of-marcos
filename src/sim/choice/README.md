# An army that notices and answers

Steps 2 and 3 of [docs/DIRECTOR.md](../../../docs/DIRECTOR.md), section 9. What was taken from where, and what was measured: [NOTES.md](NOTES.md). Their functions, and where they are called: [INTERFACE.md](INTERFACE.md).

| File | |
|---|---|
| `../habits.ts` | What each player does again and again, and who lived to tell |
| `../answers.ts` | What the army does about it, one thing at a time |
| `hooks/yards.patch` | The nine yards for `content/missions/index.ts`: `git apply src/sim/choice/hooks/yards.patch`. Everything else is wired |
| `offer/` | Older versions of `choice.ts` and `difficulty.ts` and a `tactics.ts`, for whoever owns those files. Not part of the game |
| `content/missions/yard/director.ts` | Nine yards to try it in: `?mission=yard-habit-director`, `-spread`, `-mantlet`, `-smoke`, `-decoy`, `-watch`, `-hounds`, `-stakes`, `-indoors` |

Who comes, what for, from where, and when nobody comes is decided by `choice.ts` and `director.ts`.

## What the army does about you

| Habit | Counts when, in one fight | What you see | What it opens |
|---|---|---|---|
| `still` | 12 s within 4 m | arms go up, pots fly, a grey wall stands between you | it hides you too: whoever has left when it lands is not struck, they storm the place where he stood |
| `far` | the middle one of your kills lies beyond 35 m | a wall of planks on wheels comes first | slow, open from the sides, all of them in one heap: throw something |
| `roof` | more than 40 % of it 2.5 m above them | two look up all the time, two carry ropes and climb | nobody watches the street |
| `blast` | three in one explosion, or three explosives | they keep four metres apart | no shield wall, everybody alone |
| `officer` | he is among the first three to fall | somebody in the officer's coat shouts, and the others look at another man | while he shouts nobody strikes, the real one is the one they look at, and when he falls they break |
| `run` | twice past three or more, without a shot | dogs and spears stand across the way | they stand still, all in front: take another way |
| `wheels` | five run over | a block of spears stands on the road | shoulder to shoulder, looking down the road: get out, come from the side |
| `indoors` | more than half of it under a roof | they lean on one way out, smoke rises at the other | nobody comes in meanwhile: walk up to them, or go through the smoke |

Rules that hold for all of them, each with a test:

- **No witness, no lesson.** A habit counts only if somebody who was there is alive ten seconds later.
- One fight with evidence is a quarter of a habit. Two fights without any halve it. Peace changes nothing.
- They answer after 4, 3 or 2 fights with evidence on easy, regular and hard. That is all difficulty does here.
- One answer at a time, never in the first fight, at most in two encounters of three.
- In sight for four seconds before the first blow, unless you walk into them.
- The first time, a soldier shouts and lifts his arm, and a second later a friend says what it is good for. When they give it up, somebody shouts too.
- It changes who comes first and how they stand. Each group keeps its own men, nobody is added, and nobody is harder to kill. Horses, dogs and groups with a plan come as ever.

**In co-op** everybody has his own habits. The strongest in the crew is answered. Whoever leaves takes his along, whoever joins late brings his.

**Over the campaign** the two strongest go home with each player at half strength: eight whole numbers, `[0,0,0,40,0,12,0,0]`, in the signal `habits/<player id>/0.0.0.40.0.12.0.0`. If one of them is strong, the next mission begins with one small sight and no word: a group that lives there stands four metres apart, or looks up, or smoke rises somewhere. It is made of men who are there anyway, out of sight.

## For authors

```ts
pressure: { answers: false }                          // or a list, ['still', 'far']
pressure: { learn: false }                            // nothing is noted here: a tutorial, a stealth act
ctx.habit('roof')                                     // 0 to 1, for a line or a boss who has studied you
habits: [0, 0, 0, 40, 0, 0, 0, 0]                     // in the mission: what they have heard about whoever brings none
```

Signals: `answer/<habit>/seen`, with the place, and `answer/<habit>/over`. There are no others, because every name stays in the snapshot ([told.ts](../told.ts)).
