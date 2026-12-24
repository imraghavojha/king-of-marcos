# Where the ideas come from

For each group: the behaviour, its timing, its tell, its weakness, and what was taken from where.

**How far to trust this.** The pages could not be opened from the machine this was written on: its network lets only code hosts through. What stands next to a link comes from the excerpts a web search showed, not from the whole page. What is marked *(own)* is a decision made here and tested with bots, without a source. Nothing was copied, no code and no art. The repository's own notes (`docs/references/kingmakers.md`, `left-4-dead-flow.md`, `mechanics.md`, `war-films.md`) were read in full.

## What all of them share

| Idea | From | Here |
|---|---|---|
| A squad only looks clever if the player notices. Say it aloud before doing it. | F.E.A.R., J. Orkin, "Three States and a Plan", GDC 2006, https://pages.cs.wisc.edu/~dyer/cs540/handouts/gdc2006_orkin_jeff_fear.pdf | every change of state is an event with a place, and has a sound |
| The group decides above, the man carries it out below. | Bannerlord's formations, https://www.taleworlds.com/en/Games/Bannerlord/Blog/68 ; Halo 3's objectives, https://www.gamedeveloper.com/design/combat-evolved-the-encounter-design-of-halo-3 | `groupsTick` writes orders, `banded()` carries them out |
| Few attack at once, the others wait visibly. | "battle circle", https://code.tutsplus.com/battle-circle-ai-let-your-player-feel-like-theyre-fighting-lots-of-enemies--gamedev-13535t | `fence()` uses the limits `pressure.ts` already has |
| Longer, plainer tells feel fair. | The Last of Us Part II, https://gamedeveloper.com/design/how-naughty-dog-defined-melee-attacks-and-behaviors-in-i-the-last-of-us-part-ii-i- ; https://gamedeveloper.com/design/enemy-attacks-and-telegraphing | no strike of a group has less than 0.9 s of tell, on hard |
| 2 to 6 seconds between knowing and suffering. | Left 4 Dead, `docs/references/left-4-dead-flow.md` | the sound comes at `forming`, the first strike seconds later |
| Men break from the side, from behind and when the leader falls, far sooner than from losses in front. One who runs takes others along. | Total War, https://forums.totalwar.org/wiki/index.php/MTW_Morale ; https://acoup.blog/2022/07/01/collections-total-generalship-commanding-pre-modern-armies-part-iiic-morale-and-cohesion/ | one `nerve` per group; a hit from the side costs 1.4 times as much, a blast 1.7 times; at 0 all break together |
| When the leader is down: 0.4 s in which everybody looks, then about 60 % run, 25 % stand, 15 % attack. | Kingmakers, `docs/references/kingmakers.md` | the shares in `shatter()` |

## Shield wall with crossbows

- **Behaviour.** Comes one step at a time behind a closed front. Halts, the shields turn edge on like shutters, the crossbows shoot once between them, the shields close. The testudo parts of Ryse have the same three beats: advance, cover from the volley, answer it (https://www.gamesradar.com/ryse-son-of-rome-review/). The picture of a front that takes away the horizon is from "Battle of the Bastards" (https://www.dga.org/craft/dgaq/issues/1701-winter-2017/shot-to-remember-game-of-thrones).
- **Timing** *(own)*. One step every 0.8 s. 4 to 5 s closed, 1.2 s from the shutters to the bolts, 1.7 s open. On hard 0.9 and 1.3 s, on easy 1.5 and 2.2 s.
- **Tell.** Heard: feet on a beat, a clack of shields, the winding of crossbows. Seen: the front suddenly has gaps.
- **Weakness.** Its ends, a boot, a blast, and the second and a half in which it stands open. The big shields are in the middle, the small ones at the ends.
