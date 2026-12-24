# Top Down · January 5

Eleven storeys, three engines, and whatever hangs red gets hit. Go down as the building comes down behind you, and use their engines on the way.

## First solo pass · 13 to 17 minutes planned

- **0–2 · The radio.** The roof. A stone takes the corner with the red standard on it, which is the first lesson. Answer the radio beside the plant room, or just leave: both are right.
- **2–5 · Whoever is knocking.** Past the feast on eleven and the cots on ten. In a window one of theirs raises a red banner and his own side hits him, which is the second lesson. On nine somebody knocks: the night guard, with the last of a thermos.
- **5–7 · Eight.** Desks on the stairs, and boards across the whole floor: a room with no way on. When the last of them is in it, a stone splits the building. Half the tower leans over the ponds with everybody in it. Desks and men slide; run up the slope and jump the gap. Then turn round.
- **7–11 · The red floor.** Five is where the standards are sewn. Take a roll, hang it in any window on six, five or four. A horn, three stones.
- **11–15 · Get outside.** The hospital on three, the saws on two. Out by the bridge, the front steps, the ground floor, or down the nets.
- **The end.** From the car park, with the others. It goes dark before the tower reaches the ground.

## How it holds together

**The building waits.** Six stages from the top and one for the bottom, in `stages.ts`, generated from the model's `collapse.json`. A stage goes when the last living player is off it and off the floor it lands on. Somebody downed counts, and the ending waits for them too. Whoever is far below has it on his heels sooner. Standing still for 40 seconds brings a stone in beside you: it costs glass, never health. All of it is in `tower.ts`.

**The cloth.** Three rolls on five, and there is always another. `cloth.ts` has the windows' three sides and what each takes away: the front loses three blocks and gets a slope of rubble, the hill side loses its nets and climbers, the bridge loses its guards. Alone, the guard hangs one if you don't.

**Half the tower leans.** `lean.ts`, and two acts for it: `down` is the way from nine into the room on eight that has no way on, `lean` is the moment, as one of the engine's `big` ones. The pond half of storeys seven to ten is one piece of the course, `half` in `places.ts`. It takes the 318 real panels with it, floors, walls and windows, so what tips is the building everybody has just walked through. `things` are the 23 loose pieces of furniture that have stood on eight from the beginning.

It begins when somebody is up at the boards and faces them (`cracks`). The floor groans, a stone comes, and it goes in three jolts at 0.8, 4.4 and 11.1 s, each further than the last. The boards hold until 4 s, so nobody has crossed before there is anything to cross. A sprint and a jump make it from the far wall. Jump short and the edge catches you, or the guard's hand if you found him. Whoever is still on it at 19.2 s is pulled across: nobody goes down with it.

Then it hangs, quite still, until everybody has faced it for half of the time. For those who watch that is five or six seconds, for those who look elsewhere longer, and at 46 s (`HANGS`) it goes anyway. The view is led to the torn edge (`torn`), as much of it as is seen past the wall of the stairs. In the first and the last part of it their men run, so nobody has to turn his back on it for a fight; while everything slides they shoot. If somebody is already further down than eight, the whole moment is left out and the boards simply open.

**The map of where men walk.** When the half goes, the engine wants 287 places looked at again within one step, which took 1.4 s. `Later` in `tower.ts` keeps them for a step and `remap` does two square metres at a time, near the players first. After a restart it hands every square metre out once instead of once for each broken panel, 0.3 s instead of 5 behind the leaning moment. It can go as soon as the engine spreads that work itself.

**No floor under anybody.** `brace` in `tower.ts`: what carries a floor somebody alive stands on cannot be broken, by any weapon of either side.

**Ways down.** Two stairwells all the way, blocked in turn on nine, eight and six; the heaps on nine and six can be pulled apart. On the hill side stones have been through the roof, eleven and ten, and a ladder stands in each hole: a third way from the roof to nine and back that needs neither stairs. The nets are ladders for you too, the one on eight once the building has split.

**Ways out.** The bridge on three, the front steps, the panes on the pond side, and the timber ramp out of the ground floor under the bridge, which is the short way to the van. Outside means 25 metres from the walls, or beside the van, and he stays out until he is back within ten (`AWAY`, `BACK` in `places.ts`). It falls when all are out and one of them stops at the van or turns round to it.

**Floors** · Twelve is the roof. Eleven is laid for a feast. Ten is where they sleep. Nine was never used. Eight is offices, barricaded. Seven is server racks. Six took the stones: paper, and open windows to the hill. Five is red. Four is stores. Three is their hospital, and nobody fights there until a player does. Two is shored up and half sawn through. One is the lobby and the mess. The dressing is in `09-floors.ts` on the stage side; the places in `09-floors.json` come from `tests/missions/b-floors.ts`.

**Optional** · The sling of the hill engine, shot from the west window on six: every stage after it waits nine seconds longer.

**If it goes wrong** · Nothing falls on a timer, so slow is safe. A fall of more than thirteen metres is not, which is why the roof has a railing. It goes with the corners the first two stones take. Somebody who joins late starts beside a friend, and the tower waits for them too.

**Quiet** · The last of a thermos, in the lid. **Memory** · In the dark, the sound of one sheet of paper landing.

**Never** · Falling people, or faces in the dust. Whoever of theirs is still up there is gone before a stage goes.

**Checks** · `tests/missions/top-down.test.ts` plays crews of one, two and four to the end and looks at every floor under every foot. `npm run lab -- moments 09 --draw --seed 1`: can the leaning half be missed? Every part of it is counted by itself.
