import type { Action, MissionContext, Prop } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { pose } from '../../../src/sim/roles.ts';
import { anim } from '../../../src/sim/state.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { bay, washYaw } from './places.ts';
import { lines } from './lines.ts';
import { alive, flat } from './table.ts';
import { atWash, slotsOf, walk } from './ride.ts';

// Everybody follows the light, and so does she. The riders have carried it off, the wash has come to the end of its programme
// and goes to sleep, and her van drives past behind the wrong lamp. So she needs another one. The wash only wakes up when
// something as heavy as a car stands on its plate, and what is standing about is a cart of the army. Alone it goes slowly, two
// are almost twice as fast, and it rattles: two men who are late look round. One of theirs sits there with soap in his eyes.
// He hears a cart, and takes the other end. He cannot see whose it is. What lights up then is seen by others as well.
type C = MissionContext;
const cue = (signal: string): Action => ({ signal });
const PLATE = -7.5, STANDS: Vec3 = bay(17, 9), KERB: Vec3 = bay(3, -5.6);
/** Metres a second for one pair of hands, and for how long he looks round before it counts. */
const HIS = 1.2, LOOKS = 4.4, GRACE = 1.3, /** Seconds beside the cart after which he hears it, and after which he comes anyway. */ HEARS = 9, COMES = 38, GIVEN = 95, /** Metres before it is worth looking round for. */ ROLLS = 5;
export const cartProp: Prop = { id: 'handcart', at: STANDS, via: 'use', radius: 2.3, phase: 'nobody', heavy: { to: bay(PLATE), within: 1.7 }, actions: [] };
export const lit = (c: C) => c.counters['call/lit'] !== undefined;
const cart = (c: C) => host(c).s.props.find((p) => p.id === 'handcart')!;
/** What is wanted: first to see her go by, then the cart, then the plate. */
export const lamp = (c: C): Vec3 => (since(c, 'call/other') < 0 ? bay(-9, 3) : lit(c) ? bay(19) : c.players.some((p) => p.dragging === 'handcart') || c.counters['soap/up'] !== undefined ? bay(PLATE) : cart(c).position);

/** She drives past on the road, and nothing in the dark says that this is the place. */
function passes(c: C) {
  const v = c.vehicle('van'), t = since(c, 'call/her');
  if (!v || !(v.health > 0) || t < 0) return;
  if (mark(c, 'her/begins')) { c.act({ throttle: 'van', enabled: true }); v.position = [2462, host(c).world.groundHeight(2462, -408, -24) + 0.1, -408]; v.yaw = Math.PI / 2; v.speed = 11; v.health = Math.max(v.health, 300); }
  if (v.position[0] < 2272 || t > 24) {
    delete v.route; v.cruise = v.speed = 0;
    if (mark(c, 'her/away')) v.position = [2790, host(c).world.groundHeight(2790, -372, -24) + 0.1, -372];
    return;
  }
  // Whoever jumps into the road in the dark is one more of those she has been driving away from all night.
  const by = alive(c).find((p) => flat(p.position, v.position) < 9);
  if (by && mark(c, 'her/blind')) c.act(lines.blind);
  v.route = [[2262, -29, by ? -408 + Math.sign(v.position[2] - by.position[2] || 1) * 5 : -408]];
  v.waypoint = 0;
  v.cruise = 11;
}
/** Two who are late, with a lantern, and stand there because they do not know where everybody went. They look round when it rattles, and an army cart that stands still is an army cart. */
function stragglers(c: C) { if (mark(c, 'late/at')) c.act({ spawn: { unit: 'levy', at: bay(46, -7.4), group: 'late', count: 2, pose: 'patrol', contingent: 'pilgrims' } }); }
function late(c: C, moved: boolean) {
  const g = host(c), a = g.s.army, v = a.view, { counters: n } = c, at = cart(c).position;
  if (n['late/seen'] !== undefined) return;
  const men = slotsOf(c, 'late'), looking = since(c, 'late/looks'), over = looking > LOOKS;
  for (const [k, i] of men.entries()) {
    const p: Vec3 = [v.x[i], v.y[i], v.z[i]];
    if (looking < 0 && moved && (n['call/rolled'] ?? 0) > ROLLS && flat(p, at) < 27 && mark(c, 'late/looks')) { c.act(cue('late/looks')); c.act(lines.rattle); }
    walk(c, i, looking >= 0 && !over ? p : over ? bay(-34, -7.4 - k * 0.9) : bay(31 + k * 1.1, -7.4 - k * 0.5), 2.1, at, anim.idle);
    if (over && !alive(c).some((q) => flat(q.position, p) < 40)) c.retire(v.id[i]);
  }
  // He with the soap answers for everybody. He does not know who everybody is.
  if (looking > 1.1 && n['soap/up'] !== undefined && n['soap/hurt'] === undefined && slotsOf(c, 'soaped').length && mark(c, 'late/told')) c.act(lines.onlyMe);
  const told = n['late/told'] !== undefined;
  let seen = men.some((i) => a.hp[i] < a.max[i]) || (men.length > 0 && c.melee());
  if (looking > GRACE && !over && !told) seen ||= moved || alive(c).some((q) => { const d = Math.min(...men.map((i) => flat(q.position, [v.x[i], 0, v.z[i]]))); return d < (q.stance === 'crouch' ? 3 : Math.hypot(q.velocity[0], q.velocity[2]) > 1.2 ? 14 : 5); });
  if (over && mark(c, 'late/on') && !told) c.act(lines.onlyCart);
  if (seen && men.length && mark(c, 'late/seen')) {
    c.act(cue('late/seen'));
    c.act(lines.ourCart);
    for (const i of men) a.passive[i] = 0;
    c.act({ group: 'late', pose: 'join' });
  }
}
/** Soap in both eyes. He goes by what he hears, and it sounds like work. */
function soaped(c: C, waits: boolean): Vec3 | null {
  const v = host(c).s.army.view, { counters: n } = c, [i] = slotsOf(c, 'soaped'), at = cart(c).position;
  if (i === undefined || n['soap/hurt'] !== undefined) return null;
  const p: Vec3 = [v.x[i], v.y[i], v.z[i]], plate = bay(PLATE), far = flat(at, plate) || 1, front: Vec3 = [at[0] + ((plate[0] - at[0]) / far) * 1.35, at[1], at[2] + ((plate[2] - at[2]) / far) * 1.35];
  if (n['soap/up'] === undefined) {
    const by = alive(c).some((q) => flat(q.position, at) < 5);
    if (since(c, 'call/other') > 3) n['call/by'] = (n['call/by'] ?? 0) + (by ? 1 : 0);
    if (alive(c).some((q) => flat(q.position, p) < 4) && mark(c, 'soap/hears')) c.act(lines.whoIsIt);
    if (!((n['call/by'] ?? 0) > HEARS * 30 || (n['call/rolled'] ?? 0) > 7 || since(c, 'call/other') > COMES)) return null;
    mark(c, 'soap/up');
    c.act(cue('soap/up'));
    c.act(lines.otherEnd);
  }
  const left = walk(c, i, front, 2.6, plate, anim.brace);
  return left < 1.3 && !waits ? plate : null;
}
/** Who cannot see does not fight, whatever goes on round him. Who is hit runs, and then nobody answers for anybody. */
function harmless(c: C) {
  const a = host(c).s.army, [i] = slotsOf(c, 'soaped');
  if (i === undefined) return;
  a.passive[i] = 1;
  if (a.hp[i] < a.max[i]) { if (mark(c, 'soap/hurt')) c.act({ group: 'soaped', pose: 'flee' }); return; }
  if (c.counters['soap/up'] === undefined && a.view.pose[i] !== 1) pose(host(c), i, 'sit');
}
export function call(c: C) {
  if (c.id !== 'call' || !atWash(c)) return;
  const g = host(c), { counters: n } = c, prop = cart(c), t = c.elapsed;
  if (mark(c, 'call/at')) c.act({ spawn: { unit: 'levy', at: KERB, group: 'soaped', pose: 'sit', fixed: true, yaw: washYaw, contingent: 'pilgrims' } });
  harmless(c);
  if (t > 1.6 && mark(c, 'call/sleeps')) c.act(cue('wash/sleeps'));
  if (t > 4 && mark(c, 'call/her')) c.act(cue('call/her'));
  passes(c);
  const gone = n['light/taken'] !== undefined;
  if (since(c, 'call/her') > 6 && mark(c, 'call/calls')) c.act(gone ? lines.behindYou : lines.where);
  if (since(c, 'call/her') > 10.5 && mark(c, 'call/lost')) c.act(gone ? lines.follows : lines.blindTo);
  if (since(c, 'call/her') > 13.5 && mark(c, 'call/other')) { c.act(lines.another); c.act({ setProp: 'handcart', active: true }); }
  if (since(c, 'call/her') > 1) stragglers(c);
  if (since(c, 'call/other') < 0) return;
  if (!lit(c)) {
    const before: Vec3 = [n['cart/x'] ?? prop.position[0], 0, n['cart/z'] ?? prop.position[2]], looks = since(c, 'late/looks'), quiet = looks >= 0 && looks < LOOKS && n['late/seen'] === undefined;
    const to = soaped(c, quiet && n['late/told'] === undefined);
    if (to && !c.used('handcart')) {
      const d = flat(prop.position, to) || 1, x = prop.position[0] + ((to[0] - prop.position[0]) / d) * (HIS / 30), z = prop.position[2] + ((to[2] - prop.position[2]) / d) * (HIS / 30), y = g.world.groundHeight(x, z, prop.position[1] + 0.45);
      if (!g.world.blocked(x, y, z, 0.3, 0.8)) prop.position = [x, y, z];
    }
    const step = flat(prop.position, before), rolls = step > 0.012;
    n['cart/x'] = prop.position[0]; n['cart/z'] = prop.position[2];
    if (rolls) { n['call/rolled'] = (n['call/rolled'] ?? 0) + step; if (!(since(c, 'call/creak') >= 0 && since(c, 'call/creak') < 1.5)) { n['call/creak'] = c.tick; c.act(cue('cart/rattle')); } }
    late(c, rolls);
    if (c.used('handcart') || flat(prop.position, bay(PLATE)) < 1.6) {
      mark(c, 'call/lit');
      for (const p of g.s.players) if (p.dragging === 'handcart') delete p.dragging;
      c.act({ setProp: 'handcart', active: false });
      c.act(cue('call/lit'));
      n['cart/u'] = PLATE;
    } else if (since(c, 'call/other') > GIVEN) mark(c, 'call/given');
    return;
  }
  // The belt does not mind what it carries.
  const s = since(c, 'call/lit'), u = PLATE + Math.max(0, s - 1.2) * 1.75, on = bay(Math.min(15, u));
  prop.position = [on[0], g.world.groundHeight(on[0], on[2], on[1] + 0.6) + (u < 5 ? 0.12 : 0), on[2]];
  late(c, false);
  if (s > 2.6 && slotsOf(c, 'soaped').length && n['soap/up'] !== undefined && mark(c, 'soap/morning')) c.act(lines.morning);
  if (s > 8.5 && mark(c, 'call/clean')) c.act(lines.clean);
}
export const callOver = (c: C) => c.id === 'call' && (!atWash(c) || since(c, 'call/lit') > 11.5 || since(c, 'call/given') > 1);
