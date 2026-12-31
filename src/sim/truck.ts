import type { Game } from './index.ts';
import { Button as B, type InputFrame, type PlayerState, type Vec3, type VehicleId } from '../shared/types.ts';
import { handling, vehicleHeight, withinVehicle } from '../shared/vehicle.ts';
import { anim as A, counter, unit as U, type Car, type Inventory } from './state.ts';
import { explode } from './combat.ts';
import { idle } from './roles.ts';
import { stepTo } from './lure.ts';
import { unfit } from '../shared/stride.ts';

// A brick on the pedal. The engine howls for a second, in which everybody gets out and out of the way, and
// then the truck goes where it points, until it hits something, or for eight seconds. Whatever stands in the
// bed goes with it. Ramming, spears and damage are those of any other car: this file only replaces the driver.

export const STUCK = 24;
const HOLD = STUCK,
  HOWL = 30,
  LASTS = 240,
  TOP = 14,
  /** Metres ahead at which men see that nobody is steering. */
  SEEN = 12,
  BLAST = 6;
const PEDAL = new Set<VehicleId>(['pickup', 'sedan', 'suburban', 'golfCart', 'bus']);

/** Beside the wheel, outside. */
function door(v: Car): Vec3 {
  const side = -(handling[v.kind].width + 0.45),
    dx = -Math.sin(v.yaw),
    dz = -Math.cos(v.yaw);
  return [v.position[0] - dz * side + dx * 0.4, v.position[1], v.position[2] + dx * side + dz * 0.4];
}
/**
 * The car whose pedal he could reach with his brick from here. Never one that the mission locks and gives back: whoever had a brick in his hand
 * stood at the door of the truck of mission 1, could not get in, and walked 1200 metres.
 */
export function pedal(g: Game, p: PlayerState) {
  if (p.holding !== 'brick' || p.vehicle !== null || p.health <= 0) return;
  for (const v of g.s.vehicles) {
    if (!v.health || v.occupants.length || v.runaway || v.throttleLocked !== undefined || v.route || !PEDAL.has(v.kind) || Math.abs(v.speed) > 1) continue;
    const at = door(v),
      left = (p.position[0] - v.position[0]) * Math.cos(v.yaw) - (p.position[2] - v.position[2]) * Math.sin(v.yaw) < 0;
    // Generous, but only on the driver's side. From the other side use still means get in.
    if (left && (p.position[0] - at[0]) ** 2 + (p.position[2] - at[2]) ** 2 < 5 && Math.abs(p.position[1] - at[1]) < 1.5) return v;
  }
}

/** Hold use at the driver's door. */
export function jamming(g: Game, p: PlayerState, k: Inventory) {
  const v = p.holding === 'brick' && k.frame.buttons & B.use && !p.floored && !p.carrying && p.dragging === undefined ? pedal(g, p) : undefined;
  if (!v) {
    k.jam = 0;
    return;
  }
  if (++k.jam < HOLD) return;
  k.jam = 0;
  delete p.holding;
  v.runaway = g.s.time + HOWL + LASTS;
  g.events.push({ type: 'jam', player: p.id, vehicle: v.id, position: [...v.position], ticks: HOWL });
  counter(g.s, 'truck/jam');
}

const straight: InputFrame = { seq: 0, buttons: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0 };
/** What the pedal says. Null for a car that somebody or nobody drives. */
export function runaway(g: Game, v: Car): InputFrame | null {
  if (!v.runaway) return null;
  const left = v.runaway - g.s.time;
  if (left <= 0 || !v.health) {
    delete v.runaway;
    return null;
  }
  // Standing on the brake, the engine screams.
  straight.buttons = left > LASTS ? B.crouch : 0;
  // His foot brake and not the handbrake alone, that lets it roll on.
  straight.moveY = left > LASTS ? (v.speed > 0.4 ? -1 : 0) : v.speed >= TOP ? 0 : 1;
  if (left > LASTS) g.s.noise = Math.max(g.s.noise, 24);
  return straight;
}

type Tank = Game['s']['tanks'][number];
/** The `n`th tank on a car, behind the seats. */
function lay(v: Car, tank: Tank, n: number) {
  const back = 1.25 + 0.7 * (n >> 1),
    side = n % 2 ? 0.35 : -0.35;
  tank.position = [
    v.position[0] + Math.sin(v.yaw) * back + Math.cos(v.yaw) * side,
    // The SUV has no open bed. At bed height both bottles were hidden inside
    // the car and a shot past the pushers at the gate set them off through it.
    v.position[1] + (v.kind === 'suburban' ? vehicleHeight.suburban + 0.3 : 1.15),
    v.position[2] + Math.cos(v.yaw) * back - Math.sin(v.yaw) * side,
  ];
  tank.velocity = [...v.velocity];
}
/**
 * What lies on a car is where the car is, whoever moved it: a car that a mission holds, or that somebody pushes out of the way, is not
 * asked in drive(), and two bottles of gas hung in the air where it had stood.
 */
export function laden(g: Game) {
  const { tanks, vehicles } = g.s;
  if (!tanks.length) return;
  const many = new Map<number, number>();
  for (const tank of tanks) {
    const v = tank.on === undefined ? undefined : vehicles[tank.on];
    if (!v) continue;
    const n = many.get(v.id) ?? 0;
    many.set(v.id, n + 1);
    lay(v, tank, n);
  }
}
/** After it has moved. `before` and `after`: how fast it went, and how fast it will go once it has lost what it is losing. */
export function rolled(g: Game, v: Car, before: number, after: number) {
  const s = g.s;
  let cargo = 0;
  for (const tank of s.tanks) {
    // The bed is behind the cab. A tank that comes to rest there, or is dropped in, stays.
    if (tank.on === undefined && v.kind === 'pickup' && Math.abs(v.speed) < 3) {
      const u = tank.position[0] - v.position[0],
        t = tank.position[2] - v.position[2],
        fore = -u * Math.sin(v.yaw) - t * Math.cos(v.yaw),
        up = tank.position[1] - v.position[1];
      if (fore < -0.2 && fore > -3.3 && up > -0.2 && up < 2.4 && withinVehicle(v, tank.position[0], tank.position[2], 0.75)) {
        tank.on = v.id;
        g.events.push({ type: 'loaded', vehicle: v.id, position: [...tank.position] });
      }
    }
    if (tank.on !== v.id) continue;
    lay(v, tank, cargo++);
  }
  if (!v.runaway || s.time <= v.runaway - LASTS) return;
  const lost = before - after;
  // A man costs it a little. A wall, a spear or a tower costs it everything.
  if (before < 5 || (lost < 4 && after > 1.5)) return;
  delete v.runaway;
  const at: Vec3 = [v.position[0] - Math.sin(v.yaw) * handling[v.kind].length * 0.6, v.position[1] + 0.8, v.position[2] - Math.cos(v.yaw) * handling[v.kind].length * 0.6];
  g.events.push({ type: 'crash', vehicle: v.id, position: at, speed: before, load: cargo });
  counter(s, 'truck/crash');
  if (!cargo) return;
  s.tanks = s.tanks.filter((tank) => tank.on !== v.id);
  counter(s, 'truck/blast');
  explode(g, at, BLAST + Math.min(2, cargo - 1), 'propane', 260);
  v.health = 0;
}

/** Metres beside the side of a car from which it is too near, seconds before it is there at which he sees that, and how fast he steps away, m/s. */
const NEAR = 0.75, SOON = 0.8, STEP = 2.4, /** Its number in roles.ts. */ GUARD = 3;
/** A car that somebody drives comes along beside him: he takes a step away from its side before it touches him, sideways, and looks at it. Who stands before its middle has other cares, and gets hit. */
export function flanked(g: Game, i: number) {
  const s = g.s, a = s.army, b = a.view; if (b.flags[i] & 8 || b.engine[i] || a.boss[i] || a.deck[i] || a.aboard[i] || a.climb[i] || a.wind[i] || a.herd[i] || a.maimed[i] || a.thrown[i] || a.stun[i] || a.drag[i] || b.anim[i] === A.death || !(a.hp[i] > 0) || (b.pose[i] && b.pose[i] !== GUARD)) return false;
  for (const v of s.vehicles) {
    if (v.runaway || v.kind === 'horse' || v.kind === 'glassBoat' || v.speed < 2 || (!v.occupants.length && !v.route?.length)) continue;
    const dx = -Math.sin(v.yaw), dz = -Math.cos(v.yaw), u = b.x[i] - v.position[0], t = b.z[i] - v.position[2], ahead = u * dx + t * dz, off = t * dx - u * dz, h = handling[v.kind], beside = Math.abs(off) - h.width;
    // The later he looks up, the nearer it is.
    if (beside < -0.12 || beside > NEAR || ahead < -h.length * 0.8 || ahead > h.length + Math.min(9, v.speed * (SOON - (b.look[i] % 4) * 0.12)) || Math.abs(b.y[i] - v.position[1]) > 1.6) continue;
    const way = Math.sign(off), far = NEAR + 0.25 - beside; stepTo(g, i, [b.x[i] - dz * way * far, b.y[i], b.z[i] + dx * way * far], unfit(STEP) / 30, 3); b.yaw[i] += Math.max(-0.2, Math.min(0.2, wrapped(Math.atan2(u, t) - b.yaw[i]))); b.anim[i] = A.walk; b.phase[i] = (b.phase[i] + 0.045) % 1; if (!a.dodged[i] || s.time - a.dodged[i] > 90) counter(s, 'car/aside'); a.dodged[i] = s.time; return true;
  }
  return false;
}
/** Those as well who are not awake yet: army.ts does not ask them. */
export function flankedAsleep(g: Game) {
  const s = g.s, a = s.army; if (!s.vehicles.some((v) => v.speed >= 2 && !v.runaway && (v.occupants.length || v.route?.length))) return;
  for (let i = 0; i < a.view.count; i++) if (a.passive[i] && a.hp[i] > 0) { const b = a.view; /* And there he stands as he stood. */ if (!flanked(g, i) && a.dodged[i] === s.time - 1 && b.anim[i] === A.walk) b.anim[i] = idle[b.pose[i]]; }
}
const wrapped = (r: number) => Math.atan2(Math.sin(r), Math.cos(r));

/** Nobody at the wheel and it comes straight at him. True while he throws himself aside. */
export function aside(g: Game, i: number) {
  const s = g.s,
    a = s.army,
    b = a.view;
  // The pike is there for exactly this.
  if (b.unit[i] === U.spearman || a.boss[i] || b.engine[i] || a.deck[i] || a.wind[i] || a.climb[i]) return false;
  for (const v of s.vehicles) {
    if (!v.runaway || v.speed < 4) continue;
    const dx = -Math.sin(v.yaw),
      dz = -Math.cos(v.yaw),
      u = b.x[i] - v.position[0],
      t = b.z[i] - v.position[2],
      ahead = u * dx + t * dz,
      off = t * dx - u * dz,
      wide = handling[v.kind].width + 0.9;
    // Some look up later than others.
    if (ahead < 0 || ahead > SEEN - (b.look[i] % 5) || Math.abs(off) > wide || Math.abs(b.y[i] - v.position[1]) > 2) continue;
    const way = Math.abs(off) < 0.15 ? (b.look[i] & 1 ? 1 : -1) : Math.sign(off),
      x = b.x[i],
      z = b.z[i];
    stepTo(g, i, [x - dz * way * 2, b.y[i], z + dx * way * 2], unfit(4.6) / 30, 3);
    b.anim[i] = A.flee;
    b.phase[i] = (b.phase[i] + 0.06) % 1;
    if (s.time - a.dodged[i] > 90) counter(s, 'truck/aside');
    a.dodged[i] = s.time;
    return true;
  }
  return false;
}
