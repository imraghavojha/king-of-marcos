import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { WEAPON_STATS } from '../../../src/shared/weapons.ts';
import { hurt, wound } from '../../../src/sim/combat.ts';
import { knock } from '../../../src/sim/pressure.ts';
import { pose, poses } from '../../../src/sim/roles.ts';
import { unit } from '../../../src/sim/state.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { areas, formed, GATE, LINE_YAW, line } from './places.ts';
import { COUNT, EMPTY, horse, WAYS, type Way } from './herd.ts';
import { shout, tell } from './words.ts';
import { solid } from '../06-home-court/solid.ts';
import type { Piece } from '../../../src/shared/course.ts';
import { rolls, swings } from '../../../src/shared/doors.ts';

// The herd, the line of riders and the banner. All memory is in the saved counters.
type C = MissionContext;
const flat = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0] - b[0], a[2] - b[2]);
export const standing = (c: C) => c.players.filter((p) => p.health > 0);

/** Everybody within `r` metres runs, and nobody new comes for `calm` seconds. After that they are back. */
export function scatter(c: C, at: Vec3, r: number, calm: number) {
  const g = host(c), { s } = g, v = s.army.view;
  for (let i = 0; i < v.count; i++) if (s.army.hp[i] > 0 && !v.engine[i] && Math.hypot(v.x[i] - at[0], v.z[i] - at[2]) < r) pose(g, i, 'flee');
  s.acts.calmUntil = Math.max(s.acts.calmUntil, s.time + calm * 30);
  c.counters.regroup = s.time + calm * 30;
}
export function regroup(c: C) {
  const g = host(c), { s } = g, v = s.army.view;
  if (c.counters.regroup === undefined || s.time < c.counters.regroup) return;
  delete c.counters.regroup;
  // Once the banner is down nobody comes back.
  if (fallen(c)) return;
  for (let i = 0; i < v.count; i++) if (s.army.hp[i] > 0 && v.pose[i] === poses.indexOf('flee')) pose(g, i, 'join');
}

// ---- The doors
const PROP: Record<Way, string> = { front: 'gateFront', court: 'gateCourt', east: 'gateEast' };
/** The leaves of the front stand open, and the bar lies across between them at the height of a belt. Whoever wants to go out there lifts it or jumps over it. */
export const frontBar = solid(150090, 'gateFront', 'wood', [{ at: [-1109.87, 21.93, 43.6], half: [1.2, 0.12, 0.06], yaw: -0.777 }]);
/** Court: two steel leaves that swing out. East: the two halves of a rolling door. Whoever opens them opens them; only the horses go through a door that is shut. */
const LEAVES: Record<Way, Piece[]> = {
  front: [],
  court: ([[[-1088.54, 22.64, 69.8], -1], [[-1086.82, 22.64, 71.49], 1]] as [Vec3, 1 | -1][]).map(([at, hinge], k) => swings('courtLeaf' + k, { building: 3, at, half: [1.18, 1.53, 0.04], yaw: -0.777 }, hinge, -1)),
  east: ([[-1058.83, 22.66, 122], [-1060.02, 22.66, 123.65]] as Vec3[]).map((at, k) => rolls('eastLeaf' + k, { building: 3, at, half: [1.01, 1.55, 0.04], yaw: -2.195 })),
};
export const leaves = WAYS.flatMap((w) => LEAVES[w]);
export function breakGate(c: C, way: Way) {
  const w = host(c).world;
  for (const [x, y, z] of GATE[way])
    for (const j of w.around(x, z, 1.6)) {
      const { panel, owner, b } = w.boxes[j];
      if (panel.kind !== 'door' || owner !== j || !(w.hp[j] > 0) || Math.hypot(panel.center[0] - x, panel.center[1] - y, panel.center[2] - z) > 1.2) continue;
      c.act({ collapse: b, panels: [j - w.panelBase(b)!] });
    }
}
const DONE = [['saddles', 'saddles1'], ['winch', 'winch'], ['horn', 'hornGone']] as const;
export const opened = (c: C) => WAYS.filter((w) => c.counters['open/' + w] !== undefined);
export function gates(c: C) {
  for (const [id, line] of DONE) if (c.used(id)) tell(c, line);
  for (const w of WAYS) if (c.used(PROP[w]) && mark(c, 'open/' + w)) { for (const { id } of LEAVES[w]) c.act({ piece: id, do: 'start' }); c.act({ signal: 'gate/' + w }); }
}

// ---- One job. Their horn on the climbing wall is worth having (a third fewer riders on the field), but nobody who sees it for the first time knows that, so no
// act waits for it. The ramp in the pool is none either: whoever has been there knows the best moment of the ride before it comes.
export const JOBS = ['saddles'] as const;
export const left = (c: C) => JOBS.filter((id) => !c.used(id));
const PLACE = { saddles: 'tack' } as const;
/** Where the nearest one is that is not done. */
export const job = (c: C) => {
  const me = standing(c)[0]?.position ?? areas.middle.center, d = (id: (typeof JOBS)[number]) => flat(areas[PLACE[id]].center, me) + 2.5 * Math.abs(areas[PLACE[id]].center[1] - me[1]);
  const id = left(c).reduce<(typeof JOBS)[number] | null>((a, b) => (a === null || d(b) < d(a) ? b : a), null);
  return id && PLACE[id];
};

// ---- The herd
export const loose = (c: C) => c.counters['herd/go'] !== undefined;
export const way = (c: C): Way => WAYS[c.counters['herd/way'] ?? 1];
/** Seconds since they went, for whoever begins after it: by then the last of them is over the hills. */
const GONE = 60;
/** One loud thing. Then two seconds in which nothing happens at all. */
export function herd(c: C) {
  const g = host(c), { s } = g, { counters: n } = c;
  if (n['herd/hush'] === undefined) {
    if (!['stable', 'ready', 'stampede'].includes(c.id)) {
      // Whoever begins here, from a checkpoint or the list of acts, has not seen them go. They left a minute ago, through the thinnest door.
      n['herd/go'] = c.tick - GONE * 30;
      n['herd/hush'] = n['herd/go'] - 60;
      n['herd/way'] = WAYS.indexOf('court');
      n['herd/seen'] = c.tick;
      if (mark(c, 'herd/free')) c.act({ piece: 'herd', do: 'remove' });
      return;
    }
    // Noise is the loudest sound anywhere in town. A second player in
    // the courts cannot bring a shot from the field into the stable.
    const near = (at: Vec3) => flat(at, areas.middle.center) < 46 && Math.abs(at[1] - areas.middle.center[1]) < 6;
    const loud = c.noise > 55 && c.inside('courts') && (g.events.some(e =>
      e.type === 'shot' ? WEAPON_STATS[e.weapon].noise > 55 && near(e.origin)
        : e.type === 'explosion' ? near(e.position)
        : e.type === 'heave' && e.energy * 120 > 55 && near(e.position))
      || s.vehicles.some(v => Math.abs(v.speed) * 2 > 55 && near(v.position)));
    if (!c.used('board') && !c.used('alarm')) {
      if (!loud) return;
      // While they get ready one shot is a warning: heads go up, a groom begs. The horses bear a dozen of them, and give at least eight seconds after the first.
      if (c.id !== 'stampede') {
        if (mark(c, 'herd/uneasy') && c.alive('grooms')) shout(c, 'uneasy');
        n['herd/loud'] = (n['herd/loud'] ?? 0) + 1;
        if (n['herd/loud'] < 12 || since(c, 'herd/uneasy') < 8) return;
      }
    }
    mark(c, 'herd/hush');
    c.act({ signal: 'herd/hush' });
    // Two seconds of raised heads, and then the floor. It gives the player back before the first horse can reach anybody.
    c.act({ signal: 'film/stampede' });
    // Nobody should miss this: the view leans towards the middle of the hall, unless he aims or moves the mouse.
    c.act({ gaze: { at: [areas.middle.center[0], 23, areas.middle.center[2]], pull: 0.8, wider: 7 } });
    if (c.used('board') || c.used('alarm')) c.act({ signal: 'board/horn' });
    shout(c, 'hush');
    return;
  }
  const hush = since(c, 'herd/hush');
  // Told in time: a piece is gone twelve ticks after it was said.
  if (hush > 1.7 && mark(c, 'herd/free')) c.act({ piece: 'herd', do: 'remove' });
  if (hush > 2 && mark(c, 'herd/go')) {
    // Whatever stands open. If nothing does, the thinnest door in the hall.
    const open = opened(c), to = open.includes('front') ? 'front' : (open[0] ?? 'court');
    n['herd/way'] = WAYS.indexOf(to);
    c.act({ signal: 'herd/go' });
    c.act({ signal: 'herd/' + to });
    shout(c, 'go');
    for (const w of WAYS) c.act({ setProp: PROP[w], active: false });
    c.act({ setProp: 'board', active: false });
    c.act({ setProp: 'alarm', active: false });
  }
  if (!loose(c)) return;
  const t = since(c, 'herd/go'), to = way(c);
  if (t > 1.4 && mark(c, 'herd/through')) breakGate(c, to);
  if (t > 7 && mark(c, 'herd/seen')) c.act({ gaze: null });
  if (t > 40) return;
  const v = s.army.view;
  for (let k = 0; k < COUNT; k++) {
    const h = horse(k, to, t);
    if (!h || h.speed < 3) continue;
    const dx = -Math.sin(h.yaw), dz = -Math.cos(h.yaw);
    for (let i = 0; i < v.count; i++) {
      if (s.army.hp[i] <= 0 || v.engine[i] || Math.abs(v.y[i] - h.at[1]) > 1.6) continue;
      const x = v.x[i] - h.at[0], z = v.z[i] - h.at[2];
      if (x * x + z * z < (v.unit[i] === unit.cavalry ? 1.6 : 0.85) ** 2) wound(g, i, 75, [dx * 6, 2, dz * 6], 'vehicle');
    }
    for (const p of c.players) {
      if (p.health <= 0 || p.vehicle !== null || Math.abs(p.position[1] - h.at[1]) > 1.5) continue;
      if (Math.hypot(p.position[0] - h.at[0], p.position[2] - h.at[2]) > 0.95) continue;
      // It bowls him over and jumps the rest of him. Once a second, or a herd would be a wall.
      const key = 'herd/hit' + p.id;
      if (c.tick - (n[key] ?? -99) < 30) continue;
      n[key] = c.tick;
      hurt(g, p, 16, h.at);
      const side = (p.position[0] - h.at[0]) * dz - (p.position[2] - h.at[2]) * dx > 0 ? 1 : -1;
      knock(p, dx * 0.6 + dz * side, dz * 0.6 - dx * side, 6, 2);
    }
  }
}
/** They have left the hall, and the ground is still shaking. */
export const out = (c: C) => since(c, 'herd/go') > EMPTY;

// ---- The line on the field
export const RIDERS = [10, 12, 14, 16];
export const over = (c: C) => loose(c) && way(c) === 'front';
/** Riders in one row at the far end, before anybody comes out of the gym. */
export function drawUp(c: C) {
  // Once the riders have answered the call, taking the horn cannot
  // keep any of them at supper. Already taking it counts below.
  if (c.prop('horn')?.active) c.act({ setProp: 'horn', active: false });
  if (!mark(c, 'line/up')) return;
  // Nobody has blown the horn from the climbing wall: a third of them are still at supper.
  const n = Math.round(RIDERS[Math.min(3, Math.max(0, c.players.length - 1))] * (c.used('horn') ? 0.67 : 1));
  for (let k = 0; k < n; k++) c.act({ spawn: { unit: 'cavalry', at: over(c) ? line(k + (13 - n) / 2) : formed(k, n), count: 1, fixed: true, group: 'line', contingent: 'orsola', pose: 'guard', yaw: LINE_YAW } });
}
/** They have ridden, and somebody stands where they stood, or has got off the grass on the far side. */
const behind = (c: C) => since(c, 'line/go') > 10 && (!!c.near('far', 15) || !!c.near('touch', 9));
/** Seconds until the last horse is at the far end of the field. */
const PASSED = 35;
export const broken = (c: C) => c.counters['line/up'] !== undefined && (over(c) ? since(c, 'herd/go') > PASSED + 2 : (c.alive('line') <= 3 && since(c, 'line/go') > 3) || behind(c));

// ---- The banner
export const fallen = (c: C) => c.counters['banner/down'] !== undefined;
export function banner(c: C) {
  if (fallen(c) || (!c.used('rope') && !c.prop('rope')?.active)) return;
  // The mark is the bollard, 1.2 m from the mast. Follow the roof cloth's
  // support so a bullet or a lost roof and a cut line have the same result.
  const w = host(c).world, [x, y, z] = areas.banner.center;
  const cloth = w.around(x, z, 2).find(j => {
    const { panel: p, owner } = w.boxes[j];
    return owner === j && p.surface === 'cloth' && p.center[1] > y + 1 &&
      Math.hypot(p.center[0] - x, p.center[2] - z) < 2 && p.supports.length === 1;
  });
  if (cloth !== undefined) {
    const { base, panel } = w.boxes[cloth], mast = base + panel.supports[0];
    if (!c.used('rope') && w.hp[mast] > 0 && w.hp[cloth] > 0) return;
    if (w.hp[mast] > 0) w.damage(host(c), mast, Infinity, [0, -10, 0], w.boxes[mast].panel.center);
  } else if (!c.used('rope')) return;
  c.act({ setProp: 'rope', active: false });
  mark(c, 'banner/down');
  c.act({ signal: 'banner/down' });
  tell(c, 'down', 5);
  const s = host(c).s;
  scatter(c, areas.banner.center, 95, 16);
  s.missiles.length = 0;
}
export const gate = (w: Way): Action => ({ setProp: PROP[w], active: true });
/** The last second. Nobody can hurt anybody any more: the near ones run, the others stand where they are and look. */
export function peace(c: C, at: Vec3, near: number) {
  const g = host(c), { s } = g, v = s.army.view;
  delete c.counters.regroup;
  for (let i = 0; i < v.count; i++) if (s.army.hp[i] > 0 && !v.engine[i]) pose(g, i, Math.hypot(v.x[i] - at[0], v.z[i] - at[2]) < near ? 'flee' : 'guard');
  s.missiles.length = 0;
  s.acts.calmUntil = s.time + 3000;
}
