# All 140 acts: where one has to fight, and where nothing happens

**In short**
- In ten of sixteen missions fewer than three acts are really dangerous. Only missions 2, 6, 8, 11, 13 and 14 have three or more.
- 30 acts need something: 16 an encounter of their own (in two of these the fight is right and only too long), 10 more men, 4 only the director. 109 are right as they are. One was not played.
- Men who stand near a player and do nothing are mostly not at fault: 68 % of them belong to a scene. Of the real enemies most have not noticed him, are still on their way, or cannot see him. Hardly any waits for his turn.
- One cause is a fault of the engine: a guard who has heard one distant shot never recognises a player again. The repair exists and is being measured.

**The ten with the largest gain:** 04 `The road`, 16 `wall`, 07 `drift`, 07 `tide`, 10 `wire`, 06 `dark`, 15 `field`, 12 `door`, 03 `ride`, 09 `last`. Next after them: 05 `house`, 10 `drag`, 16 `king`.

## Where the numbers come from
64 games in the cloud, 674 minutes: each mission four times, alone and with four players, two seeds each, on commit e0ef4115. They were played for the measurement of downs, not for this table. The recordings of ec0bb15b could not be used for missions 11 to 16: they run apart after five seconds when they are played again here, cause unknown.

What to keep in mind:
- **Missions 1 to 8 ran on the old walk, 9 to 16 on the new one.** The acts are the same, but he is slower now, so in 1 to 8 every act will last somewhat longer than here.
- A test player plays, not a person. He knows where to go, does not look round, does not hide and does not take the duel. **Whether sneaking past somebody is exciting, these numbers cannot say.** For quiet acts the verdict follows the plan of the mission.
- Four games are few. One down more or less means nothing.
- All of it is from before the repair of the guards. Acts with many enemies near and few attacks (01 `truck`, 09 `roof`) must be measured again with it before anybody adds men.

## Why men who are near do not attack
Men within 25 m of a player, all sixteen missions:

| what they are doing | share |
|---|---|
| belong to a scene of the mission | 68 % |
| have not noticed him | 10 % |
| flee | 5 % |
| cannot see him just now | 4 % |
| on their way to him | 3 % |
| switched to passive by the mission | 0.4 % |
| wait for their turn | 0.4 % |
| strike or shoot at this moment | 0.3 % |
| everything else (hurt, own pause between two shots, a gesture, height, orders) | 8 % |

While at least one enemy is near who is not part of a scene, somebody attacks in 10 % of the time. In the other 90 % the nearest enemy:

| | share |
|---|---|
| has not noticed him | 29 % |
| is on his way | 17 % |
| cannot see him | 15 % |
| is busy with a gesture (climbing, calling, holding) | 7 % |
| stands above or below him | 7 % |
| takes his own pause between two shots | 5 % |
| is hurt or staggers | 4 % |
| stands off, follows an order, or spares somebody who is badly hurt | 8 % |
| waits for his turn | 1 % |
| everything else | 7 % |

**The one fault found.** Of the men who "have not noticed him", more than half had heard a shot before (eight recorded games of missions 2, 3, 6 and 8, looked at more closely). `src/sim/nerve.ts` marks them, the mark never goes away, and `src/sim/wits.ts` keeps them just below being sure. In a test scene 72 of 72 guards get up within 2.3 s without a shot, and 0 of 72 within 30 s after one. How many of the men in the missions would have seen the player otherwise is not known. Repair by Soldiers, with this scene as a test.

Looked for and not found: enemies who stand in the open with the player in view and do nothing for any other reason. In the same eight games that was the nearest man in under 2 % of the time.

"Cannot see him" is mostly no fault either: in the two games counted more finely (missions 10 and 12) most of these men were walking towards him.

## The director: can the default be turned round?
**It is already that way round.** An act has the director on unless it says `quiet: true` (`src/sim/acts.ts:69`). The authors wrote that in 106 of 140 acts, and in some of them it is switched on later. In 40 acts it was on for at least part of the time.

The trouble is that `quiet` switches off many things at once: waves, mobs, special men, gifts of supplies, the filling of streets, stray groups, the phone calls and the turns of relief. An author who only wants no new waves loses the rest too. If one simply ignored `quiet`:
- strangers would walk into sneaking and talking acts (all of 05, 08 and most of 06, 10),
- phones would ring in the middle of a scene, supplies would turn up where the plan wants him short of them,
- bosses (04, 08, 10, 15) would get men they are not balanced for,
- the big moments would be safe, `src/sim/big.ts` switches it off itself.

**Proposal: a third setting between on and off,** for instance `quiet: 'no waves'`: nobody new appears, but the groups the act already has get their turns, come to look when it has been calm for too long, and leave him in peace when he is nearly down. 25 acts are candidates: those marked below with "director on", "more men" or "encounter of its own" in which the director is off today, at least for a part. It changes nothing for an act that does not ask for it. Not built, not measured.

## Do the people of a scene react when somebody is killed beside them?
Only measured in three missions so far, one game each: did a man within 8 m move, turn or start within three seconds?

| mission | act | people beside a death | did something |
|---|---|---|---|
| 10 | `houses` | 44 | 42 |
| 10 | `list`, `wire` | 7 | 0 |
| 12 | `quiet`, `fire` | 8 | 6 |
| 16 | `wall` | 149 | 12 |
| 16 | `quad`, `king` | 10 | 2 |

The large one is the enemy host that waits before the wall in mission 16. It is told never to be startled (`steady` for ever, `content/missions/16-first-day/night.ts:28`): men in it are shot and those beside them go on standing. The same order is given in 03, 04, 07, 10, 11, 12, 13 and 14; what it does there is not measured. The counter is ready (`reports/cloud/trials/acts/zz-acts.ts`); one game of each mission is enough.

## The table
Missions 1 to 8 on the old walk, 9 to 16 on the new one.
- **men near**: everybody within 25 m, scenes included, on average. **enemies near**: without scenes and those who flee.
- **down**: all four games and all players together. **health lost**: for each player and minute.
- **longest quiet**: seconds without an enemy doing anything within 40 m and without a new line, find or event. The longest of the four games.
- "Really dangerous" means: 20 health a minute, or two downs in the four games, or somebody attacks in a tenth of the time. That border is mine.

### 01-quiet-hours

| act | meant to be | seconds | director | men near | enemies near | time an enemy is near | somebody attacks | health lost per minute | down | longest quiet s | verdict |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `home` | sneaking, discovery | 172 | off | 4 | 0.1 | 1 % | 0 % | 0 | 0 | 45 | right as it is |
| `run` | chase, big moment | 75 | off | 1 | 0.4 | 13 % | 1 % | 9 | 0 | 28 | **more men**: the chasers are near only 12 % of the time |
| `armed` | first gun, crossing | 161 | on | 8 | 7.4 | 91 % | 5 % | 28 | 5 | 5 | right as it is |
| `truck` | hold | 62 | on | 6 | 5.1 | 91 % | 3 % | 15 | 1 | 9 | right as it is, 5 enemies near, 3 % attack: measure again after the guard repair |
| `drive` | driving, fight | 142 | 94 % | 11 | 10.3 | 84 % | 10 % | 47 | 10 | 13 | right as it is |
| `overpass` | aftermath | 16 | off | 5 | 4.7 | 26 % | 8 % | 59 | 0 | 24 | right as it is |

Meant to be dangerous and really so (2): `armed`, `drive`.

### 02-toll-road

| act | meant to be | seconds | director | men near | enemies near | time an enemy is near | somebody attacks | health lost per minute | down | longest quiet s | verdict |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `line` | drive through a shield line | 19 | 91 % | 28 | 6.0 | 70 % | 3 % | 41 | 0 | 3 | right as it is |
| `strip` | fight, driving | 15 | on | 5 | 5.1 | 76 % | 0 % | 0 | 0 | 3 | **encounter of its own**: he is through in 15 s and nobody touches him |
| `ines` | sneaking, rescue | 88 | off | 5 | 4.3 | 66 % | 7 % | 9 | 0 | 33 | right as it is |
| `batteries` | hauling, hold | 102 | on | 4 | 3.7 | 73 % | 5 % | 13 | 1 | 7 | **more men**: a hold with 5 % attacks |
| `gate` | sabotage | 140 | 60 % | 5 | 4.3 | 57 % | 2 % | 34 | 3 | 29 | right as it is |
| `out` | climbing, big moment | 127 | 67 % | 15 | 6.4 | 78 % | 4 % | 21 | 2 | 4 | right as it is |
| `motel` | safe room, last fight | 52 | 10 % | 5 | 2.3 | 64 % | 1 % | 4 | 0 | 8 | right as it is |

Meant to be dangerous and really so (3): `line`, `gate`, `out`.

### 03-dine-in

| act | meant to be | seconds | director | men near | enemies near | time an enemy is near | somebody attacks | health lost per minute | down | longest quiet s | verdict |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `among` | sneaking under their eyes | 109 | off | 74 | 0.0 | 0 % | 0 % | 0 | 0 | 30 | right as it is |
| `kitchen` | pretending | 87 | off | 38 | 0.0 | 0 % | 0 % | 0 | 0 | 12 | right as it is |
| `supper` | talk, big moment | 92 | off | 48 | 0.1 | 4 % | 0 % | 7 | 1 | 2 | right as it is |
| `house` | sneaking, boss | 43 | on | 26 | 13.5 | 92 % | 9 % | 89 | 3 | 2 | right as it is |
| `keys` | pretending in the dark | 29 | off | 39 | 22.8 | 100 % | 0 % | 0 | 0 | 0 | **encounter of its own**: 23 men around him and none ever comes to look |
| `lane` | slip past the search | 67 | 68 % | 25 | 15.2 | 95 % | 7 % | 13 | 0 | 2 | right as it is |
| `ride` | driving | 56 | off | 8 | 6.4 | 59 % | 1 % | 0 | 0 | 11 | **director on**: a drive without pursuers |
| `wash` | hiding | 17 | off | 10 | 2.4 | 83 % | 3 % | 0 | 0 | 2 | right as it is |
| `hide` | hiding | 46 | off | 4 | 0.0 | 3 % | 0 % | 0 | 0 | 19 | **encounter of its own**: he hides and nobody searches |
| `home` | aftermath | 58 | off | 2 | 0.5 | 16 % | 1 % | 0 | 0 | 28 | right as it is |

Meant to be dangerous and really so (1): `house`.

### 04-new-year

| act | meant to be | seconds | director | men near | enemies near | time an enemy is near | somebody attacks | health lost per minute | down | longest quiet s | verdict |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `Below` | build-up | 67 | off | 10 | 0.2 | 16 % | 1 % | 0 | 0 | 30 | right as it is |
| `The bowl` | arena fight, boss | 817 | off | 13 | 12.0 | 96 % | 18 % | 91 | 46 | 17 | **encounter of its own**: the right kind, but 14 minutes of the same fight: shorten or divide |
| `The tower` | big moment | 67 | off | 5 | 2.6 | 41 % | 3 % | 6 | 0 | 12 | right as it is |
| `Out` | escape, fight | 29 | on | 8 | 7.9 | 95 % | 8 % | 42 | 0 | 2 | right as it is |
| `The road` | leading people, sneaking | 228 | off | 4 | 0.9 | 14 % | 0 % | 0 | 0 | 54 | **encounter of its own**: nearly four minutes, no wound in any game |

Meant to be dangerous and really so (2): `The bowl`, `Out`.

### 05-still-water

| act | meant to be | seconds | director | men near | enemies near | time an enemy is near | somebody attacks | health lost per minute | down | longest quiet s | verdict |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `shore` | quiet walk | 9 | off | 1 | 0.0 | 0 % | 0 % | 0 | 0 | 3 | right as it is |
| `coats` | pretending | 78 | off | 15 | 1.0 | 26 % | 1 % | 0 | 0 | 18 | right as it is |
| `hall` | sneaking, big moment | 50 | off | 25 | 1.6 | 27 % | 0 % | 4 | 0 | 6 | right as it is |
| `lake` | sabotage, driving | 43 | off | 3 | 0.9 | 33 % | 4 % | 14 | 0 | 9 | **more men**: sabotage with one enemy near |
| `sky` | quiet | 29 | off | 0 | 0.3 | 16 % | 0 % | 0 | 0 | 8 | right as it is |
| `house` | diving, rescue | 110 | off | 0 | 0.4 | 12 % | 0 % | 0 | 0 | 71 | **encounter of its own**: the dive has no danger of its own, 71 s with nothing |
| `reeds` | sneaking, then run | 52 | off | 1 | 0.0 | 0 % | 0 % | 0 | 0 | 22 | **encounter of its own**: he sneaks past nobody |
| `far` | talk | 22 | off | 2 | 1.1 | 34 % | 0 % | 0 | 0 | 26 | right as it is |
| `ride` | climbing, riding, rescue | 103 | off | 2 | 0.5 | 14 % | 3 % | 21 | 3 | 27 | right as it is |
| `call` | signalling | 33 | off | 3 | 1.1 | 57 % | 2 % | 6 | 0 | 11 | right as it is |
| `lamp` | decision | 4 | off | 4 | 0.9 | 46 % | 13 % | 54 | 0 | 8 | right as it is |

Meant to be dangerous and really so (1): `ride`.

### 06-home-court

| act | meant to be | seconds | director | men near | enemies near | time an enemy is near | somebody attacks | health lost per minute | down | longest quiet s | verdict |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `doors` | break-in, sneaking | 24 | off | 12 | 6.2 | 84 % | 2 % | 30 | 0 | 2 | right as it is |
| `keys` | stealing | 25 | off | 11 | 8.7 | 100 % | 17 % | 67 | 1 | 2 | right as it is |
| `pens` | fight, rescue | 36 | off | 8 | 6.4 | 97 % | 13 % | 100 | 2 | 2 | right as it is |
| `out` | leading people | 61 | off | 5 | 2.4 | 56 % | 3 % | 0 | 0 | 10 | **more men**: he leads people out and is hardly chased |
| `missing` | search, rescue | 41 | off | 15 | 3.1 | 78 % | 5 % | 0 | 0 | 20 | right as it is |
| `ready` | build-up | 66 | off | 2 | 0.6 | 32 % | 3 % | 0 | 0 | 13 | right as it is |
| `board` | hold, big moment | 76 | 30 % | 13 | 2.5 | 24 % | 0 % | 5 | 0 | 8 | **more men**: a hold with enemies near a quarter of the time |
| `dark` | hold in the dark | 76 | off | 4 | 2.0 | 64 % | 1 % | 1 | 0 | 8 | **encounter of its own**: the hold in the dark: 1 % attacks |
| `zero` | aftermath of the hold | 13 | off | 11 | 1.9 | 50 % | 2 % | 0 | 0 | 5 | right as it is |
| `box` | pretending | 33 | off | 12 | 3.5 | 67 % | 2 % | 8 | 0 | 5 | right as it is |
| `roof` | climbing | 28 | off | 2 | 1.1 | 41 % | 3 % | 8 | 0 | 10 | right as it is |
| `star` | surrender, duel | 54 | off | 0 | 0.0 | 0 % | 0 % | 0 | 0 | 43 | right as it is, only if the duel happens; the test player never takes it |

Meant to be dangerous and really so (3): `doors`, `keys`, `pens`.

### 07-high-water

| act | meant to be | seconds | director | men near | enemies near | time an enemy is near | somebody attacks | health lost per minute | down | longest quiet s | verdict |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `rain` | walking past them | 14 | 1 % | 7 | 3.1 | 72 % | 1 % | 8 | 0 | 2 | right as it is |
| `bed` | fight in the crush | 28 | on | 87 | 4.2 | 78 % | 17 % | 33 | 1 | 3 | right as it is |
| `dam` | sabotage, three pins | 48 | off | 10 | 1.3 | 33 % | 1 % | 0 | 0 | 6 | **director on**: three pins, nobody defends them |
| `drum` | trick | 43 | off | 125 | 1.2 | 54 % | 3 % | 6 | 0 | 10 | right as it is |
| `water` | big moment | 68 | off | 45 | 0.2 | 15 % | 1 % | 7 | 0 | 6 | right as it is |
| `tide` | door as a raft | 97 | off | 6 | 0.4 | 22 % | 0 % | 0 | 0 | 38 | **encounter of its own**: 97 s on the raft, no wound |
| `lake` | rescue by boat | 79 | off | 3 | 0.7 | 21 % | 2 % | 10 | 0 | 17 | right as it is |
| `horse` | rescue | 74 | off | 3 | 0.2 | 23 % | 0 % | 0 | 0 | 18 | right as it is |
| `drift` | catch the bus | 104 | off | 10 | 0.3 | 18 % | 0 % | 0 | 0 | 39 | **encounter of its own**: 104 s behind the bus, no wound |
| `after` | aftermath | 19 | off | 15 | 0.8 | 45 % | 0 % | 0 | 0 | 5 | right as it is |

Meant to be dangerous and really so (1): `bed`.

### 08-command-performance

| act | meant to be | seconds | director | men near | enemies near | time an enemy is near | somebody attacks | health lost per minute | down | longest quiet s | verdict |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `queue` | disguise | 10 | 61 % | 7 | 4.1 | 63 % | 0 % | 0 | 0 | 2 | right as it is |
| `wardrobe` | disguise | 40 | off | 45 | 9.9 | 100 % | 1 % | 0 | 0 | 0 | right as it is |
| `call` | disguise, talk | 23 | off | 88 | 7.1 | 100 % | 0 % | 0 | 0 | 0 | right as it is |
| `play` | on stage | 18 | off | 94 | 7.7 | 100 % | 0 % | 0 | 0 | 0 | right as it is |
| `storm` | acting | 65 | off | 111 | 9.9 | 100 % | 0 % | 32 | 0 | 0 | right as it is |
| `wood` | acting | 66 | off | 111 | 9.4 | 100 % | 0 % | 4 | 0 | 0 | right as it is |
| `battle` | acting, then real | 59 | off | 96 | 25.8 | 100 % | 1 % | 7 | 0 | 0 | right as it is |
| `swords` | fight with the stage | 84 | off | 70 | 41.1 | 100 % | 42 % | 115 | 9 | 2 | right as it is |
| `death` | big moment | 65 | off | 45 | 31.9 | 100 % | 0 % | 0 | 0 | 0 | right as it is |
| `herald` | boss | 113 | off | 14 | 8.8 | 97 % | 29 % | 71 | 8 | 2 | right as it is |
| `fall` | big moment, fire | 50 | off | 2 | 0.0 | 0 % | 0 % | 5 | 0 | 6 | right as it is |
| `bridge` | leading people out | 40 | off | 2 | 1.9 | 49 % | 9 % | 28 | 1 | 7 | right as it is |
| `page` | aftermath | 14 | off | 0 | 0.0 | 0 % | 0 % | 0 | 0 | 7 | right as it is |

Meant to be dangerous and really so (3): `swords`, `herald`, `bridge`.

### 09-top-down

| act | meant to be | seconds | director | men near | enemies near | time an enemy is near | somebody attacks | health lost per minute | down | longest quiet s | verdict |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `roof` | hold | 62 | on | 18 | 15.2 | 99 % | 3 % | 6 | 0 | 0 | right as it is, 15 enemies near, 2 % attack: measure again after the guard repair |
| `knocking` | past sleepers, fight | 18 | on | 18 | 11.1 | 97 % | 7 % | 227 | 1 | 1 | right as it is |
| `door` | quiet | 26 | off | 9 | 2.3 | 40 % | 0 % | 19 | 0 | 13 | right as it is |
| `down` | quiet, sneaking | 92 | off | 3 | 0.2 | 6 % | 0 % | 0 | 0 | 29 | **encounter of its own**: 92 s, nobody to slip past |
| `lean` | big moment | 40 | off | 6 | 0.6 | 20 % | 0 % | 0 | 0 | 6 | right as it is |
| `cloth` | lure their engines | 83 | on | 20 | 5.3 | 94 % | 6 % | 32 | 2 | 6 | right as it is |
| `lift` | riding the lift | 72 | 45 % | 23 | 5.4 | 89 % | 3 % | 4 | 0 | 10 | **more men**: 2 % attacks |
| `ward` | truce | 44 | on | 33 | 0.2 | 11 % | 0 % | 0 | 0 | 20 | right as it is |
| `saws` | quiet sabotage | 46 | off | 38 | 2.1 | 56 % | 0 % | 0 | 0 | 8 | right as it is |
| `last` | bridge under crossbows | 40 | off | 15 | 0.9 | 18 % | 0 % | 0 | 0 | 16 | **encounter of its own**: the bridge under crossbows, and nobody shoots |
| `drive` | through the army | 81 | off | 43 | 0.1 | 2 % | 0 % | 0 | 0 | 15 | right as it is |
| `out` | escape | not played | | | | | | | | | **not judged**: comes only when the truce of the ward is broken, which none of the four games did |
| `look` | aftermath | 15 | off | 3 | 0.0 | 0 % | 0 % | 0 | 0 | 4 | right as it is |

Meant to be dangerous and really so (2): `knocking`, `cloth`.

### 10-epiphany

| act | meant to be | seconds | director | men near | enemies near | time an enemy is near | somebody attacks | health lost per minute | down | longest quiet s | verdict |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `market` | pretending | 88 | off | 205 | 0.6 | 12 % | 0 % | 0 | 0 | 8 | right as it is |
| `reader` | pretending | 23 | off | 109 | 0.0 | 0 % | 0 % | 0 | 0 | 4 | right as it is |
| `place` | climbing, sneaking | 9 | off | 82 | 0.0 | 0 % | 0 % | 0 | 0 | 4 | right as it is |
| `shot` | stop the trial | 37 | off | 301 | 0.0 | 0 % | 0 % | 0 | 0 | 6 | right as it is |
| `houses` | house to house | 100 | 27 % | 34 | 6.6 | 73 % | 1 % | 84 | 9 | 12 | right as it is |
| `list` | names | 28 | off | 9 | 2.2 | 83 % | 1 % | 0 | 0 | 5 | right as it is |
| `two` | names | 29 | off | 11 | 0.6 | 53 % | 0 % | 0 | 0 | 8 | right as it is |
| `one` | names | 29 | off | 12 | 0.9 | 74 % | 0 % | 0 | 0 | 7 | right as it is |
| `wire` | hold the stairs | 89 | off | 7 | 2.3 | 68 % | 0 % | 1 | 0 | 15 | **director on**: 89 s on the stairs, no attack |
| `drag` | haul the generator | 73 | off | 6 | 1.3 | 52 % | 0 % | 0 | 0 | 21 | **director on**: 73 s with the generator, no wound |
| `power` | hold, light | 35 | off | 2 | 1.0 | 41 % | 0 % | 8 | 0 | 14 | **more men**: one enemy near |
| `star` | big moment | 106 | off | 3 | 0.0 | 1 % | 0 % | 2 | 0 | 46 | right as it is |
| `court` | boss | 57 | off | 3 | 0.0 | 0 % | 0 % | 206 | 12 | 11 | right as it is |
| `names` | aftermath | 39 | off | 22 | 0.0 | 0 % | 0 % | 0 | 0 | 15 | right as it is |

Meant to be dangerous and really so (2): `houses`, `court`.

### 11-last-mile

| act | meant to be | seconds | director | men near | enemies near | time an enemy is near | somebody attacks | health lost per minute | down | longest quiet s | verdict |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `load` | work, truce | 15 | off | 8 | 0.0 | 0 % | 0 % | 53 | 0 | 6 | right as it is, every player begins it with 12 health less, in all games alike, so probably on purpose |
| `chase` | chase | 144 | on | 3 | 2.0 | 40 % | 5 % | 13 | 2 | 35 | right as it is |
| `run` | chase | 398 | on | 3 | 3.2 | 55 % | 3 % | 9 | 10 | 39 | **encounter of its own**: nearly seven minutes of men who run after him and do not arrive: shorten |
| `wagons` | fight in the camp | 125 | 85 % | 11 | 10.4 | 81 % | 25 % | 103 | 18 | 19 | right as it is |
| `bed` | get onto the truck | 35 | off | 4 | 2.1 | 50 % | 15 % | 22 | 2 | 13 | right as it is |
| `ride` | defend the truck | 41 | off | 4 | 1.0 | 34 % | 10 % | 26 | 0 | 6 | right as it is |
| `gold` | last chase | 116 | on | 6 | 3.4 | 70 % | 19 % | 65 | 8 | 17 | right as it is |
| `porch` | aftermath | 3 | off | 1 | 0.3 | 6 % | 0 % | 0 | 0 | 3 | right as it is |

Meant to be dangerous and really so (6): `chase`, `run`, `wagons`, `bed`, `ride`, `gold`.

### 12-quiet-floor

| act | meant to be | seconds | director | men near | enemies near | time an enemy is near | somebody attacks | health lost per minute | down | longest quiet s | verdict |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `candles` | sneaking | 10 | off | 1 | 0.0 | 0 % | 0 % | 0 | 0 | 8 | right as it is |
| `quiet` | sneaking by sound | 152 | 68 % | 13 | 5.5 | 63 % | 4 % | 12 | 0 | 25 | right as it is |
| `dark` | blind Archivist | 63 | 9 % | 9 | 3.8 | 59 % | 4 % | 47 | 2 | 13 | right as it is |
| `fire` | big moment | 75 | off | 6 | 0.3 | 7 % | 0 % | 0 | 0 | 2 | right as it is |
| `door` | alarm, hold 75 s | 61 | off | 0 | 0.0 | 0 % | 0 % | 0 | 0 | 39 | **encounter of its own**: the alarm rings and in four games of four nobody comes; in a fifth, played here, six men did |
| `names` | aftermath | 12 | off | 0 | 0.0 | 0 % | 0 % | 0 | 0 | 10 | right as it is |

Meant to be dangerous and really so (1): `dark`.

### 13-bus-loop

| act | meant to be | seconds | director | men near | enemies near | time an enemy is near | somebody attacks | health lost per minute | down | longest quiet s | verdict |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `rain` | past the looters | 109 | 82 % | 10 | 7.5 | 80 % | 6 % | 33 | 4 | 16 | right as it is |
| `queue` | bring groups through, hold | 210 | 79 % | 7 | 5.1 | 89 % | 14 % | 21 | 3 | 4 | right as it is |
| `tower` | big moment | 232 | off | 6 | 5.3 | 82 % | 21 % | 47 | 14 | 37 | right as it is, long, close to four minutes |
| `out` | driving | 117 | on | 4 | 3.2 | 57 % | 9 % | 25 | 3 | 11 | right as it is |
| `counted` | aftermath | 1 | off | 7 | 4.4 | 78 % | 0 % | 0 | 0 | 1 | right as it is |

Meant to be dangerous and really so (4): `rain`, `queue`, `tower`, `out`.

### 14-office-hours

| act | meant to be | seconds | director | men near | enemies near | time an enemy is near | somebody attacks | health lost per minute | down | longest quiet s | verdict |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `site` | sneaking, big moment | 101 | 44 % | 8 | 6.0 | 55 % | 3 % | 6 | 0 | 10 | right as it is |
| `forge` | break-in, talk | 43 | 20 % | 14 | 8.4 | 96 % | 1 % | 0 | 0 | 1 | right as it is |
| `store` | throwing, fight | 172 | on | 15 | 12.7 | 98 % | 7 % | 31 | 4 | 3 | right as it is |
| `gun` | turn the gun round | 102 | on | 11 | 8.7 | 90 % | 17 % | 26 | 1 | 5 | right as it is |
| `learned` | street fight | 115 | on | 8 | 7.3 | 91 % | 31 % | 47 | 3 | 14 | right as it is |
| `last` | aftermath | 1 | off | 8 | 3.7 | 50 % | 0 % | 0 | 0 | 1 | right as it is |

Meant to be dangerous and really so (3): `store`, `gun`, `learned`.

### 15-open-gym

| act | meant to be | seconds | director | men near | enemies near | time an enemy is near | somebody attacks | health lost per minute | down | longest quiet s | verdict |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `stable` | sneaking | 23 | 33 % | 2 | 1.3 | 44 % | 0 % | 0 | 0 | 5 | right as it is |
| `ready` | build-up | 115 | off | 7 | 5.1 | 97 % | 4 % | 6 | 0 | 7 | right as it is |
| `stampede` | stampede | 39 | on | 5 | 4.8 | 95 % | 9 % | 33 | 0 | 2 | right as it is |
| `ride` | big moment | 56 | off | 6 | 4.9 | 76 % | 3 % | 12 | 0 | 1 | right as it is |
| `field` | charge, fight | 14 | on | 2 | 1.3 | 34 % | 0 % | 0 | 0 | 9 | **encounter of its own**: the charge is over in 14 s, with one enemy near and no wound |
| `duel` | boss | 88 | off | 6 | 5.6 | 71 % | 10 % | 57 | 8 | 6 | right as it is |
| `officers` | floor by floor | 149 | off | 3 | 1.6 | 50 % | 4 % | 15 | 1 | 14 | **more men**: two enemies near in 2.5 minutes |
| `ridge` | calm ride | 23 | off | 16 | 15.6 | 99 % | 0 % | 0 | 0 | 0 | right as it is |
| `last` | aftermath | 1 | off | 16 | 2.6 | 32 % | 0 % | 0 | 0 | 1 | right as it is |

Meant to be dangerous and really so (2): `stampede`, `duel`.

### 16-first-day

| act | meant to be | seconds | director | men near | enemies near | time an enemy is near | somebody attacks | health lost per minute | down | longest quiet s | verdict |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `wall` | hold, towers | 193 | off | 1 | 0.7 | 16 % | 0 % | 22 | 4 | 77 | **more men**: the hold of the finale: under one enemy near, up to 77 s with nothing; the wounds come from afar |
| `quad` | push | 87 | on | 5 | 4.6 | 82 % | 3 % | 10 | 0 | 7 | **more men**: a push with 3 % attacks and nobody down |
| `hill` | unarmed walk | 59 | off | 159 | 5.4 | 63 % | 6 % | 19 | 2 | 28 | right as it is, two were shot down here in one game of four, in the others nobody lost health |
| `king` | talk | 213 | off | 33 | 0.8 | 15 % | 0 % | 0 | 0 | 117 | **encounter of its own**: talk, 3.5 minutes, up to 117 s with nothing new |
| `class` | aftermath | 37 | off | 20 | 1.2 | 11 % | 0 % | 0 | 0 | 20 | right as it is |

Meant to be dangerous and really so (1): `wall`.