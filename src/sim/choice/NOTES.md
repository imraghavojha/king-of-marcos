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
| Pincer | the first half waits up to 36 m off for the second | they stand there and look | go for the half that waits: it calls the plan off |
| Waves | 7 s between the halves | the first is small | finish it within the 7 s |
| Screen | pot 0.5 s in the air, smoke 8 s | arms go up | leave, or a blast |
| Ambush | 12, 22 or 40 s | they stand on your way, looking towards you | go round, or do not go |
| Torches | 5 s at the truck | a fuse hisses, one hears where | one shot, or drive off |
| Thieves | 1.5 s, then they carry it 22 m and out of sight | they run bent, with a crate | one shot, it lies there |
| Door | until you are 3 m from it, or patience ends | they lean on it | another way out |

## What was measured, and changed because of it

- An ambush against somebody who stands still is worth nothing, smoke is worth a lot. So how long he has been standing counts for the choice, on every level as far as the officer sees it.
- A crossbow that watches the roofs shot 2 s after it came into sight. Hence the four seconds.
- With a truck in the street every third group wanted to burn it. After two fires nobody tries again.
- **Keeping apart**: the best grenade gets 2.0 men and not 3.3 (330 seeds). Whoever it lands on is dead either way.
- **Planks**: of 40 men behind them 6 were hit from the front all the same, because nobody walks right behind them all the time, and 37 from beside.
- **Rest**: over 220 games of ten minutes there was any damage in 5 of 190 rests, and in 7 of 205 without this folder. It comes in the first seconds, from one of the three or four who may still be alive when a rest begins. After twenty seconds there was none. Nobody new came in any of them.
- **Two of the eight answers hurt somebody who does not think**: he lasts 53 s against crossbows that watch the roofs and 52 s against smoke, and 62 s without (300 games each). The other six change what happens, not how long he lasts: 59 to 63 s, 57 without (100 games each). Whoever thinks gets through as often as before: 97 and 90 of 100 against those two, 92 without.
- **Cost** with four players and 300 awake men: 0.001 ms for a tick on average, 0.014 at the 99th percentile, 0.8 to 1 KB in the save, nothing in the snapshot but signals. The whole tick: 1.20 and 1.22 ms before, 1.24 and 1.23 after.
