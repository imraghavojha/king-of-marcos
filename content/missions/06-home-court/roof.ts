import type { Vec3 } from '../../../src/shared/types.ts';
import { pose } from '../../../src/sim/roles.ts';
import { start } from '../../../src/shared/stunts.ts';
import { fit } from '../../../src/shared/stride.ts';
import { eachSoldier, host, mark, since } from './host.ts';
import { unseen } from './army.ts';
import { apart, cue, flat, on, pressed, rest, up, violence, type C } from './small.ts';
import { EDGE, FOOT, HATCH, HORNS, roofAt } from './ladder.ts';
import { areas, court, inHall, HALL, WALK } from './places.ts';
import { wayUp } from './fall.ts';
import { lines } from './lines.ts';

// Zero, and no horn. One of them has understood what sends the others home, has gone up to it and cut it. Below everybody stands where he
// is and waits for the order. So up through the hatch: the whole town, the whole army round its fires, and one man with a sword.
export { EDGE, FOOT, HATCH, HORNS };
export const above = (p: ArrayLike<number>) => { const h = inHall([p[0], p[1], p[2]]); return h[1] > 13.6 && Math.abs(h[0]) < 36 && Math.abs(h[2]) < 42; };
const someone = (c: C) => up(c).filter((p) => above(p.position));

/** They have heard no horn. Nobody has told them to go on, and nobody has told them to stop. */
const STAND = 190;
/** So long nothing counts that was already flying. */
export const SILENCE = 7;
const theirs = (group: string | undefined) => !!group && !/^(host|home|hound|cutter|torch)/.test(group);
/** And more of them come in, in single file, with torches, look at the clock, and stop. Between them stands the table with the button. */
const CORNER = court(21, 0, 9);
const FILES: { from: Vec3; way: Vec3[] }[] = [
  { from: [628, -36.1, 79.2], way: [court(14, 0, 0), court(10.6, 0, 0), court(9.6, 0, -3.4)] }, { from: CORNER, way: [CORNER, court(20, 0, 0.4), court(10.4, 0, 0.4), court(10.2, 0, 6.4)] },
  // Round the basket, down the lane between the pens, and never into one of them.
  ...([[44.6, [2.4, -3]], [47.4, [-4.4, -2.8]], [50.2, [0.3, 6.4]]] as const).map(([z, to]) => ({ from: [599.6, -36.2, z] as Vec3, way: [court(0, 0, -20), court(-1.7, 0, -18), court(-1.3, 0, -15), court(-1.3, 0, -4), court(to[0], 0, to[1])] })),
];
/** He walks among them. Whoever runs, or strikes, is not one who waits. */
export function among(c: C) {
  const { s } = host(c), a = s.army, v = a.view, k = c.counters;
  FILES.forEach((f, i) => {
    const id = 'torch' + i;
    // Through an open door one sees far out. Whoever would stand in the picture from one moment to the next waits until nobody looks. If somebody keeps looking out at the east door, the first file comes round the corner as well, behind the second.
    const far = [-1.5, 0, 1.5].every((x) => unseen(c, f.from[0] + x, f.from[1], f.from[2])), near = !i && since(c, 'torch1/goes') > 4 && [-1.5, 0, 1.5].every((x) => unseen(c, CORNER[0] + x, CORNER[1], CORNER[2]));
    if (c.counters[id] === undefined && (far || near) && mark(c, id)) { if (!far) mark(c, id + '/corner'); for (const unit of ['levy', 'bearer'] as const) c.act({ spawn: { at: far ? f.from : CORNER, unit, count: unit === 'levy' ? 3 : 1, group: id, pose: 'guard', fixed: true, yaw: HALL } }); }
    if (since(c, id) > 0.5 + i * 0.6 && mark(c, id + '/goes')) c.act({ herd: id, way: k[id + '/corner'] === undefined ? f.way : [CORNER, court(20, 0, 0.4), ...f.way], pace: 1.9, width: 1 });
    // Once all are near they stop. Whoever comes to the end of his way out of sight is taken for one who has left (herd.ts), so the first of them never gets there.
    const to = f.way.at(-1)!, ds = Array.from({ length: v.count }, (_, j) => j).filter((j) => a.group[j] === a.groups.indexOf(id) && a.hp[j] > 0).map((j) => Math.hypot(v.x[j] - to[0], v.z[j] - to[2])), there = since(c, id + '/goes') > 0 && ds.length > 0 && Math.min(...ds) < 2.2 && (Math.max(...ds) < 3.6 || Math.min(...ds) < 0.8);
    if ((there || since(c, id + '/goes') > 26) && mark(c, id + '/stops') && k['torch/up/' + i] === undefined) { c.act({ herd: id, way: null }); c.act({ group: id, pose: 'guard' }); }
  });
  // They mind their own business until the wait is over, whichever way the last of them happens to look.
  if (k['torch0/stops'] !== undefined) for (let j = 0; j < v.count; j++) { const i = FILES.findIndex((_, n) => a.group[j] === a.groups.indexOf('torch' + n)); if (i >= 0 && k['torch/up/' + i] === undefined) a.calm[j] = k['wait/over'] === undefined ? 1 : 0; }
  apart(c, ...FILES.map((_, i) => 'torch' + i));
  const g = (i: number) => a.groups.indexOf('torch' + i), nearest = (p: ArrayLike<number>, reach: number, all = false) => FILES.map((_, i) => ({ i, d: Math.min(99, ...Array.from({ length: v.count }, (_x, j) => (a.group[j] === g(i) && a.hp[j] > 0 ? Math.hypot(v.x[j] - p[0], v.z[j] - p[2]) : 99))) })).filter((x) => x.d < reach && k['torch/up/' + x.i] === undefined).sort((x, y) => x.d - y.d).slice(0, all ? 9 : 1);
  const wakes = (i: number) => { if (!mark(c, 'torch/up/' + i)) return; c.act({ herd: 'torch' + i, way: null }); c.act({ group: 'torch' + i, pose: 'join' }); };
  if (since(c, 'wait') < SILENCE) return;
  for (const p of up(c)) {
    if (inHall(p.position)[1] > 3) continue;
    const act = c.posture(p.id);
    if (act === 'fire' || act === 'melee') for (const x of nearest(p.position, 15, true)) wakes(x.i);
    else if (Math.hypot(p.velocity[0], p.velocity[2]) > fit(5.2) && !(since(c, 'torch/looks') < 5 && since(c, 'torch/looks') >= 0)) {
      // Once somebody turns his head. The next time he turns round: he himself, as long as he is near, and not whoever happens to stand a step nearer.
      const close = nearest(p.position, 6, true), x = close.find((y) => y.i === k['torch/who']) ?? close[0];
      if (!x) continue;
      k['torch/looks'] = c.tick;
      k['torch/who'] = x.i;
      k['torch/n'] = (k['torch/n'] ?? 0) + 1;
      cue(c, 'torch/looks');
      if (k['torch/n'] === 1) c.act(lines.slowly); else wakes(x.i);
    }
  }
}
/** The button under his hand. It has worked for forty years. First everybody in here hears that nothing comes. */
export const quietNow = (c: C) => since(c, 'wait') > SILENCE - 1;
export function button(c: C) {
  on(c, 'button', c.id === 'zero' && quietNow(c) && !c.used('button'));
  if (c.used('button') && mark(c, 'zero/click')) { cue(c, 'zero/click'); c.act(lines.dead); }
}
export function wait(c: C) {
  const g = host(c), { s } = g, a = s.army;
  if (mark(c, 'wait')) {
    // Whoever was sent and is still outside, because there was no room, does not come in after the horn and begin again.
    s.acts.sends = s.acts.sends.filter((o) => !/^night/.test(o.group));
    const names = new Set<string>();
    eachSoldier(c, (i, x, y, z) => { const p = inHall([x, y, z]), name = a.groups[a.group[i]]; if (theirs(name) && p[1] < 13) names.add(name); });
    for (const name of names) {
      c.act({ group: name, pose: 'guard' });
      c.counters['wait/' + name] = 1;
      rest(c, name);
    }
  }
  if (c.counters['wait/over'] !== undefined) return;
  const t = since(c, 'wait'), k = c.counters, wakes = (name: string) => {
    const n = a.groups.indexOf(name);
    delete k['wait/' + name];
    for (const q of s.acts.squads) if (a.group[q.first] === n) { q.calm = false; a.calm.fill(0, q.first, q.first + q.count); }
    c.act({ group: name, pose: 'join' });
  };
  // After a while a sergeant remembers what he is for.
  if (t > STAND) {
    mark(c, 'wait/over');
    cue(c, 'wait/over');
    for (const key of Object.keys(k)) if (key.startsWith('wait/') && !/^wait\/(over|hp|some)/.test(key)) wakes(key.slice(5));
    return;
  }
  if (c.tick % 5) return;
  const life = new Map<string, number>();
  for (let i = 0; i < a.view.count; i++) {
    const name = a.groups[a.group[i]];
    if (!name || k['wait/' + name] !== 1) continue;
    // Being knocked down clears his guard. Without it he wakes his whole squad, even at rest.
    // While he falls this only sets the pose he will take when he stands again.
    if (t < SILENCE && a.hp[i] > 0 && !a.view.pose[i]) pose(g, i, 'guard');
    life.set(name, (life.get(name) ?? 0) + Math.max(0, a.hp[i]));
  }
  for (const [name, hp] of life) {
    // Whoever still has his finger on the trigger when it gets quiet has not begun anything. Later only those he hits get up, and the others look on.
    if (t < SILENCE) rest(c, name);
    else if (hp < (k['wait/hp/' + name] ?? hp) - 0.01) { if (mark(c, 'wait/some')) cue(c, 'wait/some'); wakes(name); }
    k['wait/hp/' + name] = hp;
  }
}
/** The whole of them, back round their fires behind the hall. One sees it as soon as one's head is through the hatch. */
export function fires(c: C) {
  if (!mark(c, 'fires')) return;
  const [x, y, z] = areas.camp.center;
  for (let k = -3; k <= 3; k++) c.act({ spawn: { at: [x - 6 - (Math.abs(k) % 2) * 5, y, z + k * 9], unit: 'levy', count: 22, yaw: -Math.PI / 2, pose: k % 2 ? 'sit' : 'guard', group: 'host3', fixed: true } });
  for (const k of [-2, 0, 2]) c.act({ spawn: { at: [x + 1.5, y, z + k * 9 + 4], unit: 'bearer', yaw: -Math.PI / 2, pose: 'guard', group: 'host3', fixed: true } });
}
/** He has cut it, and stays beside it. */
export function cutter(c: C) {
  const { s } = host(c), a = s.army, k = c.counters;
  if (mark(c, 'cutter')) c.act({ spawn: { at: court(5.6, roofAt(5.6), 4.6), unit: 'duelist', yaw: HALL + 1.2, pose: 'guard', group: 'cutter', fixed: true } });
  const n = a.groups.indexOf('cutter'), i = n > 0 ? a.view.id.findIndex((_, j) => j < a.view.count && a.group[j] === n && a.hp[j] > 0) : -1;
  if (i < 0) { if (since(c, 'cutter') > 1 && mark(c, 'cutter/down')) { cue(c, 'cutter/down'); } return; }
  const near = someone(c).filter((p) => flat(p.position, [a.view.x[i], 0, a.view.z[i]]) < 16);
  if (near.length && mark(c, 'cutter/turns')) { cue(c, 'cutter/turns'); c.act(lines.cutter); }
  if (k['cutter/turns'] === undefined) { a.calm[i] = 1; return; }
  // He wants a fight and not a fall: while nobody stands on the roof he waits, sword down.
  if (!someone(c).some((p) => !p.stunt)) { a.deaf[i] = Math.max(a.deaf[i], c.tick + 12); a.wind[i] = 0; return; }
  if (since(c, 'cutter/turns') > 1.2 && mark(c, 'cutter/comes')) { a.calm[i] = 0; c.act({ group: 'cutter', pose: 'join' }); }
}
export function climb(c: C) {
  const open = c.id === 'roof' || c.id === 'star', course = host(c).world.course!;
  if (mark(c, 'ladder/open')) { c.act({ piece: 'hatch', do: 'start' }); c.act({ course: 'ladder', open: true }); cue(c, 'ladder/open'); }
  on(c, 'hatch', open);
  on(c, 'rope', c.id === 'star');
  // Use takes hold of the bottom rung. From here a player can climb, stop, go down again or jump off.
  if (pressed(c, 'hatch')) {
    const on = course.def.lines!.findIndex((l) => l.id === 'ladder');
    if (!up(c).some((p) => p.stunt?.kind === 'climb' && p.stunt.on === on && p.stunt.u < 1.8)) {
      const p = up(c).find((p) => !p.stunt && !p.floored && flat(p.position, FOOT) < 0.76 && Math.abs(p.position[1] - FOOT[1]) < 0.4);
      if (p) start(p, course, 'climb', on, 0.05, course.line(on).out);
    }
  }
  if (c.id === 'star' && pressed(c, 'rope')) {
    const on = course.def.lines!.findIndex((l) => l.id === 'banner');
    const p = up(c).find((q) => !q.stunt && !q.floored && flat(q.position, EDGE) < 0.65 && Math.abs(q.position[1] - EDGE[1]) < 0.4);
    if (p && !up(c).some((q) => q.stunt?.kind === 'climb' && q.stunt.on === on && q.stunt.u < 1.9)) {
      start(p, course, 'climb', on, 0.05, course.line(on).out);
      cue(c, 'rope/down');
    }
  }
  if (someone(c).some((p) => !p.stunt) && mark(c, 'roof/up')) cue(c, 'roof/up');
}
/** To the ladder, through the hatch, over the ridge. */
export function wayHorn(c: C): Vec3 {
  if (someone(c).some((p) => !p.stunt)) return HORNS;
  // Still on the rungs: up, and nowhere else.
  if (up(c).some((p) => p.stunt && flat(p.position, FOOT) < 2.6)) return HATCH;
  if (up(c).some((p) => flat(p.position, FOOT) < 0.72 && Math.abs(p.position[1] - FOOT[1]) < 0.4)) return HATCH;
  const all = up(c).map((p) => ({ p, h: inHall(p.position) })).sort((a, b) => b.h[1] - a.h[1])[0];
  if (all && all.h[1] > WALK - 0.6 && all.h[0] < -20) return FOOT;
  const to = wayUp(c, true);
  return flat(to, court(-1, WALK, 3.9)) < 1 ? FOOT : to;
}
export const splice = (c: C) => {
  on(c, 'splice', c.id === 'roof' && !c.used('splice'));
  const now = c.work('splice');
  if (now > 0 && mark(c, 'splice/begins')) { cue(c, 'splice/begins'); c.act(lines.splice); }
};
/** The way down for whoever is still up there. Once most of them are down it is the star, or three of four walk back to a wall under a rope. */
export const wayDown = (c: C): Vec3 | null => (someone(c).length * 2 >= up(c).length && someone(c).length ? EDGE : null);
export function goHome(c: C) {
  if (!mark(c, 'host3/goes')) return;
  const [x, y, z] = areas.camp.center;
  c.act({ herd: 'host3', way: [[x - 20, y, z], [470, -38, 84]], press: true, pace: 1.5, width: 22 });
}
export function onRoad(c: C) {
  if (c.tick % 15 || !c.alive('host3')) return;
  const ids: number[] = [], a = host(c).s.army;
  eachSoldier(c, (i, x) => { if (a.groups[a.group[i]] === 'host3' && x < 505) ids.push(a.view.id[i]); });
  for (const id of ids) c.retire(id);
}
