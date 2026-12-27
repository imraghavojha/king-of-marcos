import type { MissionContext } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { hurt } from '../../../src/sim/combat.ts';
import { knock } from '../../../src/sim/pressure.ts';
import { pose } from '../../../src/sim/roles.ts';
import { anim } from '../../../src/sim/state.ts';
import { exit } from '../../../src/sim/vehicles.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { engage } from '../10-epiphany/cast.ts';
import { areas, FORMS } from './places.ts';
import { round } from './reins.ts';
import { over, standing } from './works.ts';
import { shout } from './words.ts';

// The charge, in three passes. A line forms far out on the grass, one feels it in the ground, and it rides through whoever stands there.
// It turns, divides, and comes again from two sides. The third is their captain's, alone (field.ts). The riders are led from here: they
// fight nobody, they ride. Whoever hits one of them hurts him, and a horse does not go through timber: stand behind it, and the one who
// has you in his way is thrown. All memory is in the saved counters and the saved army.
type C = MissionContext;
const flat = (a: ArrayLike<number>, b: ArrayLike<number>) => Math.hypot(a[0] - b[0], a[2] - b[2]);
export const LINE = 'line', THROWN = 'line/thrown';
/** Riders for one to four players. A third fewer if nobody can blow the horn on the climbing wall any more. */
const RIDERS = [9, 11, 13, 15];
/** Where they ride off to. */
const AWAY: Vec3 = areas.meadow.center as Vec3;
/** What it costs to be ridden down, once in each pass, also when it comes from two sides. And how far to the side of a horse one still is. Between two of them there is room for somebody who stands still in time. */
const HARM = 20, BESIDE = 0.85;
/** Metres from knee to knee in the line; metres a second; how far they ride on behind whoever they rode at. */
const KNEE = 3.3, GALLOP = 11, TROT = 7.5, ON = 27;
/** The second time they start this far out, to the left and to the right of the way they came. */
const OUT = 40, SPLIT = 0.95, LAG = 1.7;
/** A joke first, if the herd has gone over the field (field.ts), then the war. */
export const REST = 7;
const SOON = 1.5, SEEN = 75, WAITS = 45;
/** So many are thrown in one pass. The others see it, and ride round. */
const MOST = 2;
/** Nobody waits for ever for a rider who cannot get to his place. */
const LATE = 9;

const riders = (c: C) => { const { army } = host(c).s, k = army.groups.indexOf(LINE), out: number[] = []; if (k > 0) for (let i = 0; i < army.view.count; i++) if (army.group[i] === k && army.hp[i] > 0) out.push(i); return out; };
const middle = (c: C): Vec3 => { const list = standing(c); return list.length ? [0, 1, 2].map((n) => list.reduce((s, p) => s + p.position[n], 0) / list.length) as Vec3 : [...areas.centre.center] as Vec3; };
/** Each rider has a number for as long as he lives: his place in the line, and later in which half he rides. */
const number = (c: C, i: number) => c.counters['pass/n' + host(c).s.army.view.id[i]];

/** Over the grass as a horse goes: ahead, and round in a bend, never on the spot. True when he is there. */
function rides(c: C, i: number, to: Vec3, pace: number, straight = false): boolean {
  const g = host(c), { army } = g.s, v = army.view, dx = to[0] - v.x[i], dz = to[2] - v.z[i], d = Math.hypot(dx, dz);
  if (army.stun[i]) return false;
  const want = Math.atan2(-dx, -dz), off = Math.atan2(Math.sin(want - v.yaw[i]), Math.cos(want - v.yaw[i])), bend = straight ? 0.2 : pace / 30 / 4.6;
  const near = d < 2.2;
  v.yaw[i] += Math.max(-bend, Math.min(bend, off));
  // Whoever is nearly there and faces the wrong way walks the rest.
  const speed = near ? Math.min(pace, 2 + d) : Math.abs(off) > 1.4 && d < 9 ? pace * 0.6 : pace, step = Math.min(speed / 30, near ? d : Infinity);
  // Round whatever stands there. Where there is no way round it he pulls up.
  const goes = near ? want : v.yaw[i], free = round(g, v.x[i], v.y[i], v.z[i], goes, Math.min(2.4, Math.max(0.3, near ? d : 2.4)));
  if (free === null) { v.yaw[i] += Math.max(-bend, Math.min(bend, 0.1)); v.anim[i] = anim.mounted; return near; }
  if (free !== goes && !near) v.yaw[i] += Math.max(-0.12, Math.min(0.12, free - goes));
  const x = v.x[i] - Math.sin(free) * step, z = v.z[i] - Math.cos(free) * step;
  [v.x[i], v.y[i], v.z[i]] = [x, g.world.groundHeight(x, z, v.y[i] + 0.7), z];
  v.anim[i] = speed > 5 ? anim.mountedCharge : anim.mounted;
  v.phase[i] = (v.phase[i] + (speed / 30) * 0.19) % 1;
  return d < 0.5;
}
function stands(c: C, i: number, yaw: number) {
  const v = host(c).s.army.view, off = Math.atan2(Math.sin(yaw - v.yaw[i]), Math.cos(yaw - v.yaw[i]));
  v.yaw[i] += Math.max(-0.05, Math.min(0.05, off));
  v.anim[i] = anim.mounted;
}
/** He comes to timber with somebody behind it, and the horse does not. */
function refuses(c: C, i: number) {
  const g = host(c), v = g.s.army.view, at: Vec3 = [v.x[i], v.y[i], v.z[i]], yaw = v.yaw[i], n = (c.counters['pass/thrown'] = (c.counters['pass/thrown'] ?? 0) + 1);
  c.act({ signal: 'pass/refuses' });
  g.runtime.retire(v.id[i], true);
  // Over her head he goes. She stands there and does not know what to do, and can be ridden.
  if (n <= 3) c.act({ vehicle: 'horse', at: [at[0] + Math.sin(yaw) * 0.8, at[1], at[2] + Math.cos(yaw) * 0.8], yaw: yaw + 0.7, tag: 'line/horse/' + n });
  c.act({ spawn: { unit: 'knight', at: [at[0] - Math.sin(yaw) * 1.5, at[1], at[2] - Math.cos(yaw) * 1.5], yaw, count: 1, fixed: true, group: THROWN, contingent: 'orsola' } });
  const { army } = g.s, k = army.view.count - 1;
  army.stun[k] = 70;
  army.vy[k] = 2;
  army.vx[k] = -Math.sin(yaw) * 3;
  army.vz[k] = -Math.cos(yaw) * 3;
}
/** One tick of one of them straight ahead, whatever is there. */
function gallops(c: C, i: number, dx: number, dz: number, pace: number, pass: number) {
  const g = host(c), n = c.counters, { army } = g.s, v = army.view, { world: w } = g;
  if (army.stun[i]) return;
  // Three metres in front of her head. Nobody rides into a wall on purpose either.
  for (const far of [1.8, 3]) if (w.blocked(v.x[i] + dx * far, v.y[i] + 0.4, v.z[i] + dz * far, 0.45, 1.1)) {
    if (standing(c).some((p) => { const x = p.position[0] - v.x[i], z = p.position[2] - v.z[i], ahead = x * dx + z * dz; return ahead > 0 && ahead < 12 && Math.abs(x * dz - z * dx) < 4; }) && (n[`pass/thrown${pass}`] ?? 0) < MOST) { n[`pass/thrown${pass}`] = (n[`pass/thrown${pass}`] ?? 0) + 1; refuses(c, i); return; }
    // With nobody behind it she simply goes round.
    const side = w.blocked(v.x[i] + dx * far - dz * 2, v.y[i] + 0.4, v.z[i] + dz * far + dx * 2, 0.45, 1.1) ? 1 : -1;
    v.x[i] += dz * side * 0.2;
    v.z[i] -= dx * side * 0.2;
    break;
  }
  rides(c, i, [v.x[i] + dx * 20, v.y[i], v.z[i] + dz * 20], pace, true);
  if (pace < 5) return;
  for (const p of c.players) {
    if (p.health <= 0 || Math.abs(p.position[1] - v.y[i]) > 1.5) continue;
    const x = p.position[0] - v.x[i], z = p.position[2] - v.z[i], ahead = x * dx + z * dz, side = x * dz - z * dx;
    if (ahead < -0.6 || ahead > 1.9 || Math.abs(side) > BESIDE || w.covered(v.x[i], v.y[i] + 1, v.z[i], p.position[0], p.position[1] + 1, p.position[2]) || !mark(c, `pass/hit${Math.min(pass, 2)}/${p.id}`)) continue;
    c.act({ signal: 'pass/hit' });
    const away = side > 0 ? 1 : -1;
    if (p.vehicle !== null) exit(g, p);
    hurt(g, p, HARM, [v.x[i], v.y[i], v.z[i]]);
    knock(p, dx * 0.5 + dz * away, dz * 0.5 - dx * away, 6, 2);
  }
}
/** The grass begins to shake before they are here. Harder the nearer they are. */
function ground(c: C, list: number[]) {
  if (c.tick % 11) return;
  const me = middle(c), v = host(c).s.army.view, d = Math.min(...list.map((i) => flat([v.x[i], 0, v.z[i]], me))), i = list[0];
  if (!list.length || d > 85) return;
  const energy = 0.06 + 0.3 * (1 - d / 85) ** 2, far = Math.max(1, flat([v.x[i], 0, v.z[i]], me)), near = Math.min(14, d);
  host(c).events.push({ type: 'heave', piece: 'pen0', what: 'creak', position: [me[0] + ((v.x[i] - me[0]) / far) * near, me[1], me[2] + ((v.z[i] - me[2]) / far) * near], energy, seed: c.tick, dust: 0 });
}
/** They bear round towards whoever runs, until they are so near that no horse can. From there on one can get out of the way. */
function bears(c: C, key: string, list: number[], until: number) {
  if (!list.length || c.tick % 3) return;
  const v = host(c).s.army.view, me = middle(c), n = c.counters, x = list.reduce((s, i) => s + v.x[i], 0) / list.length, z = list.reduce((s, i) => s + v.z[i], 0) / list.length, d = Math.hypot(me[0] - x, me[2] - z);
  if (d < until || (me[0] - x) * n[key + 'x'] + (me[2] - z) * n[key + 'z'] < 0) { if (d < until) n[key + 'set'] = 1; return; }
  if (n[key + 'set']) return;
  const now = Math.atan2(n[key + 'x'], n[key + 'z']), want = Math.atan2(me[0] - x, me[2] - z), a = now + Math.max(-0.03, Math.min(0.03, Math.atan2(Math.sin(want - now), Math.cos(want - now))));
  [n[key + 'x'], n[key + 'z']] = [Math.sin(a), Math.cos(a)];
}
/** From somewhere to whoever stands on the field now. */
function aims(c: C, key: string, from: Vec3) {
  const to = middle(c), d = Math.max(1, flat(from, to));
  [c.counters[key + 'x'], c.counters[key + 'z'], c.counters[key + 'far']] = [(to[0] - from[0]) / d, (to[2] - from[2]) / d, d];
}
const place = (n: number, count: number, from: Vec3, dx: number, dz: number): Vec3 => { const s = (n - (count - 1) / 2) * KNEE; return [from[0] - dz * s, from[1], from[2] + dx * s]; };

/** Seconds since the last of them has ridden off, or -1. */
export const ridden = (c: C) => since(c, 'pass/over');
export function passes(c: C) {
  const n = c.counters, g = host(c), { army } = g.s, v = army.view;
  if (c.id !== 'field' && n['pass/forms'] === undefined) return;
  if (n['pass/forms'] === undefined) {
    // Not before somebody is out on the grass who can see it. Whoever stays in the hall is waited for, but not for ever.
    if (!standing(c).some((q) => flat(q.position, areas.centre.center) < SEEN) && c.elapsed < WAITS) return;
    if (c.elapsed < (over(c) ? REST : SOON) || !mark(c, 'pass/forms')) return;
    c.act({ signal: 'pass/forms' });
    aims(c, 'pass/a', FORMS);
    const count = Math.round(RIDERS[Math.min(3, Math.max(0, c.players.length - 1))] * (c.used('horn') ? 0.67 : 1)), [dx, dz] = [n['pass/ax'], n['pass/az']];
    // Those who stand out there already ride back to it. The rest come out of the dust behind.
    for (let k = riders(c).length; k < count; k++) { const at = place(k, count, [FORMS[0] - dx * 22, FORMS[1], FORMS[2] - dz * 22], dx, dz); c.act({ spawn: { unit: 'cavalry', at, count: 1, fixed: true, group: LINE, contingent: 'orsola', pose: 'guard', yaw: Math.atan2(-dx, -dz) } }); }
    riders(c).forEach((i, k) => { n['pass/n' + v.id[i]] = k; });
    n['pass/count'] = Math.max(count, riders(c).length);
    engage(c, LINE);
  }
  const list = riders(c), count = n['pass/count'];
  // They are led. Whoever has been shot at still rides.
  for (const i of list) { if (!v.pose[i]) { pose(g, i, 'patrol'); [army.steady[i], army.calm[i]] = [4e9, 1]; } army.herd[i] = 1; }
  if (n['pass/over'] !== undefined) {
    for (const i of list) if (rides(c, i, AWAY, GALLOP) || since(c, 'pass/over') > 16 || flat([v.x[i], 0, v.z[i]], AWAY) < 9) g.runtime.retire(v.id[i]);
    return;
  }
  // Nobody is left in the saddle, or nobody on the field.
  if (!list.length || c.id !== 'field') { mark(c, 'pass/over'); return; }

  // ---- The first: one line
  const forms = since(c, 'pass/forms');
  if (n['pass/one'] === undefined) {
    const yaw = Math.atan2(-n['pass/ax'], -n['pass/az']), there = list.filter((i) => { const ok = rides(c, i, place(number(c, i), count, FORMS, n['pass/ax'], n['pass/az']), TROT); if (ok) stands(c, i, yaw); return ok; }).length;
    // Long enough to see what it is. And if somebody has taken their horn, they go without one.
    if ((there >= list.length * 0.8 && forms > 3.2) || forms > LATE) { if (mark(c, 'pass/stand') && !c.used('horn')) c.act({ signal: 'line/horn' }); }
    // The trumpet, and two seconds in which nothing moves.
    if (since(c, 'pass/stand') < 1.8) return;
    mark(c, 'pass/one');
    aims(c, 'pass/a', FORMS);
    c.act({ signal: 'line/charge' });
    shout(c, 'horn');
  }
  if (n['pass/turn'] === undefined) {
    bears(c, 'pass/a', list, 34);
    const t = since(c, 'pass/one'), gone = Math.max(0, GALLOP * (t - 1.2));
    for (const i of list) gallops(c, i, n['pass/ax'], n['pass/az'], Math.min(GALLOP, 3 + t * 4), 1);
    ground(c, list);
    if (gone < n['pass/afar'] + ON) return;
    mark(c, 'pass/turn');
    c.act({ signal: 'pass/turns' });
    // On from where they are now, once to the left and once to the right of it.
    const me = middle(c), back = Math.atan2(-n['pass/ax'], -n['pass/az']);
    for (const [key, a] of [['pass/b', back + Math.PI - SPLIT], ['pass/c', back + Math.PI + SPLIT]] as const) [n[key + '0'], n[key + '1']] = [me[0] - Math.sin(a) * OUT, me[2] - Math.cos(a) * OUT];
  }

  // ---- The second: two halves
  const half = (i: number) => (number(c, i) < count / 2 ? 'pass/b' : 'pass/c'), start = (key: string): Vec3 => [n[key + '0'], 22, n[key + '1']];
  if (n['pass/two'] === undefined) {
    const me = middle(c), there = list.filter((i) => { const key = half(i), from = start(key), d = Math.max(1, flat(from, me)); return rides(c, i, place(number(c, i) % Math.ceil(count / 2), Math.ceil(count / 2), from, (me[0] - from[0]) / d, (me[2] - from[2]) / d), TROT + 1.5); }).length;
    if (there < list.length * 0.8 && since(c, 'pass/turn') < LATE) return;
    mark(c, 'pass/two');
    for (const key of ['pass/b', 'pass/c']) aims(c, key, start(key));
    c.act({ signal: 'pass/two' });
  }
  const t = since(c, 'pass/two');
  for (const key of ['pass/b', 'pass/c']) bears(c, key, list.filter((i) => half(i) === key), 20);
  let riding = 0;
  for (const i of list) {
    const key = half(i), own = t - (key === 'pass/b' ? 0 : LAG);
    if (own < 0) { stands(c, i, Math.atan2(-n[key + 'x'], -n[key + 'z'])); riding++; continue; }
    if (GALLOP * (own - 1) > n[key + 'far'] + ON * 0.7) continue;
    riding++;
    gallops(c, i, n[key + 'x'], n[key + 'z'], Math.min(GALLOP, 4 + own * 5), key === 'pass/b' ? 2 : 3);
  }
  ground(c, list);
  if (riding) return;
  mark(c, 'pass/over');
  c.act({ signal: 'pass/over' });
}
