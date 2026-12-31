# 11 Last Mile: what moves without physics

A list for the rebuild on the Rapier core. Nothing here has been rebuilt. Line numbers are those of the commit this file came with.

## The garage (act `garage`)

| What | Where | How it moves now |
|---|---|---|
| The truck through the garage, up the ramps, the leap and the landing | [garage.ts:240](../../content/missions/11-last-mile/garage.ts#L240) | One piece with keys on a clock. Its lean, its flight and the landing are all written beforehand |
| Its bed and its sides | [garage.ts:243](../../content/missions/11-last-mile/garage.ts#L243), [garage.ts:261](../../content/missions/11-last-mile/garage.ts#L261) | Pieces that hang on that one |
| The players on it | [garage.ts:271](../../content/missions/11-last-mile/garage.ts#L271), [garage.ts:274](../../content/missions/11-last-mile/garage.ts#L274) | `climb` lines on the truck. At the start each is put on his place: [garage.ts:344](../../content/missions/11-last-mile/garage.ts#L344) |
| Whoever walks about on the bed | [garage.ts:408](../../content/missions/11-last-mile/garage.ts#L408) | Carried by hand, 22 cm at most in one tick |
| The ramps, three decks, their fronts and the pillars | [garage.ts:136](../../content/missions/11-last-mile/garage.ts#L136), [garage.ts:210](../../content/missions/11-last-mile/garage.ts#L210), [garage.ts:214](../../content/missions/11-last-mile/garage.ts#L214) | Pieces with keys. They fall by a formula with g, and each is told by which second it has come down |
| Men who leap onto the truck | [jumpers.ts:114](../../content/missions/11-last-mile/jumpers.ts#L114) | A point on a curve in each tick |
| The thief at the wheel | [into.ts:76](../../content/missions/11-last-mile/into.ts#L76) | Put on the seat in each tick, then thrown out of the door with a fixed blow: [into.ts:85](../../content/missions/11-last-mile/into.ts#L85) |
| The truck and the players before the ramp, if they were not there | [into.ts:48](../../content/missions/11-last-mile/into.ts#L48), [into.ts:53](../../content/missions/11-last-mile/into.ts#L53) | Put there |

## The chase and the way home

| What | Where | How |
|---|---|---|
| The thieves run to the cab | [crew.ts:84](../../content/missions/11-last-mile/crew.ts#L84) | A straight line in a fixed time |
| The stolen truck drives | [crew.ts:208](../../content/missions/11-last-mile/crew.ts#L208), [wheel.ts:59](../../content/missions/11-last-mile/wheel.ts#L59) | A route with `cruise`. Its speed gets a push: [crew.ts:205](../../content/missions/11-last-mile/crew.ts#L205), [crew.ts:97](../../content/missions/11-last-mile/crew.ts#L97) |
| It hangs for two seconds | [crew.ts:214](../../content/missions/11-last-mile/crew.ts#L214) | Put back in the middle of its way |
| A cask hits a car | [crew.ts:250](../../content/missions/11-last-mile/crew.ts#L250) | Speed times 0.35 and a turn of 0.12. There is no cask with a body |
| Two cars touch | [crew.ts:516](../../content/missions/11-last-mile/crew.ts#L516) | Overlap of two boxes, both shifted by half, speeds and noses corrected by factors |
| Top speed | [crew.ts:556](../../content/missions/11-last-mile/crew.ts#L556) | 26 m/s, 0.7 a tick |
| A car that rolls into somebody | [crew.ts:478](../../content/missions/11-last-mile/crew.ts#L478) | He is put beside it, 20 cm a tick, and loses 12 |
| Over from one car to another | [crew.ts:465](../../content/missions/11-last-mile/crew.ts#L465) | Put into the other car, without a leap |
| A car for whoever has none, and everybody back into it after a fall | [crew.ts:377](../../content/missions/11-last-mile/crew.ts#L377), [crew.ts:419](../../content/missions/11-last-mile/crew.ts#L419) | Put there, black picture |
| The second truck | [crew.ts:560](../../content/missions/11-last-mile/crew.ts#L560) | Appears 36 to 78 m behind, with your speed |
| Riders beside the car | [reins.ts:167](../../content/missions/11-last-mile/reins.ts#L167) | Place written in each tick. Their weight does nothing to the car |
| Leaps from the saddle to the bed, the struggle, off the bed again | [bed.ts:186](../../content/missions/11-last-mile/bed.ts#L186), [bed.ts:180](../../content/missions/11-last-mile/bed.ts#L180), [bed.ts:166](../../content/missions/11-last-mile/bed.ts#L166) | Curves of a third of a second, and fixed seats |
| Mrs. Ybarra in and out of cars and saddles | [guest.ts:124](../../content/missions/11-last-mile/guest.ts#L124), [guest.ts:189](../../content/missions/11-last-mile/guest.ts#L189), [guest.ts:474](../../content/missions/11-last-mile/guest.ts#L474) | Put on a seat. On foot by `errands` |
| Those who are sent away | [away.ts:41](../../content/missions/11-last-mile/away.ts#L41) | Led |

## The wagons, and her minute at the wheel

| What | Where | How |
|---|---|---|
| She drives | [wagons.ts:455](../../content/missions/11-last-mile/wagons.ts#L455) | A route with `cruise`, and a push: [wagons.ts:459](../../content/missions/11-last-mile/wagons.ts#L459), [wagons.ts:522](../../content/missions/11-last-mile/wagons.ts#L522). The brake is minus 0.85 a tick: [wagons.ts:558](../../content/missions/11-last-mile/wagons.ts#L558) |
| She goes through the gate | [wagons.ts:524](../../content/missions/11-last-mile/wagons.ts#L524) | The panel falls by command when she is 4.2 m away |
| The oxen take the gate with them | [wagons.ts:274](../../content/missions/11-last-mile/wagons.ts#L274) | The panel falls by command after 0.8 s. The oxen are only in the picture: [src/client/stage/missions/11-wagons.ts:2](../../src/client/stage/missions/11-wagons.ts#L2) |
| She is stuck | [wagons.ts:476](../../content/missions/11-last-mile/wagons.ts#L476) | Backs out twice, then she is put on the street |
| Onto the bed | [wagons.ts:378](../../content/missions/11-last-mile/wagons.ts#L378) | `climb` puts him on the seat at once |
| Whoever stands in her way | [wagons.ts:422](../../content/missions/11-last-mile/wagons.ts#L422) | Put beside the truck, half a metre a tick |
| The truck behind the wagon, and players who begin here or are lost | [wagons.ts:353](../../content/missions/11-last-mile/wagons.ts#L353), [wagons.ts:312](../../content/missions/11-last-mile/wagons.ts#L312), [wagons.ts:344](../../content/missions/11-last-mile/wagons.ts#L344) | Put there |
| The mare runs level | [wagons.ts:494](../../content/missions/11-last-mile/wagons.ts#L494) | A prop on a line 6.2 m beside the street |

## Life beside the road

Everybody in `life.ts` is led ([life.ts:72](../../content/missions/11-last-mile/life.ts#L72)). The mare and the drum are props on fixed lines: [life.ts:262](../../content/missions/11-last-mile/life.ts#L262), [life.ts:299](../../content/missions/11-last-mile/life.ts#L299).
