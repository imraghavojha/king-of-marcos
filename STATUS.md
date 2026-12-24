state: ready
step: 1 of 3, the switch for the street lamps. Next: balance in bulk
## Take over
- `src/client/render/api.ts`, `src/client/world/terrain/geometry.ts`, `src/client/world/terrain/masonry.ts`: `render.mains(on, center?, radius?)`
- `tests/render/mains.test.ts` (new)
- `tests/needs/load-refs.patch` is gone: it is in `build`
## How to use the mains
- `render.mains(false, [x, z], 80)` switches the lamps whose head hangs within 80 m off, light and glass, in the next frame. Without a radius it is 100 m. `render.mains(false)` switches all off, `render.mains(true)` all on, and both forget what was said about single places.
- Where circles overlap the last word counts. A circle that covers an older one replaces it, so flickering in one place costs nothing. Up to 16 circles that do not cover each other.
- **Going back to a checkpoint is not leaving the level.** `Streets` hears nothing of it (that would need a line in `terrain/index.ts`, not one of the three files), so whoever switches lamps begins its `reset` with `render.mains(true)` and says again what is off.
## Tested
- `tests/render/mains.test.ts` on the real ground with the real lamps: circles, several at once, the last word, lamps that come into reach later, a new level, by day, no work in 100 frames without a change, glass and light ask for the same place.
- The shader itself, compiled and drawn in Chromium without a graphics chip, WebGL and WebGPU: 256 lamps, six settings, the glass gave the same answer as `render.powered` for every one.
## Pictures, please
- Any night mission with `__render.render.mains(false, [x, z], 60)` in the console: the lamps go dark together with their light, and nothing else on the street changes.
