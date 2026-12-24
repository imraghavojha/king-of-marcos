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
| `clips.py` | 55 clips: captured walks, runs and limps, keyed standing, sitting, helping, and in the water |
| `water_check.py` | Measures `swim`, `afloat`, `vest` and `parcel`: mouth over the water, body on the ground, parcel between arm and ribs |
| `pack.mjs` | Drops what clothes hide, four levels (about 21,000 / 11,000 / 2,100 / 500 triangles), baked occlusion, 0.7 MB each |
| `publish.sh` | Into `assets/built/characters/people`, `people.json` last |
| `look.mjs`, `look.ts` | Pictures |

Needs what the players' build needs (MPFB data, MakeHuman assets, CMU captures, the army's cache; see its README) and `refs/work/players/built/pores.webp`. Sources and licences are the players' too: MakeHuman CC0, Poly Haven CC0, CMU motion capture.

In the game: [src/client/stage/people.ts](../../../src/client/stage/people.ts) and `folk/`. `body.ts` poses, `mind.ts` decides, `roles.ts` says who may play which role, `troupe.ts` draws, `material.ts` is the one material. Poses and roles for mission authors: src/client/stage/README.md, "People".

## Format

`<id>.json` says where each array begins in `<id>.bin.gz`. Per vertex: position int16 x4 (metres = v / 32767 * `range`, y + 0.9), normal int8 x4, uv half x2, bones u8 x4, weights u8 x4, tint u8 x4 (sRGB, then occlusion), extra u8 x4 (layer, wear, fold, skin sheet). `body` and `hair` are the four levels as [byte, count]. The first `moving` vertices have six expressions, int16 x4, metres = v / 32767 * `morphRange`.
