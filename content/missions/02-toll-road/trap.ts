import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { outline } from '../../../src/shared/vehicle.ts';
import { fit } from '../../../src/shared/stride.ts';
import { registerPlan, formBand, dissolve, type Plan } from '../../../src/sim/bands.ts';
import { hurt } from '../../../src/sim/combat.ts';
import { anim, unit } from '../../../src/sim/state.ts';
import { host, mark, since } from '../06-home-court/host.ts';

// The toll does not want him, it wants the truck. One cart stands across the way in, with a lantern on it. Whoever stops in front of it, or
// drives into it, hears a second one being rolled out behind him. Then they come up on both sides, one with a pole at each window, and a
// third throws a hook over the tailgate. Ways out, and nobody needs more than one of them:
//   forward   the truck shoves the cart along until it turns over. With the hook on it hardly moves: a little slack first, and the hook comes off
//   back      the same with the other cart, and out the way he came
//   on foot   out, and lift the shafts off the ground: it rolls away by itself. Or shoot whoever holds it
// Whoever gets out and walks away from it loses it: they roll it off backwards, until somebody comes or shoots.
// All memory is in the saved counters and in the two props, as everywhere in this mission.
type C = MissionContext;
type Car = ReturnType<typeof host>['s']['vehicles'][number];
/** In plain sight across the lane, and out of the way beside the pen. */
export const FRONT: Vec3 = [2421, -29.4, -365.6], BACK: Vec3 = [2434, -29.9, -352], SIDE: Vec3 = [2431, -29.8, -375];
export const props = [
  { id: 'trap/front', at: FRONT, via: 'use' as const, radius: 2.7, says: 'Hold: lift the cart', work: 1.6, actions: [] as Action[] },
  { id: 'trap/back', at: BACK, via: 'use' as const, radius: 0.1, actions: [] as Action[] },
];
export const closed: Action[] = props.map(({ id }) => ({ setProp: id, active: false }));
export const FRONTMEN = 'carters', BACKMEN = 'rollers', POLEMEN = 'poles';
/** Half of what a cart is long, seen from the truck: it stands across. */
const DEEP = 1.25;
/** Metres per second: how fast they roll it, how fast a truck shoves it, and with the hook on. */
const ROLL = 3.3, SHOVE = 1.5, HELD = 0.22;
/** Metres until it turns over. Seconds: until the hook flies, how long one tears at it before it slips by itself, and until an axle breaks. */
const FAR = 8, HOOK = 1.9, TEARS = 13, BREAKS = 34;
/** Seconds between two thrusts through a window, alone and together, and what one costs. */
const THRUST = [2.2, 1.7], POLE = 11, SPARED = 28;
const flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const car = (c: C): Car | undefined => { const id = c.counters['trap/car']; return id === undefined ? undefined : host(c).s.vehicles[id]; };
export const sprung = (c: C) => c.counters['trap/at'] !== undefined;
export const shut = (c: C) => c.counters['trap/shut'] !== undefined && c.counters['trap/over'] === undefined;
export const loose = (c: C) => c.counters['trap/over'] !== undefined;
export const hooked = (c: C) => c.counters['trap/hook'] !== undefined && c.counters['trap/slack'] === undefined;
const ahead = (v: Car): [number, number] => [-Math.sin(v.yaw), -Math.cos(v.yaw)];

/** The five or more who do it. Their places hang on the truck and on the two carts, wherever those are by now. */
interface Box { front: Vec3; back: Vec3; car: number }
export const box: Plan<Box> = {
  id: 'tollbox',
  after: 'waver',
  roles: [
    { id: 'pole', units: ['spearman'], most: 2 },
    { id: 'hook', units: ['hookman'], most: 1 },
    { id: 'cart', units: ['levy', 'looter', 'manAtArms', 'porter'], least: 1 },
  ],
  begin: (c) => ({ front: [...c.g.runtime.prop('trap/front')!.position], back: [...c.g.runtime.prop('trap/back')!.position], car: c.g.s.counters['trap/car'] }),
  think(c, s) {
    s.front = [...c.g.runtime.prop('trap/front')!.position];
    s.back = [...c.g.runtime.prop('trap/back')!.position];
  },
  place(c, i, s, out) {
    const v = c.g.s.vehicles[s.car], n = c.g.s.counters;
    if (!v || n['trap/over'] !== undefined) return false;
    const [fx, fz] = ahead(v), { wide, back } = outline[v.kind], b = c.g.s.army.view, tight = n['trap/shut'] !== undefined;
    const put = (at: Vec3, along: number, side: number) => { out.x = at[0] + fx * along - fz * side; out.z = at[2] + fz * along + fx * side; };
    out.pace = 5.2;
    if (c.is(i, 'pole')) {
      // Each on the side he is on already: nobody walks through behind a truck that may back up.
      const of = (j: number) => (b.x[j] - v.position[0]) * -fz + (b.z[j] - v.position[2]) * fx, other = c.in('pole').find((j) => j !== i), side = other === undefined ? Math.sign(of(i)) || 1 : of(i) > of(other) || (of(i) === of(other) && i > other) ? 1 : -1;
      // Not before the way is shut: until then they walk along beside it, a pole's length off.
      put(v.position, 0.5, side * (wide + (tight ? 1.35 : 3.4)));
    } else if (c.is(i, 'hook')) put(v.position, -back - (tight ? 3.1 : 5), 0.9);
    else {
      const row = c.in('cart'), k = row.indexOf(i), front = k % 2 === 0, m = k >> 1;
      // Behind it, unless something comes at it that will not stop in time.
      if (front) { const jumps = !tight && v.speed > 4, side = (m % 2 ? 1 : -1) * (jumps ? 3 : 0.45 + 0.5 * (m >> 1)); put(s.front, jumps ? 0 : 1.5, side); }
      else put(s.back, -1.5, (m % 2 ? 1 : -1) * (0.45 + 0.5 * (m >> 1)));
    }
    const off = Math.hypot(out.x - b.x[i], out.z - b.z[i]);
    if (off < 1.1) {
      out.yaw = Math.atan2(b.x[i] - v.position[0], b.z[i] - v.position[2]);
      out.anim = c.is(i, 'cart') ? anim.operate : c.is(i, 'hook') && n['trap/hook'] !== undefined ? anim.brace : c.is(i, 'pole') ? anim.brace : undefined;
    }
  },
  strikes: (c, i) => c.g.s.counters['trap/shut'] !== undefined && (c.is(i, 'pole') || (!c.is(i, 'hook') && c.player.vehicle === null && c.far(i) < 3)),
  broken: (c) => c.g.s.counters['trap/over'] !== undefined,
};
registerPlan(box);

const men = (c: C) => host(c).s.bands.find((b) => b.plan === 'tollbox');
/** Told as a phase of theirs, so that one hears it: every phase of a band has its sound. */
function tells(c: C, phase: string) {
  const band = men(c);
  c.act({ signal: 'trap/' + phase });
  if (!band) return;
  band.phase = phase;
  band.since = c.tick;
  host(c).events.push({ type: 'mission', id: host(c).mission.id, phase: 'band/tollbox/' + phase, at: [...(car(c)?.position ?? FRONT)] });
}
/** How many of them still stand and have not run. */
function hands(c: C) {
  const band = men(c), a = host(c).s.army;
  return band ? band.slots.filter((i, k) => a.view.id[i] === band.men[k] && a.hp[i] > 0 && !a.panic[i]) : [];
}
function begins(c: C, v: Car) {
  const g = host(c), a = g.s.army, slots: number[] = [];
  if (!mark(c, 'trap/at')) return;
  c.counters['trap/car'] = v.id;
  for (const group of [FRONTMEN, BACKMEN, POLEMEN]) {
    c.act({ group, pose: 'join' });
    const k = a.groups.indexOf(group);
    for (let i = 0; i < a.view.count; i++) if (k >= 0 && a.group[i] === k && a.hp[i] > 0 && !a.band[i]) slots.push(i);
  }
  if (slots.length) formBand(g, 'tollbox', slots, { goal: 'steal', about: { at: v.position }, clumsy: 0 });
  tells(c, 'roll');
}
/** `how`: over, back, lifted, men, axle, lost. */
function ends(c: C, how: string) {
  if (!mark(c, 'trap/over')) return;
  c.act({ setProp: 'trap/front', active: false });
  c.act({ signal: 'trap/' + how });
  c.act({ signal: 'trap/open' });
  const band = men(c);
  if (band) dissolve(host(c), band, false);
  // Whoever held the cart that lies there now has had enough. The others still want him.
  if (how !== 'lost') c.act({ group: how === 'back' ? BACKMEN : FRONTMEN, pose: 'flee' });
}
/** One step of a cart towards a place. By itself it goes nowhere: somebody has to have his hands on it, or a bumper. */
function roll(c: C, id: 'trap/front' | 'trap/back', to: Vec3, pace: number, alone = false) {
  const at = c.prop(id)!.position, d = flat(at, to), step = Math.min(d, fit(pace) / 30), { x: X, z: Z } = host(c).s.army.view;
  if (d < 0.02) return 0;
  if (!alone && !hands(c).some((i) => Math.hypot(X[i] - at[0], Z[i] - at[2]) < 3.2)) return d;
  const x = at[0] + ((to[0] - at[0]) / d) * step, z = at[2] + ((to[2] - at[2]) / d) * step;
  c.prop(id)!.position = [x, host(c).world.groundHeight(x, z, at[1] + 1), z];
  return d - step;
}
/** Whoever thrusts beside the cab thrusts through its window. The very first only takes the glass: from then on one knows what the poles are for. */
function windows(c: C, v: Car) {
  const g = host(c), n = c.counters, a = g.s.army, [fx, fz] = ahead(v), { wide, front, back } = outline[v.kind], had = n['trap/had'] ?? v.health;
  // They want it whole.
  if (had - v.health > 3) v.health = had - 3;
  n['trap/had'] = v.health;
  for (const i of hands(c)) {
    const dx = a.view.x[i] - v.position[0], dz = a.view.z[i] - v.position[2], along = dx * fx + dz * fz, side = dx * -fz + dz * fx;
    if (a.wind[i] !== 1 || along > front || along < -back || Math.abs(side) > wide + 2.2) continue;
    const where = side > 0 ? 'right' : 'left';
    if (mark(c, 'trap/glass/' + where)) c.act({ signal: 'trap/glass/' + where });
    if (mark(c, 'trap/thrust')) return;
    if (since(c, 'trap/thrust') < THRUST[c.players.length > 1 ? 1 : 0]) continue;
    // Whoever sits on that side, or the only one there is.
    const inside = c.players.filter((p) => p.vehicle === v.id && p.health > SPARED), who = inside.find((p) => (v.occupants.indexOf(p.id) % 2 ? 1 : -1) === Math.sign(side)) ?? inside[0];
    if (!who) continue;
    n['trap/thrust'] = c.tick;
    hurt(g, who, POLE, [a.view.x[i], a.view.y[i] + 1.3, a.view.z[i]], true, true);
    n['trap/had'] = v.health = had;
    c.act({ signal: 'trap/pole' });
  }
}
/** They have it to themselves, and roll it off. Whoever comes near or shoots gets it back. */
function takes(c: C, v: Car) {
  const n = c.counters, g = host(c), a = g.s.army, crew = hands(c), hit = crew.some((i) => a.hp[i] < a.max[i]) && crew.length < (n['trap/men'] ?? 0);
  if (v.occupants.length || c.near(v.position, 7) || hit) { delete n['trap/left']; n['trap/men'] = crew.length; return; }
  n['trap/men'] ??= crew.length;
  if (since(c, 'trap/left') < 0) { n['trap/left'] = c.tick; return; }
  if (since(c, 'trap/left') < 3.5 || !crew.length) return;
  if (mark(c, 'trap/takes')) tells(c, 'take');
  const [fx, fz] = ahead(v), step = 1.1 / 30, x = v.position[0] - fx * step, z = v.position[2] - fz * step, y = g.world.groundHeight(x, z, v.position[1] + 0.6);
  if (g.world.blocked(x - fx * 1.6, y + 0.1, z - fz * 1.6, 1, 1.3, true) || Math.abs(y - v.position[1]) > 0.5) return ends(c, 'lost');
  v.position = [x, y, z];
  n['trap/rolled'] = (n['trap/rolled'] ?? 0) + step;
  for (const id of ['trap/front', 'trap/back'] as const) roll(c, id, [c.prop(id)!.position[0] - fx, 0, c.prop(id)!.position[2] - fz], 1.1);
  if (n['trap/rolled'] > 26) ends(c, 'lost');
}

/** Nobody holds them any more. Whatever drives at one of them knocks it to the side, so that nothing is ever driven through. */
function aside(c: C) {
  const g = host(c);
  for (const id of ['trap/front', 'trap/back'] as const) {
    const at = c.prop(id)!.position;
    for (const v of g.s.vehicles) {
      if (!(v.health > 0) || Math.abs(v.speed) < 0.4 || flat(at, v.position) > 9) continue;
      const [fx, fz] = ahead(v), { wide, front, back } = outline[v.kind], dx = at[0] - v.position[0], dz = at[2] - v.position[2], along = dx * fx + dz * fz, side = dx * -fz + dz * fx, room = wide + 1.9;
      if (along > front + DEEP + 0.3 || along < -back - DEEP - 0.3 || Math.abs(side) >= room) continue;
      const step = Math.min(room - Math.abs(side), Math.max(2, Math.abs(v.speed) * 1.4) / 30) * (side < 0 ? -1 : 1), x = at[0] - fz * step + (fx * v.speed) / 45, z = at[2] + fx * step + (fz * v.speed) / 45;
      c.prop(id)!.position = [x, g.world.groundHeight(x, z, at[1] + 1), z];
      break;
    }
  }
}
/** Where somebody on foot lifts the shafts, as long as it is shut and he stands near. */
export function shafts(c: C): Vec3 | null {
  const at = c.prop('trap/front')?.position;
  return at && shut(c) && c.players.some((p) => p.vehicle === null && p.health > 0 && flat(p.position, at) < 16) ? at : null;
}

/** Lives in every act. Outside its own the carts are no longer in anybody's way. */
export function trap(c: C) {
  const n = c.counters, g = host(c);
  if (loose(c)) return aside(c);
  if (c.id !== 'strip') { if (sprung(c)) ends(c, 'axle'); return; }
  const front = c.prop('trap/front')!, back = c.prop('trap/back')!;
  if (!sprung(c)) {
    // It is for whoever comes in something with wheels. He has seen the lantern and the cart from the road by then.
    const v = g.s.vehicles.find((o) => o.health > 0 && o.occupants.length > 0 && o.kind !== 'horse' && flat(o.position, front.position) < (Math.abs(o.speed) > 7 ? 24 : 17) && Math.abs(o.position[1] - front.position[1]) < 4);
    if (v) begins(c, v);
    return;
  }
  const v = car(c);
  if (!v?.health) return ends(c, 'men');
  const [fx, fz] = ahead(v), reach = outline[v.kind].front + DEEP, rear = outline[v.kind].back + DEEP, crew = hands(c);
  if (since(c, 'trap/at') > 1 && !crew.length) return ends(c, 'men');
  const rel = (at: Vec3) => { const dx = at[0] - v.position[0], dz = at[2] - v.position[2]; return { along: dx * fx + dz * fz, side: dx * -fz + dz * fx }; };
  const spot = (along: number): Vec3 => [v.position[0] + fx * along, v.position[1], v.position[2] + fz * along];

  // ---- The carts. The one in front stays in front of him and gives him no ground, the other comes round behind.
  const f = rel(front.position), b = rel(back.position), pace = shut(c) ? 2.2 : ROLL;
  const a = roll(c, 'trap/front', spot(f.along < reach + 0.4 ? Math.max(f.along, 0) : shut(c) ? reach + 0.3 : Math.max(reach + 0.3, Math.min(f.along, 18))), pace);
  // Not through him: first to the side, then behind.
  const z = b.along > -rear && Math.abs(b.side) < 3.4 ? roll(c, 'trap/back', [v.position[0] + fx * (-rear - 1) - fz * 4 * Math.sign(b.side || 1), 0, v.position[2] + fz * (-rear - 1) + fx * 4 * Math.sign(b.side || 1)], ROLL) : roll(c, 'trap/back', spot(-rear - 0.4), ROLL);
  if (!shut(c)) {
    // He was quicker, and that is all there is to it.
    if (since(c, 'trap/at') > 2 && Math.min(flat(front.position, v.position), 99) > 26) return ends(c, 'lost');
    if ((a < 1.6 && z < 1.6 && Math.abs(v.speed) < 5) || (since(c, 'trap/at') > 8 && a < 2.5)) {
      mark(c, 'trap/shut');
      n['trap/pushed'] = n['trap/backed'] = 0;
      c.act({ setProp: 'trap/front', active: true });
      tells(c, 'shut');
      // More of them at the windows help nobody. With friends the men from the scale come as well, and those have crossbows.
      if (c.players.length > 1) c.act({ group: 'clerk', pose: 'join' });
    }
  }

  // ---- What the truck can do about it.
  const driver = v.occupants.length ? g.s.kit[g.playerIndex(v.occupants[0])]?.frame : undefined, gas = driver?.moveY ?? 0;
  if (shut(c) && n['trap/hook'] === undefined && since(c, 'trap/shut') > HOOK && crew.some((i) => g.s.army.view.unit[i] === unit.hookman)) { mark(c, 'trap/hook'); tells(c, 'hook'); }
  if (hooked(c)) {
    // Forward it only gets tighter. A metre back and it drops off the tailgate, and so it does when nobody holds the rope any more.
    if (v.speed < -0.3 && since(c, 'trap/hook') > 2.5) n['trap/loose'] = (n['trap/loose'] ?? 0) - v.speed / 30;
    if ((n['trap/loose'] ?? 0) > 0.9 || since(c, 'trap/hook') > TEARS || !crew.some((i) => g.s.army.view.unit[i] === unit.hookman)) { mark(c, 'trap/slack'); c.act({ signal: 'trap/slack' }); }
    else if (v.speed > HELD) v.speed = HELD;
  }
  const now = rel(front.position), then = rel(back.position);
  if (Math.abs(now.side) < 1.9 && now.along > 0 && now.along < reach) {
    const deep = reach - now.along, most = (!shut(c) ? 0.5 : hooked(c) ? HELD : SHOVE) / 30, step = gas > 0.2 || v.speed > 1 ? Math.min(deep, most) : 0;
    if (v.speed > 6 && mark(c, 'trap/crash')) c.act({ signal: 'trap/crash' });
    if (step) { roll(c, 'trap/front', spot(now.along + step), 30, true); n['trap/pushed'] = (n['trap/pushed'] ?? 0) + step; }
    v.position[0] -= fx * (deep - step);
    v.position[2] -= fz * (deep - step);
    v.speed = Math.min(v.speed, SHOVE);
  }
  if (shut(c) && Math.abs(then.side) < 1.9 && then.along < 0 && then.along > -rear) {
    const deep = rear + then.along, step = gas < -0.2 ? Math.min(deep, SHOVE / 30) : 0;
    if (step) { roll(c, 'trap/back', spot(then.along - step), 30, true); n['trap/backed'] = (n['trap/backed'] ?? 0) + step; }
    v.position[0] += fx * (deep - step);
    v.position[2] += fz * (deep - step);
    v.speed = Math.max(v.speed, -SHOVE);
  }
  if (!shut(c)) return;
  windows(c, v);
  if (c.used('trap/front')) return ends(c, 'lifted');
  if (n['trap/pushed'] > FAR) return ends(c, 'over');
  if (n['trap/backed'] > FAR) return ends(c, 'back');
  if (since(c, 'trap/shut') > BREAKS && v.occupants.length) return ends(c, 'axle');
  if (flat(front.position, v.position) > 14) return ends(c, 'over');
  takes(c, v);
}
