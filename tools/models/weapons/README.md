# Weapon models

Each weapon is a Python script that describes the gun once. It is built twice, dense and light, and the dense one is baked on to the light one. Everything runs from the command line.

```sh
tools/models/weapons/make.sh pistol pumpShotgun      # shape, bake, finish, pack. --fast bakes at half size for drafts
tools/models/weapons/view.sh out.png '{"lights":["sun","overcast","night"],"shots":[{"id":"pistol","az":-90}]}'   # studio sheet
tools/models/weapons/game.sh folder '[{"name":"a","id":"pistol","az":60,"hour":10,"weather":"overcast"}]'         # in the real renderer
node tools/bench/shot.mjs --query 'only=combat&range=inspect&pause&light=day' --size 1440x540 --eval tools/models/weapons/motion.js --out motion.png
```

| File | Does |
| --- | --- |
| `kit.py` | Solids, screws, rails, scopes, shells and cartridges. Metres, x right, y downrange, z up, origin at the right palm |
| `pistol.py` ... `thrown.py` | The weapons: shape, sockets, moving parts. `rounds.py` has loose cartridges, shells and fired cases, one part each |
| `bake.py` | Blender: builds both meshes, unwraps, bakes normals, edges, hollows, occlusion and position |
| `looks.py`, `finish.py` | Materials, wear, checkering, lettering, fingerprints. Worked out in object space, so nothing breaks at texture seams |
| `ktx.py`, `pack.mjs` | UASTC KTX2 textures, distance levels, meshopt, one glb per tier in `assets/built/weapons/<tier>/` |
| `motion.js` | Fires and reloads each gun on the combat range and fails if a part or socket stays still |
| `armory.ts` | Loader for the two review tools. The game's own loader is `src/client/combat/models.ts` |
| `build.py`, `atlas.py` | The first set. The game falls back to it for a weapon that is not in `DETAILED` in `models.ts`, or fails to load late |

Temporary files are in `/tmp/kom-weapons`. Python packages go into an ignored `.venv`.

## Files

A glb has one node per moving part, named as the combat module expects (`body`, `slide`, `magazinePart`, `pump`, `bolt`, `shell`, ...). Each holds its distance levels `<part>_0` to `<part>_2`. Low leaves out level 0. `carried` is the whole gun as one small mesh, for guns on the ground or in other hands. Extras give each part's `axis`, `hinge`, `travel` (metres) and `angle` (degrees). Do not name an extra `pivot`: three.js acts on it and moves the part.

To add a weapon, write its script, list it in `FILES` in `bake.py`, give it a look, run `make.sh`, and add its id to `DETAILED` in `models.ts`. `projectiles.ts` reads the geometry of `body` directly for the propane tank and dynamite, so those two are listed in `INSTANCED` and get a plain mesh.

Three files are worn variants with the same parts and sockets as the original: `leverActionTaped`, `revolverOld`, `huntingRifleSling`. Nothing loads them yet. A weapon id in the game would have to name them.

The rig moves a part by position or rotation. Where the real part turns about a pin or lifts before it slides (rifle bolt, lever, hinged barrels), `DRIVES` in `models.ts` turns the rig's number into that path.

## Credits

| Asset | Source | Licence |
| --- | --- | --- |
| Shapes, wear, checkering, lettering | Original work, scripts in this folder | Project-owned |
| Walnut Veneer 02 scan, tinted, on the stocks | Poly Haven, polyhaven.com | CC0 |
| Basis Universal transcoder, shipped with three.js | Binomial LLC | Apache-2.0 |

Reference photos stay in `refs/` and are not in any shipped file.
