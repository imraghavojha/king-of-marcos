import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { hurt, wound } from '../../../src/sim/combat.ts';
import { knock } from '../../../src/sim/pressure.ts';
import { pose, poses } from '../../../src/sim/roles.ts';
import { unit } from '../../../src/sim/state.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { areas, LINE_YAW, line } from './places.ts';
import { COUNT, EMPTY, horse, WAYS, type Way } from './herd.ts';
import { lines } from './lines.ts';
import { ended } from '../../../src/sim/bosses/basis.ts';
import { rider, type Country } from '../../../src/sim/bosses/rider.ts';
import { inside } from '../../../src/sim/region.ts';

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
const GATE: Record<Way, Vec3[]> = { front: [[-1110.9, 22.2, 42.4], [-1108.7, 22.2, 44.6]], court: [[-1088.5, 22.6, 69.8], [-1086.8, 22.6, 71.5]], east: [[-1058.8, 22.7, 122], [-1060, 22.7, 123.7]] };
const PROP: Record<Way, string> = { front: 'gateFront', court: 'gateCourt', east: 'gateEast' };
function breakGate(c: C, way: Way) {
  const w = host(c).world;
  for (const [x, y, z] of GATE[way])
    for (const j of w.around(x, z, 1.6)) {
      const { panel, owner, b } = w.boxes[j];
      if (panel.kind !== 'door' || owner !== j || !(w.hp[j] > 0) || Math.hypot(panel.center[0] - x, panel.center[1] - y, panel.center[2] - z) > 1.2) continue;
      c.act({ collapse: b, panels: [j - w.panelBase(b)!] });
    }
}
export const opened = (c: C) => WAYS.filter((w) => c.counters['open/' + w] !== undefined);
export function gates(c: C) {
  for (const w of WAYS) if (c.used(PROP[w]) && mark(c, 'open/' + w)) { breakGate(c, w); c.act({ signal: 'gate/' + w }); }
}

// ---- The three jobs, in any order
export const JOBS = ['saddles', 'winch', 'horn'] as const;
export const left = (c: C) => JOBS.filter((id) => !c.used(id));
const PLACE = { saddles: 'tack', winch: 'ramp', horn: 'ledge' } as const;
/** Where the nearest one is that is not done. */
export const job = (c: C) => {
  const me = standing(c)[0]?.position ?? areas.middle.center, d = (id: (typeof JOBS)[number]) => flat(areas[PLACE[id]].center, me) + 2.5 * Math.abs(areas[PLACE[id]].center[1] - me[1]);
  const id = left(c).reduce<(typeof JOBS)[number] | null>((a, b) => (a === null || d(b) < d(a) ? b : a), null);
  return id && PLACE[id];
};

// ---- The herd
export const loose = (c: C) => c.counters['herd/go'] !== undefined;
export const way = (c: C): Way => WAYS[c.counters['herd/way'] ?? 1];
/** One loud thing. Then two seconds in which nothing happens at all. */
export function herd(c: C) {
  const g = host(c), { s } = g, { counters: n } = c;
  if (n['herd/hush'] === undefined) {
    if (!['stable', 'ready', 'stampede'].includes(c.id)) return;
    const near = standing(c).some((p) => flat(p.position, areas.middle.center) < 46);
    const loud = near && c.noise > 55 && c.inside('courts');
    if (!c.used('board') && !c.used('alarm')) {
      if (!loud) return;
      // While they get ready one shot is a warning: heads go up, a groom begs. The horses bear six seconds of it in all, and never the first eight after it began.
      if (c.id !== 'stampede') {
        if (mark(c, 'herd/uneasy')) c.act(lines.uneasy);
        n['herd/loud'] = (n['herd/loud'] ?? 0) + 1;
        if (n['herd/loud'] < 180 || since(c, 'herd/uneasy') < 8) return;
      }
    }
    mark(c, 'herd/hush');
    c.act({ signal: 'herd/hush' });
    // Two seconds of raised heads, and then the floor. It gives the player back before the first horse can reach anybody.
    c.act({ signal: 'film/stampede' });
    // Nobody should miss this: the view leans towards the middle of the hall, unless he aims or moves the mouse.
    c.act({ gaze: { at: [areas.middle.center[0], 23, areas.middle.center[2]], pull: 0.8, wider: 7 } });
    if (c.used('board') || c.used('alarm')) c.act({ signal: 'board/horn' });
    c.act(lines.hush);
    return;
  }
  const hush = since(c, 'herd/hush');
  if (hush > 2 && mark(c, 'herd/go')) {
    // Whatever stands open. If nothing does, the thinnest door in the hall.
    const open = opened(c), to = open.includes('front') ? 'front' : (open[0] ?? 'court');
    n['herd/way'] = WAYS.indexOf(to);
    c.act({ signal: 'herd/go' });
    c.act({ signal: 'herd/' + to });
    c.act(lines.go);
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
  if (!mark(c, 'line/up')) return;
  // Nobody has blown the horn from the climbing wall: a third of them are still at supper.
  const n = Math.round(RIDERS[Math.min(3, Math.max(0, c.players.length - 1))] * (c.used('horn') ? 0.67 : 1));
  for (let k = 0; k < n; k++) c.act({ spawn: { unit: 'cavalry', at: line(k + (13 - n) / 2), count: 1, fixed: true, group: 'line', contingent: 'orsola', pose: 'guard', yaw: LINE_YAW } });
}
export function charge(c: C) {
  const { counters: n } = c;
  if (n['line/up'] === undefined) return;
  // Their own horses have come through them. Whoever is still in the saddle does not wait for more.
  if (over(c)) {
    if (since(c, 'herd/go') > PASSED && mark(c, 'line/off')) c.act({ group: 'line', pose: 'flee' });
    return;
  }
  const nearest = Math.min(...standing(c).map((p) => flat(p.position, areas.far.center)));
  if (n['line/horn'] === undefined) {
    // Somebody is well out on the grass, or has shot at them.
    if (!(standing(c).some((p) => flat(p.position, areas.centre.center) < 44) && nearest < 92) && c.alive('line') >= RIDERS[Math.min(3, c.players.length - 1)]) return;
    mark(c, 'line/horn');
    c.act({ signal: 'line/horn' });
    c.act(lines.horn);
    return;
  }
  // The trumpet, a breath, and then all of them.
  if (since(c, 'line/horn') > 2.4 && mark(c, 'line/go')) {
    c.act({ signal: 'line/charge' });
    c.act({ group: 'line', pose: 'join' });
  }
}
/** They have ridden, and somebody stands where they stood, or has got off the grass on the far side. */
const behind = (c: C) => since(c, 'line/go') > 10 && (!!c.near('far', 15) || !!c.near('touch', 9));
/** Seconds until the last horse is across the field. */
const PASSED = 33;
export const broken = (c: C) => c.counters['line/up'] !== undefined && (over(c) ? since(c, 'herd/go') > PASSED + 2 : (c.alive('line') <= 3 && since(c, 'line/go') > 3) || behind(c));

// ---- The banner
export const fallen = (c: C) => c.counters['banner/down'] !== undefined;
export function banner(c: C) {
  if (fallen(c) || !c.used('rope')) return;
  mark(c, 'banner/down');
  c.act({ signal: 'banner/down' });
  // The cloth hangs from the mast, and the mast from one rope.
  const w = host(c).world, [x, y, z] = areas.banner.center;
  for (const j of w.around(x, z, 1.2)) {
    const { panel, owner, b } = w.boxes[j];
    if (owner === j && w.hp[j] > 0 && panel.center[1] > y + 0.6 && panel.half[1] > 1 && Math.hypot(panel.center[0] - x, panel.center[2] - z) < 0.9) c.act({ collapse: b, panels: [j - w.panelBase(b)!] });
  }
  const s = host(c).s;
  scatter(c, areas.banner.center, 95, 16);
  s.missiles.length = 0;
}
/** It is over: whoever is still after them gives up. */
export function calm(c: C) {
  scatter(c, areas.ridge.center, 120, 30);
  host(c).s.missiles.length = 0;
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

// ---- Their captain, the Horse of Saint Orsola. The fight is src/sim/bosses/rider.ts.
const COUNTRY: Country = {
  at: [-1290, 21.96, -28], yaw: LINE_YAW, field: { center: [-1242, 21.9, 0], radius: 44 },
  // In at the front, across the courts, out at the back. Measured for a horse, with every door as it stands.
  through: [[-1105.5, 20.5, 35], [-1110.8, 21.1, 44], [-1114.5, 21.1, 51.2], [-1097.3, 21.1, 85.7], [-1073.5, 21.1, 112.5], [-1067.5, 21.1, 111.5], [-1057.8, 21.1, 101], [-1054, 21, 99], [-1051, 20.7, 101.7], [-1040.5, 20.4, 109.5]],
  inside: (at) => inside(areas.gym, at[0], at[1], at[2]), kennel: areas.shed.center as Vec3, tag: 'orsola/horse',
};
export const captain = (c: C) => rider(c, COUNTRY);
export const beaten = (c: C) => ended(c, 'rider') !== null;
/** Nobody has to win it. After two minutes he has made his point, and sooner if he has already ridden them down twice. */
export const enough = (c: C) => c.elapsed > [130, 80, 45, 12][Math.min(3, host(c).s.acts.retries)];
