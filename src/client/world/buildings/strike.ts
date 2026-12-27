import type { Panel } from '../../../shared/city.ts';
import { TICK_RATE } from '../../../shared/constants.ts';
import { toWorld, type Course } from '../../../shared/course.ts';
import type { SimEvent, Vec3 } from '../../../shared/types.ts';
import type { ClientContext } from '../../core/context.ts';
import { drawnAt } from './carry.ts';

// Storage budget: prepare only the masonry in the paths of scripted blows.
// World metres, like the missions' selection boxes. Never depend on panel numbers.
// These select work at load only. No hit can be triggered here.
const sites: Record<string, [number, number, number, number][]> = {
  'square-ne': [[-179.7, -18.3, 667.3, 3], [-179.6, -23.1, 667.3, 2]],
  courthouse: [
    [-179.3, -10.1, 723, 2.4],
    [-181.5, -11.5, 709.1, 1.2],
  ],
  'lbj-garage': [[-611.1, 25.3, -47.3, 1.2]],
  'landmark-ingram': [[-652.7, -2.6, 244.5, 5]],
  'landmark-rec': [
    [-1209.5, 23, 75.8, 1.2],
    [-1182.6, 22.7, 73.5, 1.2],
  ],
};
export function expected(hero: string) {
  const at = sites[hero];
  return at && ((p: Panel) => at.some(([x, y, z, r]) => Math.hypot(p.center[0] - x, p.center[1] - y, p.center[2] - z) < r));
}

export interface Strike {
  at: Vec3;
  direction: Vec3;
  tick: number;
  seam?: number;
}
type Break = Extract<SimEvent, { type: 'panelBreak' }>;
const ready = new WeakMap<ClientContext, Set<number>>();
export function prepared(ctx: ClientContext, id: number, panel: number) {
  const set = ready.get(ctx) ?? new Set<number>();
  set.add(id * 65536 + panel);
  ready.set(ctx, set);
}
const empty = new Map<SimEvent, Strike>();
const cached = new WeakMap<SimEvent[], { ctx: ClientContext; result: Map<SimEvent, Strike> }>();

/** Sweep the moving blocks against the walls. A script may open the route a few
 * ticks early to keep the player's feet safe. Use the first contact in the picture. */
export function contact(course: Course, clock: number, walls: Panel[]): Strike | undefined {
  let first: Strike | undefined;
  const span = 0.26 * TICK_RATE;
  for (const [i, piece] of (course.def.pieces ?? []).entries()) {
    if (!course.moving(i, clock) || course.state.gone.includes(i)) continue;
    const pose = course.path(i, clock),
      next = course.path(i, clock + span);
    for (const block of piece.blocks) {
      if (block.pitch || block.yaw || block.look === 'none') continue;
      const [w, h, d] = block.half;
      if (Math.max(w, h, d) < 0.45) continue;
      const start = toWorld(pose, block.at),
        end = toWorld(next, block.at);
      const dx = end[0] - start[0],
        dy = end[1] - start[1],
        dz = end[2] - start[2],
        speed = Math.hypot(dx, dy, dz);
      if (speed < 0.28) continue;
      for (const wall of walls) {
        const [X, Y, Z] = wall.center,
          [W, H, D] = wall.half,
          c = Math.cos(wall.yaw),
          s = Math.sin(wall.yaw);
        if (Math.abs(start[0] - X) > w + h + d + W + D + speed || Math.abs(start[2] - Z) > w + h + d + W + D + speed) continue;
        // Intersect the travel intervals on the axes of both boxes.
        let enter = 0,
          leave = 1;
        const r = pose.r;
        const slab = (a: number, b: number, k: number) => {
          const q = a * (start[0] - X) + b * (start[1] - Y) + k * (start[2] - Z),
            v = a * dx + b * dy + k * dz;
          const radius =
            W * Math.abs(a * c - k * s) +
            H * Math.abs(b) +
            D * Math.abs(a * s + k * c) +
            w * Math.abs(a * r[0] + b * r[1] + k * r[2]) +
            h * Math.abs(a * r[3] + b * r[4] + k * r[5]) +
            d * Math.abs(a * r[6] + b * r[7] + k * r[8]);
          if (Math.abs(v) < 1e-6) {
            if (Math.abs(q) > radius) leave = -1;
            return;
          }
          enter = Math.max(enter, -q / v - radius / Math.abs(v));
          leave = Math.min(leave, -q / v + radius / Math.abs(v));
        };
        slab(c, 0, -s);
        slab(0, 1, 0);
        slab(s, 0, c);
        for (let j = 0; j < 9; j += 3) slab(r[j], r[j + 1], r[j + 2]);
        const tick = clock + span * enter;
        if (enter > leave || (first && first.tick <= tick)) continue;
        const x = start[0] + dx * enter - X,
          z = start[2] + dz * enter - Z;
        const u = Math.max(-W, Math.min(W, c * x - s * z)),
          v = Math.max(-D, Math.min(D, s * x + c * z));
        first = {
          tick,
          seam: wall.yaw,
          at: [X + c * u + s * v, Math.max(Y - H, Math.min(Y + H, start[1] + dy * enter)), Z - s * u + c * v],
          direction: [dx / speed, dy / speed, dz / speed],
        };
      }
    }
  }
  return first;
}

/** Combat dust and the falling stones share a clock and a single origin per breach. */
export function strikes(batch: SimEvent[], ctx: ClientContext) {
  if (!batch.length) return empty;
  const available = ready.get(ctx);
  if (!available || !batch.some(e => e.type === 'panelBreak' && e.impulse[1] === -10 && !e.impulse[0] && !e.impulse[2])) return empty;
  const found = cached.get(batch);
  if (found?.ctx === ctx) return found.result;
  const result = new Map<SimEvent, Strike>(),
    world = ctx.level?.world,
    course = world?.course;
  cached.set(batch, { ctx, result });
  if (!world || !course) return result;
  // The second scripted blow opens the door behind the porch. It already
  // has torn sheets and stage dust. Keep the ordinary projectile response
  // everywhere else, including player damage at the same address.
  if (ctx.level?.mission.id === '14-office-hours') {
    const door = batch.find(e => e.type === 'explosion' && e.kind === 'boulder' &&
      Math.hypot(e.position[0] + 655, e.position[1] + 4.4, e.position[2] - 236.4) < 0.2);
    if (door?.type === 'explosion') {
      const hit: Strike = { tick: drawnAt(ctx, course), at: door.position, direction: [0, 0, 0] };
      for (const e of batch) {
        if (e.type !== 'panelBreak' || e.impulse[1] !== -10 || e.impulse[0] || e.impulse[2]) continue;
        if (Math.hypot(e.point[0] - hit.at[0], e.point[2] - hit.at[2]) > 8) continue;
        result.set(e, hit);
        result.set(door, hit);
      }
    }
  }
  const groups = new Map<number, { wall: Panel; event: Break }[]>();
  for (const e of batch) {
    if (e.type !== 'panelBreak' || !available.has(e.building * 65536 + e.panel) || e.impulse[1] !== -10 || e.impulse[0] || e.impulse[2]) continue;
    const base = world.panelBase(e.building),
      wall = base === undefined ? undefined : world.boxes[base + e.panel]?.panel;
    if (!wall || (wall.kind !== 'wall' && wall.kind !== 'parapet')) continue;
    const group = groups.get(e.building) ?? [];
    group.push({ wall, event: e });
    groups.set(e.building, group);
  }
  for (const group of groups.values()) {
    const clock = drawnAt(ctx, course),
      wall = group[0].wall;
    const hit: Strike = contact(
      course,
      clock,
      group.map((g) => g.wall),
    ) ?? { at: wall.center, tick: clock, seam: wall.yaw, direction: [-Math.sin(wall.yaw), 0, -Math.cos(wall.yaw)] as Vec3 };
    for (const g of group) result.set(g.event, hit);
    for (const e of batch)
      if (e.type === 'explosion' && e.kind === 'boulder' && Math.hypot(e.position[0] - hit.at[0], e.position[1] - hit.at[1], e.position[2] - hit.at[2]) < e.radius + 1)
        result.set(e, hit);
  }
  return result;
}
