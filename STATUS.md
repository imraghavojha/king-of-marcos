state: ready
step: the groups are on today's build and can be taken over. Next: the crew task, missions 3, 5, 6, 8, 9 and 10 again on c18095e3
**NOT IN BUILD: MY NEWER GROUPS.** Everything under "Take over" is on this branch and missing in build (checked against c18095e3). `tools/lab/crew.ts` is missing too.
## Take over
The branch is build c18095e3 plus these files, and nothing else outside STATUS.md and the folders with results. The merge had no conflict. What others changed in the groups since (`gathered()` with a goal, `nest.ts`, `groups-hears`, `groups-ride`) is in. `nest.ts`, `index.ts`, `types.ts`, `list.ts`, `fits.ts` and `content/missions/yard/groups.ts` are the same as in build.

In `src/sim/groups/`:

| File | What a player notices |
|---|---|
| `archers.ts` | The volley is announced by the sound of drawn bows instead of a drum beat. If those in front are shot, the archers still shoot; in build they give up. |
| `drum.ts` | Officer and drummer come in a narrow column behind the shields, and at the roll it opens and he sees them. In build they walk behind the gap between two shields and are easily shot. |
| `engineers.ts` | They hammer behind their own shields, so more often a wall gets finished before he has shot them. |
| `falcon.ts` | Dogs bark when the hunt begins. **In build he hears hammers on a wedge there**, because the phase is called `drive`. |
| `hooks.ts` | A rope creaks before the hook comes, instead of a drum beat. The shields wait for each other, the hookman walks behind one and not in the gap, and he goes on when the men beside him are dead. |
| `riders.ts` | The first charge comes as soon as the horses are at his side (in build three seconds later), and it comes too when the spears in front are dead (in build it does not). |
| `shields.ts`, `smoke.ts` | When they give up, he no longer hears a bow being drawn, which sounded like a volley that never came. |
| `ground.ts` | By itself nothing: it holds what the others share (straight behind a shield, wait for each other, wait round the corner). |
| `README.md` | Nothing. The new names of the phases, and a section for whoever writes another plan. |
| `patches/ready.patch` | A group stands ready 21 to 34 m away round the corner instead of forming 4 to 16 m in front of him. |
| `patches/stones.patch` | Mission 09: with player 1 or 2 on the ground after the red cloth, three stones come and not 174. |

In `tests/sim/` (a player notices nothing): `groups-archers`, `groups-director`, `groups-engineers`, `groups-falcon`, `groups-hooks`, `groups-riders`, `groups-unseen`, `groups-field.ts`, and new `groups-helpers`, `groups-residents`. `groups-director` now also checks that the sound knows every sign.

In `tools/lab/`: `crew.ts`, new (the crew task below). A player notices nothing.

- **`men.patch` is gone.** I do not stand by it: the groups get larger, and a quarter fewer of them come.
- Both patches are made on today's files. Each applies alone and with the other, and types are clean with both.
- To try: `?mission=yard-shields`, `yard-drum`, `yard-riders`, `yard-engineers`, `yard-hooks`, `yard-archers`, `yard-falcon`, `yard-smoke`.
### Tested today, on c18095e3
- Group tests and the frame's (`bands`, `blocks`, `director`): 145, all green. With both patches and their tests: 152, all green. Types are clean both ways. Mission 09's own 42 tests with both patches, on 5e06bbeb (its files are the same now): 41 green, 1 skipped, as the file itself says.
- `npm run lab -- 02`, `13`, `16`, with my branch and on plain build: **the same findings on both sides**, every game finished. 02: none. 13: "tips" in sight for only 32 % for somebody who looks away. 16: 43 KB/s for one player at 4:25, 40 are allowed. Both are in build without me.
- The lab plays only as many games as fit into 80 seconds here: 6 of 41, 8 of 41 and 6 of 34. That the results are equal shows that nothing broke, not that the groups are better. That is shown by the tests and the older numbers below.
- The other tests in `tests/sim` (558, on 5e06bbeb): three fail, on plain build as well: "whoever runs across the floor is found", "one is carried over the shoulder wherever the other goes", "a shot brings the nearest, up to the limit".
## Has each of four friends a part to play?
Clean checkout of f295c93c (the newest build when it began), `tools/lab/crew.ts`, regular, 20 minutes at most. **Bots play, two games for each cell.** All 32 games with four players ran without an error. One, two and three players are still being played. Raw data, a page for each game and the summary: `crew/`.
### Ten worst, five best
**The ten worst places** (the longest time in which one of four had nothing to do, mean of both seeds; the second is counted from the start of the act):

| | mission, act | seconds without anything (seed 1, 2) | place | from second | what was there, and what the friends did |
|---|---|---|---|---|---|
| 1 | 01 `home` | 110, 98 | the flat and the stairs, [3512, -25, -287] | 0, 0 | nothing to touch; all four walk about |
| 2 | 03 `among` | 84, 85 | the camp road, [2642, -32, -352] | 0, 0 | 10 to 13 things, all to the side of the road; all four walk past them |
| 3 | 16 `wall` | 74, 62 | behind the palisade, [-315, -7, 47] | 0, 0 | one basket to light, for one of them; the others stand and wait for the lamps |
| 4 | 16 `king` | 40, 56 | stairs and ridge of the hall, [-6, 17, -10] and [-21, 5, 1] | 77, 26 | nothing until the ridge, then one rope for one pair of hands |
| 5 | 16 `class` | 45, 44 | corridor and room 201, [-21, 5, -16] | 0, 0 | one chair; the scene ends for all when one sits |
| 6 | 08 `storm` | 35, 52 | the stage, [140, -34, 262] | 25, 11 | two lights for two players, 18 things in the rest of the house; the others walk behind |
| 7 | 05 `far` | 39, 34 | in the boat, [599, -39, -203] | 0, 28 | only the wheel; the second one sat there 71 % of the act (seed 1) |
| 8 | 08 `call` | 34, 37 | behind the stage, [140, -35, 251] | 0, 4 | the sergeant looks at one of them at a time |
| 9 | 13 `queue` | 39, 31 | under the garage, [-632, 14, -26] | 203, 93 | only fighting for five minutes; friends are busy 99 % and 73 % of that time |
| 10 | 11 `wagons` | 36, 32 | on the road, 456 and 694 m behind | 0, 438 | he fell off or was left, and the car is gone |

- **Quiet on purpose:** 1 and 5, and partly 2, 4 and 8. A slow beginning is no fault. But a quiet minute with four people is one in which three watch the fourth, and that is what the ideas below are about.
- **2, 6 and 8 are partly the bots.** Plenty lies about there, and they do not go looking for it. People will find some of it. What the numbers do show: nothing on the way leads there.
- Close behind: 08 `wood` 33, 33 · 11 `chase` 57, 9 · 15 `officers` 19, 48 · 15 `ridge` 36, 24 · 05 `sky` 43, 13 · 13 `tower` 36, 20.

**The five best, and why they work:**
1. **03 `house`** (0, 0 s; each counts 57 to 100 %). Thirteen seconds of work at the bolt, while they come through windows, doors, ladder and roof. One job that ties somebody down, more ways in than one can watch, and both in the same rooms. Two were needed at once 59 and 94 % of the time.
2. **07 `dam`** (0, 0 s; 61 to 98 %). Two wedges at the two ends of the dam, thirteen metres apart, eight seconds of hammering each, and a troop for each that wants it back. The same job twice, too far apart for one, close enough to see and shout, crossbows on both banks for whoever does not hammer: up to three things done at once.
3. **06 `pens`** (9, 0 s; 70 to 96 %). Four cages, four directions, each opened by one person in a moment. Nobody has to be told where the fourth goes. The bots still went mostly together, people can split.
4. **04 `The bowl`** (16, 9 s in 11 and 15 minutes; 66 to 86 %). Valves on two sides, cannon, grilles, wire, lashings: always more to do than hands, and it changes. Up to four things done at once, the most in the game. A friend on the ground is picked up here too: helping up took 5 to 20 % of each one's time.
5. **08 `swords`** (0, 10 s; 67 to 94 %). The ropes, crank and lever that were jokes three scenes ago are weapons now, on men who stand under them. Everybody has learnt the tools before, and each tool has its own place.

What they share: a job that holds one person in a place, something that comes for him, a second job in sight but out of reach, and tools everybody already knows. No order to work together anywhere. Next in line: 09 `cloth` and 03 `lane`.

### Ten ideas for the ten places
Each: two sentences for the idea, one line for building it, one for what I tried. Nothing in a mission was changed: I hung the props into the running game in memory, on f295c93c. All of it can be left alone, and one person alone gets there too. Whether it is fun, nobody knows.

**1. 01 `home`: the buzzer.** On the wall of the flat is the buzzer for a neighbour's box beside the north door, and the box opens only while somebody upstairs keeps his hand on it: one holds, one runs down past the man at the dryer, and the other two are free to find what else is wrong. In it are a bottle and a bandage, the only things anybody will have in his hands when the horn goes, and it counts as something found.
- Build: `{ id: 'buzzer', at: [3518.4, -24.46, -289.2], via: 'use', radius: 2, hold: { open: [{ setProp: 'box', active: true }], shut: [{ setProp: 'box', active: false }], lasts: 4, wedge: 20 }, actions: [{ setProp: 'box', active: true }] }` and `{ id: 'box', at: [3506, -30.96, -283], via: 'use', radius: 1.8, actions: [{ setProp: 'buzzer', active: false }, { reward: 'bottle', at: … }, { reward: 'heal', at: … }] }`, `box` off in `setup`, one more `found()`.
- Tried: opens under his hand, shuts 4 s after, the friend gets both things; alone it is jammed after 20 s and he walks down himself (48 m).

**2. 03 `among`: what he will ask.** Four fires beside the road each know one of the questions that will be asked at the table, and the one who warms his hands there hears it: the kettle the loaded gun, the soup line the number of friends, the brazier the toll road, the cobbler who gives the orders. Whoever is asked something that one of them has heard, and answers honestly, takes one spoon more off the count, so four go to four fires and tell each other on the way to the door.
- Build: four `beats` with `c.near('kettle' | 'queue' | 'brazier' | 'cobbler', 7)`, a line each and `c.counters['hint/loaded' | 'all' | 'road' | 'order']`; one line in `answer()` in `table.ts`: heard and no lie, `uneasy(c, -1)`. With fewer players only the questions of `plan(n)`. Everybody hears lines, so the reward is for having been there, not for a secret.
- Tried: only the ways. All four can be walked to, 38, 87, 124 and 129 m from the start. **`heavy` does not work in this act**: weapons are lowered, and then nobody can take hold.

**3. 16 `wall`: the second rack.** A second rack of rockets stands on the terrace, on the wrong side, and in the forty seconds before the lamps it can be pulled down to the north end of the wall while somebody else has his hand on the basket and says when it begins. When the towers roll, each rack burns only the tower in front of it, so two light at two ends, the third has the man with the white light and the fourth those who come round the buildings; if it was never moved, the first rack burns both, as today.
- Build: `{ id: 'rack2', at: [-345, -3.7, 41], via: 'use', radius: 2.4, heavy: { to: [-323.5, -6.9, 38], within: 2.5 }, actions: [{ setProp: 'match2', active: true }] }`, `match2` as `use` there; in `rockets()` `k % 2` picks the tower, so give each rack its own `k`. The model follows `props[].position`.
- Tried: only the hauling. 25 m down the steps, 13.9 s for one, 8.0 for two. Further north, at [-322.6, -6.9, 31.5], it gets stuck.

**4. 16 `king`: the two on the stairs.** In the hall sit two of his men who cannot climb, and he does not want to go before them, so while one of you talks to him on the ridge two others carry them up through the hospital with their hands full. Everybody who has arrived under the roof takes four seconds off the thirteen that the rope needs, and the last pull is then done by four who have all just come up.
- Build: in `arrive` `{ person: 'page', kind: 'wounded', at: 'hall' }` and a second one two metres on; in `king()`, once each: the person within 3 m of `studio`, `counters.pull += 4`. Nobody carries them: they stay with the wounded downstairs, and the rope takes as long as today.
- Tried: only the carrying. `use` lifts him, 22 s from the hall to `studio` with him on the shoulder, over the stairs, without a ladder.

**5. 16 `class`: four chairs.** The chairs of the other three are in the last picture already, so let each of you sit down on his own, and let the lesson begin when all sit or twelve seconds after the first. The teacher looks at whoever is still standing, and "Who did the reading?" goes to him.
- Build: `seat2` to `seat4` as `use` at `CLASS.crew[0..2]`, 0.9 m up, radius 0.7, on for as many as play; in `morning()` `seated` is set when all have been used or 12 s after the first.
- Tried: only the ways. All four places can be walked to, 11 to 12 m from the corridor. The scene stays as quiet as it is.

**6. 08 `storm`, and `wood`: somebody makes the weather.** The thunder sheet behind the stage hangs there already: as long as somebody keeps it rolling, the light waits longer for the two in it, and the house claps for the storm as well. From the west gallery somebody else holds the lamp on them, and while he does the light is wide enough for people who are not good at standing in it.
- Build: give the prop `sheet` a `hold` (`lasts: 2, wedge: 12`) and add `spot` at [139.6, -28.5, 262.2] with the same. In `scenes()`: `counters['hold/sheet']` adds 6 s to `WAITS` and 1 to `house` for each scene, `counters['hold/spot']` makes `POOL` 2.4 instead of 1.5.
- Tried: only that `hold` works in this act, and the ways: 12 m from the stage to the sheet and 38 m up to the gallery.

**7. 05 `far`: the bell in the narrows.** One more bell floats between the two boats that shut the way out, and only somebody who stands up on the deck can reach it as you glide past: one stroke, and what swims beside you goes there and takes the nearer boat. The one at the wheel must be slower than a walk just then, the third jumps for the bank and the lamp, and the fourth looks through the glass and says where it is.
- Build: prop `pull3` at [550, -38.72, -180], like `pull0`; in `noise()` one line like the one for `COAT`.
- Tried with the counter of the fourth bell moved there: with *it* beside the boat, where it always swims, the guard boat at [556, -186] was gone within five seconds, the other one stayed. When *it* was 40 m off behind the shallows it did not get there and lost them, so the bell pays only for those who have it with them. Not tried from a moving boat.

**8. 08 `call`: while he looks at you.** The real swords for the last scene lie on a tray in the workshop, and the sergeant has eyes only for the one before him: whoever does not bow keeps him busy for six and a half seconds, and that is when the others swap them for wooden ones. In "With real swords" the second troop then comes with sticks, or not at all.
- Build: `{ id: 'tray', at: [145.3, -34.4, 246], via: 'use', radius: 2, work: 4, actions: [{ signal: 'tray/swapped' }] }`; whoever is within 2 m of it while nobody is being looked at gets the shove that is already there (`floored = 24`); in `scenes.ts` no `company(c, 2)` when `c.used('tray')`.
- Tried: 7 m from the line, the work runs in this act (4.0 s). The swap itself and being caught I have not tried. Alone: he comes from that workshop, so there is time before he has reached the line.

**9. 13 `queue`: a roof for the queue.** Eighteen people lie under the arrows at the bus, and on the lower deck of the garage stands a roof on wheels: two pull it over to them, each with a pistol in the other hand, and need somebody who shoots for them. Once it is there the arrows hit wood and nobody ducks any more, so there is a second job beside fetching the three groups, and the third and fourth know what they are for.
- Build: `{ id: 'cover', at: [-604, 14.05, -28], via: 'use', radius: 2.2, heavy: { to: [-577.5, 13.9, -39.5], within: 2.5 }, actions: [{ signal: 'cover/there' }, { reward: 'ammo', at: 'queue' }] }`; in `volley()` a third reason to stop: `c.used('cover')`.
- Tried: only the hauling. 31 m with a bend, 18.2 s for one, 10.0 for two, 8.3 for three.

**10. 11 `wagons`: the pin.** The chain of the wagon wall is held by one pin on the far side, and whoever has got there first, or was thrown off, can walk round over the lawn and work it out, so that the middle wagon falls and the car with her in it goes through without a scratch. Until then the driver has to keep moving, because riders reach for her when he stands, and the one on the bed shoots at the men on the wagons, who shoot at the one with the pin.
- Build: `{ id: 'pin', at: [-1121.5, 19.7, 10.6], via: 'use', radius: 2, work: 6, actions: [{ collapse: WALL, panels: [2] }] }`, off again when the third wagon is gone anyway.
- Tried: 24 m on foot from `before`; 6.0 s for one, 3.8 for two, and only the middle wagon is gone. Ramming and driving round stay as they are.

**If only three get built:** 9, 3 and 10. They stand in the middle of a fight, use what the engine has and **no mission uses yet** (I found no `heavy` and no `hold` in any of the sixteen), and the hauling, the holding and the pin were seen working. The lines that belong into the missions' own code (`rockets()`, `volley()`) I have not written or tried.

**Two traps for whoever builds them.** A `use` prop exactly on the floor may be hidden by the floor and never answer: put it 0.9 m up. And `heavy` needs raised weapons, a hand on `use`, and a way without a high kerb: try the line first.

**What I took from where.** I could read only what a search shows of these pages, not the pages themselves.
- *It Takes Two* (1, 6, 8): one works something here and it changes something over there, and each of the two is needed for the other's joke. [Interview with Josef Fares, Inverse](https://www.inverse.com/gaming/josef-fares-it-takes-two-interview), [AV Club](https://www.avclub.com/josef-fares-it-takes-two-interview), [Unreal Engine](https://www.unrealengine.com/developer-interviews/it-takes-two-lovingly-marries-story-and-gameplay-together), [Push Square](https://pushsquare.com/news/2021/03/hands_on_co-op_puzzle_adventure_it_takes_two_offers_outrageous_variety). Not taken: that both *must*. With us one alone has to get there too.
- *Left 4 Dead 2* (7, 9, 10): the enemy makes people help each other, not a rule. A noise that somebody has to go to while they come; cans carried by some and covered by others. [Booth, GDC 2009](https://cdn.fastly.steamstatic.com/apps/valve/2009/GDC2009_ReplayableCooperativeGameDesign_Left4Dead.pdf), [Crescendo events](https://left4dead.fandom.com/wiki/Crescendo_Event), [Scavenge](https://left4dead.fandom.com/wiki/Scavenge_Mode), [the Atrium](https://primagames.com/eguides/left-4-dead-2-eguide/walkthrough/scavenge-mode/dead-center-atrium).
- *Sea of Thieves* (3, 6, 7): no roles, but more stations than hands, so that everybody finds his own and changes when it burns. [Game Developer](https://www.gamedeveloper.com/design/how-emotional-psychology-and-the-goonies-inspired-i-sea-of-thieves-i-), [Windows Central](https://www.windowscentral.com/the-sea-of-thieves-vision-interview), [Crews, wiki](https://seaofthieves.wiki.gg/wiki/Crews).
- *Heists in GTA Online* (2, 3, 4, 8): four different jobs in four places at the same time, that meet again at the end, so that nobody is only the escort of another (that last part is my reading, not theirs). [Softpedia on the mechanics](https://news.softpedia.com/news/Rockstar-Explains-GTA-5-Online-Heists-Mechanic-467998.shtml), [Kotaku](https://kotaku.com/heres-what-gta-onlines-heists-will-look-like-1671685562), [the Prison Break, GTA BOOM](https://www.gtaboom.com/gta-online-heist-the-prison-break-1643).

### All acts, four players
Seconds for seed 1, seed 2. (q) is an act its author marked `quiet`. "Things to do there": different things within 45 m of any of them at the same moment (fight, a prop, a car, somebody to distract). "Done at once": different things that two or more of them did at the same moment. "Lost": time in which the bots did not find the way, not counted.

| mission | act | act lasts, s | longest nothing, s | things to do there, usually / at most | done at once, at most |
|---|---|---|---|---|---|
| 01 | home (q) | 110, 98 | 110, 98 | 0 / 0 | 0 |
| 01 | run (q) | 69, 67 | 21, 20 | 1 / 2 | 1 |
| 01 | armed | 194, 78 | 17, 23 | 4 / 6 | 3 |
| 01 | drive | 87, 268 | 21, 19 | 3 / 4 | 2 |
| 01 | overpass (q) | 9, 7 | 7, 0 | 2 / 2 | 2 |
| 01 | truck | 169 | 15 | 3 / 4 | 2 |
| 02 | line (q) | 20, 20 | 8, 8 | 2 / 3 | 2 |
| 02 | strip | 15, 17 | 14, 15 | 4 / 8 | 1 |
| 02 | gate | 38, 40 | 15, 0 | 7 / 9 | 2 |
| 02 | out | 128, 206 | 17, 11 | 3 / 4 | 2 |
| 02 | motel | 45, 39 | 11, 27 | 3 / 4 | 2 |
| 03 | among (q) | 84, 85 | 84, 85 | 10 / 13 | 0 |
| 03 | supper (q) | 73, 76 | 10, 10 | 10 / 11 | 2 |
| 03 | house | 23, 18 | 0, 0 | 10 / 13 | 3 |
| 03 | lane | 22, 18 | 0, 0 | 12 / 13 | 2 |
| 03 | home (q) | 40, 64 | 18, 13 | 6 / 13 | 2 |
| 04 | Below (q) | 60, 45 | 15, 10 | 10 / 10 | 3 |
| 04 | The bowl (q) | 655, 919 | 16, 9 | 6 / 10 | 4 |
| 04 | The tower (q) | 60, 60 | 11, 22 | 3 / 6 | 2 |
| 04 | Out | 28, 28 | 10, 14 | 3 / 5 | 1 |
| 05 | shore (q) | 8, 8 | 7, 7 | 2 / 3 | 0 |
| 05 | hall (q) | 65, 69 | 18, 22 | 3 / 6 | 1 |
| 05 | lake (q) | 45, 42 | 16, 15 | 3 / 5 | 3 |
| 05 | sky (q) | 52, 21 | 43, 13 | 2 / 4 | 2 |
| 05 | far (q) | 138, 76 | 39, 34 | 1 / 4 | 2 |
| 06 | doors | 20, 19 | 0, 0 | 8 / 8 | 2 |
| 06 | pens | 29, 33 | 9, 0 | 9 / 10 | 2 |
| 06 | board | 76, 74 | 6, 10 | 2 / 8 | 2 |
| 06 | dark (q) | 53, 80 | 27, 25 | 6 / 9 | 3 |
| 06 | star (q) | 19, 25 | 19, 25 | 4 / 7 | 2 |
| 07 | rain (q) | 17, 14 | 7, 6 | 1 / 2 | 1 |
| 07 | bed | 16, 53 | 7, 0 | 2 / 6 | 1 |
| 07 | dam | 54, 63 | 0, 0 | 5 / 6 | 3 |
| 07 | water (q) | 55, 67 | 6, 8 | 2 / 4 | 2 |
| 07 | after (q) | 10, 10 | 10, 10 | 2 / 3 | 0 |
| 08 | queue (q) | 9, 9 | 0, 0 | 17 / 23 | 1 |
| 08 | wardrobe (q) | 12, 14 | 0, 14 | 23 / 23 | 3 |
| 08 | call (q) | 41, 41 | 34, 37 | 21 / 23 | 1 |
| 08 | play (q) | 14, 12 | 14, 12 | 19 / 23 | 2 |
| 08 | storm (q) | 62, 63 | 35, 52 | 18 / 21 | 2 |
| 08 | wood (q) | 67, 59 | 33, 33 | 18 / 22 | 1 |
| 08 | battle (q) | 48, 47 | 28, 16 | 18 / 22 | 2 |
| 08 | swords (q) | 50, 50 | 0, 10 | 20 / 21 | 3 |
| 08 | death (q) | 50, 47 | 7, 0 | 14 / 17 | 1 |
| 08 | herald | 57, 73 | 11, 15 | 14 / 18 | 3 |
| 08 | fall (q) | 50, 48 | 0, 7 | 13 / 16 | 2 |
| 08 | bridge | 30, 23 | 15, 7 | 13 / 16 | 1 |
| 08 | page (q) | 14, 14 | 0, 0 | 4 / 4 | 1 |
| 09 | roof | 4, 4 | 0, 0 | 1 / 1 | 1 |
| 09 | knocking | 16, 14 | 14, 12 | 2 / 5 | 2 |
| 09 | down | 27, 27 | 0, 0 | 2 / 4 | 1 |
| 09 | lean (q) | 37, 39 | 0, 0 | 2 / 5 | 1 |
| 09 | cloth | 47, 47 | 7, 8 | 5 / 9 | 3 |
| 09 | out | 159, 99 | 26, 15 | 3 / 8 | 2 |
| 09 | look (q) | 16, 16 | 12, 13 | 1 / 2 | 1 |
| 10 | roofs (q) | 11, 11 | 8, 6 | 6 / 8 | 1 |
| 10 | houses | 134, 81 | 9, 11 | 8 / 10 | 2 |
| 10 | star | 71, 66 | 6, 12 | 6 / 8 | 1 |
| 10 | court (q) | 8, 8 | 0, 0 | 6 / 6 | 2 |
| 10 | names (q) | 40, 50 | 0, 15 | 5 / 7 | 2 |
| 11 | load (q) | 11, 10 | 0, 0 | 1 / 1 | 1 |
| 11 | chase | 976, 60 | 57, 9 | 1 / 2 | 2 |
| 11 | run | 5, 274 | 0, 19 | 2 / 3 | 2 |
| 11 | wagons | 110, 538+160 lost | 36, 32 | 3 / 3 | 2 |
| 11 | gold | 37, 158+1 lost | 10, 46 | 3 / 3 | 2 |
| 11 | porch (q) | 3 | 0 | 3 / 3 | 1 |
| 12 | candles (q) | 7, 7 | 0, 0 | 1 / 5 | 0 |
| 12 | quiet (q) | 227, 224 | 39, 16 | 6 / 10 | 2 |
| 12 | dark (q) | 230, 395 | 17, 22 | 5 / 9 | 2 |
| 12 | door (q) | 571, 165+245 lost | 24, 16 | 5 / 7 | 2 |
| 12 | names (q) | 13, 38+1 lost | 13, 30 | 2 / 5 | 1 |
| 13 | rain (q) | 81, 104 | 23, 17 | 1 / 1 | 1 |
| 13 | queue | 299, 299 | 39, 31 | 1 / 1 | 1 |
| 13 | tower (q) | 161, 205 | 36, 20 | 1 / 4 | 2 |
| 13 | out | 84, 148 | 17, 12 | 1 / 2 | 2 |
| 13 | counted (q) | 1, 1 | 0, 0 | 2 / 2 | 2 |
| 14 | site (q) | 72, 77 | 22, 27 | 1 / 4 | 1 |
| 14 | forge | 19, 34 | 0, 14 | 3 / 4 | 2 |
| 14 | store | 256, 93 | 23, 8 | 2 / 4 | 2 |
| 14 | gun | 38, 845 | 18, 26 | 2 / 4 | 2 |
| 14 | learned | 301, 153 | 18, 30 | 3 / 3 | 1 |
| 14 | last (q) | 1 | 0 | 2 / 2 | 1 |
| 15 | stable (q) | 11, 11 | 9, 11 | 4 / 5 | 1 |
| 15 | ready (q) | 140, 85 | 33, 10 | 5 / 5 | 2 |
| 15 | stampede | 31, 11 | 7, 9 | 3 / 4 | 2 |
| 15 | ride (q) | 49, 51 | 7, 0 | 2 / 6 | 2 |
| 15 | field | 5, 5 | 0, 0 | 2 / 2 | 2 |
| 15 | duel (q) | 130, 130 | 16, 26 | 1 / 3 | 2 |
| 15 | officers | 230+101 lost, 347+154 lost | 19, 48 | 2 / 3 | 2 |
| 15 | ridge | 78, 339 | 36, 24 | 2 / 2 | 2 |
| 15 | last (q) | 1, 1 | 0, 0 | 1 / 1 | 1 |
| 16 | wall (q) | 137, 150 | 74, 62 | 1 / 2 | 1 |
| 16 | quad | 98, 78 | 25, 18 | 1 / 2 | 2 |
| 16 | hill (q) | 56, 23 | 11, 11 | 1 / 1 | 1 |
| 16 | king (q) | 126, 212 | 40, 56 | 0 / 1 | 1 |
| 16 | class (q) | 45, 44 | 45, 44 | 1 / 1 | 1 |

### The tool
`tools/lab/crew.ts` plays a mission with one to four persons and writes down, twice a second, what each of them does, what there was to do within 45 m, and what the others did meanwhile.
- One game: `node --experimental-strip-types tools/lab/crew.ts 09-top-down --crew 4 --seed 1 --raw game.jsonl`. Then `sum *.jsonl` for one table of many games, `show game.jsonl` for a page again without playing.
- For each act and player: something that counts (fights, uses, carries, drives, climbs, distracts, helps up, plays his part in a big moment), walks behind, nothing. Also the longest time without anything that counts, with place and second; how far apart; when two are needed at once and what the others do; who has each step of the big moment on his screen (the game's own camera, as in `lab moments`); who lies on the ground, how long, and how fast a standing friend could get there by the way he has to go.
- **What it cannot see.** Bots all walk to the same goal. They do not split up, talk, or notice that a friend could use them elsewhere. So what they did and what was there to do are measured apart: where nothing was there, people would find nothing either. Time in which the bots lost their way is marked and never counted as waiting. None of this says whether it is fun; only people can.
## Measured: answers to strong habits, missions 11 to 16
Clean checkout of 77ac5f7d, `tools/lab/answers.ts`, one player, seeds 1 and 2, the four pairs of habits, 12 minutes at most. **All 48 games ran**, none ended with an error (the longest took 59 s). Raw lines: `balance4/all.txt`, summary: `balance4/sum.txt`.
```
mission                   games  seen in  groups sent  two at once
11-last-mile                  8       0%          0.0          0 s
12-quiet-floor                8     100%          2.4         34 s
13-bus-loop                   8      88%          4.5         68 s
14-office-hours               8     100%          4.0          0 s
15-open-gym                   8      63%          1.1          0 s
16-first-day                  8      25%          0.9          0 s
all                          48      63%          2.1        102 s
```
**An answer was seen in 30 of 48 games.** Bots play, two games for each cell.

| mission | games with an answer seen | games in which one was wanted at all | seconds wanted, mean |
|---|---|---|---|
| 11 | 0 of 8 | 2 | 52 |
| 12 | 8 of 8 | 8 | 302 |
| 13 | 7 of 8 | 8 | 405 |
| 14 | 8 of 8 | 8 | 274 |
| 15 | 5 of 8 | 7 | 165 |
| 16 | 2 of 8 | 2 | 32 |

**What became of the groups** (`became`, all 48 games). Taken on: 74 times by men who live there (`at home`, in 31 games), and by 20 of the 93 groups that came while an answer was wanted (`answer`, in 15 games). Why the other 73 did not:

| reason | groups | games |
|---|---|---|
| not asked: fuse | 13 | 11 |
| no place | 12 | 10 |
| two in a row | 12 | 10 |
| somebody else was sent | 11 | 7 |
| not in this act | 10 | 6 |
| another one is still there | 7 | 5 |
| the same goal again | 5 | 5 |
| not asked: bell | 2 | 2 |
| not asked: drum | 1 | 1 |

No reason stands out. `fuse` is the first by a hair, 8 of its 13 in mission 14.

What I see in it:
- **Where nothing was seen, mostly nothing was wanted.** In 13 of the 18 games without an answer `wanted` is 0 s: the army never had a habit to answer, so no reason appears in `became` either. That is 6 of 8 games in mission 11 and 6 of 8 in mission 16, and one in mission 15. As I read `review()`, the habit was then below the threshold every time they looked. No act of these missions switches the answers off.
- Mission 11: in the two games in which an answer was wanted (`run,wheels`, 186 and 234 s) nobody took it on: once `no place`, once no group came while it was wanted.
- Men who live there carry most of it: 74 of 94.
- **The answer is often to another habit than the one the game began with.** One of the two given habits was answered in 19 games, only another one in 11. Of 12 games each: indoors 7, still 6, officer 4, roof 2, blast 1, **far, run and wheels 0**. In all 48 games no answer to `far`, `run` or `wheels` was ever seen.
- Two at once, which the head of the tool says should never be: 34 s in mission 12 (`still,blast`, seed 1) and 68 s in mission 13 (`roof,indoors`, seed 2).
- In three games men took an answer on and nobody saw it: 13 `run,wheels` seed 1, 15 `still,blast` seed 1, 15 `far,officer` seed 2. In the last one `sent` is 1 but `became` is empty, so one way of taking it on is not counted.
## Measured: balance, missions 01 to 04
Clean checkout of build 8529f1c2. **All 144 games ran and all 144 are in the table**; none ended with an error, none was stopped (the slowest took 146 s). Four at a time. `balance/all-01-04.txt`, `balance/sum-01-04.txt`.
```
                          games  downs/10 min/player  encounters/10 min  same group  same goal  hurt/min  unseen
01-quiet-hours               36                  2.4                3.2          5%         3%        28     16%
02-toll-road                 36                  2.5                9.3          5%         6%        35     24%
03-dine-in                   36                  0.4                3.3          0%         0%        18     36%
04-new-year                  36                  4.2                0.0          0%         0%        81     12%
all                         144                  2.4                3.9          4%         4%        40     18%
easy, 1 player               12                  2.3                2.7          0%         0%        40     12%
easy, 2 players              12                  2.1                3.3          0%         5%        37     12%
easy, 3 players              12                  0.7                3.7          0%         0%        26     17%
easy, 4 players              12                  1.5                4.5          7%         4%        32     24%
hard, 1 player               12                  3.8                3.8          9%         0%        51     12%
hard, 2 players              12                  2.6                4.4          4%         0%        49     16%
hard, 3 players              12                  3.1                5.2          3%        10%        41     17%
hard, 4 players              12                  3.5                5.0          3%         7%        49     20%
regular, 1 player            12                  2.9                2.5          7%         0%        45     20%
regular, 2 players           12                  2.2                4.0          0%         8%        41     18%
regular, 3 players           12                  2.1                3.7          9%         5%        40     15%
regular, 4 players           12                  2.8                4.3          4%         8%        44     20%
```
What I see in it, three seeds for each cell, bots only:
- **Mission 04: not one encounter in 36 games of five minutes**, and yet the most downs of the four (4.2). Alone 6.7 / 8.7 / 8.7 on easy / regular / hard, with four players 1.2 / 2.8 / 4.0: it is hardest for one.
- Mission 01 the other way round: alone 0.0 / 0.7 / 1.3, with four players 2.8 / 6.3 / 4.8.
- Easy against regular: hardly any difference alone and with two (2.3 to 2.9, 2.1 to 2.2), a clear one with three and four (0.7 to 2.1, 1.5 to 2.8). Mission 03 is almost free of downs on every level.
## Measured: network, missions 09 to 12, old (0d072bad, `net/`) against new (86eaa4c4, `net3/`)
**All 28 jobs ran on both sides. No job stopped on an error, none took more than twenty minutes** (the longest 284 s). `net2/` was stopped after your correction and is not on the branch. The plain tables of `evening.ts sum` are in `net/sum-tour.txt`, `net/sum-play.txt`, `net3/sum-tour.txt`, `net3/sum-play.txt`.
Test files on 86eaa4c4, each once: `life.test.ts` 8 of 8, `moments.test.ts` 19 of 19, `together.test.ts` 12 of 12. **Nothing fails, nothing was skipped.** Outputs: `net3/test-*.txt`. They play mission 13 and small stages, not 09 to 12.

Old → new. `tour` is 30 s in every act, `play` up to 12 minutes or until the mission is finished.

| run | mission | ping | >5cm/min | >30cm/min | of these on foot | jumps | jerks/min | KB/s | not heard | late | minutes |
|---|---|---|---|---|---|---|---|---|---|---|---|
| tour | 09-top-down | 20 | 17.4 → 5.2 | 6.65 → 0.22 | 5.78 → 0.22 | 80 → 0 | 13.1 → 0.6 | 14.0 → 14.3 | 21 → 21 | 0 → 0 | 3.6 → 3.6 |
| tour | 09-top-down | 80 | 12.0 → 8.6 | 2.72 → 0.70 | 1.96 → 0.31 | 19 → 1 | 6.3 → 4.6 | 13.7 → 12.9 | 0 → 0 | 0 → 0 | 3.6 → 3.6 |
| tour | 09-top-down | 150 | 38.1 → 6.5 | 6.10 → 0.90 | 4.04 → 0.00 | 40 → 8 | 8.7 → 2.2 | 15.2 → 14.0 | 0 → 0 | 0 → 0 | 3.6 → 3.6 |
| tour | 10-epiphany | 20 | 3.8 → 18.6 | 2.21 → 0.26 | 0.18 → 0.26 | 21 → 0 | 7.8 → 5.6 | 23.3 → 21.8 | 17 → 17 | 2 → 2 | 3.1 → 3.1 |
| tour | 10-epiphany | 80 | 7.7 → 10.9 | 3.27 → 2.09 | 0.20 → 1.09 | 23 → 12 | 7.8 → 5.3 | 23.4 → 22.4 | 0 → 0 | 0 → 0 | 3.1 → 3.1 |
| tour | 10-epiphany | 150 | 15.2 → 11.5 | 6.13 → 1.91 | 1.64 → 1.05 | 35 → 5 | 12.3 → 5.2 | 23.6 → 23.1 | 0 → 0 | 0 → 0 | 3.1 → 3.1 |
| tour | 11-last-mile | 20 | 13.7 → 19.5 | 1.30 → 0.78 | 0.00 → 0.00 | 0 → 0 | 4.4 → 1.2 | 13.0 → 12.9 | 2 → 2 | 0 → 0 | 3.1 → 3.1 |
| tour | 11-last-mile | 80 | 17.4 → 23.1 | 2.48 → 3.26 | 0.30 → 1.00 | 2 → 2 | 3.2 → 1.4 | 10.8 → 14.1 | 0 → 0 | 0 → 0 | 3.1 → 3.1 |
| tour | 11-last-mile | 150 | 13.9 → 10.5 | 2.40 → 2.10 | 0.65 → 0.19 | 2 → 2 | 3.6 → 3.5 | 11.9 → 12.8 | 0 → 0 | 0 → 0 | 3.1 → 3.1 |
| tour | 12-quiet-floor | 20 | 1.6 → 3.6 | 0.11 → 0.10 | 0.11 → 0.10 | 0 → 0 | 5.0 → 4.0 | 6.8 → 7.1 | 4 → 4 | 2 → 2 | 2.6 → 2.6 |
| tour | 12-quiet-floor | 80 | 3.7 → 5.5 | 0.36 → 0.98 | 0.36 → 0.98 | 0 → 0 | 3.7 → 2.2 | 7.2 → 7.4 | 0 → 0 | 0 → 0 | 2.6 → 2.6 |
| tour | 12-quiet-floor | 150 | 4.6 → 8.0 | 0.78 → 0.80 | 0.39 → 0.80 | 0 → 0 | 3.0 → 2.7 | 7.6 → 8.3 | 0 → 0 | 0 → 0 | 2.6 → 2.6 |
| play | 09-top-down | 20 | 7.1 → 3.8 | 1.45 → 0.40 | 1.01 → 0.32 | 16 → 1 | 5.6 → 1.5 | 13.9 → 13.3 | 21 → 21 | 0 → 0 | 4.5 → 3.3 |
| play | 09-top-down | 80 | 8.8 → 5.4 | 1.94 → 0.79 | 1.32 → 0.32 | 18 → 0 | 3.2 → 1.9 | 13.6 → 14.6 | 0 → 0 | 0 → 0 | 3.9 → 3.5 |
| play | 09-top-down | 150 | 69.2 → 12.3 | 14.90 → 0.37 | 3.48 → 0.07 | 26 → 1 | 6.7 → 0.9 | 13.9 → 12.6 | 0 → 0 | 0 → 0 | 3.5 → 3.9 |
| play | 10-epiphany | 20 | 4.4 → 4.3 | 2.27 → 1.19 | 0.05 → 0.08 | 36 → 4 | 8.7 → 5.1 | 19.4 → 18.9 | 17 → 17 | 4 → 2 | 5.2 → 3.1 |
| play | 10-epiphany | 80 | 3.9 → 5.6 | 1.19 → 1.05 | 1.02 → 1.05 | 5 → 0 | 1.8 → 0.7 | 20.5 → 21.4 | 0 → 0 | 0 → 0 | 3.6 → 2.9 |
| play | 10-epiphany | 150 | 8.1 → 6.2 | 2.56 → 1.13 | 1.07 → 0.96 | 29 → 4 | 4.3 → 3.1 | 15.8 → 19.3 | 0 → 0 | 0 → 0 | 9.7 → 5.2 |
| play | 11-last-mile | 20 | 5.5 → 7.4 | 0.70 → 0.73 | 0.19 → 0.18 | 6 → 0 | 2.8 → 2.3 | 10.1 → 9.5 | 2 → 36 | 0 → 0 | 12.1 → 12.1 |
| play | 11-last-mile | 80 | 9.8 → 8.8 | 2.45 → 0.78 | 0.66 → 0.14 | 9 → 1 | 2.1 → 1.5 | 8.6 → 11.7 | 1 → 0 | 6 → 0 | 12.1 → 12.1 |
| play | 11-last-mile | 150 | 10.7 → 8.8 | 2.89 → 1.28 | 0.50 → 0.29 | 7 → 0 | 3.0 → 1.2 | 9.9 → 9.1 | 0 → 27 | 0 → 0 | 12.1 → 12.1 |
| play | 12-quiet-floor | 20 | 3.1 → 2.8 | 0.38 → 0.22 | 0.36 → 0.22 | 0 → 4 | 5.6 → 3.9 | 6.6 → 7.2 | 4 → 4 | 4 → 4 | 12.1 → 12.1 |
| play | 12-quiet-floor | 80 | 5.3 → 5.7 | 0.86 → 1.31 | 0.81 → 1.01 | 1 → 0 | 6.3 → 5.0 | 7.2 → 6.8 | 0 → 0 | 0 → 0 | 12.1 → 12.1 |
| play | 12-quiet-floor | 150 | 15.9 → 5.3 | 4.30 → 0.72 | 2.04 → 0.72 | 1 → 0 | 3.3 → 4.6 | 8.1 → 7.7 | 0 → 0 | 0 → 0 | 12.1 → 6.6 |

**The test itself has changed between the two commits**, so not every column compares the game alone:
- `>5cm`: the new test leaves out who is put somewhere, gets in or out, or is dead. I have worked out the old numbers by the same rule here; `net/sum-*.txt` has them as they were printed.
- `>30cm` and `jumps`: the new test no longer judges anybody who is dragged, held, lifted, or on a rope, nor passengers. A part of the gain is this. **"Of these on foot" (on foot and in a crowd) is the fair column**, nearly the same rule on both sides.
- `not heard`: the new test also counts projectiles, hooks and `moved`. The 36 and 27 in mission 11 are crossbow bolts (and at 20 ms the two of tick 1), so they are not a loss against the old state. The numbers at 20 ms (21, 17, 2, 4) are the same on both sides and all from tick 1, before anybody has begun.
- One run for each cell. A difference in a single row can be chance.

**Better**
- Mission 09, clearly and in all six runs: corrections over 30 cm on foot from 1.0 to 5.8 a minute down to 0 to 0.3, jumps from 199 to 11 in all.
- Jumps over 2.5 m, all 24 runs together: 376 → 45 (a part of it is the rule above).
- Jerks of the picture: fewer in 23 of 24 runs.
- Mission 09, somebody away for more than two minutes: 192 panels differed for two friends, now good.

**Worse, or not mended**
- Mission 09, `late`: "three seconds after the fourth came: 192 panels stand differently for friend 0" (1, 2 and 3 as well). Before, only a told thing was missing there. The number is the one that the case `back` had before.
- Mission 09, `loading` (a new case, so no old value): "after twenty seconds of loading: 44 panels stand differently for friend 0" (1 and 2 as well).
- Mission 09, `asleep`, the same as before: "the tab is in front again: 84 panels stand differently for friend 0" (1 and 2 as well).
- Mission 09, walls: in all six runs on both sides everybody had at some moment at least 190 panels that stood differently. In the new run `play` at 150 ms two friends had 940.
- Mission 10, `stall`: "after three dead seconds: friend 1 knows 14 of 15 things that were told". It was good before.
- Small corrections (5 to 30 cm) on foot are more frequent in some runs: mission 10 `tour` at 20 ms, 14 → 206 of them. In all, `>5cm` is lower in 14 runs and higher in 10.
- Mission 12 at 80 ms and mission 10 `tour` at 80 ms: more corrections over 30 cm on foot than before (0.36 → 0.98, 0.81 → 1.01, 0.20 → 1.09).
- Mission 11, driver at the wheel: 27 → 60 corrections over 30 cm in six runs, but the worst is smaller (4.0 → 2.2 m). How long somebody drove differs from run to run.
- Mission 11 `tour` at 80 ms: one correction of 1828 m on foot, on both sides (1837 m before). Probably the jump of the tour to another act; I have not looked into it.

`life.ts`, all other cases: good, on both sides.
## Tested earlier (groups)
These numbers are from builds before today's, and both sides had the built city of 05:55.
- Groups: 112 tests, green. For each group one where it works and one for every way to break it, the same after a restore, somebody who joins late, one to four players, fair from the player's side (warning, at most one thing that takes control). With each patch alone and with `ready` and `men` together: green.
- All test files of the repository on this build (3f38f4c), without and with my branch: the same 21 fail on both sides (some because this machine lacks parts of the built assets), 1264 pass there and 1270 here.
- `npm run lab`, all 16 missions, 256 games each, **played on the build before this one (68df753)**, as were the numbers below: 244 finished on the build and 244 with my branch, mission by mission the same, with the same problems. With `ready` and `men` 242; the one game of mission 13 that hangs has no group near it. The build has my groups of `e9abf43` in it. Against a build with no groups at all I compared earlier, and no difference could be shown there either.
- `lab numbers`, 13 missions, 52 games each, what the bots got to see:

| | groups formed | main act shown | down in 10 min |
|---|---|---|---|
| my branch | 43 | 23 | 2.2 |
| with `ready` | 42 | 18 | 2.4 |
| with `ready` and `men` | 32 | 10 | 2.4 |

  All eight kinds came. Main acts on my branch: drum 8, shields 7, engineers 4, riders 2, archers 1, falcon 1, **hooks 0, smoke 0**: these two form, but are beaten or left behind before the throw or the rush.
- Forms when the director sends it between houses, distance to the player, eight games each: 4 to 16 m as it is, 21 to 34 m with `ready.patch`.
- Cost, 300 awake men and four players: bands and groups take 1.5 to 2.9 % of a tick with one to five of them at once, about 0.03 ms. A whole tick, p95: 1.37 to 1.41 ms without groups on this build, 1.32 to 1.62 with them, depending on how the fight goes. **So single fights are over the 1.5 allowed**, and the build alone is close to it. At most 0.7 KB of state for each group.
- 200 games with random goals, places and players: no crash, no broken number.
## Pictures, please
Each of the eight yards, player at [1458.5, -37, -240] looking north, 16:00, clear, 45 s of film with sound. They come 3 s after the start, from 38 m. What I want to know:
- Can one tell from 40 m, without the name, which group it is?
- `yard-shields`: do the gaps show when it opens? `yard-drum`: does one see the officer step out at the roll? `yard-hooks`: does the swinging before the shields look like swinging (it is the `operate` animation)?
- `yard-engineers`: do the mantlets look like something two men have just hammered together?
- `yard-smoke`: do men stick out of the clouds while they gather?
## Needs from others
Patches in `src/sim/groups/patches/`, made again on c18095e3, each alone or both, each with a test that fails without it:
1. **`ready.patch`** (`bands.ts`, `population.ts`, one number in my `ground.ts`), owner of the soldiers: a group with a plan gets ready round the corner and waits there, up to ten seconds, instead of forming under the player's nose. I expected more main acts from it, and the bots did not see more (table above). What it does give is distance: nobody has a drum forming at his elbow. A matter of taste, so look at it in a yard with houses.
2. **`stones.patch`** (mission 09, `cloth.ts`, two lines): a bug that is there without my groups. `cloth/1` means both "player 1 carries it" and "stone 1 has been thrown". With player 1 or 2 on the ground after red cloth was hung, a stone comes in every tick for 2.4 s: 174 instead of 3 in its test. `tests/missions/top-down.test.ts` (four players) turned red on it with my branch on the build before the last, and green with this patch. In the rewritten mission it is still there, and `top-down.test.ts` is green with the patch.
Also:
- Missions with a group of their own called `riders` (02, 03, 07, 08, 13), `hooks` (03, 07, 13) or `shields` (09) never get the plan of that name. If they should: `plan: 'riders'` in that line.
- The director's announced `falcon` and `drum` (`specials` in `director.ts`) have these names as well, but no plan.
- `band/<plan>/there` says that they stand at the door, the captive or the cargo. What becomes of it is up to the mission; the plans free and take nothing themselves.
- Sound: `line` (spears down, the horses come next), `cry` and `quiet` (before the rush out of the smoke) have only the drum that every unknown phase gets.
- Lab: in mission 10 the player of the lab gets stuck in the hole at -180, -26.6, 727.7. In mission 07 a lone spearman stood stuck at 511, -40, 119 (seen on the build before this one).
## Open
- **I cannot judge whether it is fun, how it looks or how it sounds.** Nothing was rendered or heard. The tests show that it works and is fair, nothing more.
- In the open at 28 m a good shot still beats some of them before they have done anything: of 12 games each, engineers finished a wall in 5 and riders charged in 4, even with more big shields. They need corners.
- Groups are rare: less than one in a game of eight minutes, and 43 of them showed 23 main acts, several of these from the same group. On open ground a test proves each of them; in the missions `hooks` and `smoke` have not shown theirs once on this branch. If you want to see more of them, the lever is the director's limits, not the plans.
- A small effect on "big moments" that fail in the lab cannot be excluded: one other random number changes as many of them as the groups do.
- When a group breaks, those who come back are ordinary soldiers.
- Not built: meat for the dogs, taking a horse, naming the officer, stakes and platforms, wind other than storm, arrows on a fixed place.
- Of the sources in `SOURCES.md` I read only the excerpts a search shows, not the whole texts.
