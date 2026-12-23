// node --experimental-strip-types tests/sim/bots.ts [runs per weapon and skill]
import { WEAPONS } from '../../src/shared/constants.ts';
import { Button as B, type WeaponId } from '../../src/shared/types.ts';
import { Game } from '../../src/sim/index.ts';
import { arena, config, building, wall } from './arenas.ts';

function trial(id: WeaponId, careful: boolean, seed: number, armored = false) {
  const mission = arena({
    weapons: id === 'propane' ? [id, 'pistol'] : [id],
    setup: [
      { spawn: { unit: armored ? 'manAtArms' : 'levy', at: [-2, 0, -14], count: 7, yaw: Math.PI } },
      { spawn: { unit: armored ? 'knight' : 'spearman', at: [3, 0, -18], count: 3, yaw: Math.PI } },
      { spawn: { unit: 'crossbowman', at: [2, 0, -25], count: 2, yaw: Math.PI } },
    ],
  });
  const g = new Game(config(seed), { mission, capacity: 16 });
  const s = g.s,
    a = s.army,
    v = a.view,
    p = s.players[0];
  const f = s.kit[0].frame;
  const close = id === 'knife' || id === 'poleaxe';
  const delay = careful ? 3 : 8;
  let ticks = 0,
    shots = 0;
  for (; ticks < 900 && p.health > 0 && s.kills < 12; ticks++) {
    if (ticks % delay === 0) {
      let best = Infinity,
        j = 0;
      for (let i = 0; i < v.count; i++)
        if (a.hp[i] > 0) {
          const r = (v.x[i] - p.position[0]) ** 2 + (v.z[i] - p.position[2]) ** 2;
          if (r < best) {
            best = r;
            j = i;
          }
        }
      const d = Math.sqrt(best);
      f.yaw =
        Math.atan2(p.position[0] - v.x[j], p.position[2] - v.z[j]) +
        Math.sin(seed * 11.2 + ticks * 8.17) * (careful ? 0.008 : 0.039);
      f.pitch = Math.atan2(armored && careful ? 0.12 : -0.35, d);
      // Compensate for travel time and loft. Novices hold the crosshair on the torso.
      if (
        careful &&
        (id === 'grenade' || id === 'grenadeLauncher' || id === 'firework' || id === 'propane' || id === 'dynamite')
      ) {
        const speed = id === 'grenadeLauncher' ? 41 : id === 'firework' ? 36 : id === 'propane' ? 9 : 17;
        const t = d / (speed + 2);
        f.pitch = Math.atan2(-0.55 + (id === 'firework' ? 0.5 : 4.905) * t * t - (speed < 20 ? 4.4 : 1.6) * t, d);
      }
      f.moveX = careful && !close ? 0.38 * Math.cos(ticks / 50) : 0;
      f.moveY = close && d > 1 ? 1 : careful && d < 8 && !close ? -0.68 : 0;
      f.buttons = (careful ? B.aim : 0) | (!close || d < 1.88 ? B.fire : 0);
      if (id === 'propane') {
        // The sidearm is used only on a deployed tank.
        const tank = s.tanks[0];
        f.weaponSlot = tank ? 1 : 0;
        if (tank) {
          const [x, y, z] = tank.position,
            dx = p.position[0] - x,
            dz = p.position[2] - z,
            distance = Math.hypot(dx, dz);
          f.yaw = Math.atan2(dx, dz);
          f.pitch = Math.atan2(y - p.position[1] - 1.5, distance);
          if (distance < 6) f.buttons &= ~B.fire;
        }
      }
    }
    for (const e of g.tick().events) if (e.type === 'shot') shots++;
  }
  return [ticks / 30, s.kills, Number(!p.health), shots, Number(s.kills === 12)];
}
function benchmark() {
  // A staggered car park between the firing line and the approaching ranks.
  const parked = process.argv.includes('--parked')
    ? {
        models: ['midsize00', 'truck10'],
        cars: Array.from({ length: 50 }, (_, i): [number, number, number, number, number, number] => [
          i % 2,
          ((i % 8) - 3.5) * 6,
          -8 - 12 * Math.floor(i / 8),
          (i % 3) * 0.65,
          i,
          0,
        ]),
      }
    : undefined;
  const g = new Game(config(123, 4), {
    parked,
    mission: arena({
      weapons: ['carbine'],
      setup: [
        { spawn: { unit: 'levy', count: 1700, at: [-14, 0, -65], fixed: true } },
        { spawn: { unit: 'manAtArms', count: 550, at: [12, 0, -30], fixed: true } },
        { spawn: { unit: 'spearman', count: 500, at: [16, 0, -62], fixed: true } },
        { spawn: { unit: 'longbowman', count: 250, at: [-16, 0, -42], fixed: true } },
      ],
    }),
    buildings: [building(wall([-8, 1.5, -15]), wall([8, 1.5, -15]))],
  });
  const times: number[] = [];
  for (let i = 0; i < 780; i++) {
    for (let j = 0; j < 4; j++) {
      const p = g.s.players[j],
        f = g.s.kit[j].frame;
      p.health = 100;
      p.stance = 'stand';
      f.moveX = Math.sin(i / 52);
      f.yaw = 0.28 * Math.cos(i / 46 + j);
      f.buttons = B.fire | B.aim;
    }
    const t = performance.now();
    g.tick();
    if (i >= 120) times.push(performance.now() - t);
  }
  times.sort((a, b) => a - b);
  const pct = (n: number) => +times[Math.floor(n * times.length)].toFixed(3);
  console.log({
    active: g.crowd.count,
    parked: g.world.lot?.bodies.size,
    total: g.s.army.view.count,
    killed: g.s.kills,
    mean: +(times.reduce((s, x) => s + x) / times.length).toFixed(3),
    p50: pct(0.5),
    p95: pct(0.95),
    p99: pct(0.99),
    max: pct(0.999),
  });
}
benchmark();
const runs = Number(process.argv[2] ?? 15);
for (const [careful, armored] of [
  [true, false],
  [false, false],
  [true, true],
]) {
  let seconds = 0;
  const t = performance.now();
  console.log(careful ? 'careful' : 'novice', armored ? 'armor' : 'levy', 'seconds kills down% shots clear%');
  for (const id of WEAPONS) {
    const sums = [0, 0, 0, 0, 0];
    for (let seed = 1; seed <= runs; seed++) {
      const r = trial(id, careful, seed, armored);
      seconds += r[0];
      r.forEach((x, i) => (sums[i] += x));
    }
    console.log(id, ...sums.map((x, i) => +((x * (i === 2 || i === 4 ? 100 : 1)) / runs).toFixed(2)));
  }
  console.log('arena seconds / wall second', Math.round((seconds * 1000) / (performance.now() - t)));
}
