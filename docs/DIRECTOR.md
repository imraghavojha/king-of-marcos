# The director: what comes, why, and what it has learned

Design for sections 3 and 5 of [GAMEPLAY.md](GAMEPLAY.md). Status: **all three steps of section 9 are built.** When: `src/sim/director.ts`. What: `src/sim/choice.ts`, and what ordinary men do who were not sent for the players: `src/sim/jobs.ts`. How well: `src/sim/difficulty.ts`. Habits: `src/sim/habits.ts`. Answers, the shout, the friend's line and the small sight at the start of the next mission: `src/sim/answers.ts`. The eight groups: `src/sim/groups/`. Not built: pincers, waves and screens of ordinary men. Models: Left 4 Dead (rhythm), Metal Gear Solid V (the enemy buys helmets because you shoot heads), Alien: Isolation (never cheats, only hears).

## 1. An encounter is a sentence

**Who** (a band from `src/sim/bands.ts`) **wants what** (a goal), **from where**, **with how many**, and **what makes them give up.** The director picks all five, and never only a number.

| Goal | Needs in the act | What you see | You stop it by |
|---|---|---|---|
| `kill` | nothing | they come for you | any way |
| `door` | a player indoors, or a gate | they go to the entrance, not to you | shutting it, another exit |
| `burn` | a car or truck you use | torches run for it, the rest cover them | shooting the torch, driving off |
| `free` | a captive officer, an own man held | they go round you to reach the officer | moving the officer, letting go |
| `cut` | two or more players over 12 m apart | the band walks between you | closing up, one draws them |
| `steal` | cargo, a person, a pickup | porters take it and leave | following, dropping the porter |
| `hold` | a passage towards the beacon | they arrive first, build, wait | going round, waiting for smoke, blast |
| `leave` | 35 s without contact, or low nerve | nobody; a horn goes away | nothing: this is your rest |

**No repeats:** an encounter shares neither band, nor goal, nor direction with either of the two before it. If an act allows too little for that, direction gives way last. `kill` is at most every third. When nothing new is possible, a horn goes away and they are left in peace for eight seconds: `leave` is a sentence too. After a restart the army still knows what came before it.

## 2. What it notes


Counted for each player, once every half second or from events that exist already. A habit is a number from 0 to 1. It grows with evidence, halves after two encounters without any, and **counts only if a soldier who saw or heard it is alive ten seconds later.** No witness, no lesson: finishing a group quickly is an answer to the answers.

| Habit | Evidence |
|---|---|
| `roof` | more than 40 % of a fight 2.5 m or more above those who attack |
| `blast` | 3 kills in one explosion, or 3 explosives in one fight |
| `far` | median distance of kills over 35 m |
| `still` | 12 s of a fight within 4 m |
| `run` | passing a waking group without a shot, twice |
| `officer` | the officer dies among the first three |
| `wheels` | 5 men run over in one fight |
| `indoors` | more than half of a fight under a roof |

At the end of a mission the two strongest go into the save at half strength (`Campaign.habits`), sent as a signal like every other choice. In co-op the crew's go into everybody's save.

## 3. How the army answers

One answer at a time, in at most two encounters of three, never in the first fight of a mission. The director brings it with a new group. But he sends only two or three of those while there is something to answer, so a group that **lives there** may take it on as well: three men or more, 16 to 60 m away, who have noticed nobody yet. They have only what they had, so this goes for `still`, `blast`, `roof`, `indoors` and, with a sergeant among them, `officer`. Planks, dogs and stakes have to be brought. It is **seen before it is felt**: at least 4 s, or 25 m, before it matters, with a sound of its own and a line from a soldier or a friend the first time ("They're looking up now"). It changes who comes and how they stand. It never makes them stronger, and never makes your way useless, only dearer.

| Habit | Answer you can see | The weakness it opens |
|---|---|---|
| `roof` | two men in every group look up; climbers with ropes | nobody watches the street or the doors |
| `blast` | they walk 4 m apart | no shield wall, each alone: guns, boots, a car |
| `far` | mantlets, pushed by two men | slow, blind to the sides, they burn |
| `still` | smoke pots, then a rush | the smoke hides you too; the throwers stand out in front |
| `run` | dogs at the crossings, a rope across the lane | meat, water, a door; the men who hold it stand still |
| `officer` | an ordinary man in the officer's coat; the real one walks behind without it | the false one shouts wrong orders and they obey; the real one is the one the others look at |
| `wheels` | stakes on the road, hooks | engineers in the open, and the stakes are yours afterwards |
| `indoors` | they block one exit, smoke the other | the wall between is thin, the roof is free |

When the habit fades, so does the answer. You can hear them give it up.

## 4. Which band, where, when, to what end

For whoever writes the bands. Each takes a goal and a thing it is about, and must work with one player.

| Band | Goals | Where | When |
|---|---|---|---|
| Shield wall, crossbows | hold, kill, door | streets and halls 6 m wide or more | opens a fight; never within 40 s of riders |
| Riders with foot | kill, cut | open ground over 30 m | in build, from the side, after `still` |
| Drum and officer | kill, hold, free | anywhere, 25 to 45 m back | with one other band, never alone |
| Engineers | hold, burn, door | the way to the beacon, a car | in rest already, out of sight, heard |
| Falconer and dogs | cut, kill | greens, car parks, not indoors | after `run`, or 40 s without contact |
| Hookmen before a wall | steal, cut | ledges, water, stairs | at most every fourth, one at a time |
| Archers and infantry | hold, kill | where a roof or slope looks onto the way | as a peak begins |
| Smoke and rush | kill, burn, door | under 25 m, not in rain | after `still` or `indoors` |

At most two bands at once: one that acts and one that holds. Everybody else is the ordinary crowd.

## 5. Easy, regular, hard

Same weapons, same wounds, same health, on both sides. What differs:

| | Easy | Regular | Hard |
|---|---|---|---|
| Warning before a blow or a volley | × 1.4 | × 1 | × 0.7, never under 0.35 s |
| Somebody spoils it (leaves early, wrong side, drops the pot) | 4 of 10 | 2 of 10 | 1 of 20 |
| Two bands together | never | at a peak | often, and timed to each other |
| Fights with evidence before they answer | 4 | 3 | 2 |
| Badly hurt while they should breathe | nobody shoots under 65 health | under 45 | no mercy |
| Ways in they use | front, side | and behind | and roofs, windows, through walls |
| Rest between | × 1.3 | × 1 | × 0.75 |
| Gifts when you are low | soon, close | later | rare, never in a fight |
| Men at once | × 0.85 | × 1 | × 1.1 |

After a restart each try is one step easier in **coordination** first, then in numbers.

## 6. One to four

The crew changes the sentence, not the arithmetic. Today one more player means 55 % more men; that becomes 25 %, and the rest is tactics.

- **One:** one band, one goal. Somebody always leaves a gap. No goal that needs two hands.
- **Two:** `cut` becomes possible. If one is down, a band may guard him instead of finishing him.
- **One, on hard:** a second group may already wait on the way while the first comes.
- **Three:** a second front with another goal, 90° or more away from the first.
- **Four:** two things to protect at once, or one band only for whoever is alone.

Whoever is furthest from the others is not automatically the victim: targets take turns. Nothing ever needs two people at the same moment.

## 7. For authors

Everything works by itself. To steer it, in `Act.pressure`:

- `goals: ['burn', 'hold']`, `bands: ['shields', 'engineers']`: only these. `things: { burn: 'truck', free: 'marshal' }`: what they are about, if it isn't obvious.
- `answers: false`, or a list. `learn: false`: nothing noted here (a tutorial, a stealth act).
- `{ encounter: { band, goal, from } }` as an action: this one, now, by hand. The director counts it and does not repeat it.
- `ctx.habit('roof')`: for your own reaction, a line, a boss who studies you (Champion, mission 14).
- Quiet acts, big moments, truces and `mobs: false` are respected as before.

Signals: `encounter/<band>/<goal>`, `answer/<habit>/seen`, `answer/<habit>/over`. The place is in `at`.

## 8. How we know

In `npm test`: no repeats in 200 encounters for each act; every answer is visible at least 4 s before its first blow; every answer costs the habit less than a third of its success, and **the opposite habit does better against it than before**; nobody learns without a living witness; the same checkpoint goes on the same way; at most 0.05 ms a tick. In the lab: eight bots with one habit each. A bot that changes its ways must do better than one that does not. Bots cannot tell whether it is fun. People have to.

## 9. Order

1. Encounters as sentences, no repeats, difficulty and crews (sections 1, 5, 6) with the bands that exist.
2. Habits and witnesses, then answers in this order: `still`, `far`, `roof`, `blast`, `officer`, and the rest.
3. The save, `ctx.habit`, the authors' switches in all sixteen missions.

**Needed from the soldiers' owner:** a band is given `goal`, `about` (a place, car, person or player) and `clumsy` (0 to 1) at `formBand`; `far apart` and `look up` as orders for any group; warnings scaled by difficulty; `perSecond` in `pressure.ts` the same on all three levels, since today hard hurts more than twice as fast as easy.
