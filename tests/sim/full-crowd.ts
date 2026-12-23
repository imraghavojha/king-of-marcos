// A short, input-only opening probe. No bot path search in the timed loop.
import { readFileSync } from 'node:fs';
import { Game } from '../../src/sim/index.ts';
import { CHARACTERS } from '../../src/shared/constants.ts';
import { Button as B } from '../../src/shared/types.ts';
import { loadHeight, GROUND_PATH } from '../../src/shared/height.ts';
import { loadCityTile, tilePath, INDEX_PATH, cutGround } from '../../src/shared/city-load.ts';
import { missionTiles } from '../../src/shared/mission-tiles.ts';
import { CAMPAIGN, loadMission } from '../../content/missions/index.ts';
const data = (name: string) => {
  const b = readFileSync('assets/built/' + name);
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
};
const index = JSON.parse(readFileSync('assets/built/' + INDEX_PATH, 'utf8'));
const ground = loadHeight(data(GROUND_PATH));
cutGround(ground, index.cuts);
for (const m of [14, 15]) {
  const mission = await loadMission(CAMPAIGN[m - 1]);
  const buildings = missionTiles(index, mission).flatMap((name) => loadCityTile(data(tilePath(name))).buildings);
  const g = new Game(
    { mission: mission.id, seed: 1, players: CHARACTERS.map((character, id) => ({ character, id, name: '' })) },
    { mission, ground, buildings },
  );
  const times: number[] = [],
    slow: string[] = [];
  const ticks = Number(process.argv[2] ?? 300);
  let maxActive = 0;
  for (let i = 0; i < ticks; i++) {
    for (let j = 0; j < 4; j++) {
      const p = g.s.players[j],
        q = g.s.objective?.target ?? mission.start;
      g.input(j, {
        seq: i,
        moveX: 0.18 * Math.sin(i * 0.042 + j),
        moveY: 1,
        yaw: Math.atan2(p.position[0] - q[0], p.position[2] - q[2]),
        pitch: 0,
        buttons: i % 150 < 15 ? B.fire : B.sprint,
        weaponSlot: 0,
      });
    }
    const start = performance.now();
    g.tick();
    const ms = performance.now() - start;
    maxActive = Math.max(g.crowd.count, maxActive);
    times.push(ms);
    if (ms > 8) slow.push(i + '/' + ms.toFixed(1));
  }
  times.sort((a, b) => a - b);
  console.log({
    m,
    ticks,
    panels: g.world.boxes.length,
    count: g.s.army.view.count,
    maxActive,
    p50: times[ticks / 2],
    p95: times[Math.floor(ticks * 0.95)],
    max: times[ticks - 1],
    above15: times.filter((n) => n > 15).length,
    slow: slow.slice(0, 12),
  });
}
