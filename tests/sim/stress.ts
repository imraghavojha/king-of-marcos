// Run a representative director roster, with a wider pool behind the front line.
import { Game } from '../../src/sim/index.ts';
import { combinations } from '../../src/sim/director.ts';
import { Button as B } from '../../src/shared/types.ts';
import { arena, config, building, wall } from './arenas.ts';

const g = new Game(config(10, 4), {
  mission: arena({ weapons: ['carbine'], day: 10 }),
  buildings: [building(wall([-6, 1.5, -12]), wall([6, 1.5, -12]))],
});
let n = 0;
for (let i = 0; i < 20; i++) {
  const c = combinations[i % combinations.length];
  for (let j = 0; j < c.units.length; j++) {
    const x = ((i % 5) - 2) * 8 + j * 1.6,
      z = -5 - Math.floor(i / 5) * 8;
    g.runtime.act({ spawn: { contingent: c.contingent, at: [x, 0, z], unit: c.units[j], fixed: true, yaw: Math.PI } });
    n++;
  }
}
g.runtime.act({ spawn: { unit: 'levy', at: [-14, 0, -52], count: 1500, fixed: true, contingent: 'pilgrims' } });
g.runtime.act({ spawn: { unit: 'manAtArms', at: [13, 0, -51], count: 1500 - n, fixed: true, contingent: 'redBoar' } });
const wallTime: number[] = [],
  cpuTime: number[] = [];
for (let t = 0; t < 780; t++) {
  for (let j = 0; j < 4; j++) {
    const p = g.s.players[j],
      f = g.s.kit[j].frame;
    p.health = 100;
    p.stance = 'stand';
    p.reserve = 500;
    f.buttons = B.fire | B.aim;
    f.moveX = Math.sin(t / 52);
    f.yaw = 0.28 * Math.cos(t / 46 + j);
  }
  const start = process.cpuUsage(),
    a = performance.now();
  g.tick();
  const elapsed = performance.now() - a,
    cpu = process.cpuUsage(start);
  if (t >= 120) {
    wallTime.push(elapsed);
    cpuTime.push((cpu.user + cpu.system) / 1000);
  }
}
function report(times: number[]) {
  times.sort((a, b) => a - b);
  const pct = (p: number) => +times[Math.floor(times.length * p)].toFixed(3);
  return { p50: pct(0.5), p95: pct(0.95), p99: pct(0.99), max: pct(0.999), over12: times.filter((n) => n > 12).length };
}
console.log({
  active: g.crowd.count,
  total: g.s.army.view.count,
  kills: g.s.kills,
  real: report(wallTime),
  process: report(cpuTime),
});
