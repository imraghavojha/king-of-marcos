# Patches for `src/client/vehicles`

Made against `build`, tried with `node tools/models/vehicles/hooks/try.mjs`: it puts them on a copy, checks the types and runs the three tests. Put them in with `git apply tools/models/vehicles/hooks/*.patch`, then copy `*.test.ts` to `src/client/vehicles/`. Each patch works without the other, and every model works without either.

**`01-cab.patch`** (`specs.ts`, two numbers). Driver and passenger of the truck sit 7 cm lower. At 0.98 m their hair touched the roof and the edge of the back window cut them off at the neck.

**`02-damage-and-lamps.patch`**
- `hurt.ts` (new, called once in `index.ts`): what health looks like, in three steps, the same for everybody in the room.

  | health | reads as | what happens |
  |---|---|---|
  | below 75% | scratched | left headlamp broken, that corner pushed in, a crack in the windscreen |
  | below 50% | limping | front bumper hangs from its right bracket, bonnet stands on its catch, right back tyre flat, right tail lamp gone, corner crushed |
  | below 25% | nearly dead | bonnet up, passenger door gone, back bumper hangs, windscreen white, back window out |

  Steam (70%), smoke (40%) and fire (15%) stay as they are in `trail.ts`. If health goes up again, the vehicle is whole again. One headlamp always stays.
- `car.ts`: `hang(name, angle)`, `has(name)`, `mend()`. The truck's glass is clearer (0.25 to 0.08), so that people can be seen in the cab. So is the glass of the bus (0.6 to 0.15): the people it carries out are the point of mission 13. And the golf cart (0.25 to 0.08). Free cell 5.w now says that a car has pairs of lamps, and whether the high beam is on (above 9 m/s at night).
- `material.ts`: brake lamps and high beam light apart from tail lamps and dipped beam. Dust on the windscreen outside the arcs of the wipers. Only for models with cell 5.w set; all others draw as before.
- `trail.ts`: with one headlamp out there is half the light, from the other side.

**`03-wrecks.patch`** (`parked.ts`). Burnt cars are drawn as `wreckSedan`, `wreckWagon` or `wreckTruck`, whichever is nearest, stretched to the size of the car they were: the physics keep the hull they have. A car whose tank bursts turns into its wreck in that moment, and back if the host takes the fire back. Cars on their roof or side keep their own model. If the wrecks are not built, everything is as before.

**`04-weather.patch`** (`material.ts`). Parked cars: some fogged from inside, dirt that ran down the sides. All cars: beads of rain on glass and paint, up to 9 m away and only with `wetness` above 0.1. Low and lean draw no beads.

The headlamps and tail lamps are parts named `glassHeadFL`, `glassHeadFR`, `glassTailRL`, `glassTailRR`. `impacts.ts` therefore breaks them like windows already, without any patch. Their pivot lies half a metre outside the car on purpose: `paneAt` measures from there, so only a hit close to the lamp counts.
