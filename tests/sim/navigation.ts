// Extra pressure test with a real ground tile and repeated thin walls when built.
import { readFileSync, existsSync } from 'node:fs';
import { loadHeight } from '../../src/shared/height.ts';
import { Game } from '../../src/sim/index.ts';
import { arena, building, config, wall } from './arenas.ts';

const path = 'assets/built/city/ground/height.bin';
const data = existsSync(path) ? readFileSync(path) : undefined;
const ground = data
  ? loadHeight(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer)
  : undefined;
const y = ground?.heightAt(0, 0) ?? 0,
  panels = [];
for (let z = -64; z < 64; z += 12)
  for (let x = -72; x <= 72; x += 4) {
    const h = ground?.heightAt(x, z) ?? 0;
    if (x % 16) panels.push(wall([x, h + 1.5, z], [2, 1.5, 0.1]));
  }
const g = new Game(config(10, 4), {
  ground,
  buildings: [building(...panels)],
  mission: arena({
    start: [0, y, 0],
    setup: [{ spawn: { unit: 'levy', count: 3000, at: [-8, y, -40], fixed: true } }],
  }),
});
let times = [];
for (let t = 0; t < 600; t++) {
  for (let j = 0; j < 4; j++) {
    g.s.kit[j].frame.moveX = 1;
    g.s.kit[j].frame.yaw = j;
    g.s.players[j].health = 100;
  }
  const t0 = performance.now();
  g.tick();
  times.push(performance.now() - t0);
}
times = times.slice(100).sort((a, b) => a - b);
console.log({
  terrain: !!ground,
  panels: panels.length,
  p50: times[250],
  p95: times[475],
  p99: times[495],
  max: times[499],
  over12: times.filter((n) => n > 12).length,
});
let stuck = 0;
for (let i = 0; i < 100; i++) {
  const z = -3 - i * 0.01;
  const test = new Game(config(i), {
    capacity: 8,
    mission: arena({ setup: [{ spawn: { unit: 'levy', at: [0, 0, -9], count: 8 } }] }),
    buildings: [building(wall([0, 1.5, z]))],
  });
  for (let n = 0; n < 240; n++) {
    test.s.players[0].health = 100;
    test.tick();
  }
  for (const v of test.s.army.view.z) if (v <= z) stuck++;
}
console.log('Soldiers still behind the wall after 8 s', stuck, 'of 800');
