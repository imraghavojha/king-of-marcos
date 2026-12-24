# A copy for somebody who comes for the first time

Commit 5a86579a, 24 December 2026. New clone in an empty folder, `KOM_INPUTS` pointing to an empty folder, plain `tools/cloud/setup.sh --no-check`. Nothing taken from an older folder.

**No mission starts.** The menu opens, then every mission ends in "Something went wrong. Back". Setup ends with exit 0, `npm run build` passes without a warning, and `node tools/pack/build.mjs` makes a complete-looking release that fails in the same way.

`asked.mjs` as it was named 4 things. It now names 130, see the end.

## What is not there, by what a player sees

| What | Files | Who asks | What a player sees |
|---|---|---|---|
| Pictures of the walls, `assets/built/city/buildings/textures/` | 4 | `src/client/world/buildings/material.ts` | **No mission starts.** This is the first one that stops it. |
| Plants, `assets/built/vegetation/` | 12, and `roofs.bin` | `src/client/world/vegetation/index.ts` | **No mission starts.** Without `roofs.bin` alone: no leaves on roofs. |
| Weapons, `assets/built/weapons/<tier>/` | 57 (19 weapons, 3 tiers) | `src/client/combat/models.ts` | **No mission starts.** |
| Sound, `assets/built/audio/` | 3, and the music they list | `src/client/audio/bank.ts` | The whole game is silent. The pack `audio` has it all; plain setup does not fetch it. |
| Garments, `characters/players/wear*` | 7 | `src/client/characters/players/wear.ts` | In missions 5, 7 and 8 people keep their own clothes. This is what the title of 5a86579a promises. |
| Light in rooms, `assets/built/probes/north-*` | 38 of 50 | `src/client/stage/campus.ts` | Seven houses in the north (Agriculture, Colorado, Music, Pecos, Pedernales, Sabinal, Trinity) without light that comes back from the walls. |
| Lean renderer, `assets/built/lean/` | 4, and what they list | `src/client/lean/` | Nothing today: `READY` in `wanted.ts` is empty. With `?lean` no mission starts. |
| Picture of the menu, `assets/built/menu/title.{jpg,mp4}` | 2 | `src/client/ui/menu.ts` | A plain menu. The code expects that until it has been recorded. |
| Server image: `tools/city/heroes/arba-club/fixtures.json` | 1 | `src/sim/pool.ts` | **The server stops at once**, nobody can play together on it. Only with `server/Dockerfile`. |
| Server image: `assets/built/vehicles/parked.json` | 1 | `server/host-sim.ts` | The server knows none of the parked cars that everybody sees (42 to 321 a mission, 3 in mission 12). Only with `server/Dockerfile`. |

## There, but older than the program

The tests on the same commit found two kinds of files that every fresh copy gets out of date. `asked.mjs` cannot see this, it only asks whether a file is there.

- **The army's movements** (`characters/army/motion.json`): none of the 29 gestures of `src/client/stage/gestures.ts` is in it. The army has to be built and packed again.
- **The players' bodies** (`characters/players/*.bin.gz`): packed before `pack.mjs` was changed in b6dfec0d. `tools/characters/players/whole.mjs` finds triangles of more than one material in all eight.

## Why nobody noticed

- `tools/cloud/pack.sh` does not name `vegetation`, `weapons`, `lean`, `menu` and `city/buildings/textures`, so no pack has them, with or without `--models --audio`.
- The development server answers a missing file with the start page and 200, not 404. The error is then "Unexpected token '<'" or "Invalid typed array length", without the name of the file.
- `npm run build` never looks into `assets/built`, apart from the two menu pictures. `tools/pack/pack.ts` packs what is there and does not ask what is wanted.
- The laboratory and the tests need no pictures, so they pass.

## What would mend it (not done, these files are not mine)

1. `pack.sh`, the line that begins with `find data/geo`: add `assets/built/vegetation assets/built/weapons $city/buildings/textures assets/built/lean`, and `assets/built/menu` once it exists. `find` stops the script if a folder is not there. Then pack again; that also brings the garments, if they are built on the Mac.
2. `setup.sh`: `want=(core meshes arba audio)`, 173 MB more, or say in its head that the plain copy is silent.
3. `server/Dockerfile` and `server/Dockerfile.dockerignore`: also copy the two files in the table. With both in place all 17 missions start as in the full copy.
4. The 38 light files: the pack takes the whole folder `probes`, so they were not on the Mac either when it was packed. They have to be made.
5. Run `node tools/cloud/asked.mjs` on the Mac as well. What it names there exists nowhere.

## What was looked at

- **In the browser** (Chromium, WebGL, Low), every request compared with the disk: menu, mission 1, mission 1 with `?lean`, and mission 5 in parts: plants, weapons, sound, and people with vehicles and stage. Walls, plants and weapons each stop the start on their own; soldiers, people, vehicles and stage come up.
- **The finished release** on `server/main.ts`: "Missing asset city/buildings/textures/low/a.bc7", mission 1 does not start.
- **Service worker**: `sw.js` has no list of its own, it serves what `packs/manifest.json` names. All 617 page files and 77 packs in that list are there. It lists only what was found while packing, so it does not notice what is missing.
- **Patterns** (`import.meta.glob`): every one finds something, except the menu pictures.
- **Server**: all 17 missions started and 30 steps played, once with the whole copy (all start) and once with only the files the Dockerfile copies. Docker itself was not run.
- **Lists against disk**: 286 landmark models, all vehicles, all people, the army and the Arba furniture are complete. Four city tiles (0_2, 0_-2, -4_-3, 3_-2) are named but not there, and that is right: their houses were removed and the code passes over them.

Not checked: Medium and High and WebGPU in the browser (their names are worked out from the source), and whether a mission starts once the files are there. This machine has none of them.

## What `asked.mjs` can do now

It works out names that are put together while the game runs, from the lists the game reads itself (`index.json`, `models.json`, `people.json`, `sounds.json`, `hero.json`) and the tables in the source. It also checks patterns, follows `.js` files, and compares the server's Dockerfile with what the server imports. It says what a player would see.

If somebody adds a name of a new kind, or moves a table it reads, it says UNKNOWN instead of staying silent. Tried with a planted loader and a file taken away: both reported. All 46 missing files the browser asked for are in its list. It takes under a second.

## The whole list

```
What a player sees: no mission starts: "Something went wrong."
MISSING assets/built/city/buildings/textures/low/a.bc7   asked for by src/client/world/buildings/material.ts
MISSING assets/built/city/buildings/textures/low/b.bc7   asked for by src/client/world/buildings/material.ts
MISSING assets/built/city/buildings/textures/medium/high/a.bc7   asked for by src/client/world/buildings/material.ts
MISSING assets/built/city/buildings/textures/medium/high/b.bc7   asked for by src/client/world/buildings/material.ts
MISSING assets/built/vegetation/bark_colour_1024.bin   asked for by src/client/world/vegetation/index.ts
MISSING assets/built/vegetation/bark_colour_512.bin   asked for by src/client/world/vegetation/index.ts, src/client/lean/plants.ts
MISSING assets/built/vegetation/bark_normal_1024.bin   asked for by src/client/world/vegetation/index.ts
MISSING assets/built/vegetation/cover.bin   asked for by src/client/world/vegetation/index.ts
MISSING assets/built/vegetation/foliage_colour_1024.bin   asked for by src/client/world/vegetation/index.ts
MISSING assets/built/vegetation/foliage_colour_512.bin   asked for by src/client/world/vegetation/index.ts, src/client/lean/plants.ts
MISSING assets/built/vegetation/foliage_normal_1024.bin   asked for by src/client/world/vegetation/index.ts
MISSING assets/built/vegetation/foliage_normal_512.bin   asked for by src/client/world/vegetation/index.ts
MISSING assets/built/vegetation/instances.bin   asked for by src/client/world/vegetation/index.ts
MISSING assets/built/vegetation/plants.bin   asked for by src/client/world/vegetation/index.ts
MISSING assets/built/vegetation/plants.json   asked for by src/client/world/vegetation/index.ts
MISSING assets/built/vegetation/trunks.bin   asked for by src/client/world/vegetation/index.ts
MISSING assets/built/weapons/high/autoShotgun.glb   asked for by src/client/combat/models.ts
MISSING assets/built/weapons/high/battleRifle.glb   asked for by src/client/combat/models.ts
MISSING assets/built/weapons/high/beltFed.glb   asked for by src/client/combat/models.ts
MISSING assets/built/weapons/high/carbine.glb   asked for by src/client/combat/models.ts
MISSING assets/built/weapons/high/crossbow.glb   asked for by src/client/combat/models.ts
MISSING assets/built/weapons/high/doubleBarrel.glb   asked for by src/client/combat/models.ts
MISSING assets/built/weapons/high/dynamite.glb   asked for by src/client/combat/models.ts
MISSING assets/built/weapons/high/fiftyCal.glb   asked for by src/client/combat/models.ts
MISSING assets/built/weapons/high/firework.glb   asked for by src/client/combat/models.ts
MISSING assets/built/weapons/high/grenade.glb   asked for by src/client/combat/models.ts
MISSING assets/built/weapons/high/grenadeLauncher.glb   asked for by src/client/combat/models.ts
MISSING assets/built/weapons/high/huntingRifle.glb   asked for by src/client/combat/models.ts
MISSING assets/built/weapons/high/knife.glb   asked for by src/client/combat/models.ts
MISSING assets/built/weapons/high/leverAction.glb   asked for by src/client/combat/models.ts
MISSING assets/built/weapons/high/pistol.glb   asked for by src/client/combat/models.ts
MISSING assets/built/weapons/high/poleaxe.glb   asked for by src/client/combat/models.ts
MISSING assets/built/weapons/high/propane.glb   asked for by src/client/combat/models.ts
MISSING assets/built/weapons/high/pumpShotgun.glb   asked for by src/client/combat/models.ts
MISSING assets/built/weapons/high/revolver.glb   asked for by src/client/combat/models.ts
MISSING assets/built/weapons/low/autoShotgun.glb   asked for by src/client/combat/models.ts
MISSING assets/built/weapons/low/battleRifle.glb   asked for by src/client/combat/models.ts
MISSING assets/built/weapons/low/beltFed.glb   asked for by src/client/combat/models.ts
MISSING assets/built/weapons/low/carbine.glb   asked for by src/client/combat/models.ts
MISSING assets/built/weapons/low/crossbow.glb   asked for by src/client/combat/models.ts
MISSING assets/built/weapons/low/doubleBarrel.glb   asked for by src/client/combat/models.ts
MISSING assets/built/weapons/low/dynamite.glb   asked for by src/client/combat/models.ts
MISSING assets/built/weapons/low/fiftyCal.glb   asked for by src/client/combat/models.ts
MISSING assets/built/weapons/low/firework.glb   asked for by src/client/combat/models.ts
MISSING assets/built/weapons/low/grenade.glb   asked for by src/client/combat/models.ts
MISSING assets/built/weapons/low/grenadeLauncher.glb   asked for by src/client/combat/models.ts
MISSING assets/built/weapons/low/huntingRifle.glb   asked for by src/client/combat/models.ts
MISSING assets/built/weapons/low/knife.glb   asked for by src/client/combat/models.ts
MISSING assets/built/weapons/low/leverAction.glb   asked for by src/client/combat/models.ts
MISSING assets/built/weapons/low/pistol.glb   asked for by src/client/combat/models.ts
MISSING assets/built/weapons/low/poleaxe.glb   asked for by src/client/combat/models.ts
MISSING assets/built/weapons/low/propane.glb   asked for by src/client/combat/models.ts
MISSING assets/built/weapons/low/pumpShotgun.glb   asked for by src/client/combat/models.ts
MISSING assets/built/weapons/low/revolver.glb   asked for by src/client/combat/models.ts
MISSING assets/built/weapons/medium/autoShotgun.glb   asked for by src/client/combat/models.ts
MISSING assets/built/weapons/medium/battleRifle.glb   asked for by src/client/combat/models.ts
MISSING assets/built/weapons/medium/beltFed.glb   asked for by src/client/combat/models.ts
MISSING assets/built/weapons/medium/carbine.glb   asked for by src/client/combat/models.ts
MISSING assets/built/weapons/medium/crossbow.glb   asked for by src/client/combat/models.ts
MISSING assets/built/weapons/medium/doubleBarrel.glb   asked for by src/client/combat/models.ts
MISSING assets/built/weapons/medium/dynamite.glb   asked for by src/client/combat/models.ts
MISSING assets/built/weapons/medium/fiftyCal.glb   asked for by src/client/combat/models.ts
MISSING assets/built/weapons/medium/firework.glb   asked for by src/client/combat/models.ts
MISSING assets/built/weapons/medium/grenade.glb   asked for by src/client/combat/models.ts
MISSING assets/built/weapons/medium/grenadeLauncher.glb   asked for by src/client/combat/models.ts
MISSING assets/built/weapons/medium/huntingRifle.glb   asked for by src/client/combat/models.ts
MISSING assets/built/weapons/medium/knife.glb   asked for by src/client/combat/models.ts
MISSING assets/built/weapons/medium/leverAction.glb   asked for by src/client/combat/models.ts
MISSING assets/built/weapons/medium/pistol.glb   asked for by src/client/combat/models.ts
MISSING assets/built/weapons/medium/poleaxe.glb   asked for by src/client/combat/models.ts
MISSING assets/built/weapons/medium/propane.glb   asked for by src/client/combat/models.ts
MISSING assets/built/weapons/medium/pumpShotgun.glb   asked for by src/client/combat/models.ts
MISSING assets/built/weapons/medium/revolver.glb   asked for by src/client/combat/models.ts
What a player sees: the whole game is silent
MISSING assets/built/audio/sfx.bin   asked for by src/client/audio/bank.ts
MISSING assets/built/audio/sounds.json   asked for by src/client/audio/bank.ts
MISSING assets/built/audio/voice.bin   asked for by src/client/audio/bank.ts
What a player sees: whoever puts this on in missions 5, 7 or 8 keeps their own clothes
MISSING assets/built/characters/players/wear.json   asked for by src/client/characters/players/wear.ts
MISSING assets/built/characters/players/wear_brother.bin.gz   asked for by src/client/characters/players/wear.ts
MISSING assets/built/characters/players/wear_coats.bin.gz   asked for by src/client/characters/players/wear.ts
MISSING assets/built/characters/players/wear_king.bin.gz   asked for by src/client/characters/players/wear.ts
MISSING assets/built/characters/players/wear_sergeant.bin.gz   asked for by src/client/characters/players/wear.ts
MISSING assets/built/characters/players/wear_tree.bin.gz   asked for by src/client/characters/players/wear.ts
MISSING assets/built/characters/players/wear_vest.bin.gz   asked for by src/client/characters/players/wear.ts
What a player sees: nothing, unless the address has ?lean: then no mission starts
MISSING assets/built/lean/ground/index.json   asked for by src/client/lean/module.ts
MISSING assets/built/lean/men.bin   asked for by src/client/lean/renderer.ts
MISSING assets/built/lean/men.json   asked for by src/client/lean/renderer.ts
MISSING assets/built/lean/sky/index.json   asked for by src/client/lean/light.ts
What a player sees: the menu without its picture
MISSING assets/built/menu/title.jpg   asked for by src/client/ui/menu.ts
MISSING assets/built/menu/title.mp4   asked for by src/client/ui/menu.ts
What a player sees: these rooms without light that comes back from the walls
MISSING assets/built/probes/north-agriculture-glass-off.bin   asked for by src/client/stage/campus.ts
MISSING assets/built/probes/north-agriculture-glass-on.bin   asked for by src/client/stage/campus.ts
MISSING assets/built/probes/north-agriculture-hall-off.bin   asked for by src/client/stage/campus.ts
MISSING assets/built/probes/north-agriculture-hall-on.bin   asked for by src/client/stage/campus.ts
MISSING assets/built/probes/north-agriculture-ring-off.bin   asked for by src/client/stage/campus.ts
MISSING assets/built/probes/north-agriculture-ring-on.bin   asked for by src/client/stage/campus.ts
MISSING assets/built/probes/north-colorado-east-off.bin   asked for by src/client/stage/campus.ts
MISSING assets/built/probes/north-colorado-east-on.bin   asked for by src/client/stage/campus.ts
MISSING assets/built/probes/north-colorado-maps-off.bin   asked for by src/client/stage/campus.ts
MISSING assets/built/probes/north-colorado-maps-on.bin   asked for by src/client/stage/campus.ts
MISSING assets/built/probes/north-colorado-reading-off.bin   asked for by src/client/stage/campus.ts
MISSING assets/built/probes/north-colorado-reading-on.bin   asked for by src/client/stage/campus.ts
MISSING assets/built/probes/north-colorado-stacks-off.bin   asked for by src/client/stage/campus.ts
MISSING assets/built/probes/north-colorado-stacks-on.bin   asked for by src/client/stage/campus.ts
MISSING assets/built/probes/north-music-court-off.bin   asked for by src/client/stage/campus.ts
MISSING assets/built/probes/north-music-court-on.bin   asked for by src/client/stage/campus.ts
MISSING assets/built/probes/north-music-hall-off.bin   asked for by src/client/stage/campus.ts
MISSING assets/built/probes/north-music-hall-on.bin   asked for by src/client/stage/campus.ts
MISSING assets/built/probes/north-music-lobby-off.bin   asked for by src/client/stage/campus.ts
MISSING assets/built/probes/north-music-lobby-on.bin   asked for by src/client/stage/campus.ts
MISSING assets/built/probes/north-pecos-hall-off.bin   asked for by src/client/stage/campus.ts
MISSING assets/built/probes/north-pecos-hall-on.bin   asked for by src/client/stage/campus.ts
MISSING assets/built/probes/north-pecos-west-off.bin   asked for by src/client/stage/campus.ts
MISSING assets/built/probes/north-pecos-west-on.bin   asked for by src/client/stage/campus.ts
MISSING assets/built/probes/north-pedernales-hall-off.bin   asked for by src/client/stage/campus.ts
MISSING assets/built/probes/north-pedernales-hall-on.bin   asked for by src/client/stage/campus.ts
MISSING assets/built/probes/north-pedernales-south-off.bin   asked for by src/client/stage/campus.ts
MISSING assets/built/probes/north-pedernales-south-on.bin   asked for by src/client/stage/campus.ts
MISSING assets/built/probes/north-sabinal-mail-off.bin   asked for by src/client/stage/campus.ts
MISSING assets/built/probes/north-sabinal-mail-on.bin   asked for by src/client/stage/campus.ts
MISSING assets/built/probes/north-sabinal-press-off.bin   asked for by src/client/stage/campus.ts
MISSING assets/built/probes/north-sabinal-press-on.bin   asked for by src/client/stage/campus.ts
MISSING assets/built/probes/north-sabinal-west-off.bin   asked for by src/client/stage/campus.ts
MISSING assets/built/probes/north-sabinal-west-on.bin   asked for by src/client/stage/campus.ts
MISSING assets/built/probes/north-trinity-hall-off.bin   asked for by src/client/stage/campus.ts
MISSING assets/built/probes/north-trinity-hall-on.bin   asked for by src/client/stage/campus.ts
MISSING assets/built/probes/north-trinity-rooms-off.bin   asked for by src/client/stage/campus.ts
MISSING assets/built/probes/north-trinity-rooms-on.bin   asked for by src/client/stage/campus.ts
What a player sees: no leaves on roofs
MISSING assets/built/vegetation/roofs.bin   asked for by src/client/world/vegetation/index.ts
What a player sees: a server from server/Dockerfile knows none of the parked cars that everybody sees
MISSING assets/built/vehicles/parked.json (not in the server's image)   asked for by server/host-sim.ts
What a player sees: a server from server/Dockerfile stops at once, nobody can play together on it
MISSING tools/city/heroes/arba-club/fixtures.json (not in the server's image)   asked for by src/sim/pool.ts
824 files read, 4827 files asked for by name, 130 not there.
```
