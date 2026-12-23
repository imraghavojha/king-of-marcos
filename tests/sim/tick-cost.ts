// What a whole tick costs with 300 awake men, on the real Arba level.
//   node --experimental-strip-types --no-warnings tests/sim/tick-cost.ts [players=4] [runs=4] [parts]
// The same game is played several times. A tick does the same work each time, so the least time
// of all runs is its real cost, whatever else this machine is doing.
import { level } from '../missions/m1/level.ts';
import { Game, type Mission } from '../../src/sim/index.ts';
import { Field, Land } from '../../src/sim/land.ts';
import { Crowd } from '../../src/sim/navigation.ts';
import { Detour } from '../../src/sim/detour.ts';
import { Columns, Storeys } from '../../src/sim/floors.ts';
import { World } from '../../src/sim/world.ts';
import type { UnitId, Vec3 } from '../../src/shared/types.ts';

const [players = 4, runs = 4] = process.argv.slice(2).filter((a) => a !== 'parts').map(Number),
  parts = process.argv.includes('parts');
const AWAKE = 300,
  WARM = 90,
  TICKS = 750;
const middle: Vec3 = [3540, -32.1, -341];
const mission: Mission = {
  id: 'tick-cost',
  day: 0,
  contingent: 'pilgrims',
  start: middle,
  objectives: [],
  areas: { complex: { center: [3525, -28, -325], radius: 95, height: 14 } },
  acts: [{ id: 'all', region: ['complex'], beacon: [3600, -32.5, -360], pressure: { limit: 0 }, done: () => false }],
};
const units: UnitId[] = ['levy', 'manAtArms', 'spearman', 'levy', 'penitent', 'crossbowman', 'levy', 'knight', 'netter', 'pavise'];
const city = level(mission);

const spent: Record<string, number> = {},
  calls: Record<string, number> = {};
if (parts)
  for (const [name, type, method] of [
    ['ray', World, 'ray'],
    ['blocked', World, 'blocked'],
    ['ground', World, 'groundHeight'],
    ['columns', Columns, 'get'],
    ['expand', Storeys, 'expand'],
    ['detour', Detour, 'find'],
    ['spread', Land, 'spread'],
    ['corners', Land, 'corners'],
    ['field', Field, 'go'],
    ['wide', Crowd, 'prepare'],
    ['refresh', Land, 'refresh'],
    ['grow', Land, 'grow'],
    ['near', Land, 'near'],
  ] as [string, { prototype: any }, string][]) {
    const old = type.prototype[method];
    type.prototype[method] = function (...a: unknown[]) {
      const t = performance.now(),
        r = old.apply(this, a);
      spent[name] = (spent[name] ?? 0) + performance.now() - t;
      calls[name] = (calls[name] ?? 0) + 1;
      return r;
    };
  }

function play() {
  const g = new Game(
    { mission: mission.id, seed: 7, players: Array.from({ length: players }, (_, id) => ({ id, character: 'raghav', name: '' })) },
    { mission, ...city },
  );
  const { land } = g,
    a = g.s.army,
    v = a.view,
    home = land.near(middle, 12),
    n = land.spread(home, 75),
    around = Int32Array.from(land.reached.subarray(0, n)),
    posts = g.s.players.map((_, i) => land.point(around[i * 40]));
  const ms = new Float64Array(TICKS),
    detail: string[] = [];
  let seed = 1;
  const next = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let t = -WARM; t < TICKS; t++) {
    if (t % 30 === 0) {
      // Everybody who fell is replaced, so that there are always 300.
      let awake = 0;
      for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && !v.pose[i] && !a.passive[i]) awake++;
      for (; awake < AWAKE && v.count < 2900; awake++)
        g.runtime.act({
          spawn: { unit: units[awake % units.length], at: land.point(around[Math.floor(n * (0.12 + 0.88 * next()))]), fixed: true, group: 'crowd' },
        });
    }
    g.s.players.forEach((p, i) => {
      p.health = 100;
      if (p.stance === 'downed' || p.stance === 'dead') p.stance = 'stand';
      p.ammo = 10;
      // They pace up and down a little, as people in a fight do. This is what makes paths go stale.
      const step = Math.sin((t + i * 50) / 40) * 2;
      p.position = [posts[i][0] + step, p.position[1], posts[i][2]];
      g.input(i, { seq: t + WARM, moveX: 0, moveY: 0, yaw: t * 0.02 + i * 1.6, pitch: 0, buttons: (t + i * 7) % 20 < 3 ? 1 : 0, weaponSlot: 0 });
    });
    for (const k in spent) spent[k] = calls[k] = 0;
    const began = performance.now();
    g.tick();
    if (t < 0) continue;
    ms[t] = performance.now() - began;
    if (parts) detail[t] = Object.keys(spent).filter((k) => spent[k] > 0.05).map((k) => `${k} ${spent[k].toFixed(2)} (${calls[k]})`).join('  ');
  }
  return { ms, detail };
}

const best = new Float64Array(TICKS).fill(Infinity),
  detail: string[] = [];
for (let r = 0; r < runs; r++) {
  const run = play();
  run.ms.forEach((x, t) => {
    if (x >= best[t]) return;
    best[t] = x;
    detail[t] = run.detail[t];
  });
}
const sorted = [...best].sort((x, y) => x - y),
  at = (q: number) => sorted[Math.floor(sorted.length * q)].toFixed(2);
console.log(`${players} players, ${AWAKE} awake: mean ${(sorted.reduce((x, y) => x + y) / TICKS).toFixed(2)}  p50 ${at(0.5)}  p95 ${at(0.95)}  p99 ${at(0.99)}  max ${sorted.at(-1)!.toFixed(1)} ms`);
if (parts) {
  const order = [...best.keys()].sort((x, y) => best[y] - best[x]);
  for (const t of [...order.slice(0, 5), order[TICKS >> 1]]) console.log(`  tick ${t}: ${best[t].toFixed(1)} ms  ${detail[t]}`);
}
