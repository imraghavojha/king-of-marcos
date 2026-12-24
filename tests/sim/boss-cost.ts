// What somebody at the head of the army costs in a tick, with 300 awake men around him on the real Arba level, as in tick-cost.ts.
//   node --experimental-strip-types --no-warnings tests/sim/boss-cost.ts [players=4] [runs=3]
// Every game is played several times, with nobody, and with each boss in turn. The least time of each tick counts. About a minute.
import { level } from '../missions/m1/level.ts';
import { Game, type Mission, type MissionContext } from '../../src/sim/index.ts';
import { archivist } from '../../src/sim/bosses/archivist.ts';
import { study } from '../../src/sim/bosses/champion.ts';
import { herald } from '../../src/sim/bosses/herald.ts';
import { rider } from '../../src/sim/bosses/rider.ts';
import type { UnitId, Vec3 } from '../../src/shared/types.ts';

const [players = 4, runs = 3] = process.argv.slice(2).map(Number), AWAKE = 300, WARM = 90, TICKS = 450;
const M: Vec3 = [3540, -32.1, -341], at = (x: number, z: number): Vec3 => [M[0] + x, M[1], M[2] + z];
const WHO: Record<string, (c: MissionContext) => void> = {
  nobody: () => {},
  archivist: (c) => archivist(c, { floor: M[1], way: [at(8, 0), at(-8, 4), at(0, -9)], book: at(3, 3), desk: at(0, 5) }),
  rider: (c) => rider(c, { at: at(12, 0), field: { center: M, radius: 25 }, through: [at(20, 0), at(0, 20), at(-20, 0)], inside: () => false }),
  herald: (c) => herald(c, { desk: at(0, 0), marks: [at(4, 0), at(-4, 0)], empty: at(-5, 3), wings: [at(-8, 0), at(8, 0)], radius: 14, door: at(0, -10) }),
  study: (c) => study(c, { at: at(12, 0), middle: M }),
};
const units: UnitId[] = ['levy', 'manAtArms', 'spearman', 'levy', 'penitent', 'crossbowman', 'levy', 'knight', 'netter', 'pavise'];
let own = 0, run: (c: MissionContext) => void = WHO.nobody;
const mission: Mission = {
  id: 'boss-cost', day: 0, contingent: 'pilgrims', start: M, objectives: [], areas: { complex: { center: [3525, -28, -325], radius: 95, height: 14 } },
  acts: [{ id: 'all', region: ['complex'], beacon: null, quiet: true, beats: [{ id: 'boss', when: (c) => { const t = performance.now(); run(c); own = performance.now() - t; return false; }, actions: [] }], done: () => false }],
};
const city = level(mission);
function play(all: Float64Array, his: Float64Array) {
  const g = new Game({ mission: mission.id, seed: 7, players: Array.from({ length: players }, (_, id) => ({ id, character: 'raghav' as const, name: '' })) }, { mission, ...city });
  const { land } = g, a = g.s.army, v = a.view, home = land!.near(M, 12), n = land!.spread(home, 75), around = Int32Array.from(land!.reached.subarray(0, n)), posts = g.s.players.map((_, i) => land!.point(around[i * 40]));
  let seed = 1, size = 0;
  const next = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let t = -WARM; t < TICKS; t++) {
    if (t % 30 === 0) {
      let awake = 0;
      for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && !v.pose[i] && !a.passive[i]) awake++;
      for (; awake < AWAKE && v.count < 2900; awake++) g.runtime.act({ spawn: { unit: units[awake % units.length], at: land!.point(around[Math.floor(n * (0.12 + 0.88 * next()))]), fixed: true, group: 'crowd' } });
    }
    g.s.players.forEach((p, i) => {
      p.health = 100;
      if (p.stance === 'downed' || p.stance === 'dead') p.stance = 'stand';
      p.position = [posts[i][0] + Math.sin((t + i * 50) / 40) * 2, p.position[1], posts[i][2]];
      p.velocity = [Math.cos((t + i * 50) / 40) * 1.5, 0, 0];
      g.input(i, { seq: t + WARM, moveX: 0, moveY: 0, yaw: t * 0.02 + i * 1.6, pitch: 0, buttons: 0, weaponSlot: 0 });
    });
    const began = performance.now();
    g.tick();
    if (t < 0) continue;
    all[t] = Math.min(all[t], performance.now() - began);
    his[t] = Math.min(his[t], own);
  }
  for (const [k, x] of Object.entries(g.s.counters)) if (/^(boss|grip|floor)\//.test(k)) size += k.length + String(x).length + 4;
  return size;
}
const say = (x: Float64Array) => { const s = [...x].sort((p, q) => p - q), q = (k: number) => s[Math.floor(s.length * k)].toFixed(3); return `mean ${(s.reduce((p, y) => p + y) / s.length).toFixed(3)}  p95 ${q(0.95)}  p99 ${q(0.99)}  max ${s.at(-1)!.toFixed(2)}`; };
console.log(`${players} players, ${AWAKE} awake, ${TICKS} ticks, ${runs} runs, ms`);
for (const [name, who] of Object.entries(WHO)) {
  const all = new Float64Array(TICKS).fill(Infinity), his = new Float64Array(TICKS).fill(Infinity);
  let size = 0;
  run = who;
  for (let r = 0; r < runs; r++) size = play(all, his);
  console.log(`${name.padEnd(10)} whole tick ${say(all)}   |   he alone ${say(his)}   |   saved ${size} bytes, sent 0`);
}
