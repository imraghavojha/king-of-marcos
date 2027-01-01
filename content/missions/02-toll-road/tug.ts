import type { Game } from '../../../src/sim/index.ts';
import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { registerPlan, formBand, dissolve, type Plan } from '../../../src/sim/bands.ts';
import { anim, unit } from '../../../src/sim/state.ts';
import { host, mark, since } from '../06-home-court/host.ts';

// The batteries belong to the toll, and the toll wants them back. Two things, one after the other, and both one sees from far away:
//   the cart     two of them take hold of the other end and pull. Alone one holds it, no more. A second pair of hands wins it, and so does Walt
//                when he gets there. Whoever of the two is hit lets go and runs, and the other goes on alone, with little hope. One of them has a
//                spear. From another side come those who want to talk to whoever took it (`claim`)
//   the battery  beside the cars somebody takes one off the cart and runs with it under his arm, back to the fence. Hit him and it drops. Let him
//                go and it stands there, one way more. Walt fetches it if nobody does
// cart.ts asks here how hard it is pulled and which hood has to wait. All memory is in the counters and in one prop.
type C = MissionContext;
const flat = (a: ArrayLike<number>, b: ArrayLike<number>) => Math.hypot(a[0] - b[0], a[2] - b[2]);
export const THIEVES = 'thieves', GRABBERS = 'grabbers', CLAIM = 'claim';
/** Round the car park, and nowhere behind a wall from both sides: from here they come, and by one of these they get round the house. */
export const ROUND: Vec3[] = [[2441, -30.3, -346], [2441, -30, -392], [2392, -28.6, -402], [2404, -28.8, -326], [2430, -29.7, -350], [2396, -28.7, -334], [2433, -29.9, -374]];
/** Round the corner of the house to the west, thirty-four metres from the cart, and nobody at the cart or beside the truck looks there. For those who have to be quick. */
export const CORNER: Vec3 = [2368, -28.6, -351];
/** Nothing in the way for somebody who walks straight. */
function free(g: Game, a: ArrayLike<number>, b: ArrayLike<number>) {
  const d = flat(a, b), n = Math.ceil(d / 0.7);
  let y = a[1];
  for (let k = 1; k < n; k++) {
    const x = a[0] + ((b[0] - a[0]) * k) / n, z = a[2] + ((b[2] - a[2]) * k) / n;
    y = g.world.groundHeight(x, z, y + 0.7);
    // The last step is the thing itself, or the one who holds it.
    if (d * (1 - k / n) > 1.6 && g.world.blocked(x, y + 0.1, z, 0.35, 1.5)) return false;
  }
  return true;
}
/** Where he runs now: straight there, or first to the corner from which he sees it. A plan only knows straight lines, and by himself he looks for somebody to fight and not for a cart. */
function by(g: Game, i: number, to: ArrayLike<number>): ArrayLike<number> | null {
  const v = g.s.army.view, at = [v.x[i], v.y[i], v.z[i]];
  if (free(g, at, to)) return to;
  let best: Vec3 | null = null, least = 90;
  for (const q of ROUND) { const d = flat(at, q) + flat(q, to); if (d < least && flat(at, q) > 2 && free(g, at, q) && free(g, q, to)) { least = d; best = q; } }
  return best;
}
/** The same round a corner that no two straight lines get round: as the ground goes, to the next corner of the way. */
function round(g: Game, i: number, to: ArrayLike<number>): ArrayLike<number> | null {
  const v = g.s.army.view, { land } = g, from = land.near([v.x[i], v.y[i], v.z[i]], 3), goal = from < 0 ? -1 : land.near([to[0], to[1], to[2]], 3, land.part[from]);
  if (goal < 0) return null;
  land.spread(from, 60, goal);
  const way = land.route(goal);
  if (!way || way.length < 6) return null;
  // The first point is his own square.
  const k = way.length > 6 && Math.hypot(way[3] - v.x[i], way[5] - v.z[i]) < 1 ? 6 : 3;
  return [way[k], way[k + 1], way[k + 2]];
}
/** Metres from it they wait, as long as nobody touches it. Metres per second each of them pulls. Two are nearly as strong as one man with both hands on the shafts: he gains a hand’s breadth a second. */
const WAIT = 13, PULL = 0.72, WALT = 0.75;
/** Metres they lose before they let go. */
const LOST = 4;
/** Somebody with a battery under his arm does not run fast. */
const RUNS = 3.7;
export const props = [{ id: 'battery/loose', at: [2401.5, -28.7, -347.5] as Vec3, via: 'use' as const, radius: 2.2, says: 'Pick up the battery', work: 0.3, actions: [] as Action[] }];
export const closed: Action[] = [{ setProp: 'battery/loose', active: false }];

/** Two at the back of the cart. With four hands on it it rolls nearly as fast as they run, so then they run as fast as they can. */
export const tug: Plan<{ at: Vec3; home: Vec3 }> = {
  id: 'tug',
  after: 'run',
  roles: [{ id: 'rope', units: ['looter', 'spearman'], least: 1, most: 2 }],
  begin: (c) => ({ at: [...c.g.runtime.prop('cart/pull')!.position], home: [...c.g.mission.props!.find((p) => p.id === 'cart/pull')!.at as Vec3] }),
  think(c, s) { s.at = [...c.g.runtime.prop('cart/pull')!.position]; },
  place(c, i, s, out) {
    const b = c.g.s.army.view, d0 = Math.hypot(b.x[i] - s.at[0], b.z[i] - s.at[2]);
    // As fast as they can, until they are at it: a jog of five became three metres a second when people began to run like people, and the cart was gone before them.
    const pace = d0 > WAIT || c.g.s.players.length > 1 ? 7.6 : 5;
    // Nobody has touched it yet: they stand there and look at it, and one sees them stand.
    if (c.g.s.counters['cart/moves'] === undefined && d0 < WAIT + c.in('rope').indexOf(i)) { out.yaw = Math.atan2(b.x[i] - s.at[0], b.z[i] - s.at[2]); return; }
    if (d0 > 6) {
      const way = by(c.g, i, s.at) ?? round(c.g, i, s.at);
      if (!way) return false;
      if (way !== s.at) { out.x = way[0]; out.z = way[2]; out.pace = pace; return; }
    }
    const dx = s.home[0] - s.at[0], dz = s.home[2] - s.at[2], d = Math.hypot(dx, dz) || 1, side = c.in('rope').indexOf(i) ? 0.45 : -0.45;
    out.x = s.at[0] + (dx / d) * 1.5 - (dz / d) * side;
    out.z = s.at[2] + (dz / d) * 1.5 + (dx / d) * side;
    out.pace = pace;
    // Leaning back against it, and looking at whoever has the other end.
    if (Math.hypot(out.x - b.x[i], out.z - b.z[i]) < 1.2) { out.yaw = Math.atan2(b.x[i] - s.at[0], b.z[i] - s.at[2]); out.anim = anim.brace; }
  },
  // One has both hands on it. The other has one of them free, and a spear that reaches across the load.
  strikes: (c, i) => c.g.s.counters['cart/moves'] !== undefined && c.g.s.army.view.unit[i] === unit.spearman,
};
/** They do not wait for their turn at the edge of the car park: straight at whoever has it, on a run, each from his own side. The last metres everybody fights for himself. */
export const claim: Plan<{ from: number }> = {
  id: 'claim',
  after: 'waver',
  roles: [{ id: 'hand', units: ['spearman', 'levy', 'penitent', 'porter'], least: 1 }],
  begin: (c) => ({ from: c.g.s.time }),
  think() {},
  place(c, i, s, out) {
    const p = c.player.position, b = c.g.s.army.view, dx = b.x[i] - p[0], dz = b.z[i] - p[2], d = Math.hypot(dx, dz);
    if (d < 3.6 || d > 60 || c.g.s.time - s.from > 480) return false;
    const way = by(c.g, i, p);
    if (!way) return false;
    if (way !== p) { out.x = way[0]; out.z = way[2]; out.pace = 5.3; return; }
    const a = Math.atan2(dx, dz) + (c.men.indexOf(i) - (c.men.length - 1) / 2) * 0.5;
    out.x = p[0] + Math.sin(a) * 2.4; out.z = p[2] + Math.cos(a) * 2.4;
    out.pace = c.g.s.army.view.unit[i] === unit.penitent ? 6.4 : 5.3;
  },
};
/** One who takes a battery, and those who see to it that he gets away. */
export const grab: Plan<{ at: Vec3 }> = {
  id: 'grab',
  after: 'waver',
  roles: [{ id: 'arm', units: ['looter'], least: 1, most: 1 }, { id: 'cover', units: ['spearman', 'levy', 'manAtArms', 'looter', 'porter'] }],
  begin: (c) => ({ at: [...c.g.runtime.prop('cart/pull')!.position] }),
  think() {},
  place(c, i, s, out) {
    const v = c.g.s.army.view;
    if (!c.is(i, 'arm')) return false;
    const has = c.g.s.counters['battery/man'] !== undefined, to = has ? (c.g.mission.props!.find((p) => p.id === 'cart/pull')!.at as Vec3) : s.at;
    const way = by(c.g, i, to);
    if (!way) return false;
    out.x = way[0]; out.z = way[2];
    out.pace = has ? RUNS : 5;
    if (has) out.yaw = Math.atan2(v.x[i] - to[0], v.z[i] - to[2]);
  },
  strikes: (c, i) => !c.is(i, 'arm'),
};
registerPlan(tug);
registerPlan(claim);
registerPlan(grab);

const bandOf = (c: C, plan: string) => host(c).s.bands.find((b) => b.plan === plan);
/** Everybody of a group who still stands. They come along the road like anybody the director sends, and make a band when they are close to the cart. */
function gather(c: C, group: string, plan: string, near: number) {
  const g = host(c), a = g.s.army, k = a.groups.indexOf(group), at = c.prop('cart/pull')!.position, slots: number[] = [];
  if (k < 0) return false;
  for (let i = 0; i < a.view.count; i++) if (a.group[i] === k && a.hp[i] > 0 && !a.band[i] && !a.panic[i]) slots.push(i);
  if (!slots.some((i) => flat([a.view.x[i], 0, a.view.z[i]], at) < near)) return false;
  c.act({ group, pose: 'join' });
  return formBand(g, plan, slots, { goal: 'steal', about: { at: [...at] }, clumsy: 0 });
}
function tells(c: C, plan: string, phase: string, at: Vec3) {
  const band = bandOf(c, plan);
  if (band) { band.phase = phase; band.since = c.tick; }
  host(c).events.push({ type: 'mission', id: host(c).mission.id, phase: `band/${plan}/${phase}`, at: [...at] });
}
const claims = (c: C) => { if (c.tick % 5 === 0) gather(c, CLAIM, 'claim', 60); };
const rope = (c: C) => {
  const band = bandOf(c, 'tug'), a = host(c).s.army;
  return band ? band.slots.filter((i, k) => band.roles[k] === 0 && a.view.id[i] === band.men[k] && a.hp[i] > 0 && !a.panic[i]) : [];
};
export const pulling = (c: C) => c.counters['tug/pull'] !== undefined && c.counters['tug/over'] === undefined;
/** `how`: won, hit, gone. */
function lets(c: C, how: string) {
  if (!mark(c, 'tug/over')) return;
  const left = rope(c), band = bandOf(c, 'tug');
  c.act({ signal: 'tug/' + how });
  if (band) dissolve(host(c), band, false);
  const a = host(c).s.army;
  for (const i of left) a.panic[i] = Math.max(a.panic[i], 240);
}
/** The other end of the cart. After cart.ts has moved it for whoever pulls, this moves it back. */
export function theirEnd(c: C) {
  const n = c.counters, g = host(c), a = g.s.army, cart = c.prop('cart/pull')!;
  if (n['cart/moves'] !== undefined) claims(c);
  if (n['tug/over'] !== undefined) return;
  // It ends while they have run past the cart and cannot reach it, too. Walt waits for that.
  if (pulling(c) && since(c, 'tug/pull') > 45) return lets(c, 'gone');
  if (n['tug/at'] === undefined) { if (gather(c, THIEVES, 'tug', 130)) { mark(c, 'tug/at'); tells(c, 'tug', 'come', cart.position); } return; }
  // Shot at while they still stood there and looked: that settles it as well.
  const two = rope(c), home = g.mission.props!.find((p) => p.id === 'cart/pull')!.at as Vec3;
  if (!two.length) return lets(c, 'hit');
  // Whoever is hit lets go and runs. The other goes on, and has a hard time of it.
  for (const i of two) if (a.hp[i] < a.max[i] - 0.01) a.panic[i] = Math.max(a.panic[i], 240);
  if (n['cart/moves'] === undefined) return;
  const on = two.filter((i) => !a.panic[i] && Math.hypot(a.view.x[i] - cart.position[0], a.view.z[i] - cart.position[2]) < 2.6);
  if (!on.length) return;
  if (mark(c, 'tug/pull')) { n['tug/from'] = flat(cart.position, home); c.act({ signal: 'tug/pull' }); tells(c, 'tug', 'pull', cart.position); }
  const h = c.person('walt'), hands = c.players.filter((p) => p.dragging === 'cart/pull').length, helps = !!h && h.mode !== 'hide' && flat(h.position, cart.position) < 2.6;
  const dx = home[0] - cart.position[0], dz = home[2] - cart.position[2], d = Math.hypot(dx, dz);
  // It is hers again, by a few metres: they let go. And when it stands at the fence they have what they wanted, until somebody comes for it again.
  if (hands && d > n['tug/from'] + LOST) return lets(c, 'won');
  if (d < 1) return lets(c, 'gone');
  const step = (Math.max(0, on.length * PULL - (helps && hands ? WALT : 0)) / 30) * (hands ? 1 + 0.35 * Math.sin(c.tick * 0.19) : 0.8), x = cart.position[0] + (dx / d) * step, z = cart.position[2] + (dz / d) * step;
  cart.position = [x, g.world.groundHeight(x, z, cart.position[1] + 0.6), z];
}

type Hood = 'one' | 'two';
const HOOD: Hood[] = ['one', 'two'];
/** The hood that has nothing to put into it at the moment. */
export const stolen = (c: C): Hood | null => (c.counters['battery/hood'] === undefined || c.counters['battery/home'] !== undefined ? null : HOOD[c.counters['battery/hood']]);
/** Where it is now: under his arm, on the ground, or at the fence. */
export function loot(c: C): Vec3 | null {
  if (!stolen(c)) return null;
  const v = host(c).s.army.view, id = c.counters['battery/man'];
  if (id !== undefined) for (let i = 0; i < v.count; i++) if (v.id[i] === id) return [v.x[i], v.y[i], v.z[i]];
  return c.prop('battery/loose')!.position;
}
const Lies = (c: C) => c.prop('battery/loose')!.active;
function drops(c: C, at: Vec3, signal: string) {
  const g = host(c);
  delete c.counters['battery/man'];
  mark(c, 'battery/down');
  c.prop('battery/loose')!.position = [at[0], g.world.groundHeight(at[0], at[2], at[1] + 0.6), at[2]];
  c.act({ setProp: 'battery/loose', active: true });
  c.act({ signal });
  const band = bandOf(c, 'grab');
  if (band) dissolve(g, band, false);
}
/** While they are at the hoods. `free`: a hood nobody has begun. `fetches`: sends Walt there, true when he has it in his hands. */
export function theft(c: C, free: (id: Hood) => boolean, fetches: (at: Vec3) => boolean) {
  const n = c.counters, g = host(c), a = g.s.army, cart = c.prop('cart/pull')!.position;
  claims(c);
  if (n['battery/home'] !== undefined) return;
  if (n['grab/at'] === undefined) { if (gather(c, GRABBERS, 'grab', 60)) { mark(c, 'grab/at'); tells(c, 'grab', 'come', cart); } return; }
  const band = bandOf(c, 'grab'), k = band ? band.roles.indexOf(0) : -1, i = band && k >= 0 && a.view.id[band.slots[k]] === band.men[k] ? band.slots[k] : -1, up = i >= 0 && a.hp[i] > 0 && !a.panic[i];
  if (n['battery/hood'] === undefined) {
    if (!up) { if (band) dissolve(g, band, false); return; }
    if (Math.hypot(a.view.x[i] - cart[0], a.view.z[i] - cart[2]) > 1.7) return;
    const hood = HOOD.findIndex(free);
    n['battery/hood'] = hood < 0 ? 0 : hood;
    // Too late, both are taken care of.
    if (hood < 0) { mark(c, 'battery/home'); if (band) dissolve(g, band, false); return; }
    n['battery/man'] = a.view.id[i];
    n['battery/life'] = a.hp[i];
    mark(c, 'battery/took');
    c.act({ setProp: 'fit/' + HOOD[hood], active: false });
    c.act({ signal: 'battery/taken' });
    tells(c, 'grab', 'take', cart);
    return;
  }
  if (n['battery/man'] !== undefined) {
    const at = loot(c)!;
    // One sees it under his arm, see stage/missions/02.ts.
    c.prop('battery/loose')!.position = [at[0], at[1] + 0.95, at[2]];
    if (!up || a.hp[i] < n['battery/life'] - 0.01) { drops(c, at, 'battery/dropped'); if (up) a.panic[i] = Math.max(a.panic[i], 300); return; }
    // At the fence, or out of breath in front of something he cannot get round.
    if (flat(at, props[0].at) < 1.6 || since(c, 'battery/took') > 18) { drops(c, at, 'battery/fence'); a.panic[i] = Math.max(a.panic[i], 300); }
    return;
  }
  if (c.used('battery/loose') || (Lies(c) && since(c, 'battery/down') > 22 && fetches(c.prop('battery/loose')!.position))) {
    mark(c, 'battery/home');
    c.act({ setProp: 'battery/loose', active: false });
    c.act({ signal: 'battery/home' });
  }
}
