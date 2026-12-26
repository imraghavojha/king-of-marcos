import type { Game } from './index.ts';
import { unit as U, counter } from './state.ts';
import { guardOf } from './pressure.ts';

// A shield wall is one thing with a front, not many men with shields. Its front
// steps forward on a beat, turns slowly, and closes up when somebody falls. Whoever
// gets round the end of it finds men looking the wrong way.

export interface Wall {
  x: number;
  z: number;
  yaw: number;
  /** Tick of the last count. A wall nobody belongs to any more is forgotten. */
  seen: number;
}
const BEAT = 24,
  STEP = 1,
  WIDTH = 0.8,
  FILES = 9,
  EVERY = 8;
const men = new Int16Array(96),
  side = new Float32Array(96);
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

export function wallTick(g: Game) {
  const s = g.s;
  if (s.time % EVERY || s.duel?.accepted) return;
  const a = s.army,
    b = a.view,
    c = g.crowd,
    w = g.world;
  for (let k = 0; k < s.players.length; k++) {
    const p = s.players[k],
      q = p.position;
    let wall = s.walls[p.id] as Wall | undefined;
    if (wall && s.time - wall.seen > 45) {
      delete s.walls[p.id];
      wall = undefined;
      // Broken ground broke it. They come on as they are before they try again.
      guardOf(g, p).wall = s.time + 240;
    }
    if (!p.health || (!wall && s.time < guardOf(g, p).wall)) continue;
    let n = 0,
      shields = 0,
      mx = 0,
      mz = 0;
    for (let j = 0; j < c.count && n < 96; j++) {
      const i = c.index[j];
      if (c.distance[i] > 27) break;
      const u = b.unit[i];
      if (c.near[i] !== k || !a.hp[i] || (u !== U.manAtArms && u !== U.spearman) || (u === U.manAtArms && !b.shield[i])) continue;
      // The contingents have ways of their own (manner.ts).
      if (b.flags[i] >> 5 || a.band[i] || a.passive[i] || a.panic[i] || a.rage[i] || a.sent[i] || a.climb[i] || a.stun[i] || a.deaf[i] > s.time || a.boss[i] || a.deck[i] || a.detour[i]) continue;
      if (Math.abs(b.y[i] - q[1]) > 1.6) continue;
      // An existing wall takes only those who are already on its side of the field.
      if (wall && (b.x[i] - q[0]) * (wall.x - q[0]) + (b.z[i] - q[2]) * (wall.z - q[2]) < 0) continue;
      if (wall && (b.x[i] - wall.x) ** 2 + (b.z[i] - wall.z) ** 2 > 100) continue;
      if (u === U.manAtArms) {
        shields++;
        mx += b.x[i];
        mz += b.z[i];
      }
      men[n++] = i;
    }
    if (shields < 4) continue;
    mx /= shields;
    mz /= shields;
    if (!wall) {
      if (Math.hypot(mx - q[0], mz - q[2]) < 5) continue;
      if (w.covered(mx, q[1] + 1.2, mz, q[0], q[1] + 1.2, q[2])) continue;
      wall = s.walls[p.id] = { x: mx, z: mz, yaw: Math.atan2(mx - q[0], mz - q[2]), seen: s.time };
      counter(s, 'wall/formed');
    }
    const dx = q[0] - wall.x,
      dz = q[2] - wall.z,
      d = Math.hypot(dx, dz);
    // It needs open ground. Otherwise everyone goes back to finding his own way.
    if (w.covered(wall.x, q[1] + 1.2, wall.z, q[0], q[1] + 1.2, q[2])) continue;
    // He turns his back on them and goes. A wall catches nobody, so they break it up and run (chase.ts).
    if ((dx * p.velocity[0] + dz * p.velocity[2]) / Math.max(1, d) > 3) continue;
    // Left standing with nobody near it, it moves to its men.
    if ((mx - wall.x) ** 2 + (mz - wall.z) ** 2 > 30) {
      wall.x = mx;
      wall.z = mz;
    }
    wall.seen = s.time;
    const turn = wrap(Math.atan2(-dx, -dz) - wall.yaw);
    wall.yaw = wrap(wall.yaw + Math.max(-0.11, Math.min(0.11, turn)));
    const fx = -Math.sin(wall.yaw),
      fz = -Math.cos(wall.yaw);
    // Most of the time it stands with the front. Then it comes, all of it.
    // Close enough for a sword, which reaches 1.87 m, and not only for the spears behind.
    const stop = s.time % 780 > 400 ? 1.55 : 11;
    if (s.time % BEAT === 0 && (d > stop || d < stop - 1)) {
      // After a push it goes back the way it came, step by step, faces to the enemy.
      const step = d > stop ? Math.min(STEP, d - 1.4) : -0.9;
      wall.x += fx * step;
      wall.z += fz * step;
    }
    // Shields in the first rows, spears over their shoulders.
    let placed = 0;
    for (const kind of [U.manAtArms, U.spearman]) {
      let m = 0;
      for (let j = 0; j < n; j++) {
        const i = men[j];
        if (b.unit[i] !== kind) continue;
        const v = -(b.x[i] - wall.x) * fz + (b.z[i] - wall.z) * fx;
        // Insertion keeps each man near his neighbours when the line closes up.
        let at = placed + m++;
        while (at > placed && side[at - 1] > v) {
          side[at] = side[at - 1];
          ranks[at] = ranks[at - 1];
          at--;
        }
        side[at] = v;
        ranks[at] = i;
      }
      const from = kind === U.manAtArms ? 0 : Math.ceil(shields / FILES),
        rows = Math.ceil(m / FILES);
      for (let j = 0; j < m; j++) {
        // Neighbours by side, dealt into rows, so nobody has to cross the line.
        const row = j % rows,
          file = Math.floor(j / rows),
          wide = Math.ceil((m - row) / rows),
          i = ranks[placed + j];
        const v = (file - (wide - 1) / 2) * WIDTH,
          back = (from + row) * 0.95;
        const x = wall.x - fz * v - fx * back,
          z = wall.z + fx * v - fz * back;
        if (w.blocked(x, q[1] + 0.1, z, 0.28, 1.6)) continue;
        a.slotX[i] = x;
        a.slotZ[i] = z;
        a.slotYaw[i] = wall.yaw;
        a.slotUntil[i] = s.time + EVERY + 2;
      }
      placed += m;
    }
  }
}
const ranks = new Int16Array(96);
