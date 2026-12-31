# Mission 2: what moves without physics

A list for part 2. Nothing here has been rebuilt yet. "Placed" means that a position is written directly, whatever stands there. Files without a folder are in `content/missions/02-toll-road/`.

## Players

| What one sees | Where | How |
|---|---|---|
| Hanging on the tailgate or on the bars of the slab, climbing up them | `moment.ts` `hold` (~174) | `motion` is thrown away, stance `mantle`, then `onLine` leads the body along a fixed line (`course`, `flyover.ts`) |
| Caught by a hand, hanging on the lip, pulled up | `moment.ts` `reach` (~187), `pull` (~207) | `stunt` leap / hang / pull with a fixed number of ticks |
| Stepped off the side while the bridge groans: he is up there again | `moment.ts` ~238 | Placed at the edge, `brought` hides the cut |
| Whoever is left hanging after the end is helped up | `moment.ts`, end of `moment` | Placed on the lip |
| Thrown out of Walt's car when it dies | `stall.ts` ~53 | `exit` (shared), beside the door |

## Vehicles

| What one sees | Where | How |
|---|---|---|
| The truck on the bridge as it breaks, wheel in the crack | `moment.ts` ~229-235 | Speed damped, x held at `STUCK` |
| The truck nobody sits in rolls onto the bridge | `moment.ts` ~166 | Placed on the ramp, then driven by its route |
| The slab, the span and the truck falling | `moment.ts` + `flyover.ts` (`big.steps`) and `src/client/stage/missions/02*.ts` | Heights over time, not bodies |
| Walt's car pushed through the gate | `stall.ts` ~79-86 | Placed every tick along x: place = share of the work done. Rotation is fixed to east |
| A car on the chain | `road.ts` `gate` (~268) | Held on a circle round the ring in the gate: x and z are pulled back, speed limited to 1.4 |
| A wedged car slides free | `road.ts` `wedged` (~96) | 5 cm a tick in the direction with the most room |
| A convoy car that has been stuck for 4 or 6 s goes on further ahead | `road.ts` `convoy` (~476, ~543) | Placed on the next point, only if the road there is clear |
| Walt and Rosa not at the gate after 75 s | `road.ts` `leads` (~192) | Placed at the chain |
| Their truck waits beyond the gate if it was left behind | `index.ts` `catchUp` (~211) | Placed at `BROUGHT`, only if clear |
| The hood props, the doors on the truck, the gas on it | `load.ts` ~54, ~87 | Follow the car's position |
| The carts across the car park, and a truck on their poles | `trap.ts` ~132, ~167, ~183, ~245-253 | Placed along their line; the truck is pushed out by the depth |

## The cart with the batteries

| What one sees | Where | How |
|---|---|---|
| It follows whoever holds the shafts | `cart.ts` ~85 | Placed at 1.2 m from the hands. Not a body on wheels |
| Two men pull it the other way | `tug.ts` ~183 | Placed between the sides, by their number |
| A battery under an arm, on the ground | `tug.ts` ~202, ~233 | The prop is placed at the man, then on the ground |

## People

| What one sees | Where | How |
|---|---|---|
| Walt, Rosa, Teo and Ines get into the cars | `road.ts` `seated`, `src/client/stage/missions/02.ts` after `board(...)` | They run to the car as errands, are taken out of the world there, and drawn on the seat. No door is opened for these four |
| The eight from the dining room run to the cars and sit in them | `src/client/stage/missions/toll-board.ts` | Drawn only: fixed points at 4.65 m/s. Nothing collides with them |
| Three of them push the car | `src/client/stage/missions/toll-push.ts` | Drawn only: steps local to the car |
| Rosa meets Ines at the door and holds her | `02.ts` (~205-235), `embrace` | Drawn only: fixed way, then the pair |
| The clerk, his lantern and his men come, count and write | `fare.ts` `stands` (~48) | x and z written every tick, straight, without avoiding anything |
| The two at Ines' window and at their fire | `ines.ts` ~93 | The same |
| Ines on her way back | `ines.ts` ~181 | Errand; if she has no way on she is placed at the next free point |
| The men in the small scenes beside the road | `life.ts` ~270 | x and z written every tick |
| The shield wall opens and closes for a volley | `volley.ts` ~63 | Step to the side written every tick |
| Men under a building frame walk round it | `bands.ts` ~134 | Pushed along its side |
| People on the roof, at the motel, at the stranded car | `02.ts` (`watcher`, `keeperOfRooms`, `stranded/*`) | Drawn only |

## Blasts

| What one sees | Where | How |
|---|---|---|
| Men under the falling gate | `road.ts` `gateFalls` | `wound` with a velocity, then the usual ragdoll |
| The gate itself | `collapse` of `barrier` panels | The shared debris; the leaning before it is drawn only (`02.ts` `leaning`) |
