// Two people with the same hands. Both find a man in 0.27 s, turn at 5 rad/s and have the same small sway. One uses
// his head: he keeps moving, steps out of what is announced, leaves smoke, and shoots the man who matters. The other
// stands in the street and shoots whoever is closest. What difficulty means is the distance between these two.
//   node --experimental-strip-types --no-warnings tests/sim/choice-bot.ts [seeds=16] [seconds=150]    prints the table
import { Button as B, type SimEvent } from '../../src/shared/types.ts';
import { unit as U } from '../../src/sim/state.ts';
import { town, type Difficulty, type Game } from './choice-world.ts';

export type Head = 'careful' | 'careless';
const turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const HARM = new Set<number>([U.hookman, U.netter, U.lantern, U.firePot, U.sapper, U.crossbowman, U.longbowman]);

export interface Taste {
  /** How far he shoots, and how near he does not. */
  reach?: number;
  from?: number;
  /** He would rather have this one: metres off the distance. */
  rather?: (slot: number) => number;
  /** He holds his fire. */
  peace?: boolean;
}
export function player(g: Game, k: number, head: Head, taste: Taste = {}) {
  let target = -1,
    ready = 0,
    pitch = 0,
    side = 1,
    dodge = -99,
    dive = 0,
    yaw = g.s.kit[k].frame.yaw;
  const p = g.s.players[k],
    was: [Float32Array, Float32Array][] = [];
  const smoked = (x: number, z: number) => {
    const dx = x - p.position[0],
      dz = z - p.position[2],
      l2 = Math.max(0.01, dx * dx + dz * dz);
    return g.s.smoke.some((c) => {
      const u = Math.max(0, Math.min(1, ((c.position[0] - p.position[0]) * dx + (c.position[2] - p.position[2]) * dz) / l2));
      return Math.hypot(p.position[0] + dx * u - c.position[0], p.position[2] + dz * u - c.position[2]) < c.radius * 0.8;
    });
  };
  /** What he heard and saw in the last tick. */
  return (events: readonly SimEvent[]) => {
    const f = g.s.kit[k].frame,
      a = g.s.army,
      v = a.view,
      t = g.s.time;
    was.push([v.x.slice(0, v.count), v.z.slice(0, v.count)]);
    if (was.length > 6) was.shift();
    f.buttons = f.moveX = f.moveY = 0;
    if (p.health <= 0) return;
    for (const e of events) if (e.type === 'rangedWarning' && e.player === p.id) dodge = t + 6;
    let best = -1,
      cost = 1e9,
      close = 0,
      blow = false,
      X = 0,
      Z = 0;
    for (let i = 0; i < v.count; i++) {
      if (!(a.hp[i] > 0) || v.pose[i] === 6) continue;
      const dx = v.x[i] - p.position[0],
        dz = v.z[i] - p.position[2],
        d = Math.hypot(dx, dz);
      if (d > (taste.reach ?? 45)) continue;
      if (d < 9 && !v.pose[i]) {
        X += dx / Math.max(1, d) / Math.max(1, d);
        Z += dz / Math.max(1, d) / Math.max(1, d);
      }
      if (d < 3) {
        close++;
        // An arm goes up. A quarter of a second later he knows.
        if (a.wind[i] > 0 && a.windup[i] - a.wind[i] > 7) blow = true;
      }
      const off = Math.abs(turn(Math.atan2(-dx, -dz) - yaw));
      if ((off > 1.1 && d > 6) || (d < (taste.from ?? 0) && d > 4)) continue;
      if (g.world.covered(p.position[0], p.position[1] + 1.6, p.position[2], v.x[i], v.y[i] + 1.35, v.z[i]) || smoked(v.x[i], v.z[i])) continue;
      let c = d + off * 5 - (i === target ? 3 : 0);
      if (head === 'careful') c -= (HARM.has(v.unit[i]) && d < 25 ? 9 : 0) + (v.unit[i] === U.sergeant ? 6 : 0) + (a.wind[i] ? 3 : 0);
      if (taste.rather) c -= taste.rather(i);
      if (c < cost) [best, cost] = [i, c];
    }
    // In a throng he does not start again with every step somebody takes.
    if (target >= 0 && best >= 0 && a.hp[target] > 0 && t < ready + 12 && cost < 8) best = target;
    if (best !== target) {
      target = best;
      ready = t + 8;
    }
    if (target >= 0 && was[0][0].length > target) {
      const dx = was[0][0][target] - p.position[0],
        dz = was[0][1][target] - p.position[2],
        d = Math.max(0.5, Math.hypot(dx, dz)),
        off = turn(Math.atan2(-dx, -dz) + Math.sin(t * 0.13 + k) * 0.018 - yaw);
      yaw += Math.max(-0.17, Math.min(0.17, off * 0.5));
      pitch += (Math.atan2(v.y[target] + 1.15 - p.position[1] - 1.55, d) - pitch) * 0.4;
      f.buttons = B.aim;
      if (!taste.peace && t > ready && Math.abs(off) < 0.05 + 0.2 / d && t % 12 < 5) f.buttons |= B.fire;
      if (d < 1.9 && t % 30 < 2) f.buttons |= B.melee;
    } else yaw += 0.05;
    f.yaw = yaw;
    f.pitch = pitch;
    p.reserve = Math.max(p.reserve, 60);
    if (head === 'careless') return;
    // Away from where they are, to one side, and never into a corner.
    const go = (x: number, z: number) => {
        f.moveX = Math.cos(yaw) * x - Math.sin(yaw) * z;
        f.moveY = -Math.sin(yaw) * x - Math.cos(yaw) * z;
      },
      free = (x: number, z: number) => !g.world.blocked(p.position[0] + x * 2, p.position[1] + 0.1, p.position[2] + z * 2, 0.35, 1.7) && Math.abs(p.position[0] + x * 2) < 47 && Math.abs(p.position[2] + z * 2) < 47;
    if (t % 95 === 0) side = -side;
    const fog = g.s.smoke.some((c) => Math.hypot(c.position[0] - p.position[0], c.position[2] - p.position[2]) < 11),
      l = Math.hypot(X, Z);
    let x = l > 0.02 ? -X / l : -Math.cos(yaw) * side * (t % 60 < 30 ? 1 : 0),
      z = l > 0.02 ? -Z / l : Math.sin(yaw) * side * (t % 60 < 30 ? 1 : 0);
    if (l > 0.02 || fog || t < dodge) {
      if (fog && l <= 0.02) [x, z] = [Math.sin(yaw), Math.cos(yaw)];
      let found = false;
      for (const o of [0.5, -0.5, 1.1, -1.1, 1.8, -1.8, 2.6, -2.6, Math.PI]) {
        const u = x * Math.cos(o * side) - z * Math.sin(o * side),
          w = x * Math.sin(o * side) + z * Math.cos(o * side);
        if (!free(u, w)) continue;
        go(u, w);
        found = true;
        break;
      }
      if (!found) go(x, z);
    } else go(x, z);
    if ((blow || close >= 3 || t === dodge - 4) && t > dive) {
      f.buttons = (f.buttons & ~(B.aim | B.fire)) | B.dive;
      dive = t + 40;
    }
  };
}

export interface Result {
  /** Seconds until he is down for the first time, or all of them. */
  lived: number;
  kills: number;
  damage: number;
  /** Men he puts down in a minute, while he lives. */
  pace: number;
}
/** Real blows, real health. One point a second comes back, in place of the first aid he does not know how to look for. */
export function match(difficulty: Difficulty, head: Head, seed: number, seconds = 150, more: Parameters<typeof town>[0] = {}): Result {
  const g = town({ difficulty, seed, mission: { weapons: ['carbine', 'knife'] }, act: { pressure: { limit: 12, every: [10, 16], rest: [12, 18], specials: false, mobs: false } }, ...more }),
    p = g.s.players[0],
    bot = player(g, 0, head);
  let events: readonly SimEvent[] = [],
    damage = 0,
    t = 0;
  for (; t < seconds * 30; t++) {
    bot(events);
    ({ events } = g.tick());
    for (const e of events) if (e.type === 'playerHurt') damage += e.amount;
    if (p.health <= 0) break;
    p.health = Math.min(100, p.health + 1 / 30);
  }
  return { lived: t / 30, kills: g.s.kills, damage, pace: (g.s.kills * 1800) / Math.max(300, t) };
}
export function series(difficulty: Difficulty, head: Head, seeds: number, seconds = 150, more?: Parameters<typeof town>[0]) {
  const all = Array.from({ length: seeds }, (_, i) => match(difficulty, head, i + 1, seconds, more)),
    mean = (k: keyof Result) => +(all.reduce((s, r) => s + r[k], 0) / seeds).toFixed(1);
  return { difficulty, head, alive: Math.round((all.filter((r) => r.lived >= seconds).length / seeds) * 100), lived: mean('lived'), pace: mean('pace'), perMinute: +((all.reduce((s, r) => s + r.damage, 0) / all.reduce((s, r) => s + r.lived, 0)) * 60).toFixed(1) };
}
if (process.argv[1]?.endsWith('choice-bot.ts')) {
  const [seeds = 16, seconds = 150] = process.argv.slice(2).map(Number);
  for (const difficulty of ['easy', 'regular', 'hard'] as const) for (const head of ['careful', 'careless'] as const) console.log(JSON.stringify(series(difficulty, head, seeds, seconds)));
}
