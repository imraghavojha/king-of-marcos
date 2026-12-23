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
- **wear** is 1 on edges that get polished or chipped. On `skin` it is where a beard grows.
- **Material**, in the order of the detail layers: skin, mail, steel, iron, linen, wool, quilt, leather, wood, hair, rope, paint, sign, brass, fur, straw, eye, teeth, glass, bone.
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
| `way` | the side a hit came from, or the way a dying man falls |
| `hit` | the moment 0 to 1 when the blow lands or the shot leaves |

## Making it

```
export ARMY_CACHE=<scratch folder>
python human.py <MPFB data> <MakeHuman assets> $ARMY_CACHE      # body, joints, weights
python heads.py <MPFB data> <MakeHuman assets> $ARMY_CACHE      # 26 heads with expressions
tools/heavy.sh blender -b --factory-startup --python run.py -- wear|gear|heads [part names]
python motion.py <CMU .bvh folder> <output>                     # clips
python textures.py <ambientCG folder> <MakeHuman assets> <output>
node pack.mjs $ARMY_CACHE <output>                              # only repacks parts that changed
```

Python packages are in `requirements.txt`. Run everything heavy through `tools/heavy.sh`.
