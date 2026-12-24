# Architecture

Read `docs/DESIGN.md` first. This file fixes the parts that several people build against. Change a contract here first, then in code.

## Stack

- TypeScript, Vite, three.js `WebGPURenderer` with TSL materials. WebGL2 is the fallback.
- Rapier (wasm) for characters, vehicles, debris and ragdolls. Crowds use our own simulation.
- Node with `ws` for the multiplayer server.
- Blender 5.3 headless (`/Applications/Blender.app/Contents/MacOS/Blender -b --python ...`) for our own models, bakes and animation. CC0 scans are allowed as raw material.

## World frame

Metres. x east, y up, z south. Origin and projection are in `data/geo/frame.json`. Yaw 0 looks toward -z and increases counter-clockwise seen from above. Model files face -z with their origin on the ground.

## One simulation, two homes

`src/sim` is plain TypeScript with no three.js, DOM or Node imports. It runs in a Web Worker for solo play and in Node for multiplayer. The client only ever talks to it through a `Transport`, so solo and co-op follow the same path.

- Fixed 30 Hz tick, seeded random numbers only.
- The sim owns health, enemies, projectiles that matter, panel damage, vehicles, objectives and pickups.
- The client predicts its own movement and firing, and corrects smoothly.
- **Playing together.** Whatever moves a player belongs in `stepMovement`, which runs on both sides. If the server moves somebody any other way, his machine learns of it too late and he is pulled about. If somebody has to be put somewhere, send `brought` when his view should turn. Otherwise the game notices the jump and sends `moved` by itself.
- Both sides count in steps of 1/4096 m (`onGrid`), and those travel exactly. A door frame decides by less than a millimetre, so whatever changes a player's place must happen before `onGrid` at the end of a tick.
- Whom somebody else moves (dragged, on the hook, lifted, carried) is not predicted: `inOtherHands`. A new way of being moved belongs in there.
- Whatever he can run into or stand on must reach `Mirror.ground` (`src/client/core/mirror.ts`), or it stands on one side only. Panels that a mission changes by hand are found and told by `src/sim/panels.ts`.
- A player whose line is stuck takes no step, and later several in one tick, each with its own `clock`. Never count on one step per player and tick.
- A new field that names a tick goes into `server/room-clock.ts`. A change of the wire format raises `CODEC_VERSION`.
- `tests/net/evening.ts <mission> --ping 150` plays a mission with four clients over a bad line and says what they would feel. `--steps` finds movement that differs between server and client.
- Cosmetic things (debris motion, cloth, blood, shells, ragdoll poses) run on the client from seeded events. They never affect play.
- Soldiers live in typed arrays, not objects. Paths come from shared flow fields. Snapshots are quantized, delta-coded and limited to what each player can perceive.
- Bandwidth budget: 40 KB/s down per player in a full battle.

## Assets are installed, not streamed

The game ships as content-hashed packs. The first visit downloads everything for that quality tier into browser storage; later visits load locally, and solo works offline. During play the network carries game state only. Packs are per area and per tier, so a mission can start once its own area is ready. Nothing may be fetched from a third party at runtime.

## Quality tiers

| | Low | Medium | High |
|---|---|---|---|
| Reference machine | M2 Air | M2 Pro | M1 Max |
| Target | 60 fps | 60 fps | 60 fps |
| Internal resolution | about 1280x800, upscaled | about 1600x1000, upscaled | about 1920x1200, upscaled |
| Full-detail soldiers | 60 | 120 | 220 |
| Soldiers on screen | 600 | 1500 | 3000 |
| Shadows | 2 cascades, static ones cached | 3 | 4 with contact shadows |
| Indirect light | baked probes | probes and half-res AO | probes, AO and screen-space bounce |
| Download | up to 400 MB | up to 800 MB | up to 1.5 GB |

Dynamic resolution holds the frame rate on every tier. We have no M2 Air here. As a stand-in, Low must use at most 5 ms of GPU time and 6 ms of main-thread time per frame on this M1 Max. That is an estimate and stays marked as one until a real M2 Air confirms it.

High-tier frame budget: 14 ms GPU, 8 ms main thread, 900 draw calls, no garbage collection pause over 4 ms.

## Buildings and destruction

A building is a set of panels. A panel is one wall, floor, roof or window section, about 2 to 4 m wide, with a material, health, a support list and pre-cut chunks. Panel ids are stable across client and server because both come from the same compiled file.

The sim sends `PanelBreak { building, panel, impulse, seed }` and `Collapse { building, panels, seed }`. The client swaps the panel for chunks and simulates them. Collision and navigation update in the sim.

Intact buildings draw as merged, batched meshes. Only a damaged building splits into panels.

## Folders and owners

| Path | Contents |
|---|---|
| `src/shared/` | Types, message formats, constants. Lead only |
| `src/sim/` | Simulation: movement, crowd, combat, destruction, vehicles, missions runtime |
| `src/client/core/` | Boot, loop, settings, transport, asset packs. Lead only |
| `src/client/render/` | Renderer, lighting, sky, weather, post-processing, quality tiers |
| `src/client/world/` | Terrain, roads, buildings, vegetation, water, interiors |
| `src/client/characters/` | Players, soldiers, horses, animation, crowd drawing |
| `src/client/combat/` | Weapons, hits, effects, debris, blood |
| `src/client/stage/` | Mission cues made visible: people, props, set pieces, hero building sets |
| `src/client/vehicles/` | Vehicle models and handling view |
| `src/client/audio/` | Sound, voices, music |
| `src/client/ui/` | HUD and menus |
| `server/` | Multiplayer server |
| `content/missions/` | One folder per mission |
| `tools/` | Pipelines: `geo`, `city`, `models`, `characters`, `audio`, `pack`, `bench` |
| `assets/built/` | Generated output, not edited by hand |

Write only in the folders you own. If you need a change elsewhere, say so in your report. Do not commit.

## Working rules

- **Silence.** Someone is asleep next to this Mac. Never play audio through the speakers. Every browser you launch gets `--mute-audio`. Judge sound with rendered files, loudness measurements and spectrograms. Do not change the system volume, because it may carry an alarm.
- **Shared checkout.** Several agents edit this folder at once. Stay in your own folders. If the page breaks because of someone else's file, load only what you need with `?only=`.
- **Shared GPU.** Take screenshots and timings with `node tools/bench/shot.mjs`, which picks its own port and waits its turn. Do not leave servers, browsers or Blender running.
- **The GPU is the bottleneck of the whole project** (about 80% busy with three pictures at once). Only the performance owner runs timings (`run.mjs`, `tools/perf`), on assembled builds. Everyone else reports expected cost from triangles, draws, texture memory and samples, and asks for a timing if a change could matter. Take pictures in one batch per pass: one page, many cameras in one `--shots` list. Cancel your own waiting jobs when their result would be out of date.
- **Shared CPU.** Start every Blender run, texture bake, audio render, city build and long simulation batch with `tools/heavy.sh <command>`. It runs three at a time at low priority. Without it the machine slows to a crawl for everyone. Limit any tool that starts its own workers to 3.
- **Weak charger, full disk.** A guard (tools/guard/README.md) lowers the number of heavy jobs below 10% battery and freezes them at 5% until it has recovered. If your job says it waits, leave it. As soon as you don't need a private copy, cache or trial recording any more, give it up: `node tools/guard/guard.mjs done <folder>`. Check at the end of each turn what you have in /tmp.
- **Quick commands.** Run independent checks at the same time. Keep a check to about a minute unless a longer run is needed for a reliable answer. Never skip a check to save time.
- **Do not stop for questions.** Pick a sensible default, write it in your report, and carry on.
- **The repo will be public.** No photos of people, personal details, emails, account names, keys or absolute home paths in tracked files. `refs/` is never published. Record the source and licence of every outside asset in `CREDITS.md` format in your report. CC0, CC-BY, MIT, Apache and similar are fine; non-commercial, no-derivatives or unknown licences are not.
- **Downloads are untrusted.** Keep them out of script folders, only read them, never run them.

## Definition of done

- `npm run check` passes (types, unit tests).
- You ran it in a real browser and looked at the result at eye level, not only from above, in the weather and light it will be used in.
- You compared it side by side with the reference photo or video frame and fixed the biggest difference.
- You measured its frame cost on Low and High with `npm run bench` and put the numbers in your report.
- Your report lists what is unfinished or looks wrong.
