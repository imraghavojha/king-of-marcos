state: ready
step: 1 and 2 done (the truck, its damage), and the three burnt-out wrecks of step 3. Going on with bus, van, golf cart and what lies in parked cars.

## Take over
- `tools/models/vehicles/` as it is on this branch, then `build.sh pickup wreckSedan wreckWagon wreckTruck`. `decals.mjs` runs by itself, because `atlas.json` is newer.
- `tools/models/vehicles/hooks/`: four small patches for `src/client/vehicles` with three tests. `hooks/README.md` says what each does. `git apply tools/models/vehicles/hooks/*.patch`; each also applies alone. Without them the new models still work, but nobody is as easy to see in the cab, damage does not come in steps, and burnt cars stay black.
- New: `pickup.py`, `pickup.md` (what real trucks look like, what is a guess), `wrecks.py`, `preview.py`, `riders.mjs`, `unpack.mjs`.

| | before | now |
|---|---|---|
| truck, triangles with glass, nearest to farthest | 124,425 / 31,600 / 7,499 / 3,711 / 332 | 59,494 / 31,598 / 7,499 / 3,514 / 334 |
| `pickup.bin`, `high/pickup.bin` | 275 KB, 658 KB | 299 KB, 372 KB |
| `decals.png` | 763 KB | 1,157 KB (Linux fonts, yours will differ a little) |
| wrecks, each | the car in black | 62,000 / 30,000 / 7,500 / 2,900 / 400, 0.26 MB and 0.30 MB |

What hid the people: the roof was lower than their heads, the back window was small and low, the seats were as high as their shoulders, and tint and dust did the rest. Roof, window and seats are changed in the model; seat height and tint are in the patches.

What I saw in Cycles, finished files, not the raw mesh:
- **3 m, front and side:** faded bonnet and roof, rust lips on the arches, mud in fans behind the wheels, two bowls and bulbs behind each headlamp, plate hanging askew. The name on the grille reads only from close by.
- **Behind:** dented tailgate with a pressed field, scrapes to the primer, small raised letters, hitch, tailpipe, four rooms in each tail lamp. Bed with ribbed liner, toolbox, spare wheel under a strap, jumper cables, crate. The floor stays flat where people stand.
- **Inside, from the driver's eye:** lit instruments and radio, map, cup, cap, sunglasses, air freshener. With the patches driver and passenger can be made out through the back window; the side windows reflect the sky a lot.
- **Damage:** below 75% one eye is out and a corner is pushed in, below 50% the bumper hangs, the bonnet stands on its catch and a tail lamp is dark, below 25% the bonnet is up, a door is gone and the back bumper hangs too. The three can be told apart at once. A broken lamp is a dark hole with splinters.
- **Wrecks:** ash-grey and rust, sunken roof, springs for seats, bare rims in loops of wire.

## Tested
- Built twice, truck: the raw mesh is the same byte for byte. Not checked for the wrecks.
- `node tools/models/vehicles/hooks/try.mjs`: patches apply to a copy, types pass, 6 of 6 tests, 0 skipped. They cover the three steps and the way back, high beam, size of a wreck against `parkingBounds`, burning and undoing it, and that all vehicle shaders build as WGSL (at most 13 of 16 values passed on).
- Not tested: anything in the running game. Steam, smoke and arrows in the truck are the game's own and were not seen here. The wet look was only seen on a parked saloon. The shader patches were seen only as a copy in Cycles.
- `tools/cloud/setup.sh --vehicles` at the start: types pass, sim tests 605 of 609. The four that fail were there before me: "a friend sees the hands on it, over the net as well", "a post looks at whoever shoots, lets his friend come round the side, and is lost when he stands beside it", "letting go stops, standing still for 0.3 s begins the revive", "a plain press on a friend still revives in 1.4 s".

## Pictures, please
With all four patches in, High, truck with two people in the cab and two in the bed:
1. Truck from behind, driver's camera, dry, 16:30. Are the people in the cab readable?
2. Truck from the front left, 3 m, dry, 9:00.
3. The same as 2, wet, 19:00, headlamps on, once standing and once above 9 m/s (high beam).
4. `?cars=hurt` with the truck at 70%, 40% and 20% health, front left, dry, 14:00. Three pictures.
5. A burnt saloon and a burnt pickup in the street, 5 m, dry, 14:00, and the same on Low.
6. Parked cars at 3 m, wet, 7:30: fog on the glass, beads on the paint.

## Needs from others
- `src/client/vehicles`: the four patches.
- Nothing else. The names in `parked.json` do not change; the wrecks are chosen in the client.

## Open
- Bus of mission 13, van, golf cart, things on the dashboards of parked cars.
- The tow ball loses its round shape in the nearest level.
