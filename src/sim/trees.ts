import type { Game } from './index.ts';
import type { Vec3 } from '../shared/types.ts';
import { STEM } from '../shared/trunks.ts';

// What a blast or a piece of a building brings down. Cars: shared/vehicle.ts. All of it goes through Trees.fell(), nothing else lets a tree fall. `g.s.felled` is part of the state and of every snapshot: rules, prediction and picture read that one list,
// so no trunk is ever gone in one of them and solid in the other. A grown tree stands: only something as big as a house brings it down.

/** Thin stems near a blast break and fall away from it. */
export function blastTrees(g: Game, o: Vec3, radius: number) {
  const t = g.world.trees!, reach = radius * 1.6, gone: [number, number, number][] = [];
  t.around(o[0], o[2], reach, (i, gap) => {
    // The picture cannot lay down a lamp yet (Driving, Sunday).
    if (i >= t.trees) return;
    const near = 1 - Math.max(0, gap) / reach, blast = 9e5 * near * near * (radius / 6) ** 2;
    if (t.gives(i) && blast > t.energy(i) && Math.abs(o[1] - t.data[i * 6 + 1]) < 4) gone.push([i, t.data[i * 6] - o[0], t.data[i * 6 + 2] - o[2]]);
  });
  for (const [i, x, z] of gone) if (t.gives(i)) t.fell(i, x, z);
}
/** So long is a piece, metres, that takes a grown tree down with it. */
const HUGE = 4,
  /** And so many lie at most, those that broke otherwise with them. */
  MOST = 110;
/** A piece of a building that slides or falls through trees knocks them over. */
export function treesTick(g: Game) {
  const c = g.world.course, t = g.world.trees!, pieces = c?.def.pieces;
  if (!c || !pieces) return;
  for (let n = 0; n < pieces.length; n++) {
    const p = pieces[n];
    if (p.light || p.gentle || p.hinge !== undefined || p.vehicle !== undefined || !c.moving(n)) continue;
    const [x0, z0, x1, z1] = c.bounds(n), wide = Math.max(x1 - x0, z1 - z0), gone: number[] = [];
    if (!(wide < 200)) continue;
    t.around((x0 + x1) / 2, (z0 + z1) / 2, Math.hypot(x1 - x0, z1 - z0) / 2, (i) => {
      const o = i * 6, r = t.data[o + 3];
      if (i >= t.trees || (wide < HUGE && r > STEM) || g.s.felled.length / 2 + gone.length >= MOST) return;
      if (c.overlap(t.data[o], t.data[o + 1] + 0.1, t.data[o + 2], r, 1.6) > 0.03 && c.found === n) gone.push(i);
    });
    if (!gone.length) continue;
    const was = c.poseAt(n, c.now - 6).p, is = c.poseAt(n, c.now).p;
    for (const i of gone) t.fell(i, is[0] - was[0], is[2] - was[2]);
  }
}
