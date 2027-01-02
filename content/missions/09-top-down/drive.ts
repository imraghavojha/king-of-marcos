import type { MissionContext } from '../../../src/sim/mission.ts';
import { pose } from '../../../src/sim/roles.ts';
import { gesture, gestures, type Gesture } from '../../../src/sim/gesture.ts';
import { anim } from '../../../src/sim/state.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { lookOf } from '../../../src/shared/look.ts';
import { fit } from '../../../src/shared/stride.ts';
import { forget, host, mark, since } from '../06-home-court/host.ts';
import { lines } from './lines.ts';
import { calm } from './voice.ts';
import { FLIGHT, hurl, living } from './tower.ts';
import { moves, spot } from './places.ts';
import { tense } from './bridge.ts';
import { truce } from './below.ts';
import { ON_FOOT } from './people.ts';

// The van goes back down. Their last wounded lies in the back, their carts stand behind their own army, and the only way is through the
// middle of it, with nobody's weapon up. Somebody stops them, looks through the window, and sees what they have in there.
type C = MissionContext;
type At = [x: number, z: number];
/** From the hill road past the tower, through the ranks, to the carts. World metres. */
/** The bend at 88 keeps clear of the post beside the road there: on the straight line the van hung on it with a corner, and never came home by itself. */
export const WAY: At[] = [[93, 22.4], [85.5, 27.5], [87, 32.5], [92, 37], [97.5, 46], [104, 56], [107.8, 78], [108.4, 88], [111, 100], [111, 124], [110, 152]];
/** Where he stands with his hand up, and the lane behind him, which opens when he lets them pass. */
export const POST: At = [108.4, 80], LANE = { from: 82, to: 134, half: 3.4 };
/** Between the second and the third row. */
const THROW = 101, WAITS = 8;
/** And before the last one somebody steps out who has asked every cart since yesterday. */
const KIN = 121, KNEELS = 7, GOES = 24;
/** He comes from no farther than this, metres. With 16 m to walk the van stands so long that whoever drives takes it for stuck and gets out. */
const CLOSE = 10;
/** The night guard has understood it. If none of the four gets out he does, three seconds after he has said it. Seconds after `drive/found`, and how long he walks. */
const GETS_OUT = 5, WALKS = 1.3;
const guarded = (c: C) => since(c, 'guard/follows') >= 0 && !!c.person('guard') && since(c, 'van/missed') < 0;
/** He has had his time, or somebody has got out and put a hand on his shoulder. */
const parted = (c: C) => since(c, 'drive/found') > KNEELS + (guarded(c) ? 2 : 0) || since(c, 'drive/touched') > 1.2;
const kinOver = (c: C) => since(c, 'drive/kin') >= 0 && (since(c, 'drive/found') > KNEELS + (guarded(c) ? 4 : 2) || since(c, 'drive/touched') > 3 || since(c, 'drive/kin') > GOES);
export const CARTS = WAY[WAY.length - 1];
const laneX = (z: number) => { for (let k = 1; k < WAY.length; k++) { const [a, b] = [WAY[k - 1], WAY[k]]; if (z <= b[1]) return a[0] + (b[0] - a[0]) * Math.max(0, (z - a[1]) / (b[1] - a[1])); } return CARTS[0]; };
const flat = (a: Vec3, b: At) => Math.hypot(a[0] - b[0], a[2] - b[1]);
export const van = (c: C) => c.vehicle('van');
const pace = (v: { velocity: Vec3 }) => Math.hypot(v.velocity[0], v.velocity[2]);
export const passed = (c: C) => since(c, 'drive/pass') >= 0, broken = (c: C) => since(c, 'drive/broken') >= 0;
/** His brother has his head in his hands, and both have been seen. As long as the film `brothers` runs, src/client/stage/film/scenes/top-down.ts. */
export const delivered = (c: C) => since(c, 'drive/home') > 7.7;
const ground = (c: C, [x, z]: At): Vec3 => [x, host(c).world.groundHeight(x, z, -20), z];
const men = (c: C, group: string) => {
  const a = host(c).s.army, code = a.groups.indexOf(group), out: number[] = [];
  if (code >= 0) for (let i = 0; i < a.view.count; i++) if (a.group[i] === code && a.hp[i] > 0) out.push(i);
  return out;
};
const face = (c: C, i: number, x: number, z: number) => { const v = host(c).s.army.view; v.yaw[i] = Math.atan2(v.x[i] - x, v.z[i] - z); };

/** The next bend from here, measured along the road and not across it: the railing beside the van stands between it and the second one. */
function bend(p: Vec3): At {
  let best = Infinity, on = 0, sum = 0;
  const ends = WAY.map((b, k) => {
    if (!k) return 0;
    const a = WAY[k - 1], x = b[0] - a[0], z = b[1] - a[1], long = Math.hypot(x, z), u = Math.max(0, Math.min(1, ((p[0] - a[0]) * x + (p[2] - a[1]) * z) / (long * long))), off = Math.hypot(p[0] - a[0] - x * u, p[2] - a[1] - z * u);
    if (off < best - 0.01) { best = off; on = sum + long * u; }
    return (sum += long);
  });
  return WAY[ends.findIndex((s) => s > on + 5)] ?? CARTS;
}
/** The van, and once somebody sits in it the next bend. Nothing at all while he looks in: then one waits. */
export function driveGoal(c: C): Vec3 | null {
  const v = van(c);
  if (!v || since(c, 'drive/home') >= 0) return null;
  // She drives. One walks beside it.
  if (v.route) return ground(c, CARTS);
  // Stay at the driver’s door until somebody actually boards.
  if (!v.occupants.length) {
    return [v.position[0] - 1.8 * Math.cos(v.yaw), v.position[1], v.position[2] + 1.8 * Math.sin(v.yaw)];
  }
  // Past his raised hand, so that nobody thinks this is where one gets out.
  if (since(c, 'drive/halt') >= 0 && !passed(c) && !broken(c)) return ground(c, [POST[0], POST[1] + 9]);
  return ground(c, bend(v.position));
}
/** The floor behind the back seats, above the road. */
const BED = 0.5;
/** Whoever lies in it and whoever sits in it, wherever it is by now. */
function aboard(c: C) {
  const v = van(c)!, at = (x: number, y: number, z: number): Vec3 => [v.position[0] + Math.cos(v.yaw) * x + Math.sin(v.yaw) * z, v.position[1] + y, v.position[2] - Math.sin(v.yaw) * x + Math.cos(v.yaw) * z];
  const seats: [string, Vec3][] = [['last', at(0, BED, LIES)], ['sister', at(0.44, 0.47, -0.08)]];
  if (guarded(c) && !beside(c, at)) seats.push(['guard', at(-0.44, 0.47, 0.86)]);
  for (const [id, to] of seats) {
    // Once his own people have hold of him they move him. Until then he rolls along with the van, like the other two.
    if (id === 'last' && since(c, 'last/drawn') >= 0) continue;
    const p = c.person(id), key = 'van/in/' + id;
    if (!p) continue;
    if (id === 'guard' && since(c, key) < 0 && !v.occupants.length) {
      mark(c, 'van/boarding');
      if (since(c, 'van/boarding') > 5) { mark(c, 'van/missed'); continue; }
    }
    // Nobody gets into a wreck.
    if (since(c, key) < 0 && !(v.health > 0)) continue;
    if (since(c, key) < 0) {
      const far = Math.hypot(p.position[0] - to[0], p.position[2] - to[2]), drives = pace(v) > 1.5;
      // Whoever is still on his way runs. Nobody waits for him for ever, and nobody sees him get there out of nothing.
      // A friend may already have the engine running when the guard is
      // still beside the litter. Keep the van here for the last few steps,
      // around the nearer bumper and through the rear door.
      if (id === 'guard' && far <= 14 && Math.abs(p.position[1] - to[1]) < 2.5) {
        p.mode = 'wait';
        delete host(c).s.errands.guard;
        if (!v.occupants.length) c.counters['shut/' + v.id] = c.tick + 1;
        v.speed = v.velocity[0] = v.velocity[2] = 0;
        if (since(c, 'van/door') < 0) {
          const dx = p.position[0] - v.position[0], dz = p.position[2] - v.position[2];
          const side = dx * Math.cos(v.yaw) - dz * Math.sin(v.yaw), back = dx * Math.sin(v.yaw) + dz * Math.cos(v.yaw);
          if (Math.abs(back) < 3 && side > 1.3) moves(p, at(1.55, 0, back < 0 ? -3.3 : 3.3), 0.16);
          else if (side > -1.3 && Math.abs(back) >= 3) moves(p, at(-1.55, 0, back < 0 ? -3.3 : 3.3), 0.16);
          else if (moves(p, at(-1.55, 0, 0.9), 0.16)) mark(c, 'van/door');
          continue;
        }
        // From the door into the seat he is carried by the van.
        p.mode = 'drag';
        if (!moves(p, to)) continue;
        mark(c, key);
        continue;
      }
      if (id === 'guard' && far > 4 && !drives) {
        mark(c, 'van/waits');
        if (since(c, 'van/waits') < 5) {
          if (mark(c, 'van/called')) c.act({ person: 'guard', to: at(-1.6, 0, 0.9), pace: 'run' });
        } else mark(c, 'van/missed');
        continue;
      }
      if (id === 'guard' && far > 4 && drives) { mark(c, 'van/missed'); continue; }
      // The far edge of the litter is over eight metres from his place.
      // Hold the van while they lift him through the back, even if a friend
      // is already at the wheel. Don't brake a van taken away before pickup.
      if (id === 'last' && far <= 11) {
        p.mode = 'drag';
        if (!v.occupants.length) c.counters['shut/' + v.id] = c.tick + 1;
        v.speed = v.velocity[0] = v.velocity[2] = 0;
        // Off somebody's shoulder, over the edge of the boot and in, no faster than two hands do that.
        const tail = at(0, BED + 0.1, 3), slow = 0.06, pace = Math.hypot(...tail.map((q, k) => q - p.position[k])) < 2.2 ? slow : 0.12;
        if (since(c, 'van/tail') < 0) {
          if (moves(p, tail, pace)) mark(c, 'van/tail');
          continue;
        }
        if (!moves(p, to, slow)) continue;
      } else if (id === 'sister' && !drives && far <= 6) {
        if (since(c, 'van/front') < 0) {
          if (moves(p, at(1.6, 0, -0.08), 1.6 / 30)) mark(c, 'van/front');
          continue;
        }
        p.mode = 'drag';
        if (!moves(p, to, 1.6 / 30)) continue;
      }
      mark(c, key);
    }
    // Held already, as far as the engine is concerned: nobody lifts him out again on the way.
    p.mode = id === 'last' ? 'drag' : 'wait';
    p.position = to;
  }
}
/** Out at the back, a hand on the shoulder of the man on his knees, and in again. True while he is out there. */
function beside(c: C, at: (x: number, y: number, z: number) => Vec3) {
  const n = c.counters, p = c.person('guard'), t = since(c, 'drive/out'), touched = since(c, 'drive/touched');
  if (t < 0 && since(c, 'drive/found') > GETS_OUT && touched < 0 && !broken(c) && !living(c).some((q) => q.vehicle === null)) mark(c, 'drive/out');
  if (t < 0 || !p) return false;
  const back = touched < 0 ? 0 : (touched - 1.6) / WALKS, k = back > 0 ? 1 - back : Math.min(1, t / WALKS), side = n['drive/kin/side'] ?? 1;
  if (k <= 0 && back > 0) return false;
  // Out by the door beside him, and the one step to where the other one kneels.
  p.mode = 'wait';
  // From his seat to the door, and on beside it.
  const x = -0.45 + (side * 1.7 + 0.45) * k, seat = Math.abs(x) < 1.05;
  p.position = at(x, seat ? 0.47 : 0, 0.9 - 0.65 * k);
  if (!seat) p.position[1] = host(c).world.groundHeight(p.position[0], p.position[2], p.position[1] + 0.7);
  if (k === 1 && mark(c, 'drive/touched')) c.act({ signal: 'drive/touched' });
  return true;
}
// They can already be seen from the van. Set them at their posts while
// the crew is still in the ward, or on entry for a direct start on the drive.
export function post(c: C) {
  if (mark(c, 'drive/set')) {
    c.act({ spawn: { unit: 'sergeant', at: ground(c, POST), group: 'drive/post', fixed: true, pose: 'guard', yaw: 0 } });
    for (const s of [-1, 1]) c.act({ spawn: { unit: 'levy', at: ground(c, [CARTS[0] + 3.4 * s, CARTS[1] + 5]), group: 'drive/carts', fixed: true, pose: 'spectate', yaw: 0 } });
    // Nobody with a ladder on his back bends down under a tailgate.
    const view = host(c).s.army.view;
    for (const i of men(c, 'drive/carts')) for (let k = 0, look = view.look[i]; k < 64 && lookOf(view.unit[i], view.look[i]).pack !== 'none'; k++) view.look[i] = (look & ~1023) | ((look + k) & 1023);
  }
}
export function drive(c: C) {
  const v = van(c), g = host(c);
  if (!v) return;
  aboard(c);
  gestures(c);
  if (v.occupants.length && mark(c, 'drive/off')) c.act({ signal: 'drive/off' });
  post(c);
  if (!g.s.weaponsLowered && c.elapsed > 0.5 && since(c, 'drive/home') < 0 && mark(c, 'drive/broken')) {
    c.act({ signal: 'drive/broken' });
    if (!passed(c)) c.act({ piece: 'wagon', do: 'start' });
  }
  // With a brick in his hand he would jam the pedal instead of getting in.
  for (const p of living(c)) if (p.holding === 'brick') delete p.holding;
  // Everybody has got out in the middle of them. His sister has sat beside the wheel for long enough.
  const alone = passed(c) && !broken(c) && !v.occupants.length;
  if (!alone) delete c.counters['drive/alone'];
  else mark(c, 'drive/alone');
  if (since(c, 'drive/alone') > 7 && !v.route) {
    if (mark(c, 'drive/lena')) c.act({ signal: 'drive/lena' });
    c.act({ patrol: 'van', route: WAY.filter(([, z]) => z > v.position[2] + 3).map((q) => ground(c, q)), speed: 3 });
  } else if (v.occupants.length && v.route) delete v.route;
  if (!broken(c)) {
    truce(c);
    halt(c);
    opens(c);
  }
  brother(c);
  if (flat(v.position, CARTS) < 9 && pace(v) < 3.2 && (v.occupants.length || v.route) && mark(c, 'drive/home')) {
    delete v.route;
    // Keep the litter held through unloading. A friend reaching for the
    // door could otherwise lift him straight back out of the medics' hands.
    c.act({ signal: 'drive/home' });
  }
  if (since(c, 'drive/home') > 0.4 && c.person('last') && mark(c, 'drive/film')) c.act({ signal: 'film/brothers' });
  if (since(c, 'drive/home') >= 0) unload(c, v);
}
/** Theirs who belongs to the man in the back: found beside the van, and still alive. */
const kinsman = (c: C) => {
  const i = since(c, 'drive/found') >= 0 ? host(c).s.army.view.id.indexOf(c.counters['drive/kin/id']) : -1;
  return i >= 0 && host(c).s.army.hp[i] > 0 ? i : -1;
};
/** He looks on no longer: as an onlooker he sat down on a crate wherever he stopped, with his fist in the air. And without any pose he would count as one who attacks, and no film begins beside one of those. */
function helps(c: C, i: number) {
  const a = host(c).s.army;
  if (a.view.pose[i] !== ON_FOOT) pose(host(c), i, 'patrol');
  a.calm[i] = a.passive[i] = 1;
}
type Van = NonNullable<ReturnType<typeof van>>;
const beyond = (v: Van, x: number, z: number): At => [v.position[0] + Math.cos(v.yaw) * x + Math.sin(v.yaw) * z, v.position[2] - Math.sin(v.yaw) * x + Math.cos(v.yaw) * z];
const across = (v: Van, x: number, z: number) => (x - v.position[0]) * Math.cos(v.yaw) - (z - v.position[2]) * Math.sin(v.yaw);
/** He does not go back into his row. He walks beside the window as far as it drives, and at the carts he is the first at the back. */
function brother(c: C) {
  const v = van(c)!, i = kinsman(c);
  if (i < 0 || !kinOver(c) || broken(c)) return;
  const a = host(c).s.army, view = a.view, side = across(v, view.x[i], view.z[i]) < 0 ? -1 : 1;
  helps(c, i);
  if (since(c, 'drive/home') < 0) {
    const to = beyond(v, 2 * side, 1.6), far = Math.hypot(view.x[i] - to[0], view.z[i] - to[1]);
    if (step(c, i, to, Math.max(1.4, Math.min(6, far * 1.5)))) view.anim[i] = anim.idle;
    return;
  }
  const last = c.person('last');
  // Round the corner of it, not through it, unless he has come running after it and is behind it already. He goes down on his knee before the open
  // tailgate and the last half metre on it: whoever walked up to the edge had his head in the sheet metal.
  if (since(c, 'brother/behind') < 0 && ((view.x[i] - v.position[0]) * Math.sin(v.yaw) + (view.z[i] - v.position[2]) * Math.cos(v.yaw) > 3.7 || step(c, i, beyond(v, 1.7 * side, 3.9), 6))) mark(c, 'brother/behind');
  if (since(c, 'brother/behind') < 0 || !route(c, v, i, 'brother', [[KNEE[0], CLEAR]], 6)) return;
  if (does(c, v, i, 'tend', since(c, 'brother/down') > 0.3 ? KNEE : [KNEE[0], CLEAR], last ? headOf(v, last.position) : KNEE)) mark(c, 'brother/down');
  if (since(c, 'brother/down') > 1) mark(c, 'brother/there');
}
/** Metres of the van: beside his head on the edge of the boot, and where the man stands who pulls the cloak towards them. */
const KNEE: At = [0.4, 3.22], /** So far back nobody who stands there touches the open tailgate. */ CLEAR = 3.85, PULLS: At = [-0.8, CLEAR];
/** Where he lies in the boot, his head to the back, and how far they draw him out on his cloak: until it is over the edge. His feet lie 0.87 m before his place, his head as far behind it. */
const LIES = 1.6, DRAWN = 0.35, PACE = 0.35 / 30;
const headOf = (v: Van, [x, , z]: Vec3): At => [across(v, x, z), (x - v.position[0]) * Math.sin(v.yaw) + (z - v.position[2]) * Math.cos(v.yaw) + 0.8];
/** From one place behind the van to the next. True at the last. */
function route(c: C, v: Van, i: number, who: string, way: At[], speed: number) {
  const n = c.counters, key = 'behind/' + who, k = n[key] ?? 0;
  if (k < way.length && step(c, i, beyond(v, ...way[k]), speed)) n[key] = k + 1;
  return (n[key] ?? 0) >= way.length;
}
/** What he does there with his hands, and he stays where he is: two of them stand closer together than the ranks allow. His weapon is laid aside for it, gesture.ts. */
function does(c: C, v: Van, i: number, what: Gesture, at: At, to: At) {
  const g = host(c), view = g.s.army.view, [x, z] = beyond(v, ...at), [X, Z] = beyond(v, ...to);
  const d = Math.hypot(x - view.x[i], z - view.z[i]), k = d > 0.03 ? 0.03 / d : 1;
  view.x[i] += (x - view.x[i]) * k;
  view.z[i] += (z - view.z[i]) * k;
  view.y[i] = g.world.groundHeight(view.x[i], view.z[i], view.y[i] + 0.7);
  const yaw = Math.atan2(view.x[i] - X, view.z[i] - Z);
  view.yaw[i] = yaw;
  view.anim[i] = anim.idle;
  // The last steps first: whoever is moved does not stay on his knees.
  return d <= 0.03 || what === 'drag' ? gesture(g, i, what, { yaw }) : false;
}
/** The tailgate is up. One of the two from the carts takes the cloak on which he lies by its corners and draws him to the edge, and there his brother has his head in his hands. Nobody lifts him: he lies on the floor of the boot all the time. */
function unload(c: C, v: Van) {
  const g = host(c), a = g.s.army, t = since(c, 'drive/home');
  // It stands while they do that, and nobody drives off with him now.
  v.speed *= 0.8;
  for (const k of [0, 2]) v.velocity[k] *= 0.8;
  if (!v.occupants.length) c.counters['shut/' + v.id] = c.tick + 1;
  const hands = men(c, 'drive/carts').sort((i, j) => across(v, a.view.x[i], a.view.z[i]) - across(v, a.view.x[j], a.view.z[j]));
  const kin = kinsman(c) >= 0 && !broken(c), p = c.person('last'), out = since(c, 'last/out') >= 0;
  let held = false;
  hands.forEach((i, k) => {
    helps(c, i);
    if (k === 0) {
      if (!route(c, v, i, 'pulls', [[-2.1, 3.9], [PULLS[0], CLEAR + 0.06]], 5.4)) return;
      const back = p ? headOf(v, p.position)[1] - 0.8 - LIES : 0, at: At = [PULLS[0], PULLS[1] + Math.max(0, back)];
      // He stands clear of the tailgate, leans back and goes backwards with him. His hands are 0.46 m before him and 0.53 m up (`drag` in tools/characters/army/gestures.py), and there the corner of the cloak is: `cloakCorner` in things/tower.ts.
      const near = Math.abs(a.view.x[i] - beyond(v, ...at)[0]) + Math.abs(a.view.z[i] - beyond(v, ...at)[1]) < 0.1;
      held = does(c, v, i, 'drag', at, [PULLS[0] + 0.5, PULLS[1] - 0.9 + back]) && near;
    } else if (kin) {
      if (route(c, v, i, 'stands', [[2.1, 3.4], [1.75, 4.3]], 4)) does(c, v, i, 'stare', [1.75, 4.3], [0, 2.8]);
    } else if (route(c, v, i, 'kneels', [[2.1, 3.4], KNEE], 4)) does(c, v, i, 'tend', KNEE, p ? headOf(v, p.position) : KNEE);
  });
  if (held && mark(c, 'last/held')) c.act({ signal: 'last/held' });
  if (!held && since(c, 'last/held') >= 0 && mark(c, 'last/loose')) c.act({ signal: 'last/loose' });
  if (out) return;
  const ready = t > 3.9 && (since(c, 'brother/there') > 0 || !kin) || t > 5;
  if (!p) return void mark(c, 'last/out');
  if (!ready || (!held && hands.length && t < 5.6)) return;
  mark(c, 'last/drawn');
  const to = beyond(v, 0, LIES + DRAWN);
  if (moves(p, [to[0], v.position[1] + BED, to[1]], PACE)) mark(c, 'last/out');
}
/** He puts his hand up. Whoever stops is looked at, and whoever does not has told them everything. */
function halt(c: C) {
  const g = host(c), a = g.s.army, v = a.view, car = van(c)!, [i] = men(c, 'drive/post');
  if (i === undefined || (!passed(c) && since(c, 'drive/stood') > 9)) {
    // The inspector may be dead or unable to get to this side of the van.
    if (mark(c, 'drive/pass')) {
      c.act({ signal: 'drive/pass' });
      c.act({ piece: 'wagon', do: 'start' });
    }
    return;
  }
  a.calm[i] = a.passive[i] = 1;
  const d = Math.hypot(car.position[0] - v.x[i], car.position[2] - v.z[i]), t = since(c, 'drive/halt');
  if (d < 21 && car.occupants.length && mark(c, 'drive/halt')) c.act({ signal: 'drive/halt' });
  if (t < 0) return;
  const stands = pace(car) < 0.9 && d < 17;
  if (!passed(c)) {
    face(c, i, car.position[0], car.position[2]);
    // His hand is on the bonnet by now, and somebody else's on the door. Out of it one may, but it goes nowhere.
    if (d < 13) car.speed = car.velocity[0] = car.velocity[2] = 0;
    if (stands && mark(c, 'drive/stood')) c.act({ signal: 'drive/stood' });
    if (since(c, 'drive/stood') < 0) {
      v.anim[i] = anim.point;
      return;
    }
    // Along the side of it, to the window at the back. All of it takes some twelve seconds: after more than that one gets out to see what is the matter.
    const side = [Math.cos(car.yaw), -Math.sin(car.yaw)], to: At = [car.position[0] + 1.7 * side[0] + Math.sin(car.yaw) * 1.1, car.position[2] + 1.7 * side[1] + Math.cos(car.yaw) * 1.1];
    if (step(c, i, to, 2.6)) mark(c, 'drive/window');
    if (since(c, 'drive/window') > 0) v.anim[i] = anim.idle;
    if (since(c, 'drive/window') > 0.2 && mark(c, 'drive/looks')) c.act({ signal: 'drive/looks' });
    if (since(c, 'drive/window') > 2 && mark(c, 'drive/pass')) {
      c.act({ signal: 'drive/pass' });
      c.act({ piece: 'wagon', do: 'start' });
    }
    return;
  }
  // And then he walks in front of it, all the way through, so that nobody has to be told twice. Nobody overtakes him.
  if (since(c, 'drive/pass') < 1) return void (v.anim[i] = anim.point);
  const ahead = v.z[i] - car.position[2], z = v.z[i];
  if (z >= LANE.to) {
    if (mark(c, 'drive/through')) c.act({ signal: 'drive/through' });
    if (step(c, i, [laneX(z) + LANE.half + 1, z], 1.6)) v.anim[i] = since(c, 'drive/through') < 6 ? anim.point : anim.idle;
    return;
  }
  if (ahead < 6 && !c.counters['drive/leads']) {
    // He hurries past it. Whoever drives has just been let go, and must not think that it is broken.
    if (step(c, i, [car.position[0] + (ahead < 3 ? 1.9 : 0.6), car.position[2] + 7], 4.6)) c.counters['drive/leads'] = 1;
  } else if (z > THROW && since(c, 'drive/throw') < WAITS) {
    // Their own engine, right over their heads, at a house with nobody in it. He holds the van back until it has come down.
    if (mark(c, 'drive/throw')) {
      c.act({ signal: 'drive/throw' });
      c.act({ signal: 'stone/loose' });
      hurl(c, 'engineSouth', spot(7, 2, 12, 1.4), FLIGHT);
    }
    if (since(c, 'drive/throw') > FLIGHT && mark(c, 'drive/lands')) c.act({ signal: 'stone/hit' });
    face(c, i, car.position[0], car.position[2]);
    v.anim[i] = anim.point;
  } else if (z > KIN && !kinOver(c)) {
    if (mark(c, 'drive/kin')) c.act({ signal: 'drive/kin' });
    kin(c, car);
    face(c, i, car.position[0], car.position[2]);
    v.anim[i] = anim.idle;
  } else {
    c.counters['drive/leads'] = 1;
    step(c, i, [laneX(z + 1.5), z + 1.5], 2);
  }
  const most = Math.max(c.counters['drive/leads'] ? 0.4 : 1.2, Math.min(5, (ahead - 4.5) * 0.9)), fast = pace(car);
  if (fast > most) {
    for (const k of [0, 2]) car.velocity[k] *= most / fast;
    car.speed = Math.sign(car.speed) * Math.min(Math.abs(car.speed), most);
  }
}
/** A step of a walk. True when he is there. */
function step(c: C, i: number, [x, z]: At, speed: number) {
  const g = host(c), v = g.s.army.view, dx = x - v.x[i], dz = z - v.z[i], d = Math.hypot(dx, dz);
  if (d < 0.25) return true;
  const k = Math.min(1, fit(speed) / 30 / d);
  v.x[i] += dx * k;
  v.z[i] += dz * k;
  v.y[i] = g.world.groundHeight(v.x[i], v.z[i], v.y[i] + 0.7);
  v.yaw[i] = Math.atan2(-dx, -dz);
  v.anim[i] = anim.walk;
  v.phase[i] = (v.phase[i] + (0.75 * speed) / 30) % 1;
  return false;
}
/** The nearest of the ranks goes to the window at the back, finds who he has been looking for, and is on his knees until somebody touches his arm. */
function kin(c: C, car: { position: Vec3; yaw: number }) {
  const n = c.counters, v = host(c).s.army.view, t = since(c, 'drive/kin');
  if (n['drive/kin/id'] === undefined) {
    // Any of those who stand close by. He may have to push his way through.
    const about = ['ranks', 'front', 'street'].flatMap((group) => men(c, group)).filter((i) => v.pose[i] !== 7 && flat(car.position, [v.x[i], v.z[i]]) < 17);
    const close = about.filter((i) => flat(car.position, [v.x[i], v.z[i]]) < CLOSE), all = close.length ? close : about, near = all[(c.tick * 7 + car.position[0] * 100 | 0) % all.length];
    if (near === undefined) return;
    n['drive/kin/id'] = v.id[near];
  }
  const i = v.id.indexOf(n['drive/kin/id']), side = v.x[i] < car.position[0] ? -1 : 1;
  if (i < 0 || host(c).s.army.hp[i] <= 0) return;
  n['drive/kin/side'] = side * Math.sign(Math.cos(car.yaw));
  const to: At = [car.position[0] + 1.7 * side * Math.abs(Math.cos(car.yaw)) + Math.sin(car.yaw) * 1.1, car.position[2] - 1.7 * side * Math.sin(car.yaw) * Math.sign(Math.cos(car.yaw)) + Math.cos(car.yaw) * 1.1];
  if (parted(c) || t > GOES - 3.5) return void step(c, i, [car.position[0] + side * 2, v.z[i]], 1.4);
  if (!step(c, i, to, 2.4)) return;
  if (mark(c, 'drive/found')) c.act({ signal: 'drive/found' });
  face(c, i, car.position[0], car.position[2]);
  if (since(c, 'drive/found') > 1 && living(c).some((p) => p.vehicle === null && Math.hypot(p.position[0] - v.x[i], p.position[2] - v.z[i]) < 1.9) && mark(c, 'drive/touched')) c.act({ signal: 'drive/touched' });
  v.anim[i] = since(c, 'drive/found') > 1 ? anim.pray : anim.idle;
}
/** They make room, two by two, as for a coffin. */
function opens(c: C) {
  const g = host(c), a = g.s.army, v = a.view, car = van(c)!;
  for (const group of ['front', 'ranks', 'drive/post', 'pondmen', 'street']) for (const i of men(c, group)) {
    if (v.pose[i] === 7) continue;
    const z = v.z[i], off = v.x[i] - laneX(z), far = Math.hypot(v.x[i] - car.position[0], z - car.position[2]);
    if (group === 'drive/post' || (v.id[i] === c.counters['drive/kin/id'] && (!kinOver(c) || since(c, 'drive/found') >= 0))) continue;
    if (z < LANE.from - 8 || z > LANE.to + 20) continue;
    if (v.pose[i] !== ON_FOOT) pose(g, i, 'patrol');
    a.calm[i] = 1;
    // Whoever stood in the way steps in between two rows, each into a gap of his own.
    const at = 'lane/' + v.id[i];
    if (Math.abs(off) < LANE.half && c.counters[at] === undefined && (passed(c) || far > 30)) {
      const side = off < 0 || (off === 0 && i % 2) ? -1 : 1;
      // Taken is where somebody stands who stays there, and where somebody is on his way to.
      const taken = (x: number, y: number) => { for (let j = 0; j < v.count; j++) if (j !== i && a.hp[j] > 0) { const his = 'lane/' + v.id[j], to = c.counters[his]; if (to === undefined ? Math.hypot(v.x[j] - x, v.z[j] - y) < 0.6 : Math.hypot(laneX(c.counters[his + '/z']) + to - x, c.counters[his + '/z'] - y) < 0.6) return true; } return false; };
      let row = 0;
      const place = (k: number): At => { const y = z + [0.8, 0.1, -0.6][k % 3]; return [laneX(y) + side * (LANE.half + 0.5 + 0.7 * Math.floor(k / 3)), y]; };
      // Nor into a car somebody has left at the kerb.
      const shut = (x: number, y: number) => g.world.blocked(x, g.world.groundHeight(x, y, v.y[i] + 0.6), y, 0.35, 1.7);
      while (row < 20 && (taken(...place(row)) || shut(...place(row)))) row++;
      const [x, y] = place(row);
      c.counters[at] = x - laneX(y);
      c.counters[at + '/z'] = y;
    }
    const to = c.counters[at];
    if (to !== undefined && !step(c, i, [laneX(z) + to, c.counters[at + '/z']], 1.5)) continue;
    if (far < 26) {
      face(c, i, car.position[0], car.position[2]);
      v.anim[i] = far < 8 && passed(c) && i % 3 === 0 ? anim.pray : anim.idle;
    }
  }
}
/**
 * Nobody is in it, and nobody is near it: then they walk, as in every other way out. Only as long as it stands there or is a wreck, and once shots
 * have fallen. After he has let them pass his sister drives it home in any case, wherever they are, and only this act can stop it there.
 */
export function strays(c: C) {
  const v = van(c), wreck = !v || !(v.health > 0), far = !wreck && living(c).length > 0 && !v.occupants.length && living(c).every((p) => Math.hypot(p.position[0] - v.position[0], p.position[2] - v.position[2]) > 45);
  if (!wreck && (!far || (passed(c) && !broken(c)))) { forget(c, 'drive/left'); return false; }
  mark(c, 'drive/left');
  if (since(c, 'drive/left') <= 5) return false;
  if (v) delete v.route;
  return true;
}
export function driveTalk(c: C) {
  const him = since(c, 'guard/follows') >= 0, t = since(c, 'last/home'), v = van(c), last = c.person('last');
  // She sees who it is while they are still coming up with him, and not when he lies in the back already.
  if (v && last?.mode === 'carry' && flat(last.position, [v.position[0], v.position[2]]) < 26) mark(c, 'van/sees');
  if (t < 0 && since(c, 'van/sees') > 0 && !tense(c) && calm(c, 0) && mark(c, 'said/theirs')) c.act(lines.theirs);
  if (since(c, 'said/theirs') > 3.7 && t < 1.5 && mark(c, 'said/back')) c.act(him ? lines.back : lines.backAlone);
  if (t > 3 && v && v.health > 0 && since(c, 'drive/off') < 0 && calm(c) && mark(c, 'said/carts')) c.act(lines.carts);
  if (since(c, 'drive/halt') > 0.3 && since(c, 'drive/stood') < 0 && mark(c, 'said/stop')) c.act(lines.stop);
  if (since(c, 'drive/looks') > 0.8 && !passed(c) && calm(c, 0) && mark(c, 'said/looks')) c.act(lines.smile);
  if (since(c, 'drive/pass') > 3.5 && !broken(c) && mark(c, 'said/hats')) c.act(lines.hats);
  if (since(c, 'drive/lands') > 0.6 && !broken(c) && mark(c, 'said/what')) c.act(lines.what);
  if (since(c, 'drive/lena') > 0.2 && since(c, 'drive/lena') < 5 && calm(c) && mark(c, 'said/lena')) c.act(lines.lena);
  if (since(c, 'drive/kin') > 1.2 && !broken(c) && mark(c, 'said/kin')) c.act(lines.kin);
  if (since(c, 'drive/found') > 2 && !broken(c) && mark(c, 'said/found')) c.act(him ? lines.brother : lines.brotherAlone);
  // He is with his own people, and looks back.
  if ((since(c, 'last/out') > 1 || since(c, 'drive/home') > 6) && !broken(c) && calm(c, 0) && mark(c, 'said/home')) c.act(lines.thanks);
  if (since(c, 'drive/broken') > 0.3 && since(c, 'drive/off') >= 0 && mark(c, 'said/floor')) c.act(lines.floor);
}
