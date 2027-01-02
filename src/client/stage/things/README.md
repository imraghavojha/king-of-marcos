# The things missions play with

Real objects for what used to be made out of something else: a cake that is a cake, a copier that is not two coolers.
Everything is drawn by code, comes out the same every time and shares one material. Nothing is loaded.

- `make.ts` the bench: boxes with rounded edges, rods, turned and sawn shapes, cloth, rope, and what things are made of.
- `material.ts` the one material: grain along the wood, threads in the cloth, wear on edges and where hands go, down to what is underneath.
- `theatre.ts` and the others: one file for each mission.
- `swaps/`: for each mission a patch that replaces the makeshift.
- `tests/stage/things.test.ts`: size, triangles, names, nothing inside out, nothing hanging in the air, and that this table is true.

## How to use one

`f.put('crown', 'stageCrown', f.at(head, 0, -0.07), { yaw })`, like every other model.

Metres. What stands has its foot at the origin; what is worn or held says where its origin is. The front looks towards -z, so
`yaw` is where it looks. What moves is a thing of its own, put with its own pose.

`build` already knows the names (`ThingName` in `score.ts`, `isThing` and `build` in `make()` of `index.ts`). What is not in
yet lies in `swaps/`, one patch for each mission: `git apply src/client/stage/things/swaps/shared.patch` first, then the others in
any order. They fit `build`; `07` needs `shared` before it, and `07-high-water` is the one for the branch of that author and takes
the place of `07`. A patch that is in is deleted here.

## The table

### Mission 3, the ride

| thing | what it is | width × height × depth, m | triangles | for | what moves | origin and call |
|---|---|---|---|---|---|---|
| `carSign` | The lamp on the roof of the delivery car, dark: a bowl of soup on violet plastic, no word on it | 1.019 × 0.438 × 0.323 | 988 | standing |  | on the roof under its middle, long side x |
| `carSignLit` | The same, lit; its light on the street comes from the mission | 1.019 × 0.438 × 0.323 | 988 | standing |  | the same |
| `washBrush` | One upright brush of the car wash in full turn: bundles of nylon bristles, split at their tips, a red band winding round the blue | 1.266 × 2.235 × 1.259 | 3532 | standing | `yaw` | its foot; 0.62 m in reach |
| `washCurtain` | Strips of cloth that slap the roof | 0.8 × 1.306 × 0.115 | 496 | standing | `pitch` | middle of the bar, 1.28 m hang down |
| `wetShirt` | A soldier's shirt with a stain that did not come out, on two pegs | 0.575 × 0.802 × 0.099 | 1664 | standing | `pitch` | at the line |
| `washLine` | The line between two posts, tied at both ends | 2.744 × 0.186 × 0.144 | 1222 | standing |  | in the middle, at the height of the knots, along x; sags 5 cm |
| `washTub` | Zinc, grey water, foam, a sleeve over the rim | 0.808 × 0.326 × 0.512 | 2396 | standing |  | ground |
| `cableEnds` | Two halves of a cable that ought to be one; the lamp says which has power | 0.676 × 0.048 × 0.242 | 1272 | the hand |  | where it lies |

### Mission 7, high water

| thing | what it is | width × height × depth, m | triangles | for | what moves | origin and call |
|---|---|---|---|---|---|---|
| `dropPin` | The pin: a porch post, 1.4 m, with bands, ring and rag | 0.324 × 0.605 × 1.418 | 2152 | standing | comes out towards +z, `roll` while they work | its middle, the end one sees towards +z |
| `oakWedge` | Oak wedge, 1 m, beaten blunt, with its hammer | 0.668 × 1.303 × 1.023 | 560 | standing | trembles: `roll` | its middle, beaten end towards +z |
| `wedgeCrate` | Six smaller ones in a crate | 0.891 × 0.323 × 0.568 | 1920 | standing |  | ground |
| `lifeJacket` | Orange, three rolls of foam, straps, whistle | 0.504 × 0.585 × 0.415 | 2396 | standing | worn, lies, hangs | middle of the chest, front towards -z |
| `tableRiver` | The river on a board: clay, sand, moss | 1.2 × 0.255 × 0.72 | 3580 | standing | tips over: `roll` | middle of the board; the water comes from -z |
| `stickDam` | The dam on it, of sticks and mud | 0.541 × 0.132 × 0.077 | 1424 | the hand | falls: `pitch` to 1.45 | its foot: `f.at(river, 0, 0.036)` |
| `stickPeg` | Whittled peg with red thread; three hold the dam | 0.027 × 0.1 × 0.034 | 348 | the hand | is pulled: `roll` | its foot |
| `tableWater` | Brown water between the banks | 0.5 × 0.019 × 0.3 | 746 | the hand | rises, runs out | surface |
| `damBrace` | A squared beam that leans on the dam, shod with iron, with a ring for a chain | 0.436 × 2.48 × 1.384 | 1780 | standing | trembles: `roll`; is dragged | as `brace` in `river.ts`: same origin, same lean, the ring at 0.23, 0.13, −0.12 |
| `damPost` | The king post: a trunk with its bark on, collars, struts, a mallet leaning on it | 1.608 × 3.258 × 0.602 | 2758 | standing | gives way: `pitch` | as `kingPost` in `river.ts` |
| `kayakPaddle` | Two blades that are not from the same paddle | 0.191 × 0.165 × 2.16 | 632 | the hand | `pitch`, `roll` | its middle, along z |

### Mission 8, theatre

| thing | what it is | width × height × depth, m | triangles | for | what moves | origin and call |
|---|---|---|---|---|---|---|
| `waves` | Two rows of painted sea on a truck with castors, a pole to push it | 2.07 × 1.085 × 0.66 | 2356 | standing | rolls and rocks | foot in the middle; the waves break to the viewer's right. `{ yaw: yaw + Math.PI, roll: 0.035 * Math.sin(f.t * 7) }` |
| `waveRail` | Seven metres of the rail they run on | 7 × 0.03 × 0.42 | 748 | standing |  | middle, on the floor; two end to end |
| `velvetRed` | The two red legs beside the stage: deep folds round the flat ones of the building, gold braid, dust at the hem | 14.72 × 7.94 × 0.62 | 1776 | standing |  | the stage's middle at v 4.51, turned like the stage (`TURN`) |
| `velvetDark` | The four dark legs in the wings | 17.46 × 8.84 × 5.84 | 1488 | standing |  | the stage's middle, 1.61 m below the boards |
| `velvetValance` | The red strip across the top | 14.86 × 1.54 × 0.62 | 1880 | standing |  | its lower edge, middle |
| `velvetEdge` | The loose edge of a red leg | 0.7 × 7.95 × 0.32 | 576 | the hand | swings: `pitch`, `roll` | hung up at its top |
| `velvetEdgeDark` | The same of a dark one | 0.7 × 7.24 × 0.31 | 384 | the hand | swings: `pitch`, `roll` | hung up at its top |
| `velvetHouse` | The house curtain on its three ties | 14 × 7.02 × 0.5 | 3000 | standing | sags, falls, swings: `pitch`, `roll` | its middle |
| `setKing` | The big king below his face: robe, cape and both arms | 5 × 4.91 × 0.13 | 1947 | standing | `Course`: comes down, falls over | as the piece in `sets.ts`, front at +z; `painted(f)` |
| `setCastle` | The front of a castle with a painted gate, on two jacks | 5.2 × 3.2 × 1 | 2429 | standing | `Course`: let go | as the piece in `sets.ts`, front at +z; `painted(f)` |
| `setTower` | The same, narrow and high | 3 × 3.9 × 1 | 2203 | standing | `Course`: lowered | as the piece in `sets.ts`, front at +z; `painted(f)` |
| `setGate` | The front with one real window | 5.91 × 5.9 × 0.18 | 3212 | standing | `Course`: falls flat | as the piece in `sets.ts`, front at +z; `painted(f)` |
| `setShip` | Mast, sail and both sides of a ship | 11.1 × 5.98 × 0.41 | 1975 | standing | `Course`: rolls | as the piece in `sets.ts`, front at +z; `painted(f)` |
| `setTree` | A trunk and three boards of leaves | 1.77 × 4.4 × 0.8 | 3056 | standing | `Course`: sways | as the piece in `sets.ts`, front at +z; `painted(f)` |
| `setSnag` | A tree of the burning stage | 1.67 × 3.98 × 0.18 | 2020 | standing | `Course`: falls | as the piece in `sets.ts`, front at +z; `painted(f)` |
| `setMast` | A mast with half a sail | 1 × 5.98 × 2.6 | 613 | standing | `Course`: falls | as the piece in `sets.ts`, front at +z; `painted(f)` |
| `setBatten` | A batten with a piece of wall on it | 4.4 × 0.91 × 0.23 | 507 | standing | `Course`: falls | as the piece in `sets.ts`, front at +z; `painted(f)` |
| `setFlap` | The door at the top of the west ramp | 2.8 × 2.59 × 0.15 | 740 | standing | `Course`: its hinge | as the piece in `sets.ts`, front at +z; `painted(f)` |
| `paperKing` | King of board and canvas, sawn out and painted, with struts behind; the hole of his mouth is open | 2.1 × 3.02 × 0.6 | 2788 | standing |  | foot in the middle |
| `paperKingJaw` | His beard, lower lip and lower teeth | 0.86 × 0.86 × 0.05 | 542 | standing | slides down by up to 0.22 m | the king's own origin: `f.at(king, 0, -0.2 * open)` |
| `paperKingLips` | His lips on one bolt | 0.6 × 0.11 × 0.047 | 220 | the hand | `roll: 0` smiles, `roll: Math.PI` does not | the bolt: `MOUTH` (1.5 m) up, 5.5 cm in front of the king |
| `stageCrown` | Card, bronze powder, glass stones, fur | 0.26 × 0.18 × 0.28 | 1456 | the hand |  | the rim: 7 cm below the top of the head |
| `stageSash` | Wine red silk with a rosette and a medal | 0.52 × 0.76 × 0.37 | 822 | the hand |  | middle of the chest: 0.42 m below the top of the head |
| `treeCostume` | Two boards of canvas bark, a hat of twigs, leaves, one bird | 0.86 × 1.53 × 0.81 | 2230 | standing | may sway: `roll` | top of the head |
| `costumeStand` | A tailor's figure with a wooden head | 0.5 × 1.75 × 0.44 | 1634 | standing |  | foot; its head ends at 1.75 m, so all three costumes fit it as they fit a person |
| `prompterBox` | Shell over a hole in the stage, with a shelf | 1.27 × 0.73 × 0.88 | 1608 | standing |  | on the boards, open towards -z; whoever sits in it stands 1.12 m lower |
| `prompterLamp` | Candle in a brass pan with a tin behind it | 0.19 × 0.265 × 0.15 | 768 | the hand |  | its foot; flame at 0.2 m |
| `prompterBook` | The prompt book, open, with red pencil | 0.38 × 0.047 × 0.3 | 552 | the hand |  | under the spine, upper edge towards -z |
| `prompterPage` | One leaf of it | 0.18 × 0.03 × 0.24 | 168 | the hand | `roll` 0 to Math.PI turns it over | the spine, 2 cm above the book's origin |
| `thunderSheet` | Iron sheet on two ropes with a grip of rag | 0.98 × 2.5 × 0.07 | 848 | standing | shaken: `pitch` | lower edge |
| `sandbag` | Stage weight with its loop of rope | 0.44 × 0.92 × 0.42 | 812 | standing | falls | foot |
| `handbell` | Brass, with a turned handle | 0.12 × 0.215 × 0.12 | 558 | the hand |  | rim |
| `goodHat` | Grey felt with a black band | 0.31 × 0.14 × 0.35 | 632 | the hand | thrown | brim |

### Mission 9, tower

| thing | what it is | width × height × depth, m | triangles | for | what moves | origin and call |
|---|---|---|---|---|---|---|
| `wallCrack` | A crack in plaster: dark, a finger wide at its foot, three that leave it, bare plaster beside it | 0.50 × 2.00 × 0.002 | 118 | standing | grows with `size` | its foot; lies flat, looks towards +z: put it on the wall |
| `birthdayCake` | Two layers with jam under cream that the ceiling has come down on | 0.36 × 0.13 × 0.36 | 2640 | standing | becomes `birthdayCakeCut` | under its board |
| `birthdayCakeCut` | One half of it, crumbs, the knife | 0.37 × 0.13 × 0.36 | 1584 | standing |  | the same place and `yaw` |
| `cakeSlice` | A sixth of it on a paper plate; three make the missing half | 0.18 × 0.13 × 0.18 | 640 | the hand |  | under the plate |
| `cakeCandles` | Carton of birthday candles, one already taken out | 0.12 × 0.02 × 0.1 | 312 | the hand |  | foot |
| `nightCandle` | Household candle on a saucer, whole | 0.09 × 0.166 × 0.09 | 354 | the hand |  | foot; flame at 0.176 m |
| `nightCandleBurnt` | The same after a night | 0.09 × 0.042 × 0.09 | 354 | the hand |  | foot; flame at 0.05 m |
| `deskPhone` | Office telephone without its receiver | 0.205 × 0.09 × 0.235 | 1288 | the hand | shakes when it rings | foot, keys towards -z |
| `phoneReceiver` | The receiver | 0.05 × 0.047 × 0.215 | 446 | the hand | in place: `f.at(phone, 0.058, 0.064, 0, yaw)` with `pitch: -0.2`; beside it: `f.at(phone, 0.22, 0, -0.03, yaw)` turned by 0.5; at an ear | middle of its underside |
| `phoneCord` | Spiral cord while it lies in place | 0.045 × 0.057 × 0.143 | 726 | the hand |  | the telephone's own |
| `phoneCordAside` | Cord while it lies beside | 0.072 × 0.016 × 0.154 | 870 | the hand |  | the telephone's own |
| `phoneCordLifted` | Cord while somebody holds it 0.72 m away and 0.6 m up | 0.642 × 0.586 × 0.083 | 1374 | the hand |  | the telephone's own |
| `copier` | Copier with four drawers, one open, and a green button that is worn white | 0.86 × 1.08 × 0.79 | 2534 | standing |  | foot, buttons towards -z; glass 1.04 m up |
| `copierLid` | Its lid | 0.62 × 0.105 × 0.6 | 372 | standing | `pitch` 0 shut, 1.35 open | its hinge: `f.at(copier, 0, 1.045, 0.3, yaw)` |
| `copierBar` | The bar of light under the glass | 0.18 × 0.002 × 0.31 | 84 | the hand | slides from x -0.2 to 0.24 | `f.at(copier, x, 1.041, 0.02, yaw)` |
| `copierSheet` | What they copy: the seat of somebody's trousers | 0.216 × 0.005 × 0.28 | 486 | the hand | comes out at 0.765 m | under its middle, print up |
| `sweepRobot` | Round sweeping robot with a dusty top and hair in its broom | 0.35 × 0.1 × 0.35 | 1188 | the hand | turns and drives | floor, bumper towards -z |
| `plumbBob` | Brass bob with a steel point | 0.042 × 0.135 × 0.042 | 288 | the hand |  | where the line goes in |
| `plumbLine` | The bob on 2.94 m of line | 0.042 × 2.985 × 0.042 | 364 | the hand | swings: `roll`, `pitch` | the nail |
| `plumbNail` | The nail, in a block wedged under the ceiling | 0.18 × 0.11 × 0.08 | 262 | the hand |  | the nail |
| `laidCloak` | A soldier's cloak under somebody who lies, another in green and yellow over him, his kettle helmet beside his head | 1.02 × 0.38 × 2.33 | 2008 | standing | one corner goes over an edge, for whoever pulls at it | the floor, under his middle, head towards +z |
| `cloakCorner` | The corner of it that somebody holds, gathered and taut from the edge down to two fists | 0.9 × 0.1 × 0.9 | 336 | standing | grows from 0.45 while it is picked up | where it lifts off `laidCloak` |
| `chalkTick` | 12 cm of chalk, does not shine | 0.12 × 0.002 × 0.013 | 12 | the hand |  | its middle, lying |
| `windowCradle` | Window cleaner's cradle: deck, rails, two stirrups with blocks | 2.62 × 1.52 × 0.68 | 3128 | standing | goes up and down | middle of the deck, open side towards -z |
| `cradleRopes` | Its two ropes with upper blocks and hooks | 2.574 × 3.782 × 0.426 | 1004 | standing | goes with it | the cradle's own |
| `squeegee` | Brass and rubber on a short handle | 0.36 × 0.23 × 0.05 | 196 | the hand | wipes | the hand; blade up |

### Mission 10, snow

| thing | what it is | width × height × depth, m | triangles | for | what moves | origin and call |
|---|---|---|---|---|---|---|
| `snowman` | Three balls with straw in them, coal, the neck of a bottle, two arms | 1.36 × 1.63 × 0.89 | 3245 | standing |  | ground, face towards -z |
| `snowHelmet` | A soldier's helmet with snow on it | 0.301 × 0.309 × 0.351 | 1040 | the hand | tilts, falls: `roll` | its rim: 1.5 m up on a whole `snowman` |
| `snowmanTrodden` | What is left when somebody has gone through him | 1.684 × 0.496 × 1.614 | 2921 | standing |  | ground |
| `snowRolled` | A ball that somebody rolls | 0.9 × 0.85 × 0.88 | 1080 | standing | grows: `size`; turns: `yaw` | ground |
| `snowball` | One for the hand, with the marks of the fingers | 0.088 × 0.082 × 0.086 | 400 | the hand | flies | its middle |
| `snowHeap` | Swept together | 0.95 × 0.3 × 0.72 | 900 | standing | `size` | ground |
| `paperCrown` | Gold card with printed stones, one staple, one bent point | 0.225 × 0.125 × 0.25 | 867 | the hand |  | its rim, 1.74 m up on somebody who stands |
| `kingCakeRoll` | One roll of the cake of the kings | 0.15 × 0.078 × 0.135 | 776 | the hand | six at 0.142 m round the middle, `yaw = -angle - PI / 2` | tray; torn side towards +z |
| `kingCakeMiddle` | The large one in the middle | 0.17 × 0.092 × 0.17 | 712 | the hand |  | tray |
| `breadBasket` | Willow with a cloth and a loaf | 0.37 × 0.35 × 0.29 | 1404 | standing | goes up and down | foot; cord at 0.34 m |
| `coatRope` | Eleven coats knotted by their sleeves, 6.8 m | 0.384 × 6.807 × 0.382 | 3896 | standing | wind: a little `roll`, `pitch` | 0.2 m in front of the sill; the sill is towards +z |
| `chalkBlessing` | C + M + B, 0.97 m wide, does not shine | 0.99 × 0.32 × 0.002 | 306 | the hand | while it is written: `blessing` from `snow.ts`, one `chalkTick` each | foot of the letters, on the wall, read from -z |
| `chalkStroke` | One metre of chalk, broken where the wall is rough; it does not shine | 1 × 0.002 × 0.034 | 30 | the hand | `size` is its length | its middle, lying |

### Mission 5, still water

| thing | what it is | width × height × depth, m | triangles | for | what moves | origin and call |
|---|---|---|---|---|---|---|
| `tinLamp` | Pale corrugated lamp pocket with oxidised seams | 3.51 × 2.92 × 3.51 | 3696 | standing | fixed to the steel box | middle at water level |
| `tinPrompt` | Blue-green prompter’s pocket with offset laps | 3.51 × 2.92 × 3.51 | 3696 | standing | fixed to the steel box | middle at water level |
| `tinStage` | Ochre air pocket at the grate with zinc repairs | 3.51 × 2.92 × 3.51 | 3696 | standing | fixed to the steel box | middle at water level |
| `patrolBoards` | Planks across the patrol boat’s viewing well | 1.54 × 0.06 × 5.1 | 308 | standing | rides with the hull | centre of the walking surface |
| `bellBuoy` | Small steel buoy with a tower, rust and gulls | 1.62 × 2.98 × 1.62 | 3602 | standing | rises and falls | waterline; deck 0.44 m up, pin 2.05 m |
| `buoyBell` | Its bell with a clapper for a hand | 0.42 × 0.6 × 0.42 | 1324 | standing | swings: `roll` | the pin: `f.at(buoy, 0, 2.05, 0)` |
| `buoyCoat` | Wet coat round that bell, sleeves knotted; also over a motor | 0.557 × 0.685 × 0.6 | 1948 | standing | swings with it, slides down | the same pin |
| `coatAfloat` | The coat on the water, arms out | 1.48 × 0.129 × 1.001 | 968 | standing | drifts | surface |
| `ticketBell` | Brass call bell with a card | 0.2 × 0.076 × 0.105 | 714 | the hand |  | sill; to be read from -z |
| `soundingLine` | Cord with marks, and its lead | 0.576 × 0.076 × 0.415 | 1880 | standing |  | boards |

### Mission 5, the new acts

| thing | what it is | width × height × depth, m | triangles | for | what moves | origin and call |
|---|---|---|---|---|---|---|
| `deepBack` | Nine metres of the one in the lake: ribs, torn fin, pale pores | 6.087 × 4.526 × 9 | 3164 | standing | waves: `pitch`; hangs: `pitch` 1.5 | its back 2.1 m above, belly 2.1 m below; a row of them at 5.4 m is one body, `size` with the distance |
| `longBack` | The same one, as much of it as comes out of the water: one smooth wet back | 2.178 × 3.326 × 12 | 3840 | standing | up, along and under again, `pitch` head first | highest 0.75 m above the origin, a third behind its front (-z); both ends lie under water |
| `knockedTiles` | Five loose roof tiles over the place where somebody knocks from below | 0.642 × 0.066 × 0.554 | 220 | standing | lift it a hand with every knock | they lie on each other and belong to one roof |
| `trident` | Three barbs of real iron, gold paint nearly gone | 0.366 × 1.8 × 0.068 | 1192 | the hand | is taken away | its foot; lying: `pitch` π/2 |
| `heron` | Grey heron, 1.2 m, as it stands all day | 0.22 × 1.206 × 0.656 | 2494 | standing |  | its feet |
| `heronFlies` | The same in the air, neck drawn in, wings up | 1.84 × 0.427 × 1.361 | 1680 | standing | take turns with the next | body |
| `heronFliesDown` | The same, wings down | 1.84 × 0.288 × 1.361 | 1680 | standing |  | body |
| `coot` | Soot, a white bill, feet too large | 0.159 × 0.309 × 0.375 | 1312 | the hand | hops | its feet |
| `cootFlies` | The same in the air, wings up | 0.64 × 0.248 × 0.561 | 1202 | the hand | take turns with the next | body |
| `cootFliesDown` | The same, wings down | 0.64 × 0.177 × 0.561 | 1202 | the hand |  | body |
| `reedClump` | Dry cattails with two spikes | 1.38 × 2.33 × 0.984 | 744 | the hand | lean: `roll`, `pitch` | 0.6 m under the surface |
| `waterWeed` | Ribbons that grow from the ground of the lake | 0.543 × 1.834 × 0.563 | 676 | the hand | lean: `roll`, `pitch` | ground |
| `breathReed` | A cut reed through which somebody breathes | 0.033 × 0.754 × 0.031 | 250 | the hand | goes down: `y` | where it is cut; 0.75 m go down |
| `skiff` | The skipper's flat boat, green once | 1.418 × 0.547 × 4.617 | 2254 | standing | drifts | waterline; one stands 0.1 m above |
| `glassWreck` | The crew's own boat when it comes down: wells of glass, roof, planks stove in | 3.423 × 2.895 × 9.409 | 3744 | standing | sinks | 0.45 m above its floor |
| `walkPile` | Two piles and a beam under the boardwalk | 2.0 × 2.6 × 0.16 | 220 | the hand |  | foot of the piles, 2.6 m under the planks |
| `stringStake` | A stake in the lake with a nail | 0.192 × 2.85 × 0.128 | 933 | the hand |  | foot, 1.4 m under the surface; the nail points to +x at 2.62 m |
| `goatBell` | A bell off some goat's neck, folded of tin | 0.1 × 0.177 × 0.076 | 642 | the hand | swings: `roll` | where it hangs |
| `tripString` | A string with three rags | 2.201 × 0.139 × 0.027 | 490 | the hand | gone when cut | one end; it runs to +x |
| `driftLog` | A cypress that came down in a flood | 0.808 × 0.527 × 4.301 | 2030 | standing |  | 0.08 m above the water; its top is 0.19 m higher |
| `boatHook` | Ash pole with an iron hook | 0.137 × 3.2 × 0.05 | 570 | the hand | pushes, pokes | foot, where the hook is |
| `lampHood` | Tin that goes over a lamp | 0.38 × 0.734 × 0.38 | 980 | the hand | comes down: `y` | lower rim |
| `lampStand` | A pipe with a plate for the lamp, and a hook for the hood | 0.626 × 2.988 × 0.5 | 1276 | standing |  | ground; the plate at 1.48 m, the hood hangs with its rim at 2.05 m |
| `skyCabin` | Shell of a cabin of the sky ride: glass fibre, dome, arm, four wheels | 2.17 × 3.31 × 3 | 3720 | standing | follows the pose of its piece | on the floor; open at +z |
| `ropeWheel` | The big wheel the rope goes round | 3.92 × 0.5 × 3.92 | 3016 | standing | `yaw` | its middle |

### Mission 6, home court

| thing | what it is | width × height × depth, m | triangles | for | what moves | origin and call |
|---|---|---|---|---|---|---|
| `treadmill` | A treadmill whose rails and buttons are worn by hands | 0.9 × 1.46 × 2.06 | 3654 | standing | its belt: `treadMarks`; its figures: one of the next two | floor; belt 0.16 m up; whoever walks looks towards -z |
| `treadMarks` | The print on its belt | 0.34 × 0.002 × 1.16 | 16 | standing | 0 to 0.36 m towards +z, again and again | the treadmill's own |
| `treadFigures` | Lit figures: 25.9 miles | 0.41 × 0.06 × 0.05 | 64 | the hand |  | the treadmill's own |
| `treadFiguresDone` | Lit figures: 26.2 | 0.41 × 0.06 × 0.05 | 74 | the hand |  | the treadmill's own |
| `mascotHead` | Basketball of foam and cloth with a grin and gauze eyes, open below | 0.57 × 0.565 × 0.58 | 3252 | standing | sits on shoulders, is pushed up, rolls | its middle, face towards -z |
| `basketball` | 0.24 m, worn on one side | 0.244 × 0.244 × 0.244 | 1256 | the hand | flies, rolls | its middle |
| `basketballPlain` | The same with a third of the triangles, for a cage of them | 0.243 × 0.243 × 0.243 | 484 | the hand | rolls | its middle |
| `dumbbell` | Thirty kilos, knurled bar, painted heads | 0.4 × 0.17 × 0.17 | 708 | the hand |  | underneath |
| `dogBowl` | Tin bowl with water | 0.24 × 0.063 × 0.24 | 540 | the hand |  | floor |
| `dogLeash` | Clothes-line round a post, down to a collar | 0.16 × 0.544 × 0.932 | 1036 | the hand | goes when he is free | the knot, 0.7 m up; the dog is towards -z |
| `shoeLace` | A bow, as you show it to somebody | 0.203 × 0.185 × 0.018 | 644 | the hand |  | the knot |

### Mission 6, the big moment

| thing | what it is | width × height × depth, m | triangles | for | what moves | origin and call |
|---|---|---|---|---|---|---|
| `roofLights` | Four lights in one frame of angle iron: trays, two tubes each, crossed wire, a sticker, a cable | 2.75 × 0.627 × 0.65 | 3820 | standing | swings: `roll`, `pitch` | its hooks under the roof, long side x |
| `roofLightsDead` | The same after the blow: dark, two tubes gone, the wire bent | 2.75 × 0.67 × 0.65 | 3820 | standing | the same | the same |
| `handRam` | A roof beam with a boot of iron and rope loops for eight hands | 0.524 × 0.368 × 4.546 | 2014 | standing | is carried, falls: `pitch`, `roll` | its middle, the head at −z |
| `seatShell` | The shell of a seat with its hinge, torn off its bracket | 0.46 × 0.621 × 0.447 | 620 | the hand | flies | its middle |
| `seatRow` | Three of four seats on their bent rail, with the boards the rail has torn out of the stand | 2.084 × 1.135 × 0.575 | 2688 | standing | flies, lies | the middle of the rail |
| `boardSkin` | A buckled sheet off the housing of the scoreboard, with a strip of its lamps | 1.6 × 1.356 × 0.308 | 1306 | standing | flies, hangs at the board | its middle, the painted side to +z |
| `boardRib` | The bent ladder of angle iron behind such a sheet, with torn wires | 0.822 × 2.283 × 0.236 | 1010 | standing | hangs at the board | its middle |
| `bridgeBit` | A length of the bridge under the roof, its rail folded flat | 2.641 × 0.09 × 3.64 | 976 | standing | falls: `pitch` | the edge between plate and rail |
| `pitchTorch` | Ash wood with a pitched rag; its flame is `flame` 0.45 up | 0.119 × 0.79 × 0.113 | 224 | the hand | lies: `pitch` 1.5 | where the hand is |
| `standRails` | All railings of both stands of the hall in one mesh | 52.664 × 8.478 × 35.345 | 3904 | standing | stands still | the middle of the court, hall metres |
| `campLeft` | Round an aisle of the stands where an army has slept: blankets, straw, seats torn off, pails, sacks, a cloth on the rail. The tunnel is on its −x side | 5.846 × 8.151 × 14.673 | 2753 | standing | stands still | the foot of the aisle, up the stand is +z |
| `campRight` | The same with the tunnel on its +x side | 10.97 × 8.151 × 14.892 | 2753 | standing | stands still | the same |
| `campRowsLeft` | What lies on the lower rows between aisle and tunnel | 2.584 × 3.21 × 6.217 | 831 | standing | goes in and out with those rows | the same |
| `campRowsRight` | The same on the other side | 2.49 × 3.241 × 6.209 | 831 | standing | the same | the same |
| `campSteps` | A blanket caught on the wooden steps under the broken seats | 1.012 × 1.260 × 2.269 | 480 | standing | moves with the steps | west tunnel, south side |

### Mission 6, the long evening

| thing | what it is | width × height × depth, m | triangles | for | what moves | origin and call |
|---|---|---|---|---|---|---|
| `gaolKeys` | The ring from the gaoler's belt, a dozen keys and a brass plate | 0.173 × 0.209 × 0.017 | 1448 | the hand | swings: `roll`; lies: `pitch` 1.5 | where it hangs |
| `hornCase` | Steel box with a lock, a cable going in at its side | 0.582 × 0.224 × 0.359 | 1302 | standing |  | ground, front −z |
| `hornCaseOpen` | The same with its lid back: relay, coil, six wires | 0.582 × 0.499 × 0.489 | 2370 | standing | take the place of the shut one | the same |
| `trophyCase` | Oak case with three shelves, its panes broken out, two cups left | 1.76 × 1.94 × 0.5 | 2528 | standing |  | ground, front −z |
| `lowLockerBox` | Number twenty-two without its door: a towel, two books, an empty place in the dust | 0.4 × 0.92 × 0.45 | 540 | standing |  | ground, front −z |
| `lowLockerDoor` | Its door: louvres, a bent handle | 0.363 × 0.81 × 0.048 | 644 | the hand | opens: `yaw` up to 1.9 about its hinge at x 0 | its place in the box: −0.178, 0, −0.227 |
| `plateStack` | Six plates off a barbell, none quite over the one below | 0.452 × 0.41 × 0.457 | 3888 | standing |  | ground; a dumbbell goes on top at 0.41 m |
| `ballCage` | Cage on four wheels; the balls come from the mission | 1.488 × 1.052 × 0.87 | 2492 | standing |  | ground; floor of the cage at 0.12 m, its gate at +x |
| `ballCageOpen` | The same, its gate down | 2.371 × 1.053 × 0.87 | 2600 | standing | takes the place of the shut one | the same |
| `lightSwitch` | Cabinet on a pipe with a lever as long as a forearm | 0.363 × 1.7 × 0.381 | 1094 | standing |  | ground, front −z |
| `motorSwitch` | The same for the seats: green, red, a key | 0.24 × 1.12 × 0.292 | 1168 | standing |  | ground, front −z |
| `scorerBox` | The box on the scorer's table: grille, two dials, four switches | 0.362 × 0.157 × 0.3 | 1184 | standing |  | table, front −z |
| `buzzerButton` | The button that ends every game, pale where palms land | 0.089 × 0.05 × 0.088 | 288 | the hand | goes down 14 mm | its underside: 0.16 m above the foot of `scorerBox`, 0.03 m towards +z |
| `takenPhone` | Somebody's telephone, cracked, dark | 0.081 × 0.013 × 0.159 | 236 | the hand |  | lies, its face up |
| `takenPhoneLit` | The same while somebody calls | 0.081 × 0.013 × 0.159 | 248 | the hand | hums: `yaw` | the same |
| `oxHorn` | An ox horn with two bands and a strap | 0.467 × 0.431 × 0.118 | 1246 | the hand | `pitch` | the nail it hangs on, 0.43 m hang down |
| `hungHorn` | The same horn on the peg of the yard stake | 0.467 × 0.431 × 0.118 | 1246 | standing | taken off the peg | foot of the stake |
| `bannerRoll` | A painted sheet, rolled and tied twice | 1.524 × 0.127 × 0.193 | 1560 | standing |  | lies along x |
| `ringCase` | A small open box, and what was meant for half-time | 0.054 × 0.076 × 0.086 | 528 | the hand |  | where it stands |
| `roofHorn` | Sheet metal horn with its driver behind it | 0.638 × 0.638 × 0.863 | 2244 | standing | shakes | where it is bolted on; mouth −z |
| `roofBox` | The box on the mast that feeds the horns | 0.36 × 0.408 × 0.237 | 492 | standing |  | lower edge; front +z |
| `cutCable` | The cable, cut: one end swings, one sticks out of the roof | 0.478 × 0.761 × 0.302 | 1482 | standing |  | foot of the mast; its upper end fits `roofBox` at 0.78 m |
| `tapedCable` | The same, mended with tape and teeth | 0.479 × 0.76 × 0.302 | 984 | standing | takes the place of the cut one | the same |

### Tables and floors, missions 2 to 10

| thing | what it is | width × height × depth, m | triangles | for | what moves | origin and call |
|---|---|---|---|---|---|---|
| `soupBowl` | Chipped enamel with soup | 0.174 × 0.068 × 0.174 | 1016 | the hand | carried | foot |
| `soupBowlEmpty` | The same, empty | 0.174 × 0.068 × 0.174 | 600 | the hand | may lie on its side or its rim | foot |
| `tinMug` | Mug with a blue handle | 0.12 × 0.082 × 0.084 | 556 | the hand |  | foot |
| `loaf` | Round loaf with a cross cut into it | 0.25 × 0.12 × 0.199 | 572 | the hand |  | on the board |
| `breadSlice` | A slice of it | 0.13 × 0.016 × 0.099 | 160 | the hand |  | lying |
| `onion` | One onion | 0.074 × 0.088 × 0.074 | 384 | the hand |  | foot |
| `penny` | One cent | 0.019 × 0.002 × 0.019 | 137 | the hand |  | lying |
| `stewPot` | Twenty litres of stew on an iron stand over ashes, with a ladle | 0.55 × 0.833 × 0.515 | 2600 | standing |  | ground; rim 0.78 m up |
| `netHeap` | Cast net on a heap | 0.874 × 0.226 × 0.726 | 2496 | standing |  | ground |
| `netThrown` | The same in the air, 3 m across | 3.015 × 0.654 × 3.065 | 3888 | standing | flies, sinks | its middle, opening downwards |
| `letterPage` | A letter on the back of a menu, with a stub of pencil | 0.216 × 0.008 × 0.279 | 382 | the hand |  | lying, upper edge towards -z |
| `looseCoat` | A coat over shoulders, on a rack or over something; sleeves empty | 0.694 × 0.887 × 0.364 | 1872 | standing |  | between the shoulders, 1.4 m up; open towards -z |
| `coatHeap` | A coat somebody has dropped | 0.826 × 0.205 × 0.544 | 1392 | standing |  | ground |
| `brotherCoat` | The violet coat of the brother, over shoulders, on a rack or over something; sleeves empty | 0.694 × 0.887 × 0.364 | 1872 | standing |  | between the shoulders, 1.4 m up; open towards -z |
| `brotherHeap` | The violet coat, dropped | 0.826 × 0.205 × 0.544 | 1392 | standing |  | ground |
| `groundBlanket` | Striped blanket, 1.5 by 1.05 m, just left | 1.5 × 0.07 × 1.06 | 2234 | standing |  | ground |
| `soupPot` | The pot of `stewPot` without stand and fire | 0.55 × 0.357 × 0.437 | 1692 | standing |  | foot; for a cart or a stove |
| `soupPotEmpty` | The same with nothing in it | 0.55 × 0.325 × 0.424 | 868 | standing | falls: `roll` | foot |
| `stewPotSpilt` | The same kicked over: pot, stand, ashes, what was in it | 2.19 × 0.588 × 0.839 | 2910 | standing |  | ground, where the fire was |
| `fireCan` | Half an oil drum with punched holes that glow; flames are not in it | 0.594 × 0.595 × 0.594 | 1412 | standing |  | ground, rim 0.6 m up |
| `takeawayBag` | Brown paper bag with a ticket and a spot of grease | 0.228 × 0.266 × 0.159 | 338 | the hand |  | foot |
| `flourSack` | Twenty-five kilos in printed cotton, one seam open | 0.709 × 0.194 × 0.429 | 1714 | standing |  | ground, lying |
| `foldedCoat` | A coat folded as one was taught to, badge half off | 0.42 × 0.12 × 0.35 | 1054 | standing |  | underneath |
| `foldedTowel` | Clean towel with red stripes | 0.3 × 0.05 × 0.2 | 488 | the hand |  | underneath |

### Mission 4, behind the ring

| thing | what it is | width × height × depth, m | triangles | for | what moves | origin and call |
|---|---|---|---|---|---|---|
| `workSaddle` | A working saddle: 27 inches of skirt on sheepskin, a seat worn smooth, horn wrapped in a strip of tyre | 0.874 × 0.962 × 0.702 | 3892 | standing |  | under its arch, where the peg or the back of the horse is; horn towards -z |
| `workSaddleDark` | The same by another hand, nearly black, the seat red | 0.874 × 0.962 × 0.702 | 3892 | standing |  | as above |
| `saddlePeg` | A post tied to a rail with rope, and a strut to the rail under it | 0.146 × 0.831 × 0.782 | 722 | standing |  | on top of the rail (1.2 m up at the lance rack); sticks out towards -z; a saddle goes 0.09 up, 0.38 out |
| `saddleGirth` | Mohair strings between two rings | 0.118 × 0.781 × 0.017 | 1388 | the hand | loose: lies on the ground | its upper ring; flat with `pitch: 1.57` |
| `lineMarker` | The machine that paints lines on floors: tank, pump, four wheels, a nozzle that is mostly paint | 0.538 × 1.068 × 1.702 | 3940 | standing | is pushed | ground; handle at (±0.2, 1.05, 1.02) for `leftHand` and `rightHand`, nozzle at z -0.61 |
| `masonCord` | 1.9 m of white cord with a red thread | 0.027 × 1.9 × 0.016 | 410 | the hand | taut or loose, pulled | one end; the rest is up, or along +z with `pitch: 1.57` |
| `cordReel` | A nail with the wooden reel of that cord | 0.096 × 0.241 × 0.091 | 420 | the hand |  | the nail; the wall is at z 0 |
| `oddsSlate` | The slate with the odds: two shields, strokes for every stake, one sum wiped off | 0.42 × 0.521 × 0.214 | 848 | the hand | knocked over: `pitch: 1.55` | its lower edge; the front is towards -z, a leg behind it |
| `tapingTable` | A trainer's table, maroon oilcloth, a mended tear, towels under it | 1.83 × 0.801 × 0.62 | 756 | standing |  | floor; long side x, top 0.8 m up |
| `tapeRoll` | A roll of white athletic tape, the end loose | 0.112 × 0.038 × 0.096 | 240 | the hand |  | lies, on its side |
| `droppedSock` | A sock somebody has dropped | 0.278 × 0.06 × 0.165 | 498 | the hand |  | ground |
| `foldedBlanket` | A wool blanket folded for a shelf | 0.598 × 0.113 × 0.418 | 1312 | standing | one less when somebody takes it | under it; the next one 0.115 m higher |
| `blanketHeap` | The same blanket dropped by somebody who has run | 1.28 × 0.252 × 0.869 | 850 | standing |  | ground |
| `shirtOnNail` | A linen shirt on one nail | 0.456 × 0.938 × 0.112 | 1620 | standing |  | the nail; the wall is at z 0 |
| `headCounter` | The counter of somebody who counts heads, 45 mm | 0.059 × 0.079 × 0.038 | 604 | the hand |  | in the hand; its four windows towards -z |

### Mission 12, the quiet floor

| thing | what it is | width × height × depth, m | triangles | for | what moves | origin and call |
|---|---|---|---|---|---|---|
| `chessGame` | A folding chessboard with all men of one game but the white queen | 0.484 × 0.104 × 0.495 | 2954 | standing |  | under the board; squares 55 mm, (0, 0) at -x and -z, white plays from +z |
| `chessQueen` | The white queen | 0.035 × 0.077 × 0.033 | 254 | the hand | goes from square (3, 5) to (7, 1): mate | her foot; the board is 0.019 thick |
| `bookChest` | A chest for two: oak boards, corner irons, loops of rope at both ends | 1.092 × 0.467 × 0.5 | 2300 | standing | carried, pushed | ground; long side x; hands at (±0.53, 0.25, 0) |
| `bookChestOpen` | The same after its strap has burst, half of the books still in it | 1.092 × 0.874 × 0.703 | 2916 | standing |  | as above; the lid hangs towards +z |
| `chestStrap` | Its leather strap with a buckle on the lid | 0.068 × 0.461 × 0.497 | 338 | the hand |  | as the chest |
| `chestStrapCut` | The strap cut two thirds through beside the buckle | 0.068 × 0.464 × 0.497 | 362 | the hand |  | as the chest |
| `ceilingSpeaker` | The loudspeaker of every hall: a box of painted sheet on a pipe | 0.292 × 1.682 × 0.184 | 1096 | standing |  | the middle of the box; pipe 1.54 m up; sounds towards -z |
| `deskMic` | A microphone on a bent neck, a heavy foot with one worn key | 0.114 × 0.308 × 0.259 | 892 | the hand | knocked over: `roll` | table; speaker's side -z; lamp at (0.035, 0.05, -0.04) |
| `headphones` | Headphones that somebody has torn off | 0.22 × 0.09 × 0.161 | 878 | the hand |  | table |
| `headphoneCord` | Their cord from the player over the edge of the table to somebody's chest | 0.084 × 0.406 × 0.803 | 470 | the hand |  | the player; he sits at -z, 0.8 m away |
| `headphoneCordOff` | The cord pulled out, its plug beside the player | 0.321 × 0.01 × 0.205 | 506 | the hand |  | the player |
| `slotFrame` | The slot for books that come back late | 0.56 × 0.26 × 0.105 | 344 | standing |  | its middle; the wall is at z 0, front -z |
| `slotFlap` | Its flap | 0.374 × 0.128 × 0.021 | 248 | the hand | swings: `pitch` | its hinge, at (0, 0.062, -0.012) of the frame |
| `turnShoe` | A leather shoe of this army, the toe worn grey | 0.109 × 0.106 × 0.279 | 716 | the hand |  | ground, toe towards -z |
| `runShoe` | A running shoe of the town | 0.107 × 0.128 × 0.279 | 872 | the hand |  | ground, toe towards -z |
| `lapBlanket` | A blanket over somebody who sits on the floor against a wall | 1.018 × 0.724 × 1.132 | 720 | standing |  | floor under him; he looks towards -z |

### Mission 14, office hours

| thing | what it is | width × height × depth, m | triangles | for | what moves | origin and call |
|---|---|---|---|---|---|---|
| `elmStump` | What an axe leaves of a young elm: roots, a cut in two steps, splinters, chips | 0.658 × 0.4 × 0.692 | 649 | standing |  | ground |
| `formPlane` | A form folded into a plane, the stamp still on its wing | 0.192 × 0.05 × 0.296 | 724 | the hand | flies: `yaw`, `pitch` | where a hand holds it; nose towards -z |
| `hardHat` | A yellow hard hat, scuffed, straps inside | 0.217 × 0.159 × 0.304 | 1210 | the hand | worn, falls | its rim; brim towards -z |
| `hardHatWhite` | A white one, of him who gave the orders | 0.217 × 0.159 × 0.304 | 1210 | the hand |  | as above |
| `dayBoard` | "Days without an accident", said without a word: cross, hat, sun, a field for strokes, wiped | 1.3 × 0.88 × 0.033 | 476 | standing |  | its middle; the front looks towards **+z**, as the sheet did that it replaces |
| `hatPost` | One of two posts for the board and the shelf, with an arm | 0.07 × 2.06 × 0.6 | 292 | standing |  | ground; the shelf lies on the arm (underside at 0.975), towards +z |
| `underSheet` | Somebody under a sheet, boots out | 2.004 × 0.277 × 0.85 | 1552 | standing |  | ground; head towards +x |
| `wallClock` | The clock of an office | 0.304 × 0.304 × 0.043 | 668 | standing |  | its middle on the wall (z 0); face towards -z |
| `clockHour` | Its hour hand | 0.019 × 0.098 × 0.003 | 80 | the hand | `roll`: hours / 12 × 2π | the same place as the clock |
| `clockMinute` | Its minute hand | 0.014 × 0.14 × 0.003 | 80 | the hand | `roll`: minutes / 60 × 2π | the same place as the clock |
| `noBowSign` | A round sign: no crossbows | 0.3 × 0.3 × 0.007 | 348 | the hand |  | its middle; front towards -z |
| `fishBucket` | A white pail full of water | 0.332 × 0.36 × 0.327 | 998 | standing |  | ground; water at 0.25 |
| `fishBucketEmpty` | The same without water | 0.332 × 0.36 × 0.327 | 858 | standing | tipped over: `roll` | ground |
| `smallCarp` | A carp as long as a hand, white and orange | 0.062 × 0.052 × 0.168 | 464 | the hand | goes round in the pail | its middle; swims towards -z; 0.02 under the water |
| `officeStamp` | A stamp, its handle black from thumbs | 0.058 × 0.098 × 0.037 | 302 | the hand | up and down | its foot |
| `stampPad` | A tin with a red pad, open | 0.12 × 0.083 × 0.107 | 152 | the hand |  | table |
| `targetSheet` | Five rings on paper, not one hole | 0.678 × 0.678 × 0.024 | 329 | standing |  | its middle; front towards -z |
| `partCloth` | The bed sheet a printer lies on, a pencil line for each row | 3.523 × 0.016 × 1.823 | 2992 | standing |  | ground; parts at 0.012 |
| `partFrame` | One 3D printer laid out: the frame with its feet | 0.54 × 0.063 × 0.5 | 600 | standing | all parts: fly when somebody runs through | under it, as all parts |
| `partPosts` | its four posts | 0.221 × 0.041 × 0.487 | 288 | standing |  |  |
| `partBed` | the bed on four springs, something half made on it | 0.38 × 0.037 × 0.398 | 1086 | standing |  |  |
| `partHead` | two rods with the red head, nozzle and fan | 0.124 × 0.091 × 0.46 | 758 | standing |  |  |
| `partPower` | the box that gives it power | 0.208 × 0.051 × 0.11 | 358 | standing |  |  |
| `partBoard` | its board, a small screen, a ribbon | 0.14 × 0.019 × 0.216 | 628 | standing |  |  |
| `partSpool` | a spool of thread | 0.2 × 0.066 × 0.231 | 588 | standing |  |  |
| `partMotor` | a motor with its pulley and four wires (there are four) | 0.042 × 0.063 × 0.114 | 652 | the hand |  |  |
| `partFan` | a fan, 40 mm | 0.04 × 0.011 × 0.04 | 380 | the hand |  |  |
| `partPulley` | a pulley with teeth (nine, by `size`) | 0.06 × 0.03 × 0.06 | 618 | the hand |  |  |
| `partBearings` | 21 bearings in a row, 1 m along x | 1.001 × 0.009 × 0.031 | 1428 | standing |  |  |
| `partSprings` | 21 springs | 0.991 × 0.009 × 0.038 | 2394 | standing |  |  |
| `partNuts` | 21 nuts and washers | 0.993 × 0.006 × 0.024 | 790 | standing |  |  |
| `partScrew` | a screw, 45 mm; sixteen of them, and one is missing | 0.046 × 0.013 × 0.013 | 368 | the hand |  | lies along x |

### Mission 15, open gym

| thing | what it is | width × height × depth, m | triangles | for | what moves | origin and call |
|---|---|---|---|---|---|---|
| `boardWall` | One length of the timber walls round the lances: rough boards on two rails and three posts | 2.6 × 2.698 × 0.227 | 1540 | standing |  | ground, 0.3 m deep in it; boards towards -z |
| `lanceRack` | Six lances upright between two bars, points above the wall | 1.94 × 3.51 × 0.16 | 1496 | standing |  | ground |
| `hallBroom` | The groom's broom, handle dark where his hands are | 0.635 × 1.432 × 0.468 | 2742 | standing | pushed, dropped | as the kit's `broom`: its head; it leans towards +z |
| `leadRope` | A piece of halter rope, red and undyed | 0.016 × 0.016 × 0.16 | 98 | the hand | as many as the way needs | its middle, along z; `size` = length / 0.155 |
| `leadEnd` | What hangs from the hand: a loop, a knot, a frayed end | 0.102 × 0.624 × 0.08 | 780 | the hand |  | the hand |
| `leadSnap` | The snap in the ring under her chin | 0.039 × 0.024 × 0.117 | 426 | the hand |  | the ring; the rope goes to +z |
| `riderBoot` | A rider's boot, sunk to one side, mud to the ankle | 0.143 × 0.36 × 0.313 | 984 | the hand |  | its sole; toe towards -z |
| `fieldGoal` | A goal with a sagging net and a hole in it | 5.4 × 2.369 × 1.758 | 3376 | standing |  | middle of the line; the net is behind (+z) |
| `fieldBall` | A ball of leather panels with grass on it | 0.22 × 0.22 × 0.219 | 1140 | the hand | rolls | its middle |
| `legSplint` | Two slats and three rags round a leg | 0.2 × 0.164 × 0.616 | 544 | the hand |  | under the leg, along z |
| `oldBanner` | The war banner after the dryer, 1.2 m | 0.62 × 1.347 × 0.079 | 1386 | the hand | held, hung, laid down: `pitch` 1.5 | its top edge |
| `oldBannerHalf` | The half that is left when two have pulled | 0.569 × 1.167 × 0.079 | 1296 | the hand |  | its top edge |
| `sewingKit` | Three reels, scissors, needles, a thread | 0.452 × 0.064 × 0.26 | 1665 | standing |  | table |
| `shutterLamp` | A signal lantern, shut | 0.219 × 0.411 × 0.19 | 906 | standing |  | its foot; window towards -z |
| `shutterLampOpen` | The same, its slats turned: light | 0.219 × 0.411 × 0.19 | 906 | standing | put one for the other | as above |

### Mission 16, the last day

| thing | what it is | width × height × depth, m | triangles | for | what moves | origin and call |
|---|---|---|---|---|---|---|
| `fireJar` | A clay jar from a kitchen, a rag in its neck | 0.16 × 0.291 × 0.168 | 232 | the hand | lit and thrown: `yaw`, `pitch` | its middle; the rag is up |
| `wallStake` | One of the logs of our wall, torn off above the ground | 0.26 × 0.326 × 3.413 | 640 | standing | flies: `yaw`, `pitch`, `roll` | its middle; point towards +z |
| `wallStakeHalf` | The upper half of one | 0.267 × 0.332 × 1.917 | 640 | standing | flies | as above |
| `gateBoard` | A board out of the gate, a piece of its iron band on it | 0.25 × 0.066 × 2.102 | 760 | standing | flies | its middle, along z |
| `gateSplinter` | The same, burned at one end, as long as an arm | 0.134 × 0.048 × 1.302 | 444 | the hand | flies | as above |
| `soleIron` | A flat iron as old as she is, a rag round its handle | 0.1 × 0.123 × 0.161 | 428 | the hand | to and fro; carried | its sole; point towards -z |
| `ironBoard` | An ironing board on crossed legs, one brown mark on it | 1.398 × 0.817 × 0.45 | 1428 | standing |  | ground; top at 0.815, nose at -x |
| `whiteShirt` | A white shirt in two hands | 0.564 × 0.781 × 0.083 | 1258 | standing | carried | its shoulders; front towards -z |
| `whiteShirtHung` | The same with two pegs | 0.564 × 0.814 × 0.083 | 1482 | standing | swings: `yaw`, `pitch` | the line |
| `whiteShirtBurnt` | The one with a burnt place, as large as the iron | 0.564 × 0.814 × 0.083 | 1950 | standing |  | the line |
| `whiteShirtLaid` | On the board, one half smooth | 0.755 × 0.297 × 0.497 | 2163 | standing |  | the top of the board; collar towards -x |
| `looseLace` | A lace that has come undone | 0.113 × 0.052 × 0.211 | 420 | the hand |  | the eyelet, 0.05 over the ground; trails towards +z |
| `slatBench` | A bench out of a changing room | 1.35 × 0.46 × 0.362 | 736 | standing |  | ground; seat at 0.46 |
| `doorSlate` | A door that has become a blackboard, chalk on a ledge, a rag | 0.982 × 2.07 × 0.174 | 1442 | standing |  | as the kit's `door`: foot of its hinge side, along +x; black side towards +z |
| `chessBoard` | The board without its men | 0.484 × 0.019 × 0.483 | 208 | standing |  | its middle; men at 0.0187, squares 0.055 |
| `paleKing` | Seven men for one's own game: king | 0.037 × 0.086 × 0.035 | 242 | the hand | moved; `roll` to lay him down | foot |
| `palePawn` | pawn | 0.027 × 0.043 × 0.027 | 144 | the hand |  | foot |
| `paleRook` | rook | 0.033 × 0.05 × 0.033 | 206 | the hand |  | foot |
| `paleBishop` | bishop | 0.031 × 0.064 × 0.031 | 220 | the hand |  | foot |
| `darkKing` | king of the others | 0.037 × 0.086 × 0.035 | 242 | the hand |  | foot |
| `darkQueen` | queen | 0.035 × 0.077 × 0.035 | 254 | the hand |  | foot |
| `darkRook` | rook | 0.033 × 0.05 × 0.033 | 206 | the hand |  | foot |
| `swordSlip` | A paper for a sword: number, stamp, string | 0.085 × 0.029 × 0.238 | 542 | the hand |  | lies flat; the string goes to the hilt, towards -z |
| `waterBowl` | A steel bowl with water | 0.268 × 0.073 × 0.268 | 532 | the hand |  | floor |
| `leashDown` | A leash somebody has dropped | 0.618 × 0.019 × 0.322 | 802 | the hand |  | floor |
| `foundPhone` | A telephone that lay in the snow, taped and cracked | 0.085 × 0.016 × 0.16 | 230 | the hand | shakes: `yaw` | lies flat |
| `foundPhoneRings` | The same while it rings, its screen lit | 0.085 × 0.016 × 0.16 | 246 | the hand | put one for the other | lies flat |

### Mission 1, quiet hours

| thing | what it is | width × height × depth, m | triangles | for | what moves | origin and call |
|---|---|---|---|---|---|---|
| `pram` | A pram without its child: hood, blanket thrown back, a cloth rabbit, the unit that listens | 0.556 × 1.09 × 1.032 | 3858 | standing | rocks along z | ground; hood at -z, handle at +z |
| `babyMonitor` | The receiver, five dark slots | 0.242 × 0.349 × 0.085 | 756 | standing |  | its foot; front towards -z; slots 0.17 up, 0.04 apart, first at x -0.08 |
| `monitorBar` | A bar that is lit, green | 0.018 × 0.034 × 0.005 | 56 | the hand | comes and goes | its middle; put it at z -0.021 of the monitor |
| `monitorBarHigh` | The same, amber, for the last two | 0.018 × 0.034 × 0.005 | 56 | the hand |  | as above |
| `roofBeacon` | The flashing lamp on the roof of the maintenance truck: rubber foot, amber hood with ribs | 0.2 × 0.19 × 0.2 | 400 | its foot |  | mission 1 |
| `iceMachine` | The ice machine of a house like this | 0.724 × 1.825 × 0.68 | 1548 | standing |  | ground; front towards **+z**; chute at 0.98, grate at 0.3 |
| `iceCube` | One piece of ice | 0.028 × 0.026 × 0.028 | 51 | the hand | falls, lies about | its middle |
| `starPole` | A star of tent poles and tin on a pipe | 0.704 × 4.79 × 0.53 | 858 | standing |  | ground; the star's middle at 4.42 |
| `starLit` | Its bulbs, when the battery holds | 0.725 × 0.696 × 0.189 | 1300 | standing | put or not | the same place |
| `cookFire` | Stones, two forked sticks, a bar with a hook, ash | 0.98 × 0.648 × 0.68 | 1966 | standing |  | ground; bar along x; hook at 0.47 |
| `campPot` | A pot for four on a wire handle | 0.27 × 0.363 × 0.252 | 682 | the hand | hangs, falls: `roll` | the top of its handle; 0.36 deep |
| `tinPlate` | An enamel plate, washed | 0.23 × 0.024 × 0.23 | 326 | the hand |  | lies; 0.009 apart in a stack |
| `workLampPole` | The pole of a garage lamp, bricks on its feet, an eye that sees who comes | 0.983 × 3.413 × 0.914 | 1386 | standing |  | ground; 3.41 high |
| `workLampHead` | Its head, dark; the light comes from the mission | 0.36 × 0.267 × 0.165 | 1044 | the hand | `yaw` | the bolt of its yoke; light towards -z |
| `gauzeRoll` | A roll of gauze that has rolled off | 0.398 × 0.052 × 0.088 | 148 | the hand |  | lies; unrolls towards +x |

### Mission 11, the last mile

| thing | what it is | width × height × depth, m | triangles | for | what moves | origin and call |
|---|---|---|---|---|---|---|
| `wainSacks` | A wagon across the street with two rows of grain sacks | 6.514 × 1.975 × 2.16 | 3824 | standing |  | ground, 4.6 m along x, its shafts towards +x |
| `wainHouse` | The same with a household: chest, basket, bedding in a red cloth, poles, a brass pot | 6.514 × 2.36 × 2.16 | 2844 | standing |  | the same |
| `wainBroken` | What is left of one: boards, two wheels, sacks | 3.818 × 0.404 × 2.891 | 1984 | standing |  | ground |
| `runningBoard` | Steel step on two arms, folds up against the bed | 0.47 × 0.37 × 1.11 | 1836 | standing | follows the pickup | origin on the tread, +x outwards |
| `parkingMeter` | A parking meter with a wreath round its pipe | 0.29 × 1.452 × 0.283 | 1266 | standing | shakes: `roll` | ground; front towards -z |
| `meterHandle` | Its handle | 0.066 × 0.025 × 0.049 | 136 | the hand | `roll` | its axle: 1.17 up, 0.07 in front of the meter's middle |
| `meterFlag` | The red flag behind the glass, on both sides | 0.091 × 0.046 × 0.124 | 28 | the hand | put or not | the place of the meter |
| `juryShield` | A round shield with a white field, to be read from a car | 0.767 × 0.167 × 0.767 | 1442 | the hand | goes up | its middle; the face is +y, so `pitch: -1.57` shows it to -z |
| `stopStick` | The stick of a crossing guard's paddle | 0.035 × 1.215 × 0.035 | 468 | the hand | `roll` | the hand; 0.12 of it are below |
| `stopDisc` | Its sign, STOP on both sides | 0.619 × 0.619 × 0.038 | 520 | the hand | with the stick | its middle, 1.3 above the hand |
| `anvil` | An anvil on a stump, a hammer, a shoe for a car, tongs | 0.563 × 0.708 × 0.56 | 1644 | standing |  | ground; face 0.66 up; horn towards +x |
| `saddlePocket` | The pocket on a saddle, with a cup | 0.123 × 0.376 × 0.392 | 514 | the hand |  | its upper edge; the horse is at -x |
| `lance` | A tilting lance, 4.05 m | 0.24 × 4.045 × 0.24 | 1506 | standing |  | its point; grip at +y |
| `lancePennant` | Its pennant, two tails | 0.999 × 0.34 × 0.09 | 516 | the hand | waves | tied on at the origin, flies towards +x |
| `tentKite` | Half a tent in the air, two poles in their pockets, one on its cord | 4.997 × 2.78 × 2.578 | 1776 | standing | `pitch`, `roll` | its middle; the cords meet 1.5 below |
| `tentWall` | A wall of that tent, hanging from its cord | 1.691 × 2.414 × 0.338 | 726 | standing | waves | its upper edge |
| `tentLanded` | The same tent when the wind has had enough: a heap over its poles | 4.063 × 0.709 × 2.507 | 1220 | standing |  | ground |
| `bulbCord` | A cord with nine sockets on four hooks, 7.2 m | 7.266 × 0.306 × 0.184 | 1590 | standing |  | the hooks at y 0; the wall is 0.155 behind (+z); sockets at -3.2 + 0.8 i |
| `bulbLit` | A bulb that is lit | 0.062 × 0.136 × 0.059 | 212 | the hand | put this or the next | the cord |
| `bulbDark` | The same without power | 0.062 × 0.136 × 0.059 | 212 | the hand |  | the cord |

### Mission 13, round the bus loop

| thing | what it is | width × height × depth, m | triangles | for | what moves | origin and call |
|---|---|---|---|---|---|---|
| `soupCart` | A steel kitchen cart with a bar at each end | 0.584 × 0.792 × 1.037 | 1936 | standing | rolls, falls: `roll` | ground; platform at 0.42, bars at 0.88 |
| `cartAxle` | Two of its wheels | 0.46 × 0.239 × 0.239 | 1172 | the hand | `pitch` | the axle, at z ±0.3, 0.12 up |
| `bayTube` | A strip lamp: a tin trough and one glass tube, dark at its ends | 1.3 × 0.096 × 0.11 | 212 | the hand |  | the ceiling, along x; its light comes from the mission |
| `potLid` | The lid of `soupPot`, dented | 0.471 × 0.082 × 0.468 | 788 | the hand | comes off | its rim |
| `alarmPan` | A saucepan turned over, a spoon | 0.422 × 0.153 × 0.227 | 506 | the hand | rings: `roll` | its rim; handle towards +x |
| `crossingPost` | A post with a button for people on foot | 0.27 × 2.771 × 0.263 | 667 | standing |  | ground; button at 1.05 towards -z |
| `crossingSign` | The box of the sign, dark | 0.43 × 0.437 × 0.335 | 264 | the hand | breaks: `roll` | its middle, 2.45 up, 0.17 in front of the post |
| `crossingHand` | The hand that says wait, lit | 0.207 × 0.305 × 0 | 19 | the hand | put this or the next | 0.065 in front of the sign's middle |
| `crossingMan` | The man who walks, white | 0.194 × 0.321 × 0 | 62 | the hand | blinks | as above |
| `campKettle` | An enamel kettle, black below | 0.261 × 0.24 × 0.188 | 805 | the hand | falls: `roll` | foot; spout towards +x |
| `campStove` | A gas ring on its cartridge | 0.177 × 0.153 × 0.204 | 1084 | standing |  | ground; a kettle stands at 0.15 |
| `doorMat` | A mat of coir | 0.7 × 0.02 × 0.42 | 892 | the hand |  | ground, along x |
| `doorMatTurned` | The same, one corner turned back | 0.7 × 0.143 × 0.42 | 1172 | the hand |  | the same place |
| `fuseBox` | The fuse box of a parking deck on its post, open | 0.377 × 1.5 × 0.311 | 1458 | standing |  | ground; front towards -z |
| `fuseHandle` | Its handle | 0.035 × 0.176 × 0.073 | 188 | the hand | off: `roll: 2.4` | its axle, 1.23 up, 0.06 in front |
| `lidWheel` | A steering wheel that is a lid | 0.439 × 0.44 × 0.073 | 856 | the hand | `roll` | its middle; the driver at +z |
| `lidColumn` | What it sits on: a broomstick in a bucket of sand | 0.304 × 0.926 × 0.826 | 360 | standing |  | ground under the wheel; top at 0.92 |
| `caseTrolley` | A trolley case | 0.424 × 0.676 × 0.224 | 948 | standing | falls: `pitch` | ground; thin along z |
| `caseTrolleyOpen` | The same, open: shirts | 0.42 × 0.676 × 0.479 | 892 | standing |  | the same place |
| `caseLeather` | An old suitcase, two straps | 0.586 × 0.469 × 0.198 | 803 | standing | falls | ground |
| `backpack` | A student's backpack, full | 0.367 × 0.501 × 0.317 | 1002 | standing | falls | ground |
| `caseDuffel` | A sports bag on its end | 0.305 × 0.568 × 0.327 | 1402 | standing | falls | ground |
| `caseViolin` | A violin case on its broad end | 0.276 × 0.785 × 0.111 | 766 | standing | falls | ground |
| `lineCard` | The number of a line in a frame: 12, on both sides | 0.639 × 0.42 × 0.016 | 180 | the hand | carried | its middle |
| `busStop` | A stop on the road: post, sign, the hours behind glass | 0.751 × 2.764 × 0.31 | 948 | standing |  | ground; the case looks towards -z |
| `busStopTorn` | The same after somebody has taken the page | 0.883 × 2.764 × 0.477 | 808 | standing |  | the same place |
| `hoursPage` | The page | 0.35 × 0.029 × 0.47 | 130 | the hand | carried, lies | under it |

### The last round: missions 10, 9 and 5

| thing | what it is | width × height × depth, m | triangles | for | what moves | origin and call |
|---|---|---|---|---|---|---|
| `generator` | Five kilowatts in a frame of tube: tank with cap and gauge, engine with fins, silencer in a cage, plug lead, starter with an open cover, alternator, sockets, a strip of tape with a name | 1.134 × 0.716 × 0.74 | 3988 | standing | `yaw` while it is dragged | its foot; stands on two wheels at -x, the handles and whoever drags it at +x, sockets at -z |
| `coolingFan` | The fan behind the open cover, one blade red | 0.19 × 0.19 × 0.025 | 540 | the hand | `roll` while it runs | its middle; `f.at(generator, -0.262, 0.29, 0, yaw)`, `yaw + π/2` |
| `pullCord` | Cord with its grip | 0.11 × 0.033 × 0.647 | 452 | the hand | slides out of the starter along -z | where the cord leaves; the grip is 0.63 m on |
| `heavyPlug` | Plug of a heavy cable, orange, with a hand's breadth of it | 0.064 × 0.332 × 0.067 | 620 | the hand | plugged in: `pitch` -1.2 | the prongs; the cable goes up |
| `doorBar` | A squared beam of oak with iron ends, bright where it is lifted, how many are inside in chalk | 1.72 × 0.15 × 0.107 | 484 | standing | lifted, falls | its middle, back at z = 0 |
| `barHook` | The hook it lies in, bent out of one flat iron | 0.06 × 0.32 × 0.139 | 476 | the hand |  | in the middle of the bar; one at each side of the door |
| `slipHook` | Eye on a plate, a hook that one blow opens, its red ring, three links of chain and a tag | 0.278 × 0.427 × 0.224 | 1384 | the hand |  | on the floor; the chain leaves 0.42 m up |
| `latticeMast` | Aerial: three legs with struts, red and white, collar with three rings at 2.3 m, whip, a pilot's lamp, coax taped to a leg | 0.64 × 3.511 × 0.553 | 2526 | standing | `pitch` falls over -z | its hinge |
| `mastFoot` | The plate with the hinge, and three sandbags | 0.846 × 0.132 × 0.641 | 1068 | standing |  | the same place, stays when the mast falls |
| `radioPost` | Field radio with knobs, dials and whip on a crate, twisted leads to a car battery beside it | 1.099 × 1.626 × 0.594 | 3301 | standing |  | its foot, front at -z |
| `radioHandset` | Handset with its button and coiled cord | 0.425 × 0.065 × 0.169 | 1434 | the hand | is taken up | under its middle |
| `wreckingBar` | 36 inches of hexagon, goose neck, split claw, a ring of yellow tape | 0.042 × 0.172 × 0.892 | 592 | the hand | is carried and used | its middle; along z, the neck at -z |
| `pipeWrench` | Fourteen inches, red, with its jaws and the nut | 0.045 × 0.086 × 0.416 | 352 | the hand | strikes | where the hand is; jaws at -z |
| `grateFrame` | Angle iron round a hole in the floor of the tin box, hung from its roof, weed along one edge | 1.02 × 1.666 × 1.032 | 664 | standing |  | middle of the opening |
| `grateLeaf` | Eleven bars, two bent apart and scraped | 0.91 × 0.037 × 0.94 | 1338 | standing | `pitch` -1.35 hangs open | its hinge; reaches 0.92 m to -z |
| `skyLever` | Stand of the driver: foot, two cheeks with notches, a plate worn with polishing, bell push | 0.34 × 0.878 × 0.34 | 1610 | standing |  | its foot; the driver at -z |
| `skyLeverArm` | The lever with its wooden grip and the catch | 0.048 × 0.57 × 0.08 | 530 | the hand | `pitch` -0.7 to 0.7 | its pivot, 0.66 m up |
| `keyCrook` | Crook on three feet, forged, twisted in the middle, a burnt candle on its shoulder | 0.437 × 1.525 × 0.405 | 1685 | standing |  | its foot; the hook is 1.286 m up, 0.186 m to -z |
| `boatKey` | Iron key on a ring with a float of cork and a brass tag | 0.066 × 0.297 × 0.057 | 1388 | the hand | `roll` swings | the ring it hangs by |

### The last round: missions 1, 15 and 3

| thing | what it is | width × height × depth, m | triangles | for | what moves | origin and call |
|---|---|---|---|---|---|---|
| `doorPhone` | The phone beside the door of the flat: cradle, hook, a blue key worn through to the white | 0.115 × 0.251 × 0.056 | 512 | the hand |  | its middle, back at z = 0 |
| `doorPhoneHandset` | Its handset with a coiled cord | 0.063 × 0.415 × 0.054 | 1186 | the hand | in the cradle, or 0.43 m lower with `roll` π | the back of the grip |
| `parcelLockers` | Bank of lockers: two for parcels, eight for letters with names, a slot, a small dark window for the lamp; a parcel lies in the open one | 0.96 × 1.678 × 0.531 | 1373 | standing |  | foot; front at -z |
| `parcelDoor` | The door of the upper parcel locker with its lock | 0.46 × 0.55 × 0.04 | 344 | standing | `yaw` up to +1.9 | its hinge: `f.at(lockers, -0.436, 0.97, -0.231, yaw)` |
| `jumpLeads` | A big battery in its box, a rope to carry it, and two leads with clamps | 0.937 × 1.114 × 0.767 | 2524 | standing |  | the battery; the clamps end 0.65 m to -x, 1.05 m up, 0.62 m to +z |
| `chainLength` | 1.95 m of chain without a handle, for wherever `chain` stands for a long one | 0.052 × 1.961 × 0.051 | 1404 | the hand | `pitch`, `roll`, `size` | its upper end, hangs down |
| `rampWinch` | Hand winch on a post of oak: drum with three turns of chain, wheels with teeth, pawl, a tin of grease | 0.401 × 1.14 × 0.39 | 3736 | standing |  | foot; the chain leaves at 1.02 m towards -z |
| `winchCrank` | Its crank | 0.146 × 0.272 × 0.038 | 235 | the hand | `pitch` turns | `f.at(winch, 0.17, 1.055, 0.112, yaw)` |
| `saddleTrestle` | Sawhorse for four saddles, sheepskin, the names of the horses in chalk | 0.762 × 0.97 × 2.72 | 896 | standing |  | foot; the beam along z, 0.95 up, saddles every 0.62 m |
| `hornStand` | A forked branch in a pail of sand, for the horn | 0.333 × 1.561 × 0.314 | 806 | standing |  | foot; the fork 1.3 m up |
| `halyardPost` | Bollard with two round turns and a hitch, the rest in a coil | 0.885 × 1.1 × 0.623 | 2148 | standing |  | foot |
| `halyardLine` | The two ropes that go up from it, one half cut | 0.254 × 4.885 × 0.828 | 1188 | standing | gone when cut | foot of the post; goes up towards -z |
| `coolerFront` | Front of a cold room, 2.3 m wide: panels, dial, switch, list, strips of plastic, ice that ran out | 2.3 × 2.44 × 0.374 | 840 | standing |  | foot; outside at -z |
| `coolerLeaf` | Its door, beaten outwards from inside, long handle, hasp | 0.946 × 1.95 × 0.15 | 1226 | standing | `yaw` up to +2.7 | its hinge: `f.at(front, -0.46, 0, -0.005, yaw)` |
| `coolerBolt` | A bent bolt through the hasp with nut, rope and a card | 0.123 × 0.373 × 0.051 | 1078 | the hand | `roll` when she knocks | in the hasp: `f.at(leaf, 0.88, 0.8, -0.12)` |
| `pullHandle` | Wooden toggle with a rag | 0.18 × 0.288 × 0.047 | 476 | the hand | swings with its chain | its ring |
| `rackCatch` | Hook on a hinge with a weight, the ring in it | 0.12 × 0.539 × 0.152 | 1390 | the hand |  | middle of the hinge plate; front at -z |
| `cobblerBench` | Bench with a boot on the iron foot, hammer, knife, tacks, soles, six pairs under it | 1.18 × 1.044 × 0.614 | 3401 | standing |  | foot; the cobbler at +z |
| `awl` | The awl one is given | 0.031 × 0.032 × 0.138 | 166 | the hand | is taken | the end of its handle, point to -z |

### The last round: missions 2, 6 and 14

| thing | what it is | width × height × depth, m | triangles | for | what moves | origin and call |
|---|---|---|---|---|---|---|
| `openHood` | The mouth of a dead car: engine, radiator, air filter, an empty tray with two loose leads, the bonnet up on its rod | 1.34 × 1.064 × 1.173 | 3530 | standing |  | hinge of the bonnet, the nose at -z; replaces `tollHood` where that stands |
| `gateWindlass` | Drum with cable on a sledge of beams, a wheel of arms on each side, teeth and pawl | 1.8 × 1.526 × 1.738 | 3916 | standing |  | ground; axle along x, 0.95 up; the gate at -z |
| `towHook` | Forged hook with a tongue, three links and a tag | 0.233 × 0.081 × 0.691 | 1190 | the hand |  | on the road; the point at -z, the chain comes from +z |
| `towLength` | One metre of heavy chain | 0.074 × 1.027 × 0.075 | 1056 | the hand | `pitch`, `size` | its upper end, hangs down |
| `penLock` | Hasp, padlock, two metres of chain and a board with a count | 2.017 × 0.422 × 0.13 | 3710 | standing |  | middle of the hasp; back at z = 0 |
| `penFence` | The fixed piece of a pen's front, nine staves, two rails, cord | 2.14 × 2.706 × 0.24 | 1056 | standing |  | foot, in its middle, along x |
| `shotClock` | The clock over a basket, a window on three sides, no figures | 1.208 × 0.925 × 0.96 | 1224 | standing |  | its middle, the front to +z |
| `doorChain` | A chain twice through the handles, a padlock in the middle | 1.049 × 0.498 × 0.124 | 3946 | standing |  | height of the handles; back at z = 0 |
| `longBar` | A roof beam of 4.7 m with iron ends, grips of rope, a plate over the split | 4.71 × 0.277 × 0.223 | 2140 | standing | lifted, shakes, falls | its middle, along x |
| `barStand` | Post with two hooks for such a bar and a strut into the floor | 0.28 × 1.4 × 0.94 | 1292 | standing |  | foot; the bars at 0.5 and 1.25, 0.08 to -z |
| `pipeGun` | One of theirs: a pipe on a banister, printed trigger, nine notches, sling out of a car | 1.246 × 0.064 × 0.315 | 1442 | the hand | is taken and laid down | on its side, along x, muzzle at -x |
| `gunBench` | Vice, pipes, printed triggers in a row, a board of tools with one missing, lamp on two arms | 1.3 × 1.45 × 0.69 | 3821 | standing |  | foot; whoever works at +z; the bulb at (0.23, 1.38, 0.12) |
| `legIron` | Cuff, padlock, 1.5 m of chain to a ring in the floor | 0.249 × 0.08 × 1.673 | 3702 | standing |  | the cuff; the ring at -z |
| `legIronOpen` | The same, open | 0.249 × 0.08 × 1.673 | 3702 | standing | takes the place of the shut one | the same |
| `drumTap` | Pipe, valve, spout with a hose and a gauge, on the lid of a drum | 0.611 × 1.332 × 0.359 | 1754 | standing |  | the lid; front at -z |
| `drumTapWheel` | The red wheel on it | 0.16 × 0.158 × 0.03 | 810 | the hand | `roll` turns | `f.at(tap, 0, 0.3, -0.13, yaw)` |

### The last round: missions 4, 12, 7 and the ring of 10

| thing | what it is | width × height × depth, m | triangles | for | what moves | origin and call |
|---|---|---|---|---|---|---|
| `towerLashing` | Two poles crossed, twelve turns of rope and the hitch, a storm lamp on a nail | 1.219 × 1.322 × 0.437 | 3042 | standing |  | ground; the knot 0.7 up, lamp at (-0.05, 0.9, 0.15) |
| `cutLashing` | The same rope when it is through | 1.046 × 0.043 × 0.443 | 864 | standing | takes the place of the shut one | ground |
| `mastWinch` | Drum with nine turns of cable, wheel and pinion, pawl, red pin, crank; its cable goes up 7.6 m | 1.261 × 7.601 × 0.982 | 3288 | standing |  | ground; replaces `guyWinch`, same cable |
| `switchGear` | The switch of the floodlights: cabinet on three pipes, slot, lamp, warning | 0.58 × 2.3 × 0.361 | 1515 | standing |  | foot; back at z = 0.16, front at -z |
| `switchLever` | Its lever with a red grip | 0.15 × 0.038 × 0.272 | 492 | the hand | `pitch` 0.9 on, -0.9 off | `f.at(gear, 0, 1.18, -0.186, yaw)` |
| `alarmPost` | Post in a foot of concrete, a box with its lid hanging, the cable as thick as a thumb, a green lamp | 0.623 × 1.253 × 0.434 | 1925 | standing |  | foot; front at -z; lamp at (0.06, 1.03, -0.06) |
| `alarmPostCut` | The cable sawn through, the lamp dark | 0.623 × 1.253 × 0.455 | 2165 | standing | takes the place of the whole one | the same |
| `readingDesk` | Sloping desk with a ledge, wax, a pen, nine links of a chain that held a book | 0.881 × 1.062 × 0.547 | 1102 | standing |  | foot; reader at -z; the slope 0.3, its middle 0.93 up |
| `nameBook` | The list: a ledger, open, two columns a page, some struck out in red | 0.689 × 0.042 × 0.494 | 1038 | standing | is taken | under its middle; reader at -z |
| `lawnBench` | Iron ends, five boards, 2.4 m along z, snow at one end | 0.597 × 0.519 × 2.404 | 2174 | standing |  | ground; the seat 0.49 up |
| `nameRoll` | 1.3 m of till paper with names, both ends rolled up, two stones on it | 0.31 × 0.071 × 1.305 | 1062 | standing |  | what it lies on; along z |
| `nameLeaf` | A single page on it | 0.28 × 0.007 × 0.4 | 58 | the hand | `roll` turns it over | its edge; reaches to +x |
| `bigDrum` | 1.6 m across: staves with painted teeth, cow's hide worn dark in the middle, rope with leather ears, cradle | 1.87 × 1.904 × 1.06 | 3512 | standing | jumps: `size` | ground; the skin at z = -0.45, looks to -z |
| `drumBeater` | Its beater, head of felt | 0.167 × 0.229 × 0.865 | 752 | the hand | `pitch` | the grip; head 0.68 m to -z |
| `laidArmour` | Breastplate with a dent, helmet, greaves, shoulders, a glove of mail, laid down on a table | 0.913 × 0.292 × 1.526 | 2584 | standing | is put on | top of the table |
| `propBeam` | A porch post with an iron foot, a sack tied round where the shoulder is | 0.249 × 0.262 × 2.47 | 920 | the hand | `carrier` | its middle, along z |
| `ringIron` | One of eight pieces of an iron ring for candles, leaves and wax | 0.168 × 0.302 × 2.48 | 1120 | standing |  | its middle, along z; outside at +x |

### The last round: missions 8, 16, 11 and 13

| thing | what it is | width × height × depth, m | triangles | for | what moves | origin and call |
|---|---|---|---|---|---|---|
| `lightDesk` | Lighting desk on a table with trestles: twelve channels, two masters, tape with names, lamp on a neck, cues, a cup | 1.24 × 1.167 × 0.828 | 3820 | standing |  | floor; whoever works it at -z; the lamp at (-0.39, 1.1, 0.02) |
| `pinRail` | Post with a rail of pins, one line made fast and coiled, tags on the others; its rope goes up 4.6 m | 0.96 × 4.6 × 0.35 | 2990 | standing |  | floor; front at -z; the line at x = 0 |
| `deckGear` | Cast housing with an oil cup and a pole for a lamp: what turns the floor of the stage | 0.48 × 1.676 × 0.472 | 1725 | standing |  | floor; its wheel at `f.at(gear, 0, 1, -0.24, yaw)` |
| `deckWheel` | Its wheel with a wooden handle | 0.442 × 0.446 × 0.172 | 1439 | the hand | `roll` turns | the shaft; front at -z |
| `stockadeGate` | Two leaves of split planks between posts, straps of iron, hooks for a bar, seen from behind | 2.77 × 2.81 × 0.393 | 3152 | standing | falls: `pitch` | ground, 2.6 m along x; front at -z; `doorBar` at (0, 0.98, -0.06) |
| `watchBasket` | Iron basket on three legs with split oak, pine and paper; flames are not in it | 0.703 × 1.02 × 0.713 | 2900 | standing |  | ground, rim 0.95 up |
| `powderKeg` | Small keg with hoops of hazel, a bung in a rag, a painted flame | 0.425 × 0.618 × 0.422 | 2240 | standing |  | ground; the flame at -z; 0.6 high, stacks |
| `linePost` | Post on a foot of plate with sandbags, a pin across, three turns of rope | 0.713 × 1.341 × 0.704 | 1716 | standing |  | roof |
| `heldLine` | The end of that rope with three knots, 4.3 m at the height of hands, the rest on the ground | 5.499 × 1.066 × 0.646 | 1756 | standing | trembles | foot of the post; runs to -x |
| `iceChest` | Ice chest: tape over the latch, a label written with care, cloth round the handles | 0.739 × 0.442 × 0.451 | 1212 | the hand | carried, on laps | ground; front at +z |
| `wickerHamper` | Costume hamper, woven, two straps, a tag | 1.157 × 0.622 × 0.723 | 3776 | standing | knocks | bed of the truck; straps at +z |
| `wickerLid` | Its lid | 1.088 × 0.059 × 0.752 | 1822 | standing | `pitch` opens it | the hinge; reaches 0.66 to +z |
| `oakCask` | Cask with four hoops, a bung, a stump of a tap and a brand of three waves | 0.573 × 0.72 × 0.558 | 1719 | standing | thrown: `pitch`, `roll` | its foot; 0.72 high |
| `towBracket` | Plate with four bolts, two lugs, a pin and a ring, bolted to the nose of a bus | 0.56 × 0.24 × 0.229 | 1088 | standing |  | middle of the plate; the chain begins at (0, 0, -0.16) |
| `stackChair` | Seminar chair: one bent shell on a frame of tube, a label on its back | 0.499 × 0.886 × 0.487 | 1416 | standing | falls over: `roll` | floor; front at -z; seat 0.45 up |

## Where the sizes come from

Drawn from scratch; nothing was copied, no picture is stored. Only sizes and how things are built were looked up:

- Waves and how they were moved: [wave machine at Drottningholm](https://kvl.cch.kcl.ac.uk/THEATRON/theatres/drottningholm/assets/text/drotxt11.html), [column wave](https://en.wikipedia.org/wiki/Column_wave). Battens on edge behind the boards: [stage carpentry](https://ia470.com/primer/scenery.htm).
- Prompter's box, where it is and what for: [prompt corner](https://en.wikipedia.org/wiki/Prompt_corner). No drawing with sizes was found; the size is that of a sitting person's head and shoulders.
- Copier: outside sizes of floor-standing A3 machines, about 0.57 to 0.73 m wide, 0.68 to 0.7 m deep, 0.85 to 1.2 m high ([buyer's guide](https://www.expertmarket.com/uk/photocopiers/what-size-is-a-floorstanding-copier)). Its make and its buttons are invented.
- Window cleaner's cradle: rail between 0.9 and 1.1 m, a knee rail and a toe board ([guideline for suspended access equipment](https://www.ontario.ca/page/technical-guideline-suspended-access-equipment-construction-projects)). The rail towards the glass is lower, as on older ones.
- Cake of the kings: a large roll in the middle, smaller ones round it, pearl sugar and sliced almonds ([one recipe](https://dirndlkitchen.com/swiss-kings-cake/), [another](https://eatlittlebird.com/dreikoenigskuchen/)). Its crown: thin gold card out of the box ([a bakery](https://www.confiserie.ch/en/dreikonigskuchen-krone)); one in a museum is 17 cm across ([record](https://smb.museum-digital.de/pdf/object/98648.pdf?lang=en)), ours 22, because it has to go over a grown man's hair.
- Treadmill: step of 0.16 to 0.25 m, about 2.1 m by 0.9 m, 1.4 to 1.7 m high ([one maker's sheet](https://cdn.shopify.com/s/files/1/0680/1801/files/TRM_631.pdf), [a comparison](https://barbend.com/treadmill-size-guide/)). Its look and its keys are invented.
- Bell buoy: the large ones at sea are 8 feet wide and 20 feet high with a bell of 225 pounds, rung by the waves ([Smithsonian](https://si.edu/object/navigational-bell-buoy%3Anmah_842594)). Ours is drawn smaller, for a lake, and its proportions are a guess.
- The one in the lake: skin without scales, a groove between every two ribs and a fin, as the blind salamander has that lives under this town ([AmphibiaWeb](https://amphibiaweb.org/species/4217), [US Fish and Wildlife](https://www.fws.gov/species/texas-blind-salamander-eurycea-rathbuni)). It is 12 cm long; the rest is invented.
- Sky ride: that the lake had one, and that a sculptor in glass fibre had a hand in it ([Texas Highways](https://texashighways.com/culture/the-heyday-of-aquarena-springs/)). No drawing with sizes was found; the measures are those of the piece in `cable.ts`, look and colours are invented.
- Heron: 0.97 to 1.37 m, wings 1.67 to 2.01 m ([Audubon](https://www.audubon.org/field-guide/bird/great-blue-heron)). Coot: about 0.4 m, white bill with a dark ring, lobed toes ([All About Birds](https://www.allaboutbirds.org/guide/American_Coot/id)).
- Skiff: flat boats of 14 feet are 1.45 to 1.8 m wide with sides of 0.43 to 0.53 m ([one maker's sheet](https://boats.iboats.com/research/2015-crestliner-boats-cr-1436/1529637.html)); ours is narrower and lower, of wood. Cattails: up to 2.7 m ([Texas A&M](https://aquaplant.tamu.edu/plant-identification/alphabetical-index/cattail/southern-cattail/)).
- Mission 7: wedge, pin and the dam on the table have the measures that `river.ts` and `NOTES.md` of the mission gave them; no outside source. The same goes for brace and king post, and for everything of the ride in mission 3: its sizes are those the makeshifts had.
- Mission 6, the long evening: horn, cabinets, locker, cage and keys are drawn from general knowledge in the sizes the mission gave the makeshifts; no outside source.
- Saddle: a skirt has to end before the last rib or the point of the hip, a seat is 12 to 18 inches ([Utah State University](https://extension.usu.edu/equine/research/selecting-a-saddle-to-fit-the-rider)). No drawing with all sizes was found; 27 inches of skirt, horn, cantle and stirrups are from general knowledge.
- Loudspeaker: a square baffle for eight inches is about 10 1/2 inches wide ([one shop's sheet](https://www.fullcompass.com/prod/115806-atlas-sound-169-8-wall-or-ceiling-speaker-baffle-8)). Desk microphone: a foot of 4.5 by 6.4 inches with a key ([another](https://www.bhphotovideo.com/c/product/150787-REG/Shure_MX412D_C_MX412DC_12_Desk_Top.html)). Both looks are invented.
- Chessmen: king 95 mm, queen 85, bishop 70, knight 60, rook 55, pawn 50, a foot of 40 to 50 % of the height ([FIDE](https://handbook.fide.com/chapter/StandardsOfChessEquipment2022)); ours are a tenth smaller, on squares of 55 mm.
- Hard hat with a brim in front: 28 by 22 by 15 cm ([one maker's sheet](https://pksafety.com/content/manuals/Ridgeline%20Cap%20Style_ANSI_NP_LoRes.pdf)).
- 3D printer: a frame of posts, a heated bed of about 0.22 m, stepping motors of 42 mm, rods of 8 to 10 mm, belts and pulleys, spools, as in the parts lists of printers one builds oneself ([one](https://reprap.org/wiki/Wilson_TS_Bill_of_Materials), [another](https://www.reprap.org/wiki/Wilson_II_BOM)). Ours is the printer that `workshops.ts` draws, taken apart; its frame is 0.54 m.
- STOP paddle: eight corners, at least 18 inches, letters of 6 inches, on both sides ([MUTCD part 7](https://mutcd.fhwa.dot.gov/htm/2009/part7/part7d.htm)); ours is 24 inches, for a driver at 20 m/s. Crossing sign: symbols of at least 6 inches, 9 for a wide street ([MUTCD part 4](https://mutcd.fhwa.dot.gov/htm/2009/part4/part4e.htm)); ours are 12, drawn anew and not after the standard.
- Lance: 2.4 to 3.6 m as a rule; one that has survived measures 4.36 m; the hand guard is round, later a cone ([Medievalists](https://www.medievalists.net/2022/11/lance/), [World History Encyclopedia](https://www.worldhistory.org/Jousting)). Ours is 4.05 m, as long as the pole it replaces.
- Ice machine: 22 inches wide, 31 to 33 deep, 47 to 75 high ([one sheet](https://quench.culligan.com/wp-content/uploads/2024/11/992-Product-Sheet_LR_110824.pdf), [another](https://www.katom.com/362-DHD13022.html)). Ours is 0.72 m wide, 16 cm more, because the coolers it replaces were.
- Parking meter: a window with a pointer, a scale and a flag, a housing on a post ([a patent of the fifties](https://patents.google.com/patent/US2660283)). No sheet with sizes was found: 1.47 m and the shape of the head are from general knowledge. So are the pram, the monitor, the garage lamp, the anvil, the tent, the kettle, the bags and the bus stop.
- The last round. Generator: 28.4 by 27.2 by 28 inches ([one maker](https://www.briggsandstratton.com/en-us/products/5000-watt-portable-generator)), 33.5 by 26.5 by 27.5 ([another](https://www.abt.com/Generac-GP-Series-5000-Watts-Portable-Generator-5622/p/44908.html)). Lattice mast: legs of 1 1/4 inches, 12.5 inches wide, struts of 5/16 inch, bays of about 15.75 inches ([sheet](https://3starinc.com/rohn_25g_towers.html)). Field radio: 273 by 100 by 273 mm ([sheet](https://www.rigreference.com/rigs/5079-anprc-77)). Wrecking bar: 36 inches of 3/4 inch hexagon ([one](https://www.staples.com/Ames-True-Temper-Painted-Medium-Carbon-Steel-Wrecking-Bar-Hexagon-Shape-3-4-in-Dia-36-in-L/product_853581)).
- Parcel lockers: compartments 12 inches wide, 15 deep, 15 to 20.5 high ([sheet](https://www.florencemailboxes.com/node/2366)). Entry phone: 86 by 187 by 47 mm ([sheet](https://manualmachine.com/alpha/ht40w/6880320-specsheet/)). Hand winch: a crank of 10 inches, a drum 2 to 2 1/2 inches wide ([sheet](https://www.etrailer.com/Trailer-Winch/CURT/C85ZJ.html)). Pin rail: a pipe of 3 1/2 inches with a hole every 12, pins of 17 or 21 inches ([sheet](https://www.wengercorp.com/Lit/JR%20Clancy_Wenger/JR%20Clancy_Pin%20Rail%20and%20Accessories_TS.pdf)); ours are closer together, so that the coil can be reached.
- Kegs, quick-release hook, field gate, drum, lighting desk, hamper and the rest of that round: no drawing with sizes was looked up. They have the sizes the missions gave the makeshifts, or general knowledge.
