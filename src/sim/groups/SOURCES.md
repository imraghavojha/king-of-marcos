# Where the ideas come from

For each group: the behaviour, its timing, its tell, its weakness, and what was taken from where.

**How far to trust this.** The pages could not be opened from the machine this was written on: its network lets only code hosts through. What stands next to a link comes from the excerpts a web search showed, not from the whole page. What is marked *(own)* is a decision made here and tested with bots, without a source. Nothing was copied, no code and no art. The repository's own notes (`docs/references/kingmakers.md`, `left-4-dead-flow.md`, `mechanics.md`, `war-films.md`) were read in full.

## What all of them share

| Idea | From | Here |
|---|---|---|
| A squad only looks clever if the player notices. Say it aloud before doing it. | F.E.A.R., J. Orkin, "Three States and a Plan", GDC 2006, https://pages.cs.wisc.edu/~dyer/cs540/handouts/gdc2006_orkin_jeff_fear.pdf | every change of state is an event with a place, and has a sound |
| The group decides above, the man carries it out below. | Bannerlord's formations, https://www.taleworlds.com/en/Games/Bannerlord/Blog/68 ; Halo 3's objectives, https://www.gamedeveloper.com/design/combat-evolved-the-encounter-design-of-halo-3 | the `tick` of a plan writes orders, `banded()` carries them out |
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

## Drum and officer

- **Behaviour.** A crowd that walks in step because a drum beats. At a roll the officer steps out and points, two or three men shout and run at the player, the others stay. The leader whose fall is seen by all is from Kingmakers and Three Kingdoms, where the death of a character costs all units of his retinue their morale (https://gameplay.tips/guides/4225-total-war-three-kingdoms.html). A drummer who can be shot *(own)*: nothing found that does it.
- **Timing.** 92 beats a minute, eight to a round, one step a beat, because the loop we have is that long. Roll to the first runner 1.4 s (easy 1.8, hard 1.1), 5 s of attack, 2.7 s in which nobody stands where he should.
- **Tell.** The drum, from the first second. A roll and a shout. The two big shields in the middle part.
- **Weakness.** The drummer, for as long as the shields are apart: half a second of silence, then most of them run. The officer, hurt and still running, takes them along; dead he only takes the rolls with him.

## Riders and foot

- **Behaviour.** Hammer and anvil: a line of spears holds him, horses hit the side (https://academy.totalwar.com/category/battle/). Horses do not ride into spears; cavalry feigned charges and turned away before a line that stood (https://www.thecollector.com/hollywood-medieval-cavalry-charges/). So ours ride through a line fixed beforehand and never into the spears.
- **Timing.** 1.4 s from the horses' cry to the start (easy 1.8, hard 1.1), 2 s of riding at 10.5 m/s, fixed a quarter of a second before they start, 3.3 s to turn. That a charge is spent after about ten seconds and has to be ridden anew is a player's figure for Warhammer III (https://steamcommunity.com/app/1142710/discussions/0/4357872738329493783).
- **Tell.** The horn, then horses, then they stand side by side and lower their lances.
- **Weakness.** Two steps aside. A fence, steps, water. Noise: horses had to be trained against their instinct to flee from it (https://www.wikipedia.org/wiki/Horses_in_warfare); that gunfire alone made them turn is only told as anecdote, and is a decision here.

## Engineers

- **Behaviour.** Two hammer while others hold shields before them; then crossbows shoot from behind what was built, and the next piece goes up nearer. Rainbow Six Siege: placing something can be interrupted, and a split second decides (https://www.ubisoft.com/en-us/game/rainbow-six/siege/news-updates/2RyPUypY9DdzDH2433hqTs/behind-the-wall-series-tools-of-defense). A warning from a Plants vs. Zombies forum: a builder nobody can see or reach is no fun (https://forums.ea.com/discussions/plants-vs-zombies-franchise-en/engineer-needs-to-be-rework-/10420504/replies/10420511). So the hammering is loud, and nothing flies before the second piece stands.
- **Timing** *(own)*. 5.5 s for a piece (easy 7, hard 4.5), four at most. 1.3 s from the winding to the bolts.
- **Tell.** Hammer blows, twice a second, seen and heard.
- **Weakness.** The hammers, from the side. Fire and blast. Walking round it. Afterwards the planks stop bolts for the player too.

## Hookmen before a wall

- **Behaviour.** The Smoker of Left 4 Dead: pulls one out of the crowd, a friend frees him by shooting or shoving, and he screams before he does it (https://left4dead.fandom.com/wiki/Melee, https://breezewiki.discard.no/left4dead/wiki/The_Smoker). The rope itself is `../hook.ts`, which was there. New is what waits at its end.
- **Timing.** 1.5 s of swinging (easy 1.9, hard 1.2), the place fixed a quarter of a second before the throw. At most once in 20 s for anybody, by `../control.ts`.
- **Tell.** The shields part, the rope creaks, a man steps out and swings it over his head.
- **Weakness.** He, while he stands outside. A step aside, or anything between. Alone on the rope: five quick pulls. With a friend beside him nobody is taken; then they come with blades instead.

## Archers and infantry

- **Behaviour.** Fire that forbids a place while others move: suppress and flank, as F.E.A.R.'s squads do (https://www.gamespot.com/articles/fear-designer-diary-2-a-study-of-smart-ai-part-ii/1100-6134022/). The arrows aim at a place, never at him.
- **Timing** *(own)*. A whistling arrow, 2.1 s later (easy 2.8, hard 1.6) it rains, for 3 s on a circle of 4.2 m. Then the others come.
- **Tell.** In Ghost of Tsushima archers cry out so that their own men duck, and it is heard through any noise; the men who duck are the second sign, for whoever cannot hear it (https://www.gamedeveloper.com/game-platforms/ghost-of-tsushima-design-analysis). Here the whistling arrow is the cry, and the infantry steps back out of the circle.
- **Weakness.** Leaving. A roof. Running at the archers, who have nothing for it.

## Falconer and dogs

- **Behaviour** *(own; nothing found with both)*. The bird finds, the dogs drive from the side, the arrow waits where he runs to.
- **Timing.** 1.5 s under the bird before anything comes, 1.6 s of aim, 4.5 s until the next.
- **Tell.** The bird's call, and the bird over his own head.
- **Weakness.** Smoke, water, a roof: 11 s without him and they give up. The bird. The falconer: without him the dogs run away.

## Smoke and rush

- **Behaviour.** The smoke before an attack in Counter-Strike, turned round: here the others are in it, and the smoke is the warning.
- **Timing** *(own)*. 7.5 s of gathering, 1 s of silence, a cry, 0.8 s, then all of them at once (easy 9 s and 1.1 s, hard 6 s and 0.6 s after the cry). The silence is the real tell.
- **Weakness.** Where they come out is where he was when they cried: leave. A grenade tears a hole into the smoke in CS2 (https://dignitas.gg/articles/cs2-smokes-explanation-and-tips); here it, or fire at the edge, drives them out running the other way. A storm takes the smoke in 2 s.
