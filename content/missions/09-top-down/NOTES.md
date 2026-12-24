# Top Down · January 5

Eleven storeys, three engines, and whatever hangs red gets hit. Go down as the building comes down behind you, and use their engines on the way.

## First solo pass · 13 to 17 minutes planned

- **0–2 · The radio.** The roof. A stone takes the corner with the red standard on it, which is the first lesson. Answer the radio beside the plant room, or just leave: both are right.
- **2–5 · Whoever is knocking.** Past the feast on eleven and the cots on ten. In a window one of theirs raises a red banner and his own side hits him, which is the second lesson. On nine somebody knocks: the night guard, with the last of a thermos.
- **5–7 · Eight.** The stairs are blocked with desks, so the way leads across the floor, and the front half of it tips. Slide, shoot, jump the gap or go over the edge to seven or six.
- **7–11 · The red floor.** Five is where the standards are sewn. Take a roll, hang it in any window on six, five or four. A horn, three stones.
- **11–15 · Get outside.** The hospital on three, the saws on two. Out by the bridge, the front steps, the ground floor, or down the nets.
- **The end.** From the car park, with the others. It goes dark before the tower reaches the ground.

## How it holds together

**The building waits.** Six stages from the top and one for the bottom, in `stages.ts`, generated from the model's `collapse.json`. A stage goes when the last living player is off it and off the floor it lands on. Somebody downed counts, and the ending waits for them too. Whoever is far below has it on his heels sooner. Standing still for 40 seconds brings a stone in beside you: it costs glass, never health. All of it is in `tower.ts`.

**The cloth.** Three rolls on five, and there is always another. `cloth.ts` has the windows' three sides and what each takes away: the front loses three blocks and gets a slope of rubble, the hill side loses its nets and climbers, the bridge loses its guards. Alone, the guard hangs one if you don't.

**The eighth floor** is a piece of the course that tips, not a part of the building. It starts only when everybody is on eight or well below and somebody stands on it. A pair that has split up still gets it.

**Ways down.** Two stairwells all the way, blocked in turn on nine, eight and six, and every heap can be pulled apart. The nets on the hill side are ladders for you too.

**Ways out.** The bridge on three, the front steps, the panes on the pond side, and the timber ramp out of the ground floor under the bridge, which is the short way to the van. Outside means 25 metres from the walls, or beside the van, and he stays out until he is back within ten (`AWAY`, `BACK` in `places.ts`). It falls when all are out and one of them stops at the van or turns round to it.

**Floors** · Twelve is the roof. Eleven is laid for a feast. Ten is where they sleep. Nine was never used. Eight is offices, barricaded. Seven is server racks. Six took the stones: paper, and open windows to the hill. Five is red. Four is stores. Three is their hospital, and nobody fights there until a player does. Two is shored up and half sawn through. One is the lobby and the mess. The dressing is in `09-floors.ts` on the stage side; the places in `09-floors.json` come from `tests/missions/b-floors.ts`.

**Optional** · The sling of the hill engine, shot from the west window on six: every stage after it waits nine seconds longer.

**If it goes wrong** · Nothing falls on a timer, so slow is safe. A fall of more than thirteen metres is not, which is why the roof has a railing. It goes with the corners the first two stones take. Somebody who joins late starts beside a friend, and the tower waits for them too.

**Quiet** · The last of a thermos, in the lid. **Memory** · In the dark, the sound of one sheet of paper landing.

**Never** · Falling people, or faces in the dust. Whoever of theirs is still up there is gone before a stage goes.

**Checks** · `tests/missions/top-down.test.ts` plays crews of one, two and four to the end and looks at every floor under every foot.
