# What was taken from where

The pages themselves could not be opened from here, only what a search shows of them. What stands below as theirs is limited to that and to `docs/references/`. Everything with a number of ours was measured or chosen here.

| Source | What they do | What we took |
|---|---|---|
| Metal Gear Solid V, [enemy preparedness](https://metalgear.fandom.com/wiki/Revenge_System_(enemy_preparedness)) | The enemy adjusts to how you got in. Points per way of playing, a level for each hundred | A habit per person as a share that fades, not points that pile up. Each answer opens something, and stopping is rewarded |
| Left 4 Dead, Michael Booth, [The AI Systems of Left 4 Dead](https://cdn.fastly.steamstatic.com/apps/valve/2009/ai_systems_of_l4d_mike_booth.pdf) | Structured unpredictability, adaptive pacing. Numbers in [left-4-dead-flow.md](../../../docs/references/left-4-dead-flow.md) | The rhythm stays as it is. New: the structure is a sentence, and two of its words may not come back |
| Halo, Butcher and Griesemer, [The Illusion of Intelligence](https://halo.bungie.org/misc/gdc.2002.haloai/talk.html) | What the enemy does has to be understood. Reactions are overplayed | One answer at a time, four seconds in sight before it matters, a sign one can see from across the street |
| F.E.A.R., Jeff Orkin, [Three States and a Plan](https://pages.cs.wisc.edu/~dyer/cs540/handouts/gdc2006_orkin_jeff_fear.pdf) | What the enemy does not say out loud did not happen for the player | Somebody in the crew says what he sees and, in the same breath, what it is good for |
| Alien: Isolation, [The Perfect Organism](https://www.gamedeveloper.com/design/the-perfect-organism-the-ai-of-alien-isolation) | The director never tells the creature the exact place. It backs off when it gets too much. New behaviour is unlocked by what the player does | Nobody learns anything without a living witness. Peace is a choice like any other |
| Shrewsbury, 1403, [Walter Blount](https://en.wikipedia.org/wiki/Walter_Blount_(soldier)) | Knights in the king's arms, so that the wrong one was killed. Told by later chronicles | The ordinary man in the officer's coat |

## Behaviour, time, tell, weakness

| | Time | Tell | Weakness |
|---|---|---|---|
| Smoke | half a second in the air, 3.7 s on the ground | arms go up | whoever has left when it lands is not struck for as long as it stands and a second more. A blast clears it |
| Coat | a shout every 7 s, a glance every 3.5 s | he shouts, they look at another | nobody strikes for a second after each shout |
| Door | until you are 3 m from it, or 22 s | they lean on it | walk up to them, or take the other way through the smoke |
| Across the way | until somebody comes | they stand there and look towards you | another way, or their side |
| All of them | four seconds in sight before the first blow | a shout the first time | |

## What was measured, and changed because of it

**Eight players with one habit each** (`tests/sim/answers-bots.ts`, regular, 120 s, 80 games for each number, seeds that were not used for tuning). The army knows this habit all the time. The number is what a way of playing is good for: men who fall or run for each minute of fighting, and for `run` and `wheels` ways through the town in a minute. Whoever goes down loses ten seconds.

| | The habit, before → answered | The opposite, before → answered |
|---|---|---|
| `still` | 10.1 → 10.4 (+2 ± 11 %) | moves about: 18.9 → 16.2 (−14 ± 6) |
| `officer` | 18.9 → 16.3 (−14 ± 6) | shoots the one they look at: 18.5 → 16.2 (−13 ± 7) |
| `far` | 12.4 → 14.3 (+15 ± 9) | close, with grenades: 32.7 → 28.1 (−14 ± 6) |
| `blast` | 9.6 → 8.0 (−17 ± 5) | rifle: 18.9 → 17.6 (−7 ± 6) |
| `wheels` | 12.3 → 11.6 (−6 ± 0.5) | on foot: 19.5 → 19.6 (+1 ± 6) |
| `run` | 5.0 → 5.0 (0) | another street: 4.0 → 4.1 (+1 ± 1) |
| `indoors` | 16.1 → 15.8 (−2 ± 7) | in the street: 18.9 → 18.8 (0) |
| `roof` | 15.1 → 22.4 (+49 ± 14) | in the street: 18.9 → 21.8 (+15 ± 9) |

- **No answer costs a third.** The dearest is keeping apart.
- **No opposite is clearly better than before.** The street against the watch on the roofs is closest to it. `still`, `officer` and `far` are clearly a little worse. Except for the officer, and for the roof once it is answered, the opposite is still far better than the habit.
- **`roof` is a present**, and `far` perhaps. More men come up to somebody on a roof, and he shoots them. Bots do not feel cornered.
- On the base before (52c317e, seeds 501 to 580) smoke cost 26 ± 8 %, and `roof` gave 20 ± 10. The groups are others now, and with them the numbers.
- **Whoever changes his ways does better.** The army has heard of the habit in the last mission and learns by itself from there, 240 s, 24 games each. He does the opposite from the moment a friend says so until they give it up. In place of 8.5 he is worth 10.7 (+2.3 ± 0.7) with grenades, 9.0 and not 8.3 (+0.7 ± 0.3) on the roof, 4.0 and not 2.9 (+1.0 ± 0.6) standing still, 6.9 and not 6.4 (+0.5 ± 0.4) indoors. The officer's hunter was answered in 3 games of 24 and the one who shoots from afar in none.

**How long it takes.** A fight lasts about a minute here, so on regular the first answer comes after four to five minutes, and after two to three with a strong habit from the last mission. In the small test town nobody ever learned `far`: its streets are too short for 35 m. Officers are rare among the ordinary groups, so `officer` is rare as well.

- **An answer that changes who comes can be a present.** At first horses, dogs and planned groups were left out while an answer was on, because they cannot carry one, and levies came instead. The habit did better against its answer than before, from afar by more than half. Now each group keeps its own men and those who cannot carry it come as ever.
- **Smoke is a dial.** 3.6 m for five seconds took 42 % of what he is worth who stands there, 2.4 m for three seconds 8 %, none at all left him better off than before. It is 3 m and 3.7 s now. 80 games for each.
- **Soldiers saw through their own smoke.** They always know where a player is. So they are held back now while it stands, if he has left the spot.
- **"Go around!" was bad advice** against the planks: whoever walked around them did worse than whoever ignored them. A grenade behind them is best by far. The line says that now.
- **Two crossbows on the street do nothing to somebody on a roof**: he is behind the edge, and they were shot. Now two of the group climb.
- **A shout was noted and not seen.** Who waits, who has an enemy within 4.5 m, who is in a rage or on the run does not lift his arm. The one who shouts is chosen among the others, or they wait for up to three seconds.
- **Keeping apart**: the best grenade gets 2.0 men and not 3.3 (330 seeds). Whoever it lands on is dead either way.
- **Planks**: of 40 men behind them 6 were hit from the front all the same, and 37 from beside.
- **The false officer shouted where nobody saw it.** He did so as soon as he was there. Of 29 shouts a player who looks about him saw one, and in 11 groups nobody was told. Now the first shout waits up to seven seconds for somebody to see it: 12 of 17, and 9 of 11 groups.
- **Only groups that can carry an answer, or all of them?** With all of them in the list the habit came off worse in all six cases tried (30 games each, so each by itself proves little), and the answers came nearly as often. With the eight groups that have a plan they come less often: once or twice in two minutes.
- **Difficulty**: two players with the same hands, one careful and one who stands in the street, 150 s, 80 games each. With an army that knows all eight habits 98, 99 and 94 of 100 careful ones get through on easy, regular and hard, and 93, 96 and 94 with one that knows nothing (± 1 to 3). The other one lasts 96, 90 and 81 s, and 95, 96 and 81 (± 4).
- **Rhythm**: 40 games of five minutes. The careful one had 1.6 rests in a game and 1.5 without, the other one 4.0 and 3.8 (± 0.2).
- **Cost** with four players and 300 awake men: 0.001 to 0.002 ms for a tick on average, 0.022 at the 99th percentile, 1.5 to 1.6 KB in the save, nothing in the snapshot but signals.
