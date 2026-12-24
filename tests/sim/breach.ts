// Nine hundred men press down the street at the Square against one player, who runs at them and shoots: the scene of the
// breach film, without pictures. Counts how close they stand, how many are between the lens and him, and what a tick costs.
//   node --experimental-strip-types --no-warnings tests/sim/breach.ts
import { readFileSync } from 'node:fs';
import { Game } from '../../src/sim/index.ts';
import { cutGround, INDEX_PATH, tilePath } from '../../src/shared/city-load.ts';
import { GROUND_PATH, loadHeight } from '../../src/shared/height.ts';
import { missionTiles } from '../../src/shared/mission-tiles.ts';
import { breach, scene } from './film/scenes.ts';

const file = (p: string) => Uint8Array.from(readFileSync('assets/built/' + p)).buffer,
  city = JSON.parse(readFileSync('assets/built/' + INDEX_PATH, 'utf8')),
  mission = scene('square', [], breach),
  ground = loadHeight(file(GROUND_PATH));
cutGround(ground, city.cuts ?? []);
for (const [name, runs, fires] of [['stands', false, false], ['runs', true, false], ['runs and shoots', true, true]] as const) {
  const g = new Game({ mission: mission.id, seed: 5, players: [{ id: 0, character: 'raghav', name: '' }] }, { mission, ground, cityIndex: city, tiles: missionTiles(city, mission).map((t: string) => file(tilePath(t))) }),
    p = g.s.players[0],
    a = g.s.army,
    v = a.view,
    ms: number[] = [],
    close: number[] = [],
    rear: number[] = [],
    lens: number[] = [],
    ring: number[] = [];
  let hurt = 0,
    stuck = 0,
    way = 0;
  const from = p.position[0];
  for (let t = 0; t < 780; t++) {
    p.health = 100;
    p.reserve = 120;
    const on = runs && t > 180;
    Object.assign(g.s.kit[0].frame, { yaw: -1.45, moveY: on ? 1 : 0, buttons: on ? 8 | (fires && t % 42 < 15 && !p.reloading ? 1 : 0) : 0 });
    const c = performance.now(),
      x0 = p.position[0];
    g.tick();
    ms.push(performance.now() - c);
    hurt += g.events.reduce((n, e) => n + (e.type === 'playerHurt' ? e.amount : 0), 0);
    if (on && Math.abs(p.position[0] - x0) < 0.01) stuck++;
    if (t < 270) continue;
    let n = 0, r = 0, l = 0, o = 0;
    for (let i = 0; i < v.count; i++) {
      if (!(a.hp[i] > 0)) continue;
      const x = v.x[i] - p.position[0], z = v.z[i] - p.position[2], d = Math.hypot(x, z);
      if (d > 5) continue;
      const back = x * Math.sin(p.yaw) + z * Math.cos(p.yaw), side = Math.abs(x * Math.cos(p.yaw) - z * Math.sin(p.yaw));
      if (d < 1.5) n++;
      if (d < 3.5 && back > d * 0.35) r++;
      if (back > 0.3 && back < 3.3 && side < 0.75) l++;
      if (d > 1.5 && d < 2.6) o++;
    }
    close.push(n); rear.push(r); lens.push(l); ring.push(o);
    way = Math.max(way, Math.abs(p.position[0] - from));
  }
  const mean = (q: number[]) => (q.reduce((x, y) => x + y, 0) / q.length).toFixed(1), top = (q: number[]) => [...q].sort((x, y) => x - y)[Math.floor(q.length * 0.95)];
  ms.sort((x, y) => x - y);
  console.log(`${name.padEnd(16)} within 1.5 m ${mean(close)} (95%: ${top(close)})  lens to player ${mean(lens)} (${top(lens)})  behind within 3.5 m ${mean(rear)} (${top(rear)})  at the edge ${mean(ring)}  shot ${g.s.kills}  health lost ${hurt}  furthest ${way.toFixed(0)} m  stood still ${(stuck / 6).toFixed(0)}%  tick p50 ${ms[390].toFixed(2)} p95 ${ms[741].toFixed(2)} ms`);
}
