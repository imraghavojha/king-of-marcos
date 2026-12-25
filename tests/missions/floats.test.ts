import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { toLocal, toWorld, type Course } from '../../src/shared/course.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { arena, config } from '../sim/arenas.ts';

// Nothing floats after the last key. Whatever has moved lies on the ground, leans on a building, or on another piece that does.
// FLOATS=09 node --test --experimental-strip-types tests/missions/floats.test.ts   only one mission, with every piece named

const built = existsSync('assets/built/city');
/** So far apart one still takes it for touching: rubble and dust lie in the gap. */
const GAP = 0.35;
/** Pieces that hang or swim on purpose, and from what. */
const LOFT = 'on ropes out of the loft of the theatre', SPAN = 'on the truss under the roof, like the board beside it';
const HANGS: Record<string, string> = {
  ...Object.fromEntries([2, 3, 8, 12, 16, 21, 24, 25, 30].map((i) => ['05-still-water/plank' + i, 'the end that stays up lies on piles the stage puts there (walkPile)'])),
  '06-home-court/span': SPAN, '06-home-court/shutWest': SPAN, '06-home-court/shutEast': SPAN,
  ...Object.fromEntries(['ship', 'tree/0', 'tree/1', 'tree/2', 'tree/3', 'tower/0', 'tower/1', 'castle/1', 'castle/2', 'blade/0', 'blade/1', 'blade/2'].map((id) => ['08-command-performance/' + id, LOFT])),
  '09-top-down/stones': 'on the rope of the lift: they are its counterweight',
};
export const COURSES = ['yard-corner', 'yard-deck', 'yard-hunted', 'yard-street', 'yard-tower', '01-quiet-hours', '02-toll-road', '03-dine-in', '04-new-year', '05-still-water', '06-home-court', '07-high-water', '08-command-performance', '09-top-down', '10-epiphany', '11-last-mile', '12-quiet-floor', '13-bus-loop', '14-office-hours', '15-open-gym', '16-first-day'];

/** Points all over the skin of a block, none further than a metre from the next. */
function skin(c: Course, i: number, tick: number): Vec3[] {
  const pose = c.pose(i, tick), out: Vec3[] = [];
  for (const b of c.def.pieces![i].blocks) {
    const n = b.half.map((h) => Math.min(24, Math.max(1, Math.ceil(2 * h)))), cy = Math.cos(b.yaw ?? 0), sy = Math.sin(b.yaw ?? 0), cp = Math.cos(b.pitch ?? 0), sp = Math.sin(b.pitch ?? 0);
    for (let x = 0; x <= n[0]; x++) for (let y = 0; y <= n[1]; y++) for (let z = 0; z <= n[2]; z++) {
      if (x % n[0] && y % n[1] && z % n[2]) continue;
      const u = (2 * x / n[0] - 1) * b.half[0], v0 = (2 * y / n[1] - 1) * b.half[1], w0 = (2 * z / n[2] - 1) * b.half[2], v = v0 * cp - w0 * sp, w = v0 * sp + w0 * cp;
      out.push(toWorld(pose, [b.at[0] + u * cy + w * sy, b.at[1] + v, b.at[2] + w * cy - u * sy]));
    }
  }
  return out;
}
const within = (c: Course, i: number, tick: number, at: Vec3) => {
  const p = toLocal(c.pose(i, tick), at);
  return c.def.pieces![i].blocks.some((b) => {
    const dx = p[0] - b.at[0], dy = p[1] - b.at[1], dz = p[2] - b.at[2], cy = Math.cos(b.yaw ?? 0), sy = Math.sin(b.yaw ?? 0), cp = Math.cos(b.pitch ?? 0), sp = Math.sin(b.pitch ?? 0), x = dx * cy - dz * sy, w = dx * sy + dz * cy, y = dy * cp + w * sp, z = w * cp - dy * sp;
    return Math.abs(x) < b.half[0] + GAP && Math.abs(y) < b.half[1] + GAP && Math.abs(z) < b.half[2] + GAP;
  });
};
/** Ids of pieces that touch nothing that is carried, and how far their lowest point is above the ground. */
export function floating(g: Game, then: boolean): string[] {
  const c = g.world.course!, w = g.world, pieces = c.def.pieces!, tick = 100000;
  c.state.starts = pieces.map(() => 1);
  // Its first keys are over before the second begin, however long they take.
  c.state.thens = pieces.map((p) => (then && p.then ? 50000 : 0));
  c.now = tick;
  const taken = new Set(pieces.flatMap((p, i) => (p.from ? (c.taken[i] ?? []).map((n) => (w.panelBase(p.from!.building) ?? 0) + n) : [])));
  const there = pieces.map((p, i) => i).filter((i) => {
    const p = pieces[i], cues = [...(p.cues ?? []), ...(then ? (p.then?.cues ?? []) : [])];
    return p.blocks.some((b) => b.look !== 'none' || p.from) && !cues.some((q) => q.what === 'break') && (p.keys.length || p.then?.keys.length || p.from || p.late);
  });
  const all = pieces.map((_, i) => i), points = new Map(all.map((i) => [i, skin(c, i, tick)]));
  const onWorld = (at: Vec3) => {
    if (w.groundHeight(at[0], at[2], at[1] + 1) > at[1] - GAP) return true;
    for (const k of w.around(at[0], at[2], GAP)) {
      if (taken.has(k) || w.hp[k] === 0) continue;
      const { center, half, yaw, pitch } = w.boxes[k].panel, dx = at[0] - center[0], dy = at[1] - center[1], dz = at[2] - center[2], cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), x = dx * cy - dz * sy, u = dx * sy + dz * cy;
      if (Math.abs(x) < half[0] + GAP && Math.abs(dy * cp + u * sp) < half[1] + GAP && Math.abs(u * cp - dy * sp) < half[2] + GAP) return true;
    }
    return false;
  };
  // Without the course, or every piece would be found standing on itself.
  w.course = { begun: (i: number) => c.begun(i), top: () => -Infinity, overlap: () => 0, ray: () => -1 } as unknown as Course;
  const carried = new Set(all.filter((i) => !there.includes(i) && !pieces[i].cues?.some((q) => q.what === 'break') || points.get(i)!.some(onWorld)));
  const lows = new Map(there.map((i) => { const low = points.get(i)!.reduce((a, b) => (b[1] < a[1] ? b : a)); return [i, [low, low[1] - w.groundHeight(low[0], low[2], low[1] + 1)] as const]; }));
  w.course = c;
  for (let more = true; more;) {
    more = false;
    for (const i of there) if (!carried.has(i) && [...carried].some((k) => pieces[i].on === pieces[k].id || points.get(i)!.some((p) => within(c, k, tick, p)) || points.get(k)!.some((p) => within(c, i, tick, p)))) { carried.add(i); more = true; }
  }
  return there.filter((i) => !carried.has(i)).map((i) => {
    const [low, up] = lows.get(i)!;
    return `${pieces[i].id}: ${up.toFixed(1)} m over the ground at ${low.map((v) => v.toFixed(0)).join(' ')}`;
  });
}

test('it finds what hangs in the air, and what stands on that', () => {
  const block = [{ at: [0, 0, 0] as Vec3, half: [1, 0.2, 1] as Vec3 }], to = (y: number) => [{ t: 1, move: [0, y, 0] as Vec3 }];
  const pieces = [{ id: 'lies', at: [0, 4, 0] as Vec3, blocks: block, keys: to(-3.8) }, { id: 'on it', at: [0, 4, 0] as Vec3, blocks: block, keys: to(-3.3) }, { id: 'hangs', at: [9, 4, 0] as Vec3, blocks: block, keys: to(-1) }, { id: 'on that', at: [9, 6, 0] as Vec3, blocks: block, keys: to(-2.5) }, { id: 'later', at: [20, 4, 0] as Vec3, blocks: block, keys: to(-3.8), then: { keys: to(-2) } }];
  const g = () => new Game(config(), { mission: arena({ start: [0, 0, 8], course: { pieces } }) }), names = (l: string[]) => l.map((s) => s.split(':')[0]);
  assert.deepEqual(names(floating(g(), false)), ['hangs', 'on that']);
  assert.deepEqual(names(floating(g(), true)), ['hangs', 'on that', 'later']);
});

const only = process.env.FLOATS;
for (const mission of COURSES.filter((m) => !only || m.startsWith(only)))
  test(`${mission}: nothing floats after the last key`, { skip: built ? false : 'the city is not built here: tools/cloud/setup.sh' }, async () => {
    const level = await levelFor(mission), make = () => new Game({ seed: 3, mission, players: [{ id: 0, name: '', character: 'raghav' }] }, level()), g = make();
    if (!g.world.course?.def.pieces?.length) return;
    const bad = [false, true].flatMap((then) => floating(g, then).map((s) => (then ? 'then, ' : '') + s)).filter((s) => !HANGS[`${mission}/${s.replace('then, ', '').split(':')[0]}`]);
    if (only) console.log(bad.join('\n'));
    assert.deepEqual(bad, [], mission);
  });
