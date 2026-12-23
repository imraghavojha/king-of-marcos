# High Water · driving the Sewell reach

**The simulation owns water level.** Load the ground pack in the host and the client. Send a `flood` action from mission setup to hold the reach dry. The dam prop's break action should enter a dedicated timed objective. Use its elapsed simulation time for the release. A checkpoint restore then reproduces the same wave.

```ts
import { sewellStage, type Flood } from '../../../shared/height.ts';
import type { MissionContext } from '../../../sim/mission.ts';

const closed: Flood = {startZ:42,endZ:265,frontZ:32,drawdown:3,crest:1.35};
// Mission setup or dam closure
const hold = { flood: closed };
// On the release objective, call this each tick for at least 20 seconds.
function update(ctx: MissionContext) {
  const elapsedTicks = Math.round(ctx.elapsed * 30);
  ctx.act({flood: sewellStage({...closed}, elapsedTicks, 0)});
}
// On an early objective exit, restore normal flow explicitly.
const restore = {flood: {frontZ:270,drawdown:0,crest:0}};
```

The imports above are relative to this folder. `sewellStage(out,tick,releaseTick)` also accepts absolute simulation ticks. A null release tick holds the dam closed. The front starts 10 m upstream and advances south at 12 m/s. The middle of the 8 m transition reaches z = 96 after 160 ticks. `crest` raises the transition above the sloping water profile. It is not the height above the normal river. After 593 ticks the whole reach is full. Both ends taper over 8 m. The dam model, hit conditions and objective progression belong to the mission.

**Data flow.** Runtime merges each action into the shared height field. `Game.tick` publishes `snapshot.flood`, and restore rebinds the saved stage. The terrain module copies that stage before updating its water uniforms. Direct `setRiver` calls are for isolated previews. The shader and `waterLevel` interpolate the same two-metre rows. For an actor use `max(0, waterLevel(x,z) - footY)` so a bridge deck stays dry. For the bed use `waterDepth(x,z,'ground')`. Walking speed drops to 72% above 15 cm and 45% above 60 cm. Sprint requires less than 32 cm.

**Push integration.** `ground.wavePush(x,footY,z)` returns southward drift in m/s, up to 6 m/s in the foaming band. It returns zero for dry feet and outside the moving front. The sampler does not move actors. Shared player movement and the host’s soldier water pass apply drift separately from stored velocity. Do not add a second mission impulse. The isolated test at z = 96 moved each actor 1.853 m. A player collision probe still needs the same drift as the final move. See the ground report.

Run `node tools/city/ground/river.mjs` after the ground build. It checks the action, snapshot codec, checkpoint, rendered row equation and wading speed, and prints both actors' measured displacements.
