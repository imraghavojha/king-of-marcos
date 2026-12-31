# Audit: missions 2, 6, 10 and 14

Faults whose cause is in a shared system. They are not patched in these missions. "Seen" says how: *played* (`tools/play`, with the picture), *film*, *counted* (`npm run lab -- contact`, one player, seed 1), *replayed* (the counted game again, tick by tick, with the numbers beside it).

## Faults in shared systems

| # | System | Mission, act, place, tick | What happens | What should happen | Seen, and what is known |
|---|---|---|---|---|---|
| 1 | Physics, ground (`World.groundHeight`, `ground.heightAt`) | 14, `site`, [-654.4, -5.5, 244.8], ticks 3268 to 3368 | Beside the north wall of the hall he drops 11 cm onto a second, lower sheet of the ground, and from there walks 32 cm deep in the real one. The question for the floor asks only up to a little over his feet, so the ground that rises over that height is taken for something overhead | One surface. Ground that rises beside him is a slope or a step, never a ceiling | Counted, replayed |
| 2 | Physics, player on stands | 10, `houses`, [-176.3, -25.4, 697.4], tick 3879 | Between the low wall and the lowest seats of the stand he is with his middle under the edge of the second row, 0.40 m, for 2.3 s | He is held off by the face of the row | Counted by the lead. The rows are `floor` panels 17630 and 17632, 0.34 m from one to the next |
| 3 | Physics, courses (`driver.ts`, `rolls`) | 2, the flyover's ramp | At the very edge of a piece `course.top` finds nothing, and the piece turns into a wall for a car that is already half on it | The seam between two pieces is no wall | Found in part 1. The mission lets its two slabs overlap by 15 cm; without that the cars stop there |
| 4 | Ways (`src/sim/land.ts`) | 10, the low wall round the square, 20 places | Ways led over a wall of 48 cm that nobody can step over, and whoever took one stood before it for ever: six of the twelve men in the dark never came | Ways go round it | **Repaired** at the source, commit `7c8a2b9a5`, one line. Please look at it |
| 5 | Ways | 6, the boarded ramp in the yard | The map of ways does not know rails (`furnishing`), and leads people into one | Ways go round a rail | Replayed. The mission leads its own people round by a point of the way |
| 6 | Walking of soldiers | 10, the same wall | Players vault it, soldiers cannot. A man who chases somebody over it takes the way round, up to 40 m | They get over what is under a metre high | Measured |
| 7 | Errands (`src/sim/errands.ts`) | 2, `ines` | Whoever was sent past a parked car walked against its broad side until his way was over | They go round it | **Repaired** at the source, `a0d5c8fcb`: held up for a third of a second, he takes the shorter way round its corners. `tests/missions/ines-02.test.ts` failed before. The file has no owner: please look at it |
| 8 | **Mine since 31 December, change under test.** Engineers (`src/sim/groups/engineers.ts`) | 14, `gun`, ticks 13522 and 13712, 46 m and 40 m away | After the hammering a whole mantlet stands there from one step to the next | It is raised: lies flat, and is put up | Counted by the lead, cause read in the code. Not repaired: spawned at the beginning of the work it would be cover and a wall while it still lies there, so the simulation, the engine and the picture (`siege.ts`) need the share of the work that is done |
| 9 | Camera | 2, `stall`, on the barricade under the bridge | For a moment the lens is inside a girder | The lens stays out of it | Film |
| 10 | Walking of soldiers (climbing) | 2, `out`, the side rail of the trestle [2606 to 2611, -17.6, -424], ticks 446 to 520 of the act played from its start | Whoever is after a player under the bridge climbs the hip-high rail and steps off it, thirteen metres down. Others stay on the 14 cm outside the rail and stand halfway in it for 20 s. In 6, `out`, one climbed onto the beam across the south door [600, -35, 150.9] and stood on it, 22 cm wide, for the eight seconds until the act began again | Before somebody climbs over, he looks whether there is a floor behind it, and nobody stays on top of something that thin (`thinTop` in `army.ts` asks only where he means to land) | Counted, replayed tick by tick; the beam played |
| 11 | Leaving (`src/sim/entrance.ts`, `sim/leaves`) | 6, `dark`, [568.5, -36.1, 82.6], tick 14190, 17.5 m | One of those who go out by the tunnel is gone from one step to the next while the player looks there | He goes on until nobody sees him | Counted, one man in a whole game |
| 12 | Recovery (`src/sim/recovery.ts`) | 6, `roof` and `star`, `sim/away` at [582, -36.1, 81] | Whoever is going away gets stuck in the rows that push in, or in the fallen board, up to two minutes, and is put 3.6 m further on: 122 times. Never in sight of the player | They find the way round, or leave | Counted |
| 13 | Camera, pictures of a big moment | 10, `star`, on the mast, 0:31 to 0:33 and 0:40 of the film | The player is at the lower edge of the picture or out of it for up to a second (in sight 82% of the step) | He stays in the picture | Film |
| 14 | Interactions, prompt (`src/client/ui/index.ts`, `WORDS.help`; `src/sim/players.ts:325`) | 6, `out`, alone and downed | The key says "Help". It has to be held for two seconds, and nothing says so: no "Hold", no bar that fills. Held for 1.8 s nothing happens, and he dies | "Hold: get up", with the bar that other work has | Played |
| 15 | Physics, falling | 2, `out`, [2611.1, -32.1, -429], tick 23705 | A man at arms who lies on the fallen span was 5.27 m away from one tick to the next | He slides or falls | Not seen again on the build of 31 December (from `fare`, and from `out` with seed 1 to its end). One other jump, of a man of `rush`, 13.3 m along the street at [2695.7, -32.15, -425.8] and 48 m away, was counted once and did not come back after the changes to this mission. Cause not known |
| 16 | Physics, player | 2, `gate`, [2550.4, -31.15, -411.1], tick 13193 | The player is 1.17 m further on in one tick | No jump | Counted before the same change. Cause not looked for |
| 17 | Walking of people (`errands.ts`, `bodies.ts`) | 10, `market`, [-224.276, -26.54, 728.33], about 80 to 200 ticks after somebody draws a weapon beside her | A woman whose scene has led her against the low wall is then sent round it with an errand to [-232, -26.6, 731]. She does not move for 25 s, though the first corner of her way is 0.8 m off and away from the wall | She turns round and goes | Replayed on `3b0f401f0`; `market 3` in `tests/missions/epiphany.test.ts` fails there for this. **Cause not known.** In a simpler set-up (errand given after she had come free of the wall) she goes, and `Body.out` stays empty. Not tested: whether `late` and `side`, left from pushing at the wall, turn the new wish back into it. The mission now leads her round the wall, so it does not show there any more |
| 18 | Soldiers on a slope (`army.ts`, stun) | 2, `out`, the fallen trestle [2608.9, -7.6 below the deck, -429.6] | Whoever lies stunned on something steep is stunned anew every few ticks, for ever | He slides off it, gets up, or is dead | Replayed with seeds 1 and 2. The mission now lets them die of their fall, for that is what it was; the loop itself is still there |
| 19 | Was: engine, player | 2, `out`, the big moment, bot, seed 1, ticks 2142 and 2143 | The player on foot on the slab is 3.3 m and then 2.0 m further up in two ticks | He gets there on his feet | **Not the engine, this mission.** `moment.ts` hung everybody who was not in the truck on its tailgate, from wherever they stood; traced tick by tick, 7 m in five ticks. Repaired, see below |
| 20 | Pieces that move (`src/sim/heave.ts`), then `freePosition` in `army.ts:688` | 2, `out`, the slab when it lies [2616 to 2620, -32.1, -425 to -428], ticks 21585, 21660, 21827; 6, `board`, the rows that shut [578 to 581, -36.1, 75 to 82], ticks 14390 to 14512 | A soldier whom a piece comes down on, or goes through, stays inside it. Seconds later he is put down at its nearest edge: 5 to 11 m in one tick, in three cases 8 to 10 m from the player | It strikes him, as it does a player (`heave.ts`, every fourth tick) | Counted by a bot in two whole games, seed 1; the reason read in the code. The two missions now let their pieces strike (`crushes` in `06-home-court/host.ts`). **Every other mission with a piece that falls has the same gap**, so the place for it is `heave.ts`: its owner decides |

Owner of each: 1, 2, 3, 15, 16 physics. 4, 5, 6, 7, 10, 11, 12, 17, 18, 20 walking of soldiers and people (`src/sim/land.ts`, `army.ts`, `errands.ts`, `entrance.ts`, `recovery.ts`), which the table in `docs/FUNDAMENTALS.md` gives to nobody. 8 also has no owner there (`src/sim/groups`). 9, 13 camera. 14 interactions.

## Repaired in these missions, 31 December

The common build `9a96f5575` is merged in (`314683e11`). "Fails before" says that the test was seen to fail on the old state.

| Mission, act | What was broken | What changed | Proof |
|---|---|---|---|
| 2, `out` | Two men lay stunned for good on the fallen trestle, 7.4 m below the deck and six above the ground: the rule for the fall began at 8.5 m | `moment.ts` `fell` | "nobody who went down with the trestle", rewritten: the trestle falls. Fails before |
| 2, everywhere | A stuck car was slid sideways through the world, five centimetres a tick | `wedged` is gone from `road.ts` | "whoever has driven against a dead car": 7 wrecks and sides. Tried in fresh games: 32 wrecks and sides, at two of them a car has no room at all. Of the other 30, 29 got twelve metres away in 5 to 13 s. For one (wreck 6, side 1.57) the set-up itself moved the car, so it says nothing |
| 2, `out` | It was chance whether anybody heard the car's horn | `life.ts`, 38 to 45 m | "the keys call the others", four seeds. Fails before |
| 2, `out` | Whoever stood on the slab on foot when it dropped was at the truck's tailgate, up to 7 m away, in five ticks | `moment.ts`, `flyover.ts`: while it leans they run past the truck on its free side, and when it drops everybody takes the hold next to him | "whoever stands on the slab on foot", three places, largest step under 0.8 m a tick (3.3 before) |
| 2, `gate` | Begun at the gate, the two cars drove off with nobody drawn at the wheel | `stage/missions/02.ts` | Seen empty in play. The repair: see the hand-over |
| 2, ending | The waiter's tray lay across his belly, the hand hung beside it; after the film the tray stayed in the air | `film/scenes/toll-road.ts`, `stage/missions/02.ts` | `tests/stage/steward.test.ts`, fails before. Stills looked at: fingers still show below the rim |
| 6, `ready` and before | Two of eight who come home were sent back to the middle of the floor | `lead.ts` `toBench` | "when they come home". Fails before |
| 6 | The breaker hung behind its wall | `index.ts` | use key test. Fails before |
| 6 | He who brings the bread knelt twice, and the key was offered too late | `life.ts` | "the saint". Fails before |
| 10, `star` | The judge was set down 3.3 m further on in the tick in which the ring landed, 3 m in front of the player | `ring.ts` `dodge`: he runs out from under it in half a second | "the ring comes down once", largest step 0.45 m |
| 10, `market` | The sergeant turned back half way round the low wall, again and again | `market.ts`, 14 to 50 s | "whoever does not kneel". Fails before |
| 10, `houses` | Luis was fetched back by an old errand and walked in the floor | `trial.ts` `go` | Bot, whole game, seed 1: not in a floor any more |
| 10, dark street, stalls, `names` | One man came instead of some; she who counts knots ran into the wall; too few came back | `dark.ts`, `stalls.ts`, `crowd.ts` | Their tests in `epiphany.test.ts` |
| 10, `list`, `houses` | Harvers' tables are solid since 31 December, and she and the neighbours walked against them | `places.ts` `FOOT`, `INSIDE`, `FLIGHT`; `list.ts` | "epiphany-clear", which now follows her way too. Fails before |
| 14, `gun` | The second of two who fetch the crossbow never got up | `life.ts` | "office hours: a shot" |

**Expectations changed, to be checked by somebody else:** way-14 (a bolt that is already in the air may still land, half a second); forge-space-14 (distance to where she is, not to where she stood); epiphany, the key (a new press, facing the door); toll-road (the two tests of the push replaced; the trestle; both runs of "saved and restored" go through the save, which keeps four digits).

**Ruled out:** mission 6, `roof`, does not hang: a bot finishes it in 110 s. In mission 10 `houses` entered by itself cannot end, because the light in the window needs the trial before it; played from the start it does. Watchers that begin there say nothing.

## Hand-over of 31 December, by the ten systems

States are those of the owner's order. *Developer tested* is what I played myself in the real game, in the acts that are named, and nowhere else. A test, a count or a bot is named as such and does not count as played. Nobody independent has looked at any of it. All play was before the merge of `223dcda05`, on `2380bcfd8` or a little earlier, so it **needs revalidation** wherever that merge or the coming cars touch it.

Acts: 2 line, strip, ines, batteries, fare, gate, stall, out, motel. 6 yard, doors, keys, pens, out, missing, ready, board, dark, zero, roof, star. 10 market, place, shot, houses, list, two, one, wire, drag, power, star, court, names. 14 site, forge, store, gun, learned, last.

| | 2 Toll Road | 6 Home Court | 10 Epiphany | 14 Office Hours |
|---|---|---|---|---|
| 1 Physics | Failed (3, 10, 15, 16). Developer tested: `line` | Failed (5, 11, 12). Developer tested: walls, stands, fence and leaf in `yard`, `out` | Failed (2, 6). Not played | Failed (1). Not played |
| 2 Movement | Not tested on foot | Developer tested: run, turn, jump, crouch, climb over the stands, in `yard`, `out` | Not tested | Not tested |
| 3 Driving | Developer tested: `line` and the first metres of `strip`, with the **old** cars. Needs revalidation | Not applicable: the mission has no vehicle and no horse | Not tested (two horses, `index.ts:137`) | Not applicable: the mission has no vehicle and no horse |
| 4 Animation | Not tested, but for the hands on the wheel in the first film | Developer tested: only the player, from behind, in `yard`, `out` | Not tested | Not tested |
| 5 Camera | Failed (9). Developer tested: driving and reversing in `line` | Developer tested: outside, in `yard`, `out`. Not tested in the narrow passages | Failed (13), film | Not tested |
| 6 Aiming | Not tested | Developer tested: aim and shots in `out`, no marks at 2, 8 and 30 m | Not tested | Not tested |
| 7 Selection | Not tested | Developer tested: keys 1 and 2, reload, standing still. Not in a run, a reload or an aim | Not tested | Not tested |
| 8 Interactions | Failed (7) | Failed (14). Developer tested: the horn, "Wave them over" | Not tested | Failed (8) |
| 9 Cutscenes | Developer tested: the first film, and skipping it | Developer tested: the first film, and skipping it | The first film and the fall of the mast: looked at as film, not in play | The big moment: looked at as film, not in play |
| 10 Progression | Developer tested: `line` to `strip` | Developer tested: `yard` to `doors`, and death in `out`. A bot finishes it (21,683 ticks) | Not tested | Not played. A bot finishes it (20,521 ticks) |

### Never played by anybody here
- **2:** strip after its first seconds, ines, batteries, fare, gate, stall, out, motel. The bot was stopped by its limit of computing time in `motel`, so no run has reached the end on this code.
- **6:** keys, pens, missing, ready, board, dark, zero, roof, star. Of the beam across the south door only that it holds him, not how it is lifted off.
- **10:** every act. The bot game was stopped early, so no run has reached the end on this code.
- **14:** every act.
- **All four:** two or more players, saving and loading in play, somebody who does not know the way, sound, how fast the keys answer.
