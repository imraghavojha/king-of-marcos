// Eight men against somebody who can shoot. `node --experimental-strip-types tests/sim/squads.ts` prints the table.
import { Game } from '../../src/sim/index.ts';
import { Button as B, type UnitId, type Vec3 } from '../../src/shared/types.ts';
import { arena, building, config, wall } from './arenas.ts';

const turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
export const EIGHT: UnitId[] = ['sergeant', 'manAtArms', 'manAtArms', 'levy', 'levy', 'spearman', 'spearman', 'crossbowman'];
/**
 * Fifteen seconds, in which a squad attacks. Afterwards only the last marksman would count.
 * still: he stands and turns. moves: he backs away and to the side, and dives when they are close.
 * A good shot, not a machine: 0.27 s to find a new man, 5 rad/s at most, a little sway, his hand 0.17 s behind
 * his target, and only at what he can see, which is nothing through smoke.
 */
export function squad(way: 'still' | 'moves', seed = 1, units = EIGHT, seconds = 15) {
  const blocks: Vec3[] = [[-9, 0.7, -9], [8, 0.7, -11], [-13, 0.7, 3], [12, 0.7, 4], [2, 0.7, -16], [-4, 0.7, 12], [7, 0.7, 13]];
  const g = new Game(config(seed), {
    capacity: 32,
    mission: arena({ weapons: ['carbine'], setup: units.map((unit, i) => ({ spawn: { unit, at: [(i - 3.5) * 1.3, 0, -21 - (i % 2) * 1.5] as Vec3, fixed: true, group: 'squad' } })) }),
    buildings: [building(...blocks.map((at, i) => wall(at, [1.5, 0.75, 0.35], { health: 1e6, yaw: i * 0.8 })))],
  });
  const p = g.s.players[0],
    f = g.s.kit[0].frame,
    a = g.s.army,
    v = a.view;
  let target = -1,
    ready = 0,
    pitch = 0,
    damage = 0,
    dead = -1,
    worst = 0,
    sides = 0,
    side = 1,
    dive = 0;
  const was: [Float32Array, Float32Array][] = [];
  const smoked = (x: number, z: number) => {
    const dx = x - p.position[0],
      dz = z - p.position[2],
      l2 = dx * dx + dz * dz;
    return (g.s.smoke ?? []).some((c) => {
      const u = Math.max(0, Math.min(1, ((c.position[0] - p.position[0]) * dx + (c.position[2] - p.position[2]) * dz) / l2));
      return Math.hypot(p.position[0] + dx * u - c.position[0], p.position[2] + dz * u - c.position[2]) < c.radius * 0.8;
    });
  };
  const log: [number, number][] = [],
    from = new Set<number>();
  let t = 0;
  for (; t < seconds * 30; t++) {
    was.push([v.x.slice(0, v.count), v.z.slice(0, v.count)]);
    if (was.length > 6) was.shift();
    let best = -1,
      cost = 1e9;
    for (let i = 0; i < v.count; i++) {
      if (!(a.hp[i] > 0) || g.world.covered(p.position[0], 1.6, p.position[2], v.x[i], 1.35, v.z[i]) || smoked(v.x[i], v.z[i])) continue;
      const dx = v.x[i] - p.position[0],
        dz = v.z[i] - p.position[2],
        d = Math.hypot(dx, dz),
        off = Math.abs(turn(Math.atan2(-dx, -dz) - f.yaw));
      // Behind him he only notices those who are close or shout.
      if (off > 1.1 && d > 6) continue;
      const c = d + off * 5 - (i === target ? 3 : 0);
      if (c < cost) [best, cost] = [i, c];
    }
    if (best !== target) {
      target = best;
      ready = t + 8;
    }
    f.buttons = 0;
    f.moveX = f.moveY = 0;
    if (target >= 0) {
      const dx = was[0][0][target] - p.position[0],
        dz = was[0][1][target] - p.position[2],
        d = Math.hypot(dx, dz),
        sway = Math.sin(t * 0.13 + seed) * 0.018,
        off = turn(Math.atan2(-dx, -dz) + sway - f.yaw);
      f.yaw += Math.max(-0.17, Math.min(0.17, off * 0.5));
      pitch += (Math.atan2(1.15 - 1.55, d) - pitch) * 0.4;
      f.pitch = pitch;
      f.buttons = B.aim;
      if (t > ready && Math.abs(off) < 0.05 + 0.2 / d && t % 12 < 5) f.buttons |= B.fire;
      if (d < 1.7 && t % 30 < 2) f.buttons |= B.melee;
      if (way === 'moves') {
        if (t % 95 === 0) side = -side;
        f.moveX = side;
        f.moveY = d < 9 ? -1 : 0;
        const close = [...Array(v.count).keys()].filter((i) => a.hp[i] > 0 && Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]) < 2.6).length;
        if (close >= 2 && t > dive) {
          f.buttons = B.dive;
          dive = t + 70;
        }
      }
    } else f.yaw += 0.05;
    const reserve = (p.reserve = 90);
    void reserve;
    for (const e of g.tick().events)
      if (e.type === 'playerHurt') {
        damage += e.amount;
        log.push([t, e.amount]);
        from.add(Math.floor(turn(Math.atan2(e.from[0] - p.position[0], e.from[2] - p.position[2])) / (Math.PI / 2)));
        if (dead < 0 && damage >= 100) dead = t / 30;
      }
    if (p.health > 0) p.health = 100;
    if (!a.hp.slice(0, v.count).some((h) => h > 0)) break;
  }
  for (const [u] of log) worst = Math.max(worst, log.filter(([w]) => w >= u && w < u + 30).reduce((n, e) => n + e[1], 0));
  sides = from.size;
  return { damage, dead, kills: g.s.kills, lasted: +(t / 30).toFixed(1), worst, sides, counters: g.s.counters };
}
export function squads(way: 'still' | 'moves', units = EIGHT, n = 24) {
  const runs = Array.from({ length: n }, (_, i) => squad(way, i + 1, units)),
    mean = (pick: (r: (typeof runs)[number]) => number) => +(runs.reduce((x, r) => x + pick(r), 0) / n).toFixed(1);
  return {
    way,
    men: units.length,
    damage: mean((r) => r.damage),
    median: runs.map((r) => r.damage).sort((x, y) => x - y)[n >> 1],
    diesPercent: Math.round((100 * runs.filter((r) => r.dead >= 0).length) / n),
    clearedAfter: mean((r) => r.lasted),
    kills: mean((r) => r.kills),
    worstSecond: Math.max(...runs.map((r) => r.worst)),
    sides: mean((r) => r.sides),
  };
}
if (process.argv[1]?.endsWith('squads.ts')) {
  for (const way of ['still', 'moves'] as const) {
    console.log(JSON.stringify(squads(way)));
    console.log(JSON.stringify(squads(way, EIGHT.slice(0, 4))));
  }
}
