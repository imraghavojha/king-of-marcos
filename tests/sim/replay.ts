// Capture with RECORD=1 tools/heavy.sh node --experimental-strip-types tests/sim/rhythm.ts 14,15 4 1 1
// Replays a local recording using fresh level state and no pathfinding pilot.
import { readFileSync } from 'node:fs';
import { Game } from '../../src/sim/index.ts';
import { CHARACTERS } from '../../src/shared/constants.ts';
import { loadHeight, GROUND_PATH } from '../../src/shared/height.ts';
import { loadCityTile, tilePath, INDEX_PATH, cutGround } from '../../src/shared/city-load.ts';
import { missionTiles } from '../../src/shared/mission-tiles.ts';
import { CAMPAIGN, loadMission } from '../../content/missions/index.ts';
const data = (name: string) => {
  const b = readFileSync(name);
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
};
const assets = (name: string) => data('assets/built/' + name);
const index = JSON.parse(readFileSync('assets/built/' + INDEX_PATH, 'utf8'));
const count = Number(process.argv[3] ?? 4),
  seed = Number(process.argv[4] ?? 1);
for (const m of (process.argv[2] ?? '14,15').split(',').map(Number)) {
  const mission = await loadMission(CAMPAIGN[m - 1]),
    ground = loadHeight(assets(GROUND_PATH));
  cutGround(ground, index.cuts);
  const buildings = missionTiles(index, mission).flatMap((name) => loadCityTile(assets(tilePath(name))).buildings);
  const inputs = new Float64Array(data('tests/sim/mission-' + m + '.log'));
  const game = new Game(
    {
      mission: mission.id,
      seed,
      players: CHARACTERS.slice(0, count).map((character, id) => ({ character, id, name: '' })),
    },
    { mission, buildings, ground },
  );
  const t = inputs.length / (count * 7),
    cost = new Float64Array(t);
  const frame = { moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0, seq: 0 };
  game.tick();
  let max = 0;
  for (let j = 0; j < t; j++) {
    const begin = performance.now();
    for (let i = 0; i < count; i++) {
      const o = (j * count + i) * 7;
      frame.moveX = inputs[o];
      frame.moveY = inputs[o + 1];
      frame.yaw = inputs[o + 2];
      frame.pitch = inputs[o + 3];
      frame.buttons = inputs[o + 4];
      frame.weaponSlot = inputs[o + 5];
      frame.seq = inputs[o + 6];
      game.input(i, frame);
    }
    game.tick();
    cost[j] = performance.now() - begin;
    if (cost[j] > cost[max]) max = j;
    if (process.env.TRACE && j % 300 === 0 && game.s.objective?.id === 'Hold the rope') {
      const a = game.s.army,
        v = a.view,
        i = v.count - 1;
      console.log(j, game.s.counters.passage, v.x[i], v.y[i], v.z[i], a.passive[i], game.point('crack'));
    }
  }
  cost.sort();
  console.log(
    JSON.stringify({
      m,
      t,
      end: game.runtime.id,
      peak: game.s.army.view.count,
      p50: cost[t >> 1],
      p95: cost[Math.floor(t * 0.95)],
      p99: cost[Math.floor(t * 0.99)],
      max: cost[t - 1],
      at: max,
      over15: cost.filter((n) => n > 15).length,
    }),
  );
}
