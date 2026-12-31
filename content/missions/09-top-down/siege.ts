import type { MissionContext } from '../../../src/sim/mission.ts';
import { Button, type UnitId, type Vec3 } from '../../../src/shared/types.ts';
import { start as takeHold } from '../../../src/shared/stunts.ts';
import { spawn } from '../../../src/sim/army.ts';
import { pose } from '../../../src/sim/roles.ts';
import { anim } from '../../../src/sim/state.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { building, cornerOf, floorOf, levels, spot, TO } from './places.ts';
import { FLIGHT, hurl, warned } from './tower.ts';

// The siege as whoever stands on the roof has it: stones that say they are coming, ropes over more than one edge at once, and a mast that
// stands only as long as somebody has his shoulder under it. All memory is in the saved counters.
type C = MissionContext;
const say = (speaker: string, line: string) => ({ speaker, line });
const EDGE = say('dhruv', 'Back from the edge!'), MOVE = say('mohit', 'It’s coming down. Move!'), HOOKS = say('dhruv', 'They’ve got hooks! Get back from the edge!');
const ROOF = levels[11], up = (c: C) => c.players.filter((p) => p.health > 0 && floorOf(p) >= 11);

// ---- Stones
/** Where they come down on the roof, in tower metres: beside no ladder, and on neither of the corners that go of their own accord. */
export const TARGETS: [x: number, y: number, from: 'engineWest' | 'engineSouth' | 'engineHill'][] = [[3.6, 14.6, 'engineSouth'], [13.3, -3.6, 'engineHill'], [-18.9, -4.4, 'engineWest'], [-3, -17.8, 'engineHill'],
  [-14.7, -13.5, 'engineWest'], [8.7, 13.7, 'engineSouth'], [-9.6, -17.3, 'engineHill'], [-11, -9.9, 'engineWest'], [-18.9, -15, 'engineWest']];
/** Seconds between two of the first three, and between the later ones, for whoever stays up there for minutes. */
const every = (n: number) => (n < 3 ? 21 : 44);
/** A stone that everybody knows of while it is in the air: a shout and the whistle, the blow for whoever ducks or runs, and then a push off his feet for whoever has stayed. */
export function warnedStone(c: C, at: Vec3, from: 'engineWest' | 'engineSouth' | 'engineHill', shout = MOVE) {
  c.act({ signal: 'stone/loose' });
  c.act(shout);
  hurl(c, from, at, FLIGHT);
  c.act({ blow: at, in: FLIGHT, radius: 1.8, force: 0.8 });
  const near = c.nearest(at)?.position, dx = near ? near[0] - at[0] : 1, dz = near ? near[2] - at[2] : 0, d = Math.max(0.5, Math.hypot(dx, dz));
  c.act({ throw: [(dx / d) * 5, 2.6, (dz / d) * 5], near: at, radius: 5, fades: true, in: FLIGHT });
}
/** What it leaves: one slab, and whatever stood on the edge there. Nothing else goes with it. */
export function hole(c: C, at: Vec3, wide = 2.6) {
  c.act({ signal: 'stone/hit' });
  c.act({ blast: at, radius: 3.4, damage: 45, kind: 'boulder' });
  const w = host(c).world, base = w.panelBase(building)!; let slab = -1, near = wide; const more: number[] = [];
  for (const j of w.around(at[0], at[2], wide)) {
    const { panel, owner, b } = w.boxes[j], [x, y, z] = panel.center, d = Math.hypot(x - at[0], z - at[2]);
    if (b !== building || owner !== j || !(w.hp[j] > 0) || Math.abs(y - at[1]) > 1.6) continue;
    if (['floor', 'roof'].includes(panel.kind) && Math.abs(y - at[1]) < 0.7) { if (d < near) [slab, near] = [j, d]; }
    else if (['rail', 'parapet', 'window'].includes(panel.kind) && d < wide) more.push(j - base);
  }
  if (slab >= 0) more.push(slab - base);
  if (more.length) c.act({ collapse: building, panels: more, alone: true });
}
export function stones(c: C) {
  const n = c.counters, on = up(c);
  if (n['roof/stone'] !== undefined) {
    const [x, y] = TARGETS[n['roof/stone']];
    if (since(c, 'roof/stone/at') < FLIGHT) return;
    hole(c, spot(12, x, y, 0.1)); c.act({ signal: 'roof/hole/' + n['roof/stone'] });
    delete n['roof/stone']; n['roof/stone/last'] = c.tick;
    return;
  }
  // Not before the first one has shown what they can do, not into the fall of a corner, and not while somebody is told what to hold.
  if (!on.length || since(c, 'fell/0') < 5 || (n['roof/stone/last'] !== undefined && since(c, 'roof/stone/last') < every(n['roof/stones'] ?? 0)) || c.tick % 10) return;
  if ([1, 2].some((k) => warned(c, k) && since(c, 'fell/' + k) < 4 && since(c, 'warn/' + k) < 12) || since(c, 'mast/shoulder') < 1.5 && since(c, 'mast/shoulder') >= 0) return;
  // The nearest place where nobody stands: he sees it, and it does not meet him.
  let best = -1, least = 24;
  TARGETS.forEach(([x, y], k) => {
    if (n['roof/used/' + k] !== undefined || cornerOf([x, y]) >= 0) return;
    const [X, , Z] = spot(12, x, y), d = Math.min(...on.map((p) => Math.hypot(p.position[0] - X, p.position[2] - Z)));
    if (d > 3.4 && d < least) [best, least] = [k, d];
  });
  if (best < 0) return;
  const [x, y, from] = TARGETS[best];
  n['roof/stone'] = best; n['roof/used/' + best] = n['roof/stone/at'] = c.tick; n['roof/stones'] = (n['roof/stones'] ?? 0) + 1;
  c.act({ signal: 'roof/aim/' + best });
  warnedStone(c, spot(12, x, y, 0.1), from, n['roof/stones'] % 2 ? EDGE : MOVE);
}

// ---- Ropes. Two or three edges at the same time, hand over hand up the outside and over the coping. One can shoot them off.
/** Tower metres on the edge, the way in, and which way somebody looks who hangs there. */
export const EDGES: { x: number; y: number; in: [number, number]; yaw: number }[] = [
  { x: -2, y: 16.4, in: [0, -1], yaw: TO.back }, { x: 15.2, y: -5, in: [-1, 0], yaw: TO.ponds }, { x: -21.2, y: -9, in: [1, 0], yaw: TO.hill }, { x: -6, y: -20, in: [0, 1], yaw: TO.engines },
  { x: 6, y: 16.4, in: [0, -1], yaw: TO.back }, { x: 15.2, y: 1.6, in: [-1, 0], yaw: TO.ponds }, { x: -21.2, y: -3, in: [1, 0], yaw: TO.hill }, { x: -13, y: -20, in: [0, 1], yaw: TO.engines },
];
/** Metres below the coping where nobody sees him yet, a second up the rope, over the coping, and seconds between two parties. */
const BELOW = 5.6, PACE = 1.45, COPING = 1.05, INSIDE = 2.1, PARTY = 15;
export function ropes(c: C) {
  const g = host(c), a = g.s.army, v = a.view, n = c.counters, own = a.groups.indexOf('edges');
  let alive = 0;
  for (let i = 0; i < v.count; i++) {
    if (a.group[i] !== own || own < 0) continue;
    const key = 'edge/' + v.id[i], e = EDGES[(n[key] ?? 0) - 1];
    if (a.hp[i] > 0) alive++;
    if (!e) continue;
    const t = Math.max(0, c.tick - n[key + '/t']) / 30, high = Math.min(COPING, PACE * t - BELOW), over = Math.max(0, (PACE * t - BELOW - COPING) * 1.3);
    if (!(a.hp[i] > 0) || over >= INSIDE) { delete n[key]; delete n[key + '/t']; if (a.hp[i] > 0) { a.vy[i] = 0; pose(g, i, 'join'); } continue; }
    const out = 0.34 - over, [x, , z] = spot(12, e.x - e.in[0] * out, e.y - e.in[1] * out);
    // Over it he comes down on the inside, step by step, and not in one tick. placed: he hangs on his ladder and then on the coping, and there is nothing else out there to run into.
    [v.x[i], v.y[i], v.z[i]] = [x, ROOF + (over > 0.7 ? COPING * Math.max(0, 1 - (over - 0.7) / 1.2) : high), z];
    // Keep his hands on the coping until his feet reach the roof.
    // Switching to a walk at the crest left him striding over the drop.
    [v.yaw[i], v.anim[i], v.phase[i], a.vy[i]] = [e.yaw, over >= 1.9 ? anim.walk : anim.climb, (t * 1.3) % 1, 0];
  }
  const crew = c.players.length;
  if (!up(c).length || since(c, 'fell/0') < 4 || c.tick < (n['edge/next'] ?? 0) || alive > crew || c.intensity > 0.8) return;
  // Whoever stays up there for minutes has them less often, and still from two sides.
  n['edge/next'] = c.tick + ((n['edge/sent'] ?? 0) < 6 + 4 * crew ? PARTY : 2 * PARTY) * 30;
  // Alone two edges, together three. Never the edge that has gone, and not right beside somebody.
  const first = (n['edge/party'] = (n['edge/party'] ?? -1) + 1), free = EDGES.map((e, k) => ({ e, k })).filter(({ e }) => cornerOf([e.x, e.y]) < 0 && !up(c).some((p) => { const [x, , z] = spot(12, e.x, e.y); return Math.hypot(p.position[0] - x, p.position[2] - z) < 4; }));
  for (let m = 0; m < Math.min(crew > 2 ? 3 : 2, free.length); m++) {
    if (v.count >= v.id.length - 1) return;
    const { e, k } = free[(first * 3 + m) % free.length], unit: UnitId = m ? 'levy' : 'climber', at = spot(12, e.x - e.in[0] * 0.34, e.y - e.in[1] * 0.34, -BELOW), most = Math.max(-1, ...v.id.subarray(0, v.count));
    spawn(g, { unit, at, group: 'edges', fixed: true, pose: 'work', yaw: e.yaw });
    for (let i = 0; i < v.count; i++) if (v.id[i] > most && a.groups[a.group[i]] === 'edges') { n['edge/' + v.id[i]] = k + 1; n['edge/' + v.id[i] + '/t'] = c.tick + m * 12; }
    n['edge/sent'] = (n['edge/sent'] ?? 0) + 1;
    c.act({ signal: 'edge/rope/' + k });
  }
  if (mark(c, 'edge/said')) c.act(HOOKS);
}

// ---- The mast. Up with the shoulder, as far as he has pushed it, and in both hands for as long as he holds it.
export const HOLD = 'mastHold';
export function shoulder(c: C) {
  const g = host(c), course = g.world.course, on = course?.def.lines?.findIndex((l) => l.id === HOLD) ?? -1;
  if (!course || on < 0) return;
  const asks = c.prop('mast')?.active || c.prop('stay')?.active, foot = spot(12, 1.1, -5.4, 2.83);
  let held = false;
  g.s.players.forEach((p, k) => {
    const uses = !!(g.s.kit[k]?.frame.buttons & Button.use), has = p.stunt?.kind === 'climb' && p.stunt.on === on;
    if (uses) c.counters['mast/key/' + p.id] = c.tick;
    // A key let go for a blink is not a man who lets go.
    if (!asks || !(uses || (has && since(c, 'mast/key/' + p.id) < 0.3)) || p.health <= 0) return;
    // As it comes up he goes in under it, to its foot.
    if (has) { held = true; p.stunt!.u = 0.06 + (c.prop('mast')?.active ? c.work('mast') : 1) * (course.line(on).length - 0.12); return; }
    if (held || p.stunt || p.vehicle !== null || p.floored || !['stand', 'crouch'].includes(p.stance) || Math.hypot(p.position[0] - foot[0], p.position[2] - foot[2]) > 1.9 || Math.abs(p.position[1] - foot[1]) > 0.7) return;
    c.act({ course: HOLD, open: true });
    takeHold(p, course, 'climb', on, 0.06, course.line(on).out);
    c.counters['mast/shoulder'] = c.tick; c.act({ signal: 'mast/shoulder' });
    held = true;
  });
  if (!held && c.counters['mast/shoulder'] !== undefined) { delete c.counters['mast/shoulder']; c.act({ course: HOLD, open: false }); c.act({ signal: 'mast/lets' }); }
  const done = c.work('mast');
  for (let k = 1; k < 10; k++) if (done >= k / 10 && mark(c, 'mast/push/' + k)) c.act({ signal: 'mast/push/' + k });
}
export const siege = (c: C) => { stones(c); ropes(c); shoulder(c); };
