import type { Action, MissionContext, Prop } from '../../../src/sim/mission.ts';
import { Button as B, type Vec3 } from '../../../src/shared/types.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { HEAD, room, VAN_REAR } from './places.ts';
import { lines } from './lines.ts';
import { alive, flat, over, ruined } from './table.ts';
import { slotsOf, walk } from './ride.ts';

// Somebody wants something. They have found a boy under her van with a lamp, and he counts him like everything else. Saying
// yes is a lie and costs a spoon. But he was the one who was mending it: the van does not run, whatever she says, and with
// him at the wheel it has to be pushed half as far. All memory is in the saved counters.
type C = MissionContext;
const cue = (signal: string): Action => ({ signal });

const DOOR = room(8.4, -1.4), AISLE = room(1.6, -1.5), STAND = room(0.45, -3.1), SITS = room(0.4, -6.3), PEELS = room(5, 2.9), /** Beside the bolt, not in front of it. */ PULLS = room(-5.9, 5.6), /** In the middle of the kitchen: from almost everywhere in the hall somebody sees him there, and hardly the cooler. */ CALLS = room(-1.4, 4.4);
export const BOY = { calls: CALLS, pulls: PULLS };
const inWay: Vec3[] = [room(5.6, -1.4), AISLE, STAND];
export const ours = (c: C) => c.counters['boy/ours'] !== undefined;
/** Everybody has heard whose boy it is, or nobody will. */
export const boyDone = (c: C) => (c.counters['boy/ours'] ?? c.counters['boy/theirs']) !== undefined && (c.counters['tb/round'] ?? 0) > 1;
/** He is still being brought. */
export const boyHere = (c: C) => since(c, 'boy/said') > 2.6;

export function boy(c: C) {
  const { counters: n } = c;
  if (c.big === 'boy' && !ruined(c) && mark(c, 'boy/in')) {
    c.act({ person: 'boy', kind: 'student', at: DOOR });
    c.act({ spawn: { unit: 'levy', at: room(8.9, -0.6), group: 'finder', fixed: true, pose: 'guard', contingent: 'redBoar' } });
    c.act(cue('boy/in'));
  }
  // Supper is over before he was ever brought in: once the dust is down he comes in by the side door, because of her.
  if (n['boy/in'] === undefined && !['among', 'kitchen', 'home', 'hide', 'wash', 'ride'].includes(c.id) && n['cook/out'] === undefined && since(c, 'truce/end') > 18 && mark(c, 'boy/in')) { mark(c, 'boy/theirs'); c.act({ person: 'boy', kind: 'student', at: DOOR, unseen: true }); }
  if (n['boy/in'] === undefined) return;
  const h = c.person('boy'), man = slotsOf(c, 'finder')[0], view = host(c).s.army.view;
  if (!h) return;
  const answered = ours(c) ? 'boy/ours' : n['boy/theirs'] !== undefined ? 'boy/theirs' : '';
  if (over(c)) {
    // One word from the roof, and he runs: into the kitchen, and waves from there. As soon as somebody comes he runs on to the bolt, pulls at it, and is not
    // strong enough. Whoever looks after him sees where she is.
    if (since(c, 'truce/end') > 0.4 && n['cook/out'] === undefined && mark(c, 'boy/calls')) { c.act({ person: 'boy', to: CALLS, pace: 'run' }); c.act(cue('boy/calls')); }
    const comes = alive(c).some((p) => flat(p.position, h.position) < 6.5 || flat(p.position, PULLS) < 6.5);
    if (since(c, 'boy/calls') > 1.5 && n['cook/out'] === undefined && (comes || since(c, 'boy/calls') > 40) && mark(c, 'boy/pulls')) { c.act({ person: 'boy', to: PULLS, pace: 'run' }); c.act(cue('boy/pulls')); }
    // Then out of the back with her. He knows where the van is.
    if (since(c, 'cook/out') > 0.3 && mark(c, 'boy/runs')) c.act(ours(c) ? { person: 'boy', to: VAN_REAR, pace: 'run' } : { person: 'boy', to: 'behind', pace: 'run' });
    if (!ours(c) && since(c, 'boy/runs') > 5 && !alive(c).some((p) => flat(p.position, h.position) < 26)) host(c).s.people = host(c).s.people.filter((q) => q !== h);
    // The man who brought him stands within arm's reach of the table. Until it is all over he is as amazed as the rest: with somebody
    // awake that close nobody looks up.
    if (man !== undefined && (c.id !== 'supper' || c.big === 'over' || n.risen !== undefined) && mark(c, 'boy/loose')) { host(c).s.army.passive[man] = 0; c.act({ group: 'finder', pose: 'join' }); }
    return;
  }
  const leg = n['boy/leg'] ?? 0;
  if (!answered && leg < inWay.length) {
    if (mark(c, 'boy/leg/' + leg)) c.act({ person: 'boy', to: inWay[leg], pace: 'walk' });
    if (flat(h.position, inWay[leg]) < 0.9 || since(c, 'boy/leg/' + leg) > 6) n['boy/leg'] = leg + 1;
  }
  if (leg >= inWay.length && mark(c, 'boy/said')) c.act(lines.finder);
  if (answered && since(c, answered) > 2 && mark(c, 'boy/goes')) c.act({ person: 'boy', to: ours(c) ? SITS : PEELS, pace: 'walk' });
  if (man === undefined) return;
  const at: Vec3 = [view.x[man], 0, view.z[man]];
  if (!answered) walk(c, man, flat(at, STAND) > 7 && leg < 2 ? inWay[0] : flat(at, AISLE) > 1 && leg < 3 && n['boy/man'] === undefined ? AISLE : (mark(c, 'boy/man'), room(1.5, -2.5)), 1.7, HEAD);
  else if (since(c, answered) > 1.5) { const out = mark(c, 'boy/manout') || flat(at, inWay[0]) > 0.8 && n['boy/manaway'] === undefined; if (!out) mark(c, 'boy/manaway'); walk(c, man, out ? (flat(at, AISLE) > 1 && flat(at, inWay[0]) > 4.6 ? AISLE : inWay[0]) : DOOR, 1.7, DOOR); }
}

// ---- She was not lying about the van
/** Metres until it catches, seconds of pushing for one pair of hands, and how much of that somebody at the wheel saves. */
export const PUSH = { far: 14, work: 8, wheel: 0.6, late: 26 };
export const pushProp: Prop = { id: 'push', says: 'Push the van', at: 'van', via: 'use', radius: 2.4, work: PUSH.work, phase: 'nobody', actions: [cue('van/catches')] };
export const pushing = (c: C) => c.counters['push/at'] !== undefined && c.counters['van/go'] === undefined;
/** Whoever stands behind it and leans pushes: with use, or simply by walking into it. */
export function push(c: C) {
  const g = host(c), { counters: n } = c, v = c.vehicle('van'), p = g.s.props.find((q) => q.id === 'push')!;
  if (!v || !pushing(c)) { p.active = false; return; }
  if (n['push/x'] === undefined) { n['push/x'] = v.position[0]; n['push/z'] = v.position[2]; c.act(cue('push/at')); }
  const done = Math.min(1, c.work('push')), fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw), key = 'work/push';
  const x = n['push/x'] + fx * done * PUSH.far, z = n['push/z'] + fz * done * PUSH.far;
  v.position = [x, g.world.groundHeight(x, z, v.position[1] + 1) + (n['push/up'] ??= v.position[1] - g.world.groundHeight(v.position[0], v.position[2], v.position[1] + 1)), z];
  v.speed = 0;
  // There are eleven people in it.
  v.health = Math.max(v.health, 300);
  p.position = [x - fx * 3.1, g.world.groundHeight(x - fx * 3.1, z - fz * 3.1, v.position[1] + 1), z - fz * 3.1];
  p.active = true;
  const hands = alive(c).filter((q) => { const f = g.s.kit[c.players.indexOf(q)].frame; return flat(q.position, p.position) < 2.3 && (f.buttons & B.use || (Math.hypot(f.moveX, f.moveY) > 0.5 && q.velocity[0] * fx + q.velocity[2] * fz > -0.4 && -Math.sin(q.yaw) * fx - Math.cos(q.yaw) * fz > 0.5)); });
  const held = hands.some((q) => g.s.kit[c.players.indexOf(q)].frame.buttons & B.use);
  // The first pair of hands counts one, every other half. Whoever only leans has to be counted here.
  if (hands.length) n[key] = (n[key] ?? 0) + (held ? 0 : 1) + (hands.length - 1) * 0.5 + (ours(c) ? 1 / PUSH.wheel - 1 : 0);
  if (hands.length && !(since(c, 'push/creak') >= 0 && since(c, 'push/creak') < 1.6)) { n['push/creak'] = c.tick; c.act(cue('push/creak')); }
  if (done > 0.35 && mark(c, 'push/cough')) { c.act(cue('push/cough')); c.act(ours(c) ? lines.wheel : lines.cough); }
  if (done > 0.75 && mark(c, 'push/cough2')) c.act(cue('push/cough'));
  if (c.used('push') || n[key] >= PUSH.work * 30 || since(c, 'push/at') > PUSH.late) {
    p.active = false;
    if (!c.used('push')) c.act(cue('van/catches'));
    mark(c, 'van/go');
    c.act(lines.catches);
  }
}
