import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { fit } from '../../../src/shared/stride.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { threat } from './ines.ts';
import { lines } from './lines.ts';
import { pulling, stolen, theft, theirEnd } from './tug.ts';

// The burger place, an hour later. The toll has taken the batteries out of every car, so that nobody leaves without having paid. They
// stand on a hand cart by the fence. Somebody pulls it, and somebody keeps the others off. Then two hoods, and at one of them stands Walt.
// Everything here also happens without anybody, slower: Walt pulls, and Walt does both.
type C = MissionContext;
const flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);
export const CART: Vec3 = [2401.5, -28.7, -347.5];
/** Between the two cars. */
export const CARS_AT: Vec3 = [2409, -28.9, -382.8];
export const HOODS = { one: [2413.4, -28.4, -385.2], two: [2405.4, -28.1, -388.4] } as const satisfies Record<string, Vec3>;
type Hood = keyof typeof HOODS;
const hoods = Object.keys(HOODS) as Hood[];
const FIT = 4, WALT = 11;
export const props = [
  { id: 'cart/pull', says: 'Pull the cart', at: CART, via: 'use' as const, radius: 2.3, heavy: { to: CARS_AT, within: 3 }, actions: [] as Action[] },
  ...hoods.map((id) => ({ id: 'fit/' + id, at: HOODS[id] as Vec3, via: 'use' as const, radius: 2.2, says: 'Hold: connect the battery', work: FIT, actions: [] as Action[] })),
];
export const closed: Action[] = props.map(({ id }) => ({ setProp: id, active: false }));
export const ready = (c: C) => c.counters.ready !== undefined;
export const there = (c: C) => c.counters['cart/there'] !== undefined;
export const fitted = (c: C, id: Hood) => c.counters['fitted/' + id] !== undefined;
export const bothCars = (c: C) => hoods.every(id => !!c.vehicle(id)?.health);
export const needsBattery = (c: C, id: Hood) => !!c.vehicle(id)?.health && !fitted(c, id);
/** Show the cars as soon as somebody takes the shafts. A short release to change hands
 * should not swing the marker back. Actual progress still governs Walt and the thieves. */
export const cartRolls = (c: C) =>
  c.players.some((p) => p.dragging === 'cart/pull') ||
  (c.counters['cart/grip'] !== undefined && since(c, 'cart/grip') < 1) ||
  (c.counters['cart/moves'] !== undefined && since(c, 'cart/last') < 5);
/** Seconds Walt leaves it to them. He says something about it meanwhile. */
const LEAVES = 24, AGAIN = 6;
const EMPTY = 91;
/** Where his hands are when he works on it. */
const beside = (id: Hood): Vec3 => [HOODS[id][0] + 0.7, HOODS[id][1] - 0.6, HOODS[id][2] + 0.9];

/** Metres from the middle of the cart: nobody gets nearer, it is as solid as it looks. From there his hands reach the shafts. Then it rolls behind him at this distance, and no faster than so many metres each time the act thinks (every third tick): without that it jumped to him when he took hold. */
const GRIP = 1.6, BEHIND = 1.2, ROLLS = 0.12;
/** Sends Walt somewhere at his own pace, and lets him duck while one of them is at arm's length. True when he is there. */
function walt(c: C, to: Vec3, pace: number, near = 1.3) {
  const g = host(c), h = c.person('walt');
  if (!h) return false;
  if (threat(c, h.position, 2.4) && (c.counters['walt/ducks'] = (c.counters['walt/ducks'] ?? 0) + 1) < 600) {
    delete g.s.errands.walt;
    h.mode = 'hide';
    return false;
  }
  if (h.mode === 'hide') h.mode = 'wait';
  if (flat(h.position, to) < near) { delete g.s.errands.walt; return true; }
  const e = g.s.errands.walt;
  if (!e) { if (c.tick % 20 === 0) c.act({ person: 'walt', to, pace: 'run' }); return false; }
  e.pace = pace;
  return false;
}
function pulls(c: C) {
  const g = host(c), n = c.counters, cart = c.prop('cart/pull')!;
  if (!c.used('cart/pull') && !cart.active) c.act({ setProp: 'cart/pull', active: true });
  if (c.players.some((p) => p.dragging === 'cart/pull')) n['cart/grip'] = c.tick;
  // What counts is whether it gets anywhere, and not whether somebody has touched it: people let go again, or hold it and stand there.
  const left = flat(cart.position, CARS_AT),
    // Once he has it he goes on pulling, unless they bring it nearer by half a metre in every two seconds. Whoever holds it and stands there makes it twitch, and he ran after that for ever.
    theirs = left < (n['cart/left'] ?? left) - 0.004 && (n['cart/walt'] === undefined || c.tick - (n['cart/last'] ?? c.tick) < 60);
  if (left < (n['cart/least'] ??= left) - 0.5) {
    n['cart/least'] = left;
    n['cart/last'] = c.tick;
    if (mark(c, 'cart/moves')) c.act({ signal: 'cart/moves' });
  }
  n['cart/last'] ??= c.tick;
  // First she has something to say to him.
  if (n['said/inesHome'] === undefined && c.elapsed < 7 && c.person('ines')) return;
  if (theirs) walt(c, cart.position, 3, GRIP);
  else if (n['cart/walt'] === undefined) {
    // Nobody takes it, or nobody any more: he spits in his hands, and from then on he stays with it.
    // He follows the cart, but he does not take the shafts while the thieves pull it back to the fence. They can be driven off sooner.
    if (walt(c, cart.position, 3, GRIP) && !pulling(c) && since(c, 'cart/last') > (n['cart/moves'] === undefined ? LEAVES : AGAIN)) {
      n['cart/walt'] = c.tick;
      if (mark(c, 'said/waltPulls')) c.act(lines.waltPulls);
    }
  } else {
    walt(c, CARS_AT, 0.85);
    const h = c.person('walt');
    if (h) {
      const dx = h.position[0] - cart.position[0], dz = h.position[2] - cart.position[2], d = Math.hypot(dx, dz);
      if (d > BEHIND) { const t = Math.min(d - BEHIND, ROLLS) / d, x = cart.position[0] + dx * t, z = cart.position[2] + dz * t; cart.position = [x, g.world.groundHeight(x, z, cart.position[1] + 0.6), z]; }
    }
  }
  if (n['cart/moves'] === undefined && n['cart/walt'] === undefined) ([[12, lines.waltBack], [17, lines.waltWaits]] as const).forEach(([at, line], k) => { if (since(c, 'cart/last') > at && mark(c, 'said/waltWaits/' + k)) c.act(line); });
  theirEnd(c);
  n['cart/left'] = flat(cart.position, CARS_AT);
  if (c.used('cart/pull') || flat(cart.position, CARS_AT) < 3) {
    mark(c, 'cart/there');
    if (cart.active) c.act({ setProp: 'cart/pull', active: false });
    c.act({ signal: 'cart/there' });
    c.act(lines.cartThere);
  }
}
/** Two cars, and Walt at the one nobody else is at. */
function fits(c: C) {
  const n = c.counters;
  let away = false;
  theft(c, (id) => needsBattery(c, id) && c.work('fit/' + id) < 0.25 && (n['walt/' + id] ?? 0) < WALT * 8, (at) => { away = true; return walt(c, at, 3); });
  for (const id of hoods) {
    if (!needsBattery(c, id) || stolen(c) === id) continue;
    if (!c.prop('fit/' + id)!.active && !c.used('fit/' + id)) c.act({ setProp: 'fit/' + id, active: true });
    if (!c.used('fit/' + id) && (n['walt/' + id] ?? 0) < WALT * 30) continue;
    mark(c, 'fitted/' + id);
    if (c.prop('fit/' + id)!.active) c.act({ setProp: 'fit/' + id, active: false });
    const v = c.vehicle(id);
    if (v?.held === EMPTY) delete v.held;
    c.act({ signal: 'battery/' + id });
    if (mark(c, 'said/fitted')) c.act(lines.fitted);
  }
  const open = hoods.filter((id) => needsBattery(c, id) && stolen(c) !== id);
  if (!open.length || away) return;
  // He keeps to the hood he has begun, unless somebody else has more of it done.
  const his = open.reduce((a, b) => ((n['walt/' + b] ?? 0) - c.work('fit/' + b) * 900 > (n['walt/' + a] ?? 0) - c.work('fit/' + a) * 900 ? b : a));
  if (walt(c, beside(his), 3)) n['walt/' + his] = (n['walt/' + his] ?? 0) + 1;
}
/** Lives in every act. Without batteries nobody drives these two, and after its own act somebody has seen to it. */
export function batteries(c: C, afterwards: () => void) {
  if (ready(c)) return;
  for (const id of hoods) {
    const v = c.vehicle(id);
    if (v?.health && v.held === undefined && !fitted(c, id)) v.held = EMPTY;
    if (!v?.health && c.prop('fit/' + id)?.active) c.act({ setProp: 'fit/' + id, active: false });
  }
  const early = ['line', 'strip', 'ines'].includes(c.id);
  if (early) return;
  if (c.id === 'batteries') {
    const missing = stolen(c);
    if (missing && !needsBattery(c, missing)) {
      mark(c, 'battery/home');
      c.act({ setProp: 'battery/loose', active: false });
      c.act({ signal: 'battery/home' });
    }
    if (there(c)) fits(c);
    else if (hoods.some(id => needsBattery(c, id))) pulls(c);
    if (hoods.some(id => needsBattery(c, id))) return;
  }
  mark(c, 'ready');
  for (const { id } of props) if (c.prop(id)?.active) c.act({ setProp: id, active: false });
  for (const id of ['one', 'two']) { const v = c.vehicle(id); if (v?.held === EMPTY) delete v.held; }
  const h = c.person('walt');
  if (h) h.mode = 'wait';
  afterwards();
}
