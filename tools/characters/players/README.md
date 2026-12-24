# The four players

Ids are `raghav`, `aadin`, `dhruv` and `mohit`. One command builds a person, from photo to game file:

```sh
tools/characters/players/build.sh aadin     # one person
tools/characters/players/build.sh           # all four, side by side, dressed and just out of bed
tools/characters/players/build.sh aadin_home  # the same person just out of bed
tools/characters/players/build.sh shared    # motion clips and textures they share
```

## Adding a photo

1. Put one or more photos in `refs/faces/<id>/`. JPG, PNG, WebP and HEIC work. A sharp frontal photo at eye level is enough; a three-quarter view and a profile make the nose, jaw and forehead right instead of guessed. Leave sunglasses off.
2. Run `tools/characters/players/build.sh <id>`.

`fit.py` finds the face with the landmark finder built into macOS, so nothing leaves the machine. It moves the sliders of the CC0 base head until a drawing of it has the same landmarks as the photo, then takes the skin tone from the cheeks. The numbers go to `refs/faces/<id>/fit.json`, next to the photo. That folder is never tracked. No pixel of a photo is used in the game. Delete `fit.json` to go back to the neutral head.

Glasses, hats, hair and brows are chosen per person in `people.py`.

## Files

| File | Does |
|---|---|
| `base.py` | CC0 base body and head, its sliders, joints and skin weights |
| `fit.py`, `landmarks.swift` | Face from photos |
| `head.py` | Skin, eyes, hair, hats, glasses, hands. Teeth: the upper row is set from this person's own lip, the lower row and the tongue ride on the jaw |
| `skin.py` | The two skin sheets: colour, and relief with gloss and beard roots. Every pixel knows its place on the body. The front of the face has three times the share it had |
| `cloth.py` | Simulated garments, clean cuts, seams, pockets, zips, straps. `neck_hole` cuts an opening that follows the shoulders up to the neck; collars grow out of that very edge (`neck_ring`); `over` lays one layer on the ones below |
| `creases.py` | Folds where cloth makes them, from the place on the body alone, so stitches and pockets move along. Bent arms and knees and a raised gun bring in their own. Strength per person: `k.folds` in `people.py` |
| `posed.py` | Simulates each garment again with arms or knees bent, for folds that follow the pose |
| `people.py` | What each of the four wears, and the gear |
| `crumple.py`, `textures.py` | Folds from a simulated sheet, weaves, plaid, lettering, skin, hair |
| `clips.py` | Motion clips |
| `pack.mjs` | Four levels of detail, baked occlusion, one compressed file per person. What lies round the neck is thinned out by itself, because it frames the face |
| `measure.mjs` | Foot slip, jumps between poses and cost, without a browser |
| `stunts.mjs`, `stunts.ts` | Hanging, climbing, leaping, being swept away, held, hooked and dragged, through the real movement code and animator, drawn with the real body **on the CPU**: no browser, no picture queue. `--check` is part of `npm test`. `--still raghav --pose aim --view 0.45,0.12,1.9` draws the clothes at full detail |
| `film.mjs` | Plays scripted moves in the real game and records silent clips |
| `whole.mjs`, `whole.ts` | Fails when a player is not whole: a part missing at any level of detail, a triangle torn across the body in a pose of play, code and pack for different skeletons. Every joint of every finger is counted. `GAME_ROOT` checks a private copy of the code. Runs in 5 s, also from `npm test` |
| `publish.sh` | Copies finished files into the game, all together and only if `whole.mjs` passes. With a private copy of the game as second argument, its player code goes in at the same moment, after it compiles. Several people publish: what somebody else has changed is fetched, and what both have changed stops everything until it is merged. `publish.sh <pack> <copy> sync` only fetches; do that before you start. `build.sh` builds in `$PLAYERS_WORK/next` and ends with it |
| `faces.mjs`, `faces.ts` | Close-ups from half a metre by the light of one lamp. `--say "a line"` films them speaking, without sound |
| `tiers.mjs` | Pictures of all four on one tier: `low`, `medium`, `high` or `webgl` |
| `course.mjs`, `course.ts` | Films one player on a training course of stairs, a ramp and boxes, seen by the game's own chase camera (`--view play`) or from beside |

Cloth simulations are kept in `$PLAYERS_WORK/cloth` by their inputs, so a rebuild only simulates what changed.

## Skeleton

The army's 40 bones in their order (`tools/characters/army/SKELETON.md`), then `indexA`, `indexB`, `thumb2` and `twist` for each arm, `pack`, `hood`, `holster` and `tail` (strap ends). Pack, hood, holster, strap ends and jacket hem (`skirt*`) swing on springs. Any army clip plays on a player. `fingA` and `fingB` carry three fingers here, because the trigger finger moves alone.

## In the game

`src/client/characters/players/` draws everyone in the snapshot. This machine's own player comes from `ctx.local`.

- `animator.ts` picks and blends clips, locks the toes that carry weight, bends the spine to the aim, places the gun, then solves both arms onto it. Any change of clip is faded from the pose that was on screen.
- A change of clip keeps the speed every joint had and lets it die away, so nothing jerks. Feet in the air when he stops finish their step the same way.
- On stairs the simulation climbs in jumps. The feet keep their height in the world, the hips follow smoothly, a foot in the air lifts before the next step and lands with the whole shoe on the tread. On a slope the sole tips with the ground.
- A leg that cannot reach its foothold lets go of it instead of dragging the shoe. In a bend he leans a bit more than half of what physics asks for, less while aiming.
- Each `<id>.json` carries `bones` and `bytes`. The loader refuses files that do not fit the code or each other, and says so in the console.
- Morphs on faces: five whole moods (blink, effort, pain, shout, relief) and ten single muscles, in the order of `FACE` in `data.ts` and `EXPR` in `base.py`. On clothes: bent arms, left knee, right knee, aiming. `animator.ts` sets both.
- `speech.ts` moves lips and brows to a written line. Any `line` event whose speaker is one of the four starts it, or `bodies.get(id)?.say(text, seconds)`.
- `wardrobe.wear('home')` in `api.ts` puts all four in what they slept in, `'street'` dresses them again. It waits until the camera does not see the person; `wear(look, true)` does it at once, for a cut. Only mission 1 may start undressed; every other mission dresses them.
- Teeth and tongue share the eye's material but have no texture coordinates. Anything computed from `dFdx(uv())` is not a number there, and `mix` passes that on even at weight 0, so the shader uses `select`.
- `light.ts` is how skin, hair and cloth answer a lamp or the sun: light wanders below the skin, red furthest; strands shine across their length; jersey glows at its edge.
- Standing still and safe, they shift their weight, look at a friend within 4 m, nod back, check a magazine, or stamp their feet when it is cold.
- `snapshot.weaponsLowered` slings long guns, holsters small ones and lets the arms hang.
- In a vehicle a passenger who aims leans out of the window. `weaponMount:<id>.userData.armed` tells combat to draw the gun.
- `stunts.ts` has the poses for whatever holds a player up when his feet don't: `p.stunt`, `p.hooked`, `p.draggedBy`. No clips. Hands and feet hold real places on the wall, and his height is what his arms leave him. Every pose sets `hands[S]` with `on`, how much that hand belongs to it; the right one leaves for the pistol.
- Whoever holds a friend's wrist and the friend himself work out the same meeting point, `meet()`, from the edge. While he is pulled up both follow the same clock.
- `held.ts` draws the bottle, brick or phone in the free hand, or at the belt while the gun needs both. The arm is cocked while `p.arming` and throws when that ends.
- In a low car `Shown.seat.room` makes him slide forward and lean back until his head fits.
- Dirt on clothes comes from sliding, crawling and being dragged, and goes in water and rain (`soil` in `index.ts`).
- `holds.ts` says where each weapon sits when aimed, ready, at rest and while running.
- The gun follows `weaponMount:<playerId>`. Hands follow the recoil and reload movement that the combat module gives `weapon:<playerId>`, one frame behind.
- Gear appears by mission number: holster from 1, pack from 2, chest rig from 5, bandolier and radio from 9. `?gear=0` to `?gear=4` overrides it.

## Sources

| Asset | From | Licence |
|---|---|---|
| Base mesh, shape targets, skin weights | MakeHuman / MPFB | CC0 |
| Skin, hair, brow and lash cards, eye shape | MakeHuman system assets | CC0 |
| Denim, canvas, jersey, nylon, fleece, corduroy, leather and poplin scans | Poly Haven: `denmin_fabric_02`, `denim_fabric_03`, `terlenka`, `jogging_melange`, `bi_stretch`, `polar_fleece`, `ribbed_corduroy`, `brown_leather`, `stretch_poplin` | CC0 |
| Walks, runs, roll, falls | Carnegie Mellon University motion capture database, mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217 | Free to use, also in products; the captures themselves may not be resold |
| Clothes, gear, hair strands, folds, lettering, keyed clips | Made here | Project |

The scripts expect the MPFB data in `MPFB_DATA`, the MakeHuman assets in `MH_ASSETS`, the cloth scans in `CLOTH_SCANS`, the CMU `.bvh` files in `CMU_BVH` and the army's `ARMY_CACHE`.
