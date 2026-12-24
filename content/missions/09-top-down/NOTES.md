# Top Down · January 5

Eleven storeys, three engines, and whatever hangs red gets hit. Go down as the building comes down behind you, and use their engines on the way.

## First solo pass · 13 to 17 minutes planned

- **0–2 · The radio.** The roof. A stone takes the corner with the red standard on it, which is the first lesson. Answer the radio beside the plant room, or just leave: both are right.
- **2–5 · Whoever is knocking.** Past the feast on eleven and the cots on ten. In a window one of theirs raises a red banner and his own side hits him, which is the second lesson. On nine somebody knocks: the night guard, with the last of a thermos.
- **5–7 · Eight.** Desks on the stairs, and boards across the whole floor: a room with no way on. When the last of them is in it, a stone splits the building. Half the tower leans over the ponds with everybody in it. Desks and men slide; run up the slope and jump the gap. Then turn round.
- **7–11 · The red floor.** Five is where the standards are sewn. Take a roll, hang it in any window on six, five or four. A horn, three stones.
- **11–15 · Get outside.** The hospital on three, the saws on two. Out by the bridge, the front steps, the ground floor, or down the nets.
- **The end.** From the car park, with the others. It goes dark before the tower reaches the ground.

## Ten small things

They go on whether anybody comes or not, and none is needed. `life.ts` runs them, `09-life.ts` draws what they hold. What can be used counts only for somebody on its own floor, and nothing can while the boards on eight are waiting or the tower splits: it must not draw anybody away from that. Place · cause · what goes on · what one can do · what stays.

1. **The watcher's chair** · on the plant box on the roof, up a ladder · somebody from the building sat here for six nights and counted the stones · chair, blanket, flask, 33 chalk strokes in fives, the last five unfinished · sit where all three engines are in sight, take the rifle · the chair, until the corner goes.
2. **The better boots** · ten, corridor · his own let in water · a levy holds his foot beside a sleeper's boot, takes the pair, walks up and down in it, it pinches, he puts it back · watch; walk up, and he drops them and runs down the stairs; shoot, and they lie there · some cartridges, and the boots where they fell.
3. **The birthday cake** · ten, a desk by the front windows · somebody's birthday was the day the army came · it stands under ceiling dust and a string of lights, the candles are missing · cut it, everybody beside it feels better · three slices and half a cake.
4. **Seven candles** · nine, the guard's room · he took them down with him · one burnt for every night, the seventh whole · light it; he explains, if he is there · it burns until the floor goes.
5. **The sweeper** · nine, the floor nobody ever used · it was set to a timer in December and nobody has told it · a sweeping robot does its rounds past the guard, turns away from feet and tries again · switch it off, and he would rather you had not · it stays where it stopped.
6. **The mason's line** · eight, before the boards · whoever put up the boards wanted to know how long they have · a lead on a string over chalk marks, each further away than the last, and a chalk line where it will break that stops halfway · read it as a warning; cut it, the lead is something to throw · the marks.
7. **The telephone** · seven, on the rack that lies on its side · somebody has been on hold with the university since Wednesday · it rings, an engineer lifts it, it speaks, he puts it back and prays, it rings · he points at it when you come: answer, or shoot it, and he is the happiest man in the building; shoot at him and he fights · quiet.
8. **The window cleaner** · outside the back windows of six, later five and four · he was up there when it began, and out there nobody looks for him · cleans one pane, looks in, ducks · knock, and he passes in his lunch (it heals) and goes a floor lower; shoot beside him and he lets himself down fast · the lunch; he stands at the van in the end.
9. **The copier** · four, in the stores · they have found out what it does · one sits on the glass, one presses, light, a sheet, they laugh and hang it up with the others · caught, they run; the button works for you too, and the noise brings whoever is on the floor · up to six sheets on the wall.
10. **The listener** · two · a column says when it has had enough, and only one man can hear it · he lays his ear on a shore and raises a hand, every saw stops, he nods, they go on · stand still behind him and he puts a finger up; make a sound in the silence or kick the shore and the whole crew runs · a floor without a fight.
11. **The seventh bowl** · one, the mess · six men came back · the cook fills a seventh, sets it down at a place with a helmet on it, waits, takes it back · watch; walk up and he ducks; eat it (it heals) and six men get up · the helmet.

Eleven, because the candles upstairs and the candles downstairs are two halves of one. Three stays quiet, and so does five: the red has to be alone there.

## How it holds together

**The building waits.** Six stages from the top and one for the bottom, in `stages.ts`, generated from the model's `collapse.json`. A stage goes when the last living player is off it and off the floor it lands on. Somebody downed counts, and the ending waits for them too. Whoever is far below has it on his heels sooner. Standing still for 40 seconds brings a stone in beside you: it costs glass, never health. All of it is in `tower.ts`.

**The cloth.** Three rolls on five, and there is always another. `cloth.ts` has the windows' three sides and what each takes away: the front loses three blocks and gets a slope of rubble, the hill side loses its nets and climbers, the bridge loses its guards. Alone, the guard hangs one if you don't.

**Half the tower leans.** `lean.ts`, and two acts for it: `down` is the way from nine into the room on eight that has no way on, `lean` is the moment, as one of the engine's `big` ones. The pond half of storeys seven to ten is one piece of the course, `half` in `places.ts`. It takes the 318 real panels with it, floors, walls and windows, so what tips is the building everybody has just walked through. `things` are the 23 loose pieces of furniture that have stood on eight from the beginning.

It begins when somebody is up at the boards and faces them (`cracks`). The floor groans, a stone comes, and it goes in three jolts at 0.8, 4.4 and 11.1 s, each further than the last. The boards hold until 4 s, so nobody has crossed before there is anything to cross. A sprint and a jump make it from the far wall. Jump short and the edge catches you, or the guard's hand if you found him. Whoever is still on it at 19.2 s is pulled across: nobody goes down with it.

Then it hangs, quite still, until everybody has faced it for half of the time. For those who watch that is five or six seconds, for those who look elsewhere longer, and at 46 s (`HANGS`) it goes anyway. The view is led to the torn edge (`torn`), as much of it as is seen past the wall of the stairs. In the first and the last part of it their men run, so nobody has to turn his back on it for a fight; while everything slides they shoot. If somebody is already further down than eight, the whole moment is left out and the boards simply open.

**The map of where men walk.** When the half goes, the engine wants 287 places looked at again within one step, which took 1.4 s. `Later` in `tower.ts` keeps them for a step and `remap` does two square metres at a time, near the players first. After a restart it hands every square metre out once instead of once for each broken panel, 0.3 s instead of 5 behind the leaning moment. It can go as soon as the engine spreads that work itself.

**No floor under anybody.** `brace` in `tower.ts`: what carries a floor somebody alive stands on cannot be broken, by any weapon of either side.

**Ways down.** Two stairwells all the way, blocked in turn on nine, eight and six; the heaps on nine and six can be pulled apart. On the hill side stones have been through the roof, eleven and ten, and a ladder stands in each hole. In the back over the ponds the Guild has cut three more holes to let its stores down, with a ladder in each. So there are four ways from the roof to nine and back, two of them without stairs. Four short ladders lead up onto the plant boxes and the stair heads on the roof. The nets are ladders for you too, the one on eight once the building has split.

**Ways out.** The bridge on three, the front steps, the panes on the pond side, and the timber ramp out of the ground floor under the bridge, which is the short way to the van. Outside means 25 metres from the walls, or beside the van, and he stays out until he is back within ten (`AWAY`, `BACK` in `places.ts`). It falls when all are out and one of them stops at the van or turns round to it.

**Floors** · Twelve is the roof. Eleven is laid for a feast. Ten is where they sleep. Nine was never used. Eight is offices, barricaded. Seven is server racks. Six took the stones: paper, and open windows to the hill. Five is red. Four is stores. Three is their hospital, and nobody fights there until a player does. Two is shored up and half sawn through. One is the lobby and the mess. The dressing is in `09-floors.ts` on the stage side; the places in `09-floors.json` come from `tests/missions/b-floors.ts`.

**Optional** · The sling of the hill engine, shot from the west window on six: every stage after it waits nine seconds longer.

**If it goes wrong** · Nothing falls on a timer, so slow is safe. A fall of more than thirteen metres is not, which is why the roof has a railing, and a concrete kerb and a beam outside it that stop feet and bullets (64 panels of the model). The railing goes with the corners the first two stones take. Somebody who joins late starts beside a friend, and the tower waits for them too.

**Quiet** · The last of a thermos, in the lid. **Memory** · In the dark, the sound of one sheet of paper landing.

**Never** · Falling people, or faces in the dust. Whoever of theirs is still up there is gone before a stage goes.

**Checks** · `tests/missions/top-down.test.ts` plays crews of one, two and four to the end and looks at every floor under every foot. `npm run lab -- moments 09 --draw --seed 1`: can the leaning half be missed? Every part of it is counted by itself.
