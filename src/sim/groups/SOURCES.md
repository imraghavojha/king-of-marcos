# Where the ideas come from

For each group: the behaviour, its timing, its tell, its weakness, and what was taken from where.

**How far to trust this.** The pages could not be opened from the machine this was written on: its network lets only code hosts through. What stands next to a link comes from the excerpts a web search showed, not from the whole page. What is marked *(own)* is a decision made here and tested with bots, without a source. Nothing was copied, no code and no art. The repository's own notes (`docs/references/kingmakers.md`, `left-4-dead-flow.md`, `mechanics.md`, `war-films.md`) were read in full.

## What all of them share

| Idea | From | Here |
|---|---|---|
| A squad only looks clever if the player notices. Say it aloud before doing it. | F.E.A.R., J. Orkin, "Three States and a Plan", GDC 2006, https://pages.cs.wisc.edu/~dyer/cs540/handouts/gdc2006_orkin_jeff_fear.pdf | every change of phase is an event with a place, `band/<plan>/<phase>`, for a sound to hang on |
| The group decides above, the man carries it out below. | Bannerlord's formations, https://www.taleworlds.com/en/Games/Bannerlord/Blog/68 ; Halo 3's objectives, https://www.gamedeveloper.com/design/combat-evolved-the-encounter-design-of-halo-3 | `think` and `place` of a plan decide, `army.ts` carries it out |
| Few attack at once, the others wait visibly. | "battle circle", https://code.tutsplus.com/battle-circle-ai-let-your-player-feel-like-theyre-fighting-lots-of-enemies--gamedev-13535t | left to the base: `pressure.ts` says how many strike and shoot at once |
| Longer, plainer tells feel fair. | The Last of Us Part II, https://gamedeveloper.com/design/how-naughty-dog-defined-melee-attacks-and-behaviors-in-i-the-last-of-us-part-ii-i- ; https://gamedeveloper.com/design/enemy-attacks-and-telegraphing | a phase announces, and only then may anybody strike. The base's own warning, longer on easy, shorter on hard, comes on top |
| 2 to 6 seconds between knowing and suffering. | Left 4 Dead, `docs/references/left-4-dead-flow.md` | nobody strikes in the first two seconds, and the first real danger comes after four at the least |
| Men break from the side, from behind and when the leader falls, far sooner than from losses in front. One who runs takes others along. | Total War, https://forums.totalwar.org/wiki/index.php/MTW_Morale ; https://acoup.blog/2022/07/01/collections-total-generalship-commanding-pre-modern-armies-part-iiic-morale-and-cohesion/ | no count of nerve: somebody at their side for three quarters of a second, a boot, a car, fire, or the one man it hangs on, and the whole group breaks at once |
| When the leader is down: 0.4 s in which everybody looks, then about 60 % run, 25 % stand, 15 % attack. | Kingmakers, `docs/references/kingmakers.md` | left to the base: `after: 'run'` or `'waver'`, see `nerve.ts` |

## Shield wall with crossbows

- **Behaviour.** Comes one step at a time behind a closed front. Halts, the shields turn edge on like shutters, the crossbows shoot once between them, the shields close. The testudo parts of Ryse have the same three beats: advance, cover from the volley, answer it (https://www.gamesradar.com/ryse-son-of-rome-review/). The picture of a front that takes away the horizon is from "Battle of the Bastards" (https://www.dga.org/craft/dgaq/issues/1701-winter-2017/shot-to-remember-game-of-thrones).
- **Timing** *(own)*. A step of 0.95 m every 25 ticks. About 4 s closed, 3 s with gaps, 1.7 s open. The first bolt flies a second after the gaps show, plus the base's warning.
- **Tell.** Heard: feet on a beat, a clack of shields, the winding of crossbows. Seen: the front suddenly has gaps.
- **Weakness**. Its ends, a boot, a car, and the seconds in which it stands open. The big shields are in the middle.

## Drum and officer

- **Behaviour.** A crowd that walks in step because a drum beats. At a roll the officer steps out and points, two or three men shout and run at the player, the others stay. The leader whose fall is seen by all is from Kingmakers and Three Kingdoms, where the death of a character costs all units of his retinue their morale (https://gameplay.tips/guides/4225-total-war-three-kingdoms.html). A drummer who can be shot *(own)*: nothing found that does it.
- **Timing** *(own)*. A step of 0.75 m on every fifth quaver, 20 ticks. 4 s of walking, a roll of 1.4 s, 7 s in which two (easy) or three men run at him, 2.5 s of rest. They stop 20 m away.
- **Tell.** The drum, from the first second. A roll and a shout. The two big shields in the middle part.
- **Weakness**. The drummer: without him it is over. The officer, badly hurt but alive, ends it too. Both stand open only during the roll and the rush. While it beats nobody within 45 m loses his nerve, whatever group he is in.

## Riders and foot

- **Behaviour.** Hammer and anvil: a line of spears holds him, horses hit the side (https://academy.totalwar.com/category/battle/). Horses do not ride into spears; cavalry feigned charges and turned away before a line that stood (https://www.thecollector.com/hollywood-medieval-cavalry-charges/). So ours ride through a line fixed beforehand and never into the spears.
- **Timing**. 1.4 s side by side with lowered lances (never under 1.1), then 9.5 m/s, the pace the base allows; the line is fixed a quarter of a second before they start. 2.5 s to turn. That a charge is spent after about ten seconds and has to be ridden anew is a player's figure for Warhammer III (https://steamcommunity.com/app/1142710/discussions/0/4357872738329493783).
- **Tell**. The horses, then they stand side by side at your flank and lower their lances.
- **Weakness.** Two steps aside. A fence, steps, water. Noise: horses had to be trained against their instinct to flee from it (https://www.wikipedia.org/wiki/Horses_in_warfare); that gunfire alone made them turn is only told as anecdote, and is a decision here.

## Engineers

- **Behaviour.** Two hammer while others hold shields before them; then crossbows shoot from behind what was built, and the next piece goes up nearer. Rainbow Six Siege: placing something can be interrupted, and a split second decides (https://www.ubisoft.com/en-us/game/rainbow-six/siege/news-updates/2RyPUypY9DdzDH2433hqTs/behind-the-wall-series-tools-of-defense). A warning from a Plants vs. Zombies forum: a builder nobody can see or reach is no fun (https://forums.ea.com/discussions/plants-vs-zombies-franchise-en/engineer-needs-to-be-rework-/10420504/replies/10420511). So the hammering is loud, and nothing flies before the second piece stands.
- **Timing** *(own)*. 5.5 s for a wall (easy 7, hard 4.5), four at most, bolts only after every second one. A car burns seven seconds.
- **Tell.** Hammer blows, twice a second, seen and heard.
- **Weakness**. The hammers, from the side: bots needed nine seconds from there and half a minute from the front. Fire on what they built. Afterwards the planks stop bolts for the player too.

## Hookmen before a wall

- **Behaviour.** The Smoker of Left 4 Dead: pulls one out of the crowd, a friend frees him by shooting or shoving, and he screams before he does it (https://left4dead.fandom.com/wiki/Melee, https://breezewiki.discard.no/left4dead/wiki/The_Smoker). The rope itself is `../hook.ts`, which was there. New is what waits at its end.
- **Timing**. A second of swinging in front of the shields, then the base's warning of the throw (25 ticks, more on easy). At most once in 20 s for anybody, by `../control.ts`.
- **Tell**. The shields part, and a man steps out before them and swings the rope.
- **Weakness**. He, while he stands outside. A step aside, or anything between. Alone on the rope: five quick pulls. A friend's hand or knife. Losing the rope ends the whole group.

## Archers and infantry

- **Behaviour**. Fire that forbids a place while others move: suppress and flank, as F.E.A.R.'s squads do (https://www.gamespot.com/articles/fear-designer-diary-2-a-study-of-smart-ai-part-ii/1100-6134022/). The arrows are the base's: each is aimed at where he stands when it is announced, not at a circle on the ground.
- **Timing** *(own)*. 2.5 s in which the others step back, then two or three arrows, one after the other. Under them the others come to ten metres. Then two run at him for 3.7 s while the bows kneel, and nothing flies for at least 7 s.
- **Tell**. In Ghost of Tsushima archers cry out so that their own men duck, and the men who duck are the second sign, for whoever cannot hear it (https://www.gamedeveloper.com/game-platforms/ghost-of-tsushima-design-analysis). Here the infantry steps back first.
- **Weakness**. Moving when an arrow is announced. A roof: then no arrow is shot. Running at the archers while they kneel, who have nothing for it.

## Falconer and dogs

- **Behaviour** *(own; nothing found with both)*. The bird finds, the dogs drive from the side, the arrow waits where he runs to.
- **Timing** *(own)*. 1.5 s under the bird, a whistle, 1.8 s until the dogs run at him from the side, up to 5 s of hunt, 3 to 5 s of rest.
- **Tell**. The bird over his own head, and the whistle.
- **Weakness**. Smoke, water, a roof: 11 s without him and they give up. The bird. The falconer.

## Smoke and rush

- **Behaviour.** The smoke before an attack in Counter-Strike, turned round: here the others are in it, and the smoke is the warning.
- **Timing** *(own)*. 7.5 s of gathering (easy 9, hard 6), 1.1 s of silence, a cry, a second, then all of them at once. 4 s without breath. Three times at most. The silence is the real tell.
- **Weakness.** Where they come out is where he was when they cried: leave. A grenade tears a hole into the smoke in CS2 (https://dignitas.gg/articles/cs2-smokes-explanation-and-tips); here it, or fire at the edge, drives them out running the other way. A storm takes the smoke in 2 s.
