state: done
step: all three. New since the last report: bus, van, golf cart, and what lies in and on the 17 parked models. Pictures 1 to 6 are still wanted, 7 to 10 are new.

## Take over
- `tools/models/vehicles/` as it is on this branch, then `build.sh` for everything: every car changed. `decals.mjs` runs by itself, because `atlas.json` is newer.
- `tools/models/vehicles/hooks/`: four small patches for `src/client/vehicles` with three tests. `hooks/README.md` says what each does. `git apply tools/models/vehicles/hooks/*.patch`; each also applies alone, and all four apply to `build` as of today. Without them the new models still work, but nobody is as easy to see in the cab or the bus, damage does not come in steps, and burnt cars stay black. Changed since the last report: patch 02 also clears the glass of the bus (0.6 to 0.15) and the golf cart (0.25 to 0.08).
- New files: `aged.py` (wear and clutter for every ordinary car, one line per model in `LIFE`), `service.py` (bus and golf cart), and from before `pickup.py`, `pickup.md`, `wrecks.py`, `preview.py`, `riders.mjs`, `unpack.mjs`.

| | before | now |
|---|---|---|
| truck, triangles with glass, nearest to farthest | 124,425 / 31,600 / 7,499 / 3,711 / 332 | 59,494 / 31,598 / 7,499 / 3,514 / 334 |
| `pickup.bin`, `high/pickup.bin` | 275 KB, 658 KB | 299 KB, 372 KB |
| `decals.png` | 763 KB | 1,157 KB (Linux fonts, yours will differ a little) |
| wrecks, each | the car in black | 62,000 / 30,000 / 7,500 / 2,900 / 400, 0.26 MB and 0.30 MB |
| bus, triangles with glass | 122,300 / 34,515 / 7,499 / 3,105 / 405 | 121,999 / 33,227 / 7,500 / 3,101 / 410 |
| `bus.bin`, `high/bus.bin` | 312 KB, 671 KB | 312 KB, 733 KB |
| golf cart, triangles | 31,242 / 13,412 / 5,905 / 1,700 / 407 | 35,150 / 14,756 / 6,578 / 1,699 / 422 |
| `golfCart.bin`, `high/` | 137 KB, 161 KB | 151 KB, 187 KB |
| van, triangles | 65,560 / 31,598 / 7,500 / 3,719 / 411 | 68,162 / 31,600 / 7,499 / 3,730 / 354 |
| `van.bin`, `high/van.bin` | 264 KB, 343 KB | 268 KB, 366 KB |
| 17 parked models, nearest level | 73,836 on average | 74,681; the most is van with 4% more; further levels as before |

Node names are the same everywhere except the truck's new lamp parts. Outer measurements are the same for all parked cars and the bus. The golf cart is 10 cm higher (1.77 to 1.88 m) because of what is strapped to its roof; its physics boxes are untouched.

What hid the people: the roof was lower than their heads, the back window was small and low, the seats were as high as their shoulders, and tint and dust did the rest. Roof, window and seats are changed in the model; seat height and tint are in the patches.

What I saw in Cycles, finished files, not the raw mesh:
- **3 m, front and side:** faded bonnet and roof, rust lips on the arches, mud in fans behind the wheels, two bowls and bulbs behind each headlamp, plate hanging askew. The name on the grille reads only from close by.
- **Behind:** dented tailgate with a pressed field, scrapes to the primer, small raised letters, hitch, tailpipe, four rooms in each tail lamp. Bed with ribbed liner, toolbox, spare wheel under a strap, jumper cables, crate. The floor stays flat where people stand.
- **Inside, from the driver's eye:** lit instruments and radio, map, cup, cap, sunglasses, air freshener. With the patches driver and passenger can be made out through the back window; the side windows reflect the sky a lot.
- **Damage:** below 75% one eye is out and a corner is pushed in, below 50% the bumper hangs, the bonnet stands on its catch and a tail lamp is dark, below 25% the bonnet is up, a door is gone and the back bumper hangs too. The three can be told apart at once. A broken lamp is a dark hole with splinters.
- **Wrecks:** ash-grey and rust, sunken roof, springs for seats, bare rims in loops of wire.
- **Bus, 3 m:** sheets with joints and rivets, alloy rails, flaps in the skirt, bezels on the lamps, mud behind the wheels, streaks under the window posts, scraped right back corner. **Behind:** real louvres in a frame, two stickers. **Inside:** straps on the rails, cord, cards over the windows, things left on seats, coffee and papers at the driver's place. Aisle and door wells are flat and free. It is dark in there: in daylight one sees seats and poles from outside, not much more.
- **Van:** two back doors with hinges and a handle, a sliding door with its rail, rust on the arches, "MARCO'S PLUMBING" on both sides. The back windows still look nearly black.
- **Golf cart:** muddy cowl with peeled paint, folding windscreen, clipboard, coffee, radio, extinguisher; rake, broom and a rolled canopy on the roof. The roof load is seen from above or from far, not from 3 m.
- **Parked cars:** each model has its own things (red bar on the wheel, tissue box, cap, cup, sunshade, child seat, plush animal, helmet), leaves below the windscreen, dents, chips, mud. Through the glass they are quiet: clear in a car with little tint, hardly to be seen where the sky is reflected.

## Tested
- Built twice with the same bytes in the raw mesh: truck, bus, van, golf cart, economy, all three wrecks. Not checked for the other parked models. The bus had two small changes to its engine door after that check and was built once since.
- `build.sh golfCart` ran from start to end here; `build.sh` without names was not run, every group was built by its script.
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
7. Mission 13, the bus from the front right, 4 m, dry, 9:00, with people inside. Can one see them?
8. The bus from inside, standing in the aisle, looking forward, dry, 9:00.
9. Golf cart, driver's camera, dry, 14:00.
10. Van and two parked cars, right front, 3 m, dry, 14:00. Are the things on the dash readable, or is the glass too dark?

## Needs from others
- `src/client/vehicles`: the four patches.
- Nothing else. The names in `parked.json` do not change; the wrecks are chosen in the client.

## Open
- The tow ball loses its round shape in the nearest level.
- If picture 10 says that the dash cannot be read, the tint in `parked.ts`, `dress()` is the number to lower: the last `rnd()` of the row, 0 to 1 by chance per car.
