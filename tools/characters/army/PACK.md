# Army pack

What the modelling tools hand to the game. Everything lands in `assets/built/characters/army/`. Fields and orders here only ever grow at the end.

| File | Contents |
|---|---|
| `army.json` | Part list, detail levels, head fitting |
| `army.bin.gz` | Vertices, expressions, triangles |
| `motion.json`, `motion.bin` | Clips, skeletons |
| `detail.webp`, `detail_a.webp` | 20 tiling surfaces, 512 px each, stacked top to bottom |
| `skin.webp`, `skin_a.webp` | 8 skins, 1024 x 1408 each, stacked |
| `hair.webp` | Hair cards, 2048 px |
| `charges.webp` | 16 heraldic devices, 256 px distance fields, stacked |
| `hide.webp`, `hide_a.webp` | Horse and dog coats, 2048 px, see Animals |

Model space is described in `SKELETON.md`: metres, y up, facing -z, soles at y 0.

## army.bin.gz

Gzip. After unpacking, three little-endian arrays follow each other:

1. `vertexWords` x uint32, 6 words per vertex
2. `morphWords` x uint32, 6 words per vertex that has expressions
3. `indexCount` x uint16, padded to 4 bytes

### Vertex

| Word | Bits |
|---|---|
| 0 | x and y, unorm16 each. metres = (v / 65535 * 2 - 1) * `range` |
| 1 | z unorm16, then the normal as octahedral x and y, 8 bits each |
| 2 | u and v, half floats |
| 3 | four bone numbers, 8 bits each, strongest first |
| 4 | four weights, 8 bits each, sum 255 |
| 5 | occlusion 0-7, wear 8-15, material 16-20, colour slot 21-25, heraldry 26-28 |

- **u, v** are metres on most materials, so detail tiles at a real size. On `skin` they point into the skin atlas, on `hair` into the hair atlas (both 0 to 1, v down). On `eye` they are the direction from the eyeball's centre: length 0 is the pupil, about 0.47 the edge of the iris.
- **wear** is 1 on edges that get polished or chipped. On `skin` it is where a beard grows. On linen and wool below 0.95 m `pack.mjs` overwrites it: 1 on the open hem, 0 from 5 cm up. The game tears the hem there, differently on every man.
- **Material**, in the order of the detail layers: skin, mail, steel, iron, linen, wool, quilt, leather, wood, hair, rope, paint, sign, brass, fur, straw, eye, teeth, glass, bone, hide. Eyes and teeth need no detail, so their layers hold something everybody shares: `eye` is thrown mud (normal, drops in blue, lumps in alpha), `teeth` is hanging cloth (normal, shade in the folds in blue, height in alpha). `hide` has no detail layer: it uses `hide.webp`, and the `fur` layer suits it up close.
- **Colour slot**: white, field, cloth, under, leather, metal, skin, hair, wood, gold, dark, coat, signRed, signYellow, signWhite, rope, green, blood. `field`, `cloth`, `under`, `leather`, `hair` and `coat` come from `lookOf()`.
- **Heraldry**: 0 none, 1 chest (project from the bind position), 2 shield, 3 banner, 4 horse. For 2 to 4, u and v are metres from the middle of the device.

### Expressions

Six words per vertex, one per expression: blink, fear, effort, pain, shout, talk. Each is x, y, z in 10 bits: metres = (v - 511.5) / 511.5 * 0.04. A part's expression vertices start at `morphBase` (in vertices), in the same order as its vertices. -1 means none.

## army.json

`parts[]` has `name`, `vertexBase`, `vertexCount`, `morphBase`, `min`, `max` and `lods`: four `[first index, index count]` pairs. Indices are local to the part, below 16,384. An empty level means the part is not worth drawing at that distance.

`headFit[head]` moves hair and beards from the average head onto this one: scale and offset for x, y, z of the skull, then of the jaw.

### Part names

Names follow `src/shared/look.ts`, so a kit is a list of lookups:

| Prefix | From |
|---|---|
| `head_00` to `head_25` | `look.head`. 16 onwards are the commanders, in the order of `BOSSES` |
| `hair_`, `beard_` | `look.hairstyle`, `look.beard`. Flat cards with cut-out edges |
| `helmet_`, `crest_` | `look.helmet`, `look.crest`. `helmet_coif` doubles as the aventail |
| `body_`, `arms_`, `hands_`, `legs_`, `feet_` | the five layers. A hoodie uses `arms_hoodie` |
| `over_`, `cloak`, `pads` | `look.over`, `look.cloak`, `look.pads` |
| `shield_`, `held_`, `pack_` | `look.shield`, `look.held`, `look.pack` |
| `belt_sword`, `belt_knife`, `belt_pouch`, `belt_pouches`, `belt_lamp` | side arm, pouches, lamp |
| `pack_<commander>` | everything only one commander wears, from `look.pack` like any other pack |
| `horse_`, `dog_` | see Animals |
| `bird_flying` | the falcon in the air. Body on `chest`, wings on the upper arm and forearm bones: flap by rolling those |
| `arrow` | one arrow, head at the origin, pointing along -z |

A part that is missing from the pack is simply not modelled yet. Skip it.

## motion.bin

Frames of 256 bytes: 30 rotations as four snorm16 (x, y, z, w), then the root offset as three float32 and one spare. Rotations are local to the parent bone, in the order of `bones` in `motion.json`. The root offset is added to the rest position of bone 0.

`clips[]`:

| Field | Meaning |
|---|---|
| `start`, `count` | frames in `motion.bin` |
| `loop` | the frame after the last is the first. Otherwise play once, and stay on the last frame if `hold` |
| `seconds` | natural length |
| `stride` | metres covered per cycle. Drive the phase by distance walked and feet do not slide |
| `anim` | the entry in `ANIMS` it belongs to |
| `layer` | `body` leaves the arms to an `arms` clip, `arms` is only that, `full` drives everything |
| `cls` | which kit it suits: shield, onehand, pole, spear, aim, bow, great, standard, staff, falcon, drum, lamp, porter, net, censer, horn, free |
| `mood` | `carry` or `ready` for arms; `march`, `limp`, `sneak`, `afraid`, `tired` for gaits |
| `unit` | belongs to one unit in `UNITS`. Prefer it over the general clip with the same `anim`. `stance` then names the arm pose it starts from |
| `skeleton` | 0 or missing is a soldier, 1 horse, 2 dog: an index into `skeletons` |
| `way` | the side a hit came from, or the way a dying man falls |
| `hit` | the moment 0 to 1 when the blow lands or the shot leaves |

### Specialists

A signature clip carries `unit`, the unit it was made for, and `stance`, the arm pose it starts from. Its `cls` is the stance where only that unit uses it (net, falcon, censer, lamp, porter), so the usual lookup finds it. Where a stance is shared, `cls` is the unit's own name and the lookup has to ask for it.

| Unit | Clip | `anim` | Found by stance | Use |
|---|---|---|---|---|
| netter | `net_throw` | throw | yes | three turns overhead, then the throw |
| falconer | `falcon_loose` | throw | yes | casts the bird off at `hit` |
| censer | `censer_swing` | operate | yes | loop |
| lantern | `lamp_flash` | shoot | yes | mirror lamp up in both hands |
| porter | `porter_bash`, `porter_hurl` | attackHigh, throw | yes | the door or cover leaves his hands at `hit` |
| hornblower | `horn_blow` | operate | yes | `cls` horn |
| hookman | `hook_pull` | thrust | no | reach, catch, haul back |
| siphoneer | `siphon_spray` | shoot | no | sweeps left and right from `hit` to 0.85 |
| duelist | `duel_guard`, `duel_salute`, `duel_lunge` | brace, cheer, thrust | no | |
| surgeon | `surgeon_treat`, `drag_body` | operate, carry | no | `drag_body` walks backwards: its stride is negative |
| looter | `loot_grab` | operate | no | hand closes at `hit` |

## Commanders

`lookOf('boss', seed)` gives the whole kit, including `pack`, so nothing extra is needed to draw one. Heads 16 to 25 have the six expressions like every other head. `bossLook(stage, boss, onFoot)` in `look.ts` makes the seed. The Champion and the captain of Saint Orsola ride; with `onFoot` it is the same person without the horse, and the Champion has lost his helm.

## Standing and carrying

`arms_<stance>_carry` and `_ready` are long loops, 14 to 42 seconds, that wander through every sensible grip for that kit. They need nothing new: start each man at his own point, as now, and no two hold the same thing the same way.

`stand_<stance>_<letter>` are whole-body scenes for men who are not fighting: weight on one leg, leaning on a pole, kneeling, squatting, tightening a strap, shading the eyes, a word with the next man. `layer` is `full`, `anim` is `idle`, `mood` is `rest`, `cls` is the stance. There are 9 for poles, 7 for sword and shield, 6 for spear and shield, 5 for one-handed weapons, 5 for crossbows and guns, 5 for empty hands, 4 for bows and 3 for greatswords. Frames are 10 a second, so blend between them as usual.

Every grip and swing is checked by `clash.py` against the wearer's body with a mail coat on.

## Runtime notes

The runtime plays the `stand_` clips for men at ease, raises arms only on alarm, no longer adds pleats of its own to skirts, and gives dark skin brown eyes. `stand_pole_c`, the pole across both shoulders, is left out for hooks and lances because they sweep through the neighbours.

## Shields

The clips now lay the whole forearm flat behind the shield, and the shield parts sit 8 cm in front of the arm, which clears a mail sleeve. Any extra offset in the runtime can go: with it the shield floats.

## Animals

Horse is skeleton 1 and dog is skeleton 2 in `motion.json`. Both use 40 bones and the same stored-bone order as soldiers (0 to 27, 30, 31); only the meanings differ. Every rest rotation is identity, and `rest` gives joint positions in model space, facing -z. Bones without a row below never move on their own.

| Part | Use |
|---|---|
| `horse_body` | always |
| `horse_mane` | mane and tail |
| `horse_tail` | tail only. Use it instead of `horse_mane` under any barding, or hair pokes through the neck cover |
| `horse_tack` | saddle, bridle, reins, stirrups |
| `horse_barding_cloth`, `horse_barding_mail` | full cover. Heraldry mode 4 on the cloth |
| `horse_barding_plate` | worn straight on the horse, without the cloth |
| `dog_body`, `dog_collar`, `dog_coat` | |

**Coat colour.** `hide.webp` stores brightness and hue relative to the coat, so any colour can be put on it: `colour = coat * pow(rgb, 2.2) * 4`, with `coat` linear from `look.mount.coat` or `look.dog.coat`. White socks and the blaze come out by themselves. `hide_a.webp` is coverage and only matters for mane and tail: cut at 0.4. u and v run 0 to 1 over the whole image, v down.

**Riding.** Bone 30 of the horse is the seat. Put a rider's origin (the point between his soles) at `seat + (0, -0.86, 0)` in the horse's frame, that is (0, 0.74, -0.04) at rest, and keep adding the seat's motion. `ride` and `ride_charge` bring the feet to the stirrups. Run them at the same phase as the horse's gait. Hips of a seated man are at y 0.948 in his own model space.

**Gaits.** `horse_walk`, `horse_trot`, `horse_gallop`, `horse_gallop_b`, `dog_walk` and `dog_run` have `stride`, like the soldiers' gaits. Change over near 2.4 m/s and 5.5 m/s for horses, 1.8 m/s for dogs. Others: `horse_idle`, `horse_rear`, `horse_death`, `horse_death_b`, `dog_idle`, `dog_growl`, `dog_leap`, `dog_death`. `dog_leap` covers 1.5 m by itself.

### Horse joints

| Bone | Name | Rest position |
|---|---|---|
| 0 | `croup` | 0.000, 1.330, 0.520 |
| 1 | `loin` | 0.000, 1.360, 0.200 |
| 2 | `withers` | 0.000, 1.360, -0.320 |
| 3 | `neckLow` | 0.000, 1.340, -0.740 |
| 4 | `neckHigh` | 0.000, 1.600, -1.050 |
| 5 | `head` | 0.000, 1.800, -1.320 |
| 6 | `jaw` | 0.000, 1.660, -1.330 |
| 7 | `shoulderL` | -0.200, 1.160, -0.520 |
| 8 | `forearmL` | -0.250, 0.900, -0.370 |
| 9 | `foreCannonL` | -0.277, 0.500, -0.410 |
| 10 | `foreHoofL` | -0.277, 0.200, -0.365 |
| 11 | `tail1` | 0.000, 1.470, 0.840 |
| 12 | `tail2` | 0.000, 1.120, 0.980 |
| 13 | `tail3` | 0.000, 0.720, 0.950 |
| 14 | `shoulderR` | 0.200, 1.160, -0.520 |
| 15 | `forearmR` | 0.250, 0.900, -0.370 |
| 16 | `foreCannonR` | 0.277, 0.500, -0.410 |
| 17 | `foreHoofR` | 0.277, 0.200, -0.365 |
| 18 | `earL` | -0.070, 1.860, -1.330 |
| 19 | `earR` | 0.070, 1.860, -1.330 |
| 20 | `thighL` | -0.170, 1.200, 0.480 |
| 21 | `gaskinL` | -0.215, 0.930, 0.360 |
| 22 | `hindCannonL` | -0.200, 0.600, 0.655 |
| 23 | `hindHoofL` | -0.195, 0.210, 0.520 |
| 24 | `thighR` | 0.170, 1.200, 0.480 |
| 25 | `gaskinR` | 0.215, 0.930, 0.360 |
| 26 | `hindCannonR` | 0.200, 0.600, 0.655 |
| 27 | `hindHoofR` | 0.195, 0.210, 0.520 |
| 28 | `eyeL` | -0.090, 1.700, -1.450 |
| 29 | `eyeR` | 0.090, 1.700, -1.450 |
| 30 | `saddle` | 0.000, 1.600, -0.040 |
| 31 | `bit` | 0.000, 1.520, -1.580 |

### Dog joints

| Bone | Name | Rest position |
|---|---|---|
| 0 | `croup` | 0.000, 0.620, 0.300 |
| 1 | `loin` | 0.000, 0.630, 0.120 |
| 2 | `withers` | 0.000, 0.620, -0.170 |
| 3 | `neckLow` | 0.000, 0.660, -0.300 |
| 4 | `neckHigh` | 0.000, 0.770, -0.380 |
| 5 | `head` | 0.000, 0.860, -0.430 |
| 6 | `jaw` | 0.000, 0.830, -0.470 |
| 7 | `shoulderL` | -0.080, 0.550, -0.270 |
| 8 | `forearmL` | -0.090, 0.410, -0.190 |
| 9 | `foreCannonL` | -0.090, 0.170, -0.210 |
| 10 | `foreHoofL` | -0.090, 0.060, -0.220 |
| 11 | `tail1` | 0.000, 0.620, 0.420 |
| 12 | `tail2` | 0.000, 0.500, 0.520 |
| 13 | `tail3` | 0.000, 0.360, 0.570 |
| 14 | `shoulderR` | 0.080, 0.550, -0.270 |
| 15 | `forearmR` | 0.090, 0.410, -0.190 |
| 16 | `foreCannonR` | 0.090, 0.170, -0.210 |
| 17 | `foreHoofR` | 0.090, 0.060, -0.220 |
| 18 | `earL` | -0.050, 0.930, -0.420 |
| 19 | `earR` | 0.050, 0.930, -0.420 |
| 20 | `thighL` | -0.080, 0.560, 0.300 |
| 21 | `gaskinL` | -0.090, 0.380, 0.220 |
| 22 | `hindCannonL` | -0.090, 0.200, 0.380 |
| 23 | `hindHoofL` | -0.090, 0.060, 0.350 |
| 24 | `thighR` | 0.080, 0.560, 0.300 |
| 25 | `gaskinR` | 0.090, 0.380, 0.220 |
| 26 | `hindCannonR` | 0.090, 0.200, 0.380 |
| 27 | `hindHoofR` | 0.090, 0.060, 0.350 |

## Siege engines

`siege/siege_<name>.glb`: metres, front towards -z, on the ground, occlusion in the vertex colours. Each has one clip and named nodes to pose by hand instead. Names and proportions follow `src/client/vehicles/siege-specs.ts`, whose own breakable models are what the game draws today; the cart ram and the ladder exist only here.

| File | Clip | Moving nodes |
|---|---|---|
| `siege_trebuchet` | `fire`, 3.2 s, stone leaves at 0.27 | arm, weight, sling, stone, winch |
| `siege_ballista` | `fire`, 1.6 s, bolt leaves at 0.05 | head (aim), armL, armR, stringL, stringR, slider, bolt |
| `siege_ram` | `swing`, 2.4 s, strikes at 0.62 | log, four wheels |
| `siege_tower` | `drop`, 1.8 s | bridge, four wheels |
| `siege_mantlet` | none | two wheels |
| `siege_cartRam` | none | pole, eight castors. Two shopping carts under a street-light pole |
| `siege_ladder` | none | |

## Making it

```
export ARMY_CACHE=<scratch folder>
python human.py <MPFB data> <MakeHuman assets> $ARMY_CACHE      # body, joints, weights
python heads.py <MPFB data> <MakeHuman assets> $ARMY_CACHE      # 26 heads with expressions
tools/heavy.sh blender -b --factory-startup --python run.py -- wear|gear|heads|beasts|boss|siege [part names]
python motion.py <CMU .bvh folder> <output>                     # clips
python extend.py watching <pack> <output>                       # adds or replaces the clips of one module, needs neither captures nor cache
python clash.py <clips.pkl>                                     # weapons through bodies, in centimetres
python textures.py <ambientCG folder> <MakeHuman assets> <output>   # ONLY=detail for the tiling surfaces alone, 8 s
./publish.sh                                                    # packs what changed and swaps it in
```

Python packages are in `requirements.txt`. Run everything heavy through `tools/heavy.sh`.
