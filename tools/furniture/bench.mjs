// Six fresh Arba sessions. Times in milliseconds. Compare warm medians excluding iteration zero.
import { levelFor } from '../../tools/lab/level.ts';
import { Session } from '../../src/lab/session.ts';
import { loadCityTile } from '../../src/shared/city-load.ts';
const mission = '01-quiet-hours',
  level = await levelFor(mission),
  opts = level(),
  now = () => performance.now();
for (let j = 0; j < 6; j++) {
  let t = now(),
    buildings = opts.tiles.flatMap((t) => loadCityTile(t).buildings);
  let read = now() - t;
  t = now();
  const s = new Session({ mission, seed: 1, act: 'run', players: [{ id: 0, character: 'raghav', name: '' }] }, level());
  const load = now() - t;
  for (let i = 0; i < 40; i++) s.game.tick();
  t = now();
  for (let i = 0; i < 180; i++) s.game.tick();
  const step = (now() - t) / 180;
  console.log(JSON.stringify({ read, load, step, boxes: s.game.world.boxes.length, tiles: opts.tiles.length }));
}
