# The people

Everybody who is neither a player nor a soldier. Made with the players' tools ([../players](../players/README.md)), but each with a body of their own. All faces come from sliders. No photo of anybody was used, here or in the sheets.

```sh
tools/characters/people/build.sh                 # everybody in cast.py: build, pack, publish
tools/characters/people/build.sh robe nurse      # only these two
tools/characters/people/build.sh sheets          # skins, relief, hair
tools/characters/people/build.sh clips           # how they move
node tools/characters/people/look.mjs --ids robe,nurse --views row,back,0,1,player --out mine    # pictures in the real game, in refs/shots/people
```

One person takes about a minute to build and ten seconds to pack, when `tools/heavy.sh` has room. Everything between is in `$PEOPLE_WORK` (`/tmp/people`), logs in `log/`. Cloth simulations are kept in `cloth/` by their inputs.

| File | Does |
|---|---|
| `cast.py` | **Who there is.** Body, face, skin, hair, size, then what they wear. A new person is one function here |
| `wear.py` | Garments and hair the players do not have: gown, long coat, parka collar, scrubs, cardigan, dress, blanket, apron, reflective vest, headscarf, hat, long hair, beards |
| `shape.py` | Puts a body of any sex, age and weight on the players' joints, so every garment and clip fits. Height, shoulders, head, hands and feet are bone scales (`size`) |
| `build.py`, `one.sh` | One person in one Blender |
| `textures.py` | Ten skins (young, middle-aged, old; light and dark), three reliefs, one hair sheet |
| `brows.mjs` | Paints everybody's eyebrows into the skin sheets, from the hairs themselves. Single hairs vanish at four metres, and what is left is a white mask. Shading corners instead ran up the forehead |
| `faces.mjs` | Faces from the front, near and with the pixels of 4.5 m, two folders side by side. No graphics chip, three seconds |
| `eyes.mjs` | How much iris, white and lid each level shows, in numbers |
| `clips.py` | 75 clips: captured walks, runs and limps, keyed standing, sitting, helping, and close scenes (suitcase, car, script) |
| `panic.py` | The fright: duck, freeze, stumble, being pulled up, back to a shutter, and seven ways to run for one's life. Faster than anybody was captured: less time on the ground and longer flight, not quicker legs. `STYLE_BVH` is where the takes of 100STYLE lie |
| `water_check.py` | Measures `swim`, `afloat`, `vest` and `parcel`: mouth over the water, body on the ground, parcel between arm and ribs |
| `changed.mjs` | Which clips differ between two motion files, and whether only those do that should |
| `clips.py grips`, `grips.json` | How fingers close on four things: phone, handle, cloth, another hand. Solved once, minutes long; run it only when a thing changes size |
| `pack.mjs` | Drops what clothes hide, four levels (about 30,000 / 10,000 / 2,300 / 550 triangles), baked occlusion, 0.8 MB each. Refuses to stay silent when a body part is lost |
| `holes.mjs` | Rays from 20 sides against the built body: how much of the packed one lies too deep, per level. The outline does not count. Exit code 1 for holes, and `publish.sh` asks it first |
| `peek.mjs` | The built and the packed body side by side as a picture, holes in red. No graphics chip, two seconds |
| `way.ts` | Replays a lab recording: where the player walked, whether a spot is free, and a floor plan in half metres. For people beside the way |
| `publish.sh` | Into `assets/built/characters/people`, `people.json` last |
| `repack.sh` | Packs and publishes everybody again after a change in `pack.mjs` |
| `look.mjs`, `look.ts` | Pictures in the test yard |
| `poses.mjs` | Every clip on one sheet, without the graphics chip |
| `inside.mjs` | Asks a **real mission** who is loaded and drawn, and visits people: `--watch mate,neighbour` |
| `seen.ts` | Which people a lab film must show, from its recording. An empty film is found at once |
| `cost.mjs` | Time per frame with 0, 30 and 60 people |
| `probe.ts` | Shows one quantity of the material, or the buffers, when something is black |

Needs what the players' build needs (MPFB data, MakeHuman assets, CMU captures, the army's cache; see its README) and `refs/work/players/built/pores.webp`. Sources and licences are the players' too: MakeHuman CC0, Poly Haven CC0, CMU motion capture. Limping, barefoot, hurried and flailing runs also use 100STYLE (CC BY 4.0, CREDITS.md).

In the game: [src/client/stage/people.ts](../../../src/client/stage/people.ts) and `folk/`. `body.ts` poses, `mind.ts` decides, `roles.ts` says who may play which role, `troupe.ts` draws, `material.ts` is the one material. Poses and roles for mission authors: src/client/stage/README.md, "People".

## Format

`<id>.json` says where each array begins in `<id>.bin.gz`. Per vertex: position int16 x4 (metres = v / 32767 * `range`, y + 0.9), normal int8 x4, uv half x2, bones u8 x4, weights u8 x4, tint u8 x4 (sRGB, then occlusion), extra u8 x4 (layer, wear, fold, skin sheet). `body` and `hair` are the four levels as [byte, count]. The first `moving` vertices have six expressions, int16 x4, metres = v / 32767 * `morphRange`.

## Learned the hard way

- The test yard is not the game. People were fine there and missing in every film, because the lab stops time before a film and a division by a time step of 0 spread from the player to everybody. `tests/stage/people-in-mission.test.ts` plays the real mission 1, with a pause and a jump.
- A normal that a vertex shader adds up in a variable comes out as nothing: three.js works it out in a pass of its own. Keep it one expression (`folk/material.ts`).
- Garments are cut one by one and do not know of each other. Call `tuck()` for whatever lies under a coat, or it comes through.
- A coat that looks torn may only be thinned too far. meshoptimizer keeps every edge where two normals or weaves meet, so a coat stopped at 9,000 triangles and was crushed trying to get lower. `Permissive` lets those edges go. Look with `peek.mjs` before you blame the cloth.
- Who plays whom must never depend on the order of loading, or two players see different people.

## Still weak

White beards are strands with gaps. Cloth does not fold further when an arm bends, as the players' does.
