// node --experimental-strip-types tests/sim/first-minute.ts [01,02,...]
import { readFileSync } from 'node:fs';
import { Game } from '../../src/sim/index.ts';
import { Button } from '../../src/shared/types.ts';
import { loadCityTile, tilePath, INDEX_PATH, cutGround } from '../../src/shared/city-load.ts';
import { missionTiles } from '../../src/shared/mission-tiles.ts';
import { loadHeight, GROUND_PATH } from '../../src/shared/height.ts';
import { CAMPAIGN, loadMission } from '../../content/missions/index.ts';
import { PARKED_PATH, type ParkedFile } from '../../src/shared/parked.ts';
import { config } from './arenas.ts';
const read = (name: string) => readFileSync('assets/built/' + name);
const bytes = (name: string) => {
  const data = read(name);
  return data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer;
};
const index = JSON.parse(read(INDEX_PATH).toString()),
  parked: ParkedFile = JSON.parse(read(PARKED_PATH).toString());
for (const id of CAMPAIGN) {
  if (process.argv[2] && !process.argv[2].split(',').includes(id.slice(0, 2))) continue;
  const mission = await loadMission(id);
  const buildings = missionTiles(index, mission).flatMap((tile) => loadCityTile(bytes(tilePath(tile))).buildings);
  const stats = [];
  let count = 0;
  for (const mode of ['idle', 'reverse', 'lost', 'miss']) {
    const ground = loadHeight(bytes(GROUND_PATH));
    cutGround(ground, index.cuts);
    const g = new Game({ ...config(81), mission: id }, { buildings, ground, mission, parked });
    count = g.world.lot?.bodies.size ?? 0;
    let downs = 0,
      restores = 0,
      first = 60,
      shots = 0,
      caught = 0,
      stuck = 0,
      total = 0,
      travel = 0;
    const seen = new Set<string>();
    let previous = [...g.s.players[0].position],
      target = g.s.objective?.target;
    for (let t = 0; t < 1800; t++) {
      const p = g.s.players[0],
        goal = target ? Math.atan2(p.position[0] - target[0], p.position[2] - target[2]) : (mission.yaw ?? 0);
      let yaw = mission.yaw ?? 0,
        moveY = 0,
        buttons = 0;
      if (mode === 'reverse') {
        moveY = -1;
        yaw += Math.floor(t / 150) * 1.8;
      }
      if (mode === 'lost') {
        moveY = 1;
        yaw += 1.3 + Math.floor(t / 120) * 1.4;
      }
      if (mode === 'miss') {
        moveY = 1;
        yaw = goal + 0.28 * Math.sin(t * 0.21);
        buttons = (t % 28 < 3 ? Button.fire : 0) | (t % 24 === 0 ? Button.use : 0);
      }
      if (p.stance === 'downed' && mode !== 'idle') buttons = Button.use;
      g.input(0, { seq: t, moveY, moveX: 0, yaw, pitch: 0.06, buttons, weaponSlot: 0 });
      const { events, snapshot: s } = g.tick();
      target = s.objective?.target;
      if (process.argv.includes('trace') && mode === 'miss' && t % 150 === 0)
        console.log(
          id,
          t / 30,
          p.position.map((x) => x.toFixed(1)),
          target?.map((x) => x.toFixed(1)),
          g.s.approach.pressing,
        );
      for (const e of events) {
        if (e.type === 'playerDowned') downs++;
        if (e.type === 'playerHurt') first = Math.min(first, Math.round(t / 30));
        if (e.type === 'mission' && e.phase === 'restore') restores++;
        if (e.type === 'shot') shots++;
      }
      if (s.objective) seen.add(s.objective.id);
      const q = s.players[0];
      if (!q.position.every(Number.isFinite)) throw Error(id + ' nonfinite position');
      if (q.health && q.vehicle === null && q.motion?.action !== 'ladder' && g.world.blocked(...q.position, 0.31, 0.89))
        caught++;
      if (t % 30 === 29) {
        const d = Math.hypot(...q.position.map((x, k) => x - previous[k]));
        travel += d;
        previous = [...q.position];
        if (moveY && q.health && d < 0.12) stuck++;
        else stuck = 0;
        total = Math.max(total, stuck);
      }
    }
    stats.push([mode, first, downs, restores, seen.size, Math.round(travel), shots, caught, total]);
  }
  console.log(id, count, stats.map((row) => row.join('/')).join(' '));
}
